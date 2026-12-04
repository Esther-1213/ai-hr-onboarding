import { INITIAL_CONFIG, normalizeConfig, parseInvite } from '@/domain/logic'
import type { Config, PersistedKey, PersistedState } from '@/domain/types'

export const BASE_STORAGE_KEY = 'ai-hr-onboarding-v2'
const PERSISTED_KEYS: PersistedKey[] = ['config', 'done', 'messages', 'checkin', 'followups', 'audit']

export function load(key: string): Partial<PersistedState> {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null')
    return value && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}

/** 바뀐 필드만 최신 저장본 위에 덮어써서, 다른 탭이 저장한 값을 지우지 않는다. */
export function persist(key: string, state: PersistedState, fields: PersistedKey[]) {
  try {
    const latest = load(key) as Record<string, unknown>
    const result: Record<string, unknown> = { ...latest }
    for (const field of PERSISTED_KEYS) {
      if (fields.includes(field) || !(field in latest)) result[field] = state[field]
    }
    localStorage.setItem(key, JSON.stringify(result))
  } catch {
    /* 저장소를 쓸 수 없어도 화면은 계속 동작한다. */
  }
}

function sameLegacyWorkspace(config: Config | undefined, invite: Config) {
  return Boolean(
    config && config.company === invite.company && config.job === invite.job && config.tools.join() === invite.tools.join(),
  )
}

export function fromSaved(saved: Partial<PersistedState>, fallbackConfig: Config, imported: boolean): PersistedState {
  return {
    config: normalizeConfig(saved.config || fallbackConfig),
    done: Array.isArray(saved.done) ? saved.done : imported ? [] : ['tools', 'handbook'],
    messages: Array.isArray(saved.messages) ? saved.messages : [],
    checkin: saved.checkin && Array.isArray(saved.checkin.scores) ? saved.checkin : null,
    followups: saved.followups && typeof saved.followups === 'object' ? saved.followups : {},
    audit: Array.isArray(saved.audit) ? saved.audit : [],
  }
}

export interface Boot {
  storageKey: string
  state: PersistedState
  imported: boolean
  /** 초대 링크로 새 공개본을 받았다면 첫 렌더 후 저장한다. */
  persistInvite: boolean
}

/**
 * 초대 링크(#invite=…) 처리:
 * - 같은 브라우저의 같은 워크스페이스면 기본 저장소를 그대로 사용
 * - 다른 브라우저/워크스페이스면 초대 전용 저장소를 만들어 공개 내규를 불러온다
 * - 저장본보다 새 revision의 초대 링크면 공개본을 갱신한다
 */
export function boot(hash: string): Boot {
  const baseSaved = load(BASE_STORAGE_KEY)
  const invite = parseInvite(hash)
  const fromWorkspace =
    invite && (invite.workspace ? baseSaved.config?.workspace === invite.workspace : sameLegacyWorkspace(baseSaved.config, invite))
  const imported = Boolean(invite && !fromWorkspace)
  const storageKey = imported
    ? BASE_STORAGE_KEY + '-invite-' + (invite!.workspace || encodeURIComponent(JSON.stringify([invite!.company, invite!.job, invite!.tools])))
    : BASE_STORAGE_KEY
  const saved = imported ? load(storageKey) : baseSaved
  const useInvite = Boolean(invite && (!saved.config || (invite.revision || 0) > (saved.config.revision || 0)))
  const state = fromSaved({ ...saved, config: useInvite ? invite! : saved.config }, INITIAL_CONFIG, imported)
  return { storageKey, state, imported, persistInvite: useInvite }
}
