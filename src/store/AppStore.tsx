import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { answer, applyPublish, curriculum, newWorkspaceId, normalizeConfig, organize, topicOf, unique, type SetupInput } from '@/domain/logic'
import type {
  Checkin,
  Config,
  EmployeeTab,
  FounderTab,
  PersistedKey,
  PersistedState,
  Role,
  Task,
} from '@/domain/types'
import { EMPLOYEE_NAMES } from '@/domain/data'
import { ACTOR, DEMO_AUDIT_LIMIT, can, newSessionId, type AuditCategory, type AuditEvent, type Permission } from '@/domain/security'
import { boot, fromSaved, load, persist } from './persistence'

export type SetupStep = 1 | 2 | 3 | 4

export interface SetupDraft {
  step: SetupStep
  input: SetupInput
  review: Config | null
  /** 현재 review를 만든 메모. 메모가 같으면 2단계에서 고친 내용을 유지한다. */
  sourceNotes: string | null
  dirty: boolean
}

export interface SurveyDraft {
  scores: (number | undefined)[]
  note: string
  confirmed: boolean
}

interface UiState {
  role: Role
  employeeTab: EmployeeTab
  founderTab: FounderTab
  setup: SetupDraft
  survey: SurveyDraft
  selected: string | null
  announcement: string
  /** 다음 렌더 후 포커스를 옮길 요소. 요청마다 새 객체라 한 번만 실행된다. */
  focusTarget: { id: string } | null
}

type State = PersistedState & UiState

function setupFrom(config: Config): SetupDraft {
  return { step: 1, input: { company: config.company, job: config.job, tools: [...config.tools], notes: config.notes }, review: null, sourceNotes: null, dirty: false }
}

function surveyFrom(checkin: Checkin | null): SurveyDraft {
  return { scores: checkin ? [...checkin.scores] : [], note: checkin?.note || '', confirmed: false }
}

function useStoreValue() {
  const [bootInfo] = useState(() => boot(typeof location === 'undefined' ? '' : location.hash))
  // 탭(브라우저 세션)마다 다른 세션 ID: 활동 기록에서 '어느 접속에서' 했는지 구분
  const [session] = useState(newSessionId)
  const { storageKey } = bootInfo

  const [state, setState] = useState<State>(() => {
    const persisted = bootInfo.state
    return {
      ...persisted,
      role: 'employee',
      employeeTab: 'home',
      founderTab: 'overview',
      setup: setupFrom(persisted.config),
      survey: surveyFrom(persisted.checkin),
      selected: null,
      announcement: '',
      focusTarget: null,
    }
  })
  // 모든 상태 변경은 commit을 거치므로 ref가 항상 최신 상태를 가리킨다.
  const stateRef = useRef(state)

  const commit = useCallback(
    (next: State, fields: PersistedKey[] = []) => {
      stateRef.current = next
      setState(next)
      if (fields.length) persist(storageKey, next, fields)
    },
    [storageKey],
  )

  // 초대 링크로 받은 공개본을 저장
  useEffect(() => {
    if (bootInfo.persistInvite) persist(storageKey, stateRef.current, ['config'])
  }, [bootInfo, storageKey])

  // 다른 탭(대표/신입)에서 저장한 변경을 실시간 반영
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey || !event.newValue) return
      const incoming = load(storageKey)
      if (!incoming.config) return
      const current = stateRef.current
      const persisted = fromSaved(incoming, current.config, false)
      const configChanged = JSON.stringify(current.config) !== JSON.stringify(persisted.config)
      const checkinChanged = JSON.stringify(current.checkin) !== JSON.stringify(persisted.checkin)
      commit({
        ...current,
        ...persisted,
        setup: configChanged && !current.setup.dirty ? setupFrom(persisted.config) : current.setup,
        survey: checkinChanged && current.employeeTab !== 'checkin' ? surveyFrom(persisted.checkin) : current.survey,
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [commit, storageKey])

  // 초대 링크 해시가 바뀌면 새 공개본으로 다시 시작
  useEffect(() => {
    const onHash = () => {
      if (location.hash.startsWith('#invite=')) location.reload()
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const actions = useMemo(() => {
    const get = () => stateRef.current
    const announce = (text: string) => ({ announcement: text })

    // ── 활동 기록: 누가(사용자·역할·세션) 언제 무엇을(행동·대상) 했는지, 결과까지 남긴다 ──
    const event = (role: Role, category: AuditCategory, action: string, target: string, result: AuditEvent['result'] = 'success'): AuditEvent => ({
      id: newSessionId(),
      at: new Date().toISOString(),
      actor: ACTOR[role],
      role,
      session,
      category,
      action,
      target,
      result,
    })
    /** 다른 탭이 남긴 기록을 지우지 않도록 최신 저장본 뒤에 덧붙인다(추가만 가능). */
    const appendAudit = (s: State, ...events: AuditEvent[]) => [...(load(storageKey).audit || s.audit), ...events].slice(-DEMO_AUDIT_LIMIT)
    /** 접근 통제: 역할에 없는 권한이면 실행하지 않고 '권한 없음'으로 기록한다. */
    const guard = (permission: Permission, action: string, target: string) => {
      const s = get()
      if (can(s.role, permission)) return true
      commit({ ...s, audit: appendAudit(s, event(s.role, 'access', action, target, 'denied')), ...announce('이 작업을 할 권한이 없어요.') }, ['audit'])
      return false
    }
    const record = (category: AuditCategory, action: string, target: string) => {
      const s = get()
      commit({ ...s, audit: appendAudit(s, event(s.role, category, action, target)) }, ['audit'])
    }
    const questionTarget = (topic: string | null) => '주제: ' + (topic ? topicOf(topic as never).label : '일반 질문')

    return {
      /** 첫 접속 기록 */
      recordSessionStart() {
        const s = get()
        record('access', '접속', `${s.config.company} 워크스페이스`)
      },
      setRole(role: Role) {
        const s = get()
        if (s.role === role) return
        commit({ ...s, role, audit: appendAudit(s, event(role, 'access', '접속 (데모 역할 전환)', `${s.config.company} 워크스페이스`)) }, ['audit'])
      },
      setEmployeeTab(tab: EmployeeTab) {
        commit({ ...get(), employeeTab: tab, focusTarget: { id: 'page-title' } })
      },
      setFounderTab(tab: FounderTab) {
        if (tab === 'security' && !guard('audit.view', '활동 기록 열람', '활동 기록')) return
        const s = get()
        const audit = tab === 'security' && s.founderTab !== 'security' ? appendAudit(s, event(s.role, 'view', '활동 기록 열람', '활동 기록')) : s.audit
        commit({ ...s, founderTab: tab, audit, focusTarget: { id: 'page-title' } }, audit === s.audit ? [] : ['audit'])
      },
      toggleTask(id: string, checked: boolean) {
        if (!guard('task.update', '과제 완료 처리', id)) return
        const s = get()
        const base = load(storageKey).done || s.done
        const done = checked ? unique([...base, id]) : base.filter((value) => value !== id)
        const all = curriculum(s.config).flat()
        const percent = Math.round((100 * all.filter((t) => done.includes(t.id)).length) / all.length)
        const task = all.find((t) => t.id === id)
        commit(
          { ...s, done, audit: appendAudit(s, event(s.role, 'change', checked ? '과제 완료' : '과제 완료 취소', task?.name || id)), ...announce(`온보딩 진행률 ${percent}%.`) },
          ['done', 'audit'],
        )
      },
      send(question: string, task?: Task) {
        const text = question.trim()
        if (!text || !guard('ai.ask', 'AI 사수 질문', '질문')) return
        const s = get()
        const reply = answer(s.config, text, task)
        const messages = [...s.messages, { type: 'user' as const, text }, reply]
        // 질문 원문은 기록하지 않고 주제만 남긴다
        commit({ ...s, messages, audit: appendAudit(s, event(s.role, 'view', 'AI 사수 질문', questionTarget(reply.topic))), ...announce('AI 사수가 답변했어요.') }, [
          'messages',
          'audit',
        ])
      },
      askTask(task: Task) {
        if (!guard('ai.ask', 'AI 사수 질문', task.name)) return
        const s = get()
        const text = `“${task.name}” 단계는 어떻게 하면 되나요?`
        const messages = [...s.messages, { type: 'user' as const, text }, answer(s.config, text, task)]
        commit(
          {
            ...s,
            employeeTab: 'chat',
            messages,
            audit: appendAudit(s, event(s.role, 'view', 'AI 사수 질문', `과제: ${task.name}`)),
            focusTarget: { id: 'chat-input' },
            ...announce('AI 사수가 답변했어요.'),
          },
          ['messages', 'audit'],
        )
      },
      /** 홈의 빠른 질문: AI 사수 탭으로 이동해 바로 전송 */
      askQuestion(question: string) {
        const text = question.trim()
        if (!text || !guard('ai.ask', 'AI 사수 질문', '질문')) return
        const s = get()
        const reply = answer(s.config, text)
        const messages = [...s.messages, { type: 'user' as const, text }, reply]
        commit(
          {
            ...s,
            employeeTab: 'chat',
            messages,
            audit: appendAudit(s, event(s.role, 'view', 'AI 사수 질문', questionTarget(reply.topic))),
            focusTarget: { id: 'chat-input' },
            ...announce('AI 사수가 답변했어요.'),
          },
          ['messages', 'audit'],
        )
      },
      vote(index: number, vote: 'yes' | 'no') {
        const s = get()
        const messages = s.messages.map((message, i) =>
          i === index && message.type === 'ai' ? { ...message, vote: message.vote === vote ? undefined : vote } : message,
        )
        commit({ ...s, messages, ...announce('AI 답변 피드백이 반영됐어요.') }, ['messages'])
      },
      setSurvey(patch: Partial<SurveyDraft>) {
        const s = get()
        commit({ ...s, survey: { ...s.survey, ...patch } })
      },
      submitCheckin(checkin: Checkin) {
        if (!guard('checkin.submit', '주간 체크인 제출', '주간 체크인')) return
        const s = get()
        const audit = appendAudit(s, event(s.role, 'change', '주간 체크인 제출', checkin.note ? '점수 4문항, 선택 메모 포함' : '점수 4문항'))
        commit({ ...s, checkin, audit, survey: surveyFrom(checkin), focusTarget: { id: 'growth' }, ...announce('체크인이 제출됐어요.') }, ['checkin', 'audit'])
      },
      selectEmployee(id: string | null) {
        if (id && !guard('team.view', '신입 체크인 근거 열람', EMPLOYEE_NAMES[id] || id)) return
        const s = get()
        const audit = id && id !== s.selected ? appendAudit(s, event(s.role, 'view', '신입 체크인 근거 열람', EMPLOYEE_NAMES[id] || id)) : s.audit
        commit({ ...s, selected: id, audit, focusTarget: id ? { id: 'coach-title' } : null }, audit === s.audit ? [] : ['audit'])
      },
      /** 민감정보(체크인 메모)는 기본으로 가려 두고, 열람할 때마다 기록한다. */
      revealNote(id: string): boolean {
        const target = `${EMPLOYEE_NAMES[id] || id} 체크인 메모`
        if (!guard('checkin.note.view', '민감정보 열람', target)) return false
        record('view', '민감정보 열람', target)
        return true
      },
      recordShare(action: string, target: string) {
        if (!guard('invite.share', action, target)) return
        record('share', action, target)
      },
      recordView(action: string, target: string) {
        record('view', action, target)
      },
      exportAudit(): boolean {
        if (!guard('audit.view', '활동 기록 내보내기', 'CSV')) return false
        record('share', '활동 기록 내보내기', 'CSV 파일')
        return true
      },
      saveFollowup(id: string, action: string, date: string) {
        if (!guard('followup.manage', '후속 조치 저장', EMPLOYEE_NAMES[id] || id)) return
        const s = get()
        const followups = load(storageKey).followups || s.followups
        const old = followups[id]
        const next = { ...followups, [id]: { action, date, done: Boolean(old?.done && old.date === date && old.action === action) } }
        commit(
          {
            ...s,
            followups: next,
            audit: appendAudit(s, event(s.role, 'change', '후속 조치 저장', `${EMPLOYEE_NAMES[id] || id} 1:1`)),
            ...announce(id === 'kim' ? '후속 조치와 확인 날짜를 신입 홈에 반영했어요.' : '후속 조치를 저장했어요.'),
          },
          ['followups', 'audit'],
        )
      },
      toggleFollowup(id: string) {
        if (!guard('followup.manage', '후속 조치 상태 변경', EMPLOYEE_NAMES[id] || id)) return
        const s = get()
        const followups = load(storageKey).followups || s.followups
        const item = followups[id]
        if (!item) return
        const next = { ...followups, [id]: { ...item, done: !item.done } }
        commit(
          {
            ...s,
            followups: next,
            audit: appendAudit(s, event(s.role, 'change', next[id].done ? '후속 조치 완료 처리' : '후속 조치 완료 취소', `${EMPLOYEE_NAMES[id] || id} 1:1`)),
            ...announce(next[id].done ? '후속 조치 완료가 반영됐어요.' : '후속 조치를 진행 중으로 바꿨어요.'),
          },
          ['followups', 'audit'],
        )
      },
      // ── 온보딩 세팅 (초안은 공개 전까지 신입 화면에 영향을 주지 않는다) ──
      setSetupInput(patch: Partial<SetupInput>) {
        const s = get()
        commit({ ...s, setup: { ...s.setup, input: { ...s.setup.input, ...patch }, dirty: true } })
      },
      createDraft() {
        if (!guard('policy.publish', '내규 초안 만들기', '내규')) return
        const s = get()
        const input = { ...s.setup.input, company: s.setup.input.company.trim(), notes: s.setup.input.notes.trim() }
        const previous = s.config
        const kept = s.setup.review
        const review =
          kept && s.setup.sourceNotes === input.notes && kept.company === input.company
            ? { ...kept, ...input, policies: kept.policies }
            : input.company === previous.company && input.notes === previous.notes
              ? normalizeConfig({ ...previous, ...input, policies: previous.policies })
              : organize(input, input.company === previous.company ? previous.policies : [])
        commit({ ...s, setup: { ...s.setup, input, review, sourceNotes: input.notes, step: 2, dirty: true }, focusTarget: { id: 'setup-step-title' }, ...announce('카테고리별 초안을 만들었어요.') })
      },
      updateReview(review: Config) {
        const s = get()
        commit({ ...s, setup: { ...s.setup, review, dirty: true } })
      },
      setSetupStep(step: SetupStep) {
        const s = get()
        commit({ ...s, setup: { ...s.setup, step }, focusTarget: { id: 'setup-step-title' } })
      },
      publish() {
        if (!guard('policy.publish', '내규 공개', '내규')) return
        const s = get()
        if (!s.setup.review) return
        const count = s.setup.review.policies.filter((policy) => policy.body || policy.url).length
        const published = applyPublish(
          { ...s, audit: appendAudit(s, event(s.role, 'change', '내규 확정·공개', `${s.setup.review.company} 내규 ${count}개 항목`)) },
          { ...s.setup.review, approved: true },
        )
        const setup: SetupDraft = { ...setupFrom(published.config), step: 4 }
        commit(
          {
            ...s,
            ...published,
            setup,
            survey: published.checkin ? s.survey : surveyFrom(null),
            selected: published.config.company === s.config.company ? s.selected : null,
            focusTarget: { id: 'setup-step-title' },
            ...announce('온보딩 세팅을 확정하고 신입에게 공개했어요.'),
          },
          ['config', 'done', 'messages', 'checkin', 'followups', 'audit'],
        )
      },
      restartSetup() {
        const s = get()
        commit({ ...s, setup: setupFrom(s.config), focusTarget: { id: 'setup-step-title' } })
      },
      /** 이전 버전에서 공개된 설정에 워크스페이스 id가 없다면 초대 링크용으로 발급 */
      ensureWorkspace(): Config {
        const s = get()
        if (s.config.workspace) return s.config
        const config = { ...s.config, workspace: newWorkspaceId(), revision: Date.now() }
        commit({ ...s, config }, ['config'])
        return config
      },
      announce(text: string) {
        commit({ ...get(), announcement: text })
      },
    }
  }, [commit, session, storageKey])

  return { state, actions, storageKey, session, imported: bootInfo.imported }
}

type Store = ReturnType<typeof useStoreValue>
const StoreContext = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const store = useStoreValue()
  // 첫 접속을 활동 기록에 남긴다(StrictMode 이중 실행 방지)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    store.actions.recordSessionStart()
  }, [store.actions])
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('AppStoreProvider가 필요합니다.')
  return store
}
