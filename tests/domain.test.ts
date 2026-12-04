import { beforeEach, describe, expect, it } from 'vitest'

import {
  INITIAL_CONFIG,
  answer,
  applyPublish,
  checkinMetrics,
  curriculum,
  growthTip,
  inviteLink,
  organize,
  parseInvite,
  progressOf,
  supportStatus,
  validLink,
  welcomeMail,
} from '@/domain/logic'
import type { Config, PersistedState } from '@/domain/types'
import { BASE_STORAGE_KEY, boot, load, persist } from '@/store/persistence'

const withMeal = (config: Config, amount: string, url: string): Config => ({
  ...config,
  policies: config.policies.map((p) => (p.id === 'meal' ? { ...p, body: p.body.replace('12,000원', amount), url } : p)),
})

const base = (): PersistedState => ({ config: INITIAL_CONFIG, done: ['tools', 'handbook'], messages: [], checkin: null, followups: {}, audit: [] })

describe('내규 정리(organize)', () => {
  it('메모를 5개 카테고리로 분류한다', () => {
    const byId = Object.fromEntries(INITIAL_CONFIG.policies.map((p) => [p.id, p.body]))
    expect(byId.leave).toContain('연차·반차')
    expect(byId.meal).toContain('12,000원')
    expect(byId.equipment).toContain('비품')
    expect(byId.meeting).toContain('데일리')
    expect(byId.other).toBe('')
  })
  it('메모 속 URL을 신청 링크 후보로 추출하고, 잘못된 URL은 버린다', () => {
    const config = organize({ company: 'A', job: '개발', tools: [], notes: '식대 정산은 https://pay.example.com/form. 에서\n비품은 javascript:alert(1) 로' })
    expect(config.policies.find((p) => p.id === 'meal')!.url).toBe('https://pay.example.com/form')
    expect(config.policies.find((p) => p.id === 'equipment')!.url).toBe('')
  })
  it('validLink는 http(s)만 허용하고 계정 정보가 든 주소를 거절한다', () => {
    expect(validLink('https://a.com')).toBe('https://a.com/')
    expect(validLink('ftp://a.com')).toBe('')
    expect(validLink('https://user:pw@a.com')).toBe('')
    expect(validLink('not a url')).toBe('')
  })
})

describe('시연 2단계: 13,000원과 정산 URL이 AI 답변에 반영', () => {
  it('식대 질문에 새 금액·근거·신청 토픽을 답한다', () => {
    const config = withMeal(INITIAL_CONFIG, '13,000원', 'https://pay.example.com')
    const reply = answer(config, '점심·야근 식대 알려주세요.')
    expect(reply.companyLines.join(' ')).toContain('13,000원')
    expect(reply.companyLines.join(' ')).not.toContain('12,000원')
    expect(reply.topic).toBe('meal')
    expect(reply.policyLabel).toBe('우리 회사 내규')
    expect(reply.legal).toBe('식대 한도는 사내 기준')
  })
  it('내규가 없으면 확인 경로를 안내한다', () => {
    const config = { ...INITIAL_CONFIG, policies: INITIAL_CONFIG.policies.map((p) => ({ ...p, body: '' })) }
    const reply = answer(config, '비품 신청법 알려주세요.')
    expect(reply.emptyNote).toContain('팀 리드')
    expect(reply.policyLabel).toBe('관련 내규 미등록')
  })
  it('과제 질문은 과제 가이드를, 회의 과제는 회의 내규를 함께 답한다', () => {
    const meet = curriculum(INITIAL_CONFIG).flat().find((t) => t.id === 'meet')!
    const reply = answer(INITIAL_CONFIG, 'q', meet)
    expect(reply.lead).toBe(meet.tip)
    expect(reply.companyLines[0]).toContain('데일리')
    expect(reply.topic).toBe('meeting')
  })
})

describe('시연 3단계: 초대 링크와 환영 메일', () => {
  it('초대 링크를 다시 읽으면 공개 내규와 URL이 복원된다', () => {
    const config = { ...withMeal(INITIAL_CONFIG, '13,000원', 'https://pay.example.com'), workspace: 'ws-1', revision: 5 }
    const parsed = parseInvite(new URL(inviteLink(config, 'http://localhost/')).hash)!
    expect(parsed.company).toBe('플로우랩')
    expect(parsed.workspace).toBe('ws-1')
    expect(parsed.policies.find((p) => p.id === 'meal')).toMatchObject({ url: 'https://pay.example.com/' })
    expect(parsed.policies.find((p) => p.id === 'meal')!.body).toContain('13,000원')
  })
  it('조작된 초대 링크는 무시한다', () => {
    expect(parseInvite('#invite=%7Bbroken')).toBeNull()
    expect(parseInvite('#invite=' + encodeURIComponent(JSON.stringify({ company: 'A', job: '사장', tools: [] })))).toBeNull()
  })
  it('환영 메일에 회사·첫 주 과제·안내 링크가 들어간다', () => {
    const mail = welcomeMail(withMeal(INITIAL_CONFIG, '13,000원', 'https://pay.example.com'))
    expect(mail).toContain('[플로우랩] 입사를 환영합니다')
    expect(mail).toContain('Slack · Notion 계정 만들고 접속하기')
    expect(mail).toContain('https://pay.example.com/')
  })
})

describe('시연 4단계: 진행률', () => {
  it('과제 완료가 진행률에 반영된다', () => {
    expect(progressOf(INITIAL_CONFIG, ['tools', 'handbook'])).toEqual({ all: 12, complete: 2, percent: 17 })
    expect(progressOf(INITIAL_CONFIG, ['tools', 'handbook', 'job-0']).percent).toBe(25)
  })
})

describe('시연 5·6단계: 체크인 지원 신호', () => {
  it('업무 명확성 1점·나머지 4점이면 지원 신호(주의)이고 근거 문항은 업무 명확성', () => {
    const metrics = checkinMetrics({ scores: [1, 4, 4, 4], note: '' })!
    expect(metrics.risk).toBe(true)
    expect(metrics.worst).toBe(0)
    expect(supportStatus(metrics)).toBe('caution')
    expect(growthTip({ scores: [1, 4, 4, 4], note: '' })).toContain('우선순위')
  })
  it('평균 3점 미만이면 위험, 모두 4점 이상이면 안정, 동점이면 먼저 나온 문항', () => {
    expect(supportStatus(checkinMetrics({ scores: [2, 2, 3, 3], note: '' }))).toBe('danger')
    expect(supportStatus(checkinMetrics({ scores: [4, 4, 4, 4], note: '' }))).toBe('stable')
    expect(checkinMetrics({ scores: [3, 2, 2, 3], note: '' })!.worst).toBe(1)
    expect(supportStatus(null)).toBe('waiting')
  })
})

describe('공개(publish)', () => {
  it('내규가 바뀌면 사내 안내 과제만 미완료로 되돌리고 워크스페이스를 유지한다', () => {
    const state = { ...base(), config: { ...INITIAL_CONFIG, workspace: 'ws', revision: 1 }, done: ['tools', 'handbook', 'job-0'] }
    const next = applyPublish(state, withMeal(INITIAL_CONFIG, '13,000원', 'https://pay.example.com'), 100)
    expect(next.done).toEqual(['tools', 'job-0'])
    expect(next.config.workspace).toBe('ws')
    expect(next.config.revision).toBe(100)
    expect(next.config.approved).toBe(true)
  })
  it('회사가 바뀌면 진행 데이터를 초기화한다', () => {
    const state = { ...base(), checkin: { scores: [1, 4, 4, 4], note: '' }, followups: { kim: { action: 'a', date: '2026-12-10', done: false } } }
    const next = applyPublish(state, { ...INITIAL_CONFIG, company: '새회사' })
    expect(next).toMatchObject({ done: [], checkin: null, followups: {}, messages: [] })
  })
})

describe('저장·복원(localStorage)', () => {
  beforeEach(() => localStorage.clear())
  it('바뀐 필드만 덮어써 다른 탭이 저장한 값을 지키고, 새로고침 시 복원한다', () => {
    const state = { ...base(), checkin: { scores: [1, 4, 4, 4], note: '메모' } }
    persist(BASE_STORAGE_KEY, state, ['checkin'])
    // 다른 탭이 후속 조치를 저장
    persist(BASE_STORAGE_KEY, { ...base(), followups: { kim: { action: '첫 과제 완료 기준을 함께 정하기', date: '2026-12-11', done: true } } }, ['followups'])
    const saved = load(BASE_STORAGE_KEY)
    expect(saved.checkin?.scores).toEqual([1, 4, 4, 4])
    expect(saved.followups?.kim.done).toBe(true)
    const restored = boot('')
    expect(restored.state.followups.kim.action).toBe('첫 과제 완료 기준을 함께 정하기')
    expect(restored.state.checkin?.note).toBe('메모')
  })
  it('다른 브라우저에서 초대 링크를 열면 전용 저장소에 공개본을 불러온다', () => {
    const config = { ...withMeal(INITIAL_CONFIG, '13,000원', 'https://pay.example.com'), workspace: 'ws-9', revision: 9 }
    const result = boot(new URL(inviteLink(config, 'http://localhost/')).hash)
    expect(result.imported).toBe(true)
    expect(result.storageKey).toBe(BASE_STORAGE_KEY + '-invite-ws-9')
    expect(result.state.done).toEqual([])
    expect(result.state.config.policies.find((p) => p.id === 'meal')!.body).toContain('13,000원')
  })
})

describe('보안: 접근 통제·마스킹·활동 기록', () => {
  it('신입은 팀 정보·메모·내규 공개·활동 기록에 접근할 수 없다', async () => {
    const { can } = await import('@/domain/security')
    expect(can('employee', 'checkin.note.view')).toBe(false)
    expect(can('employee', 'policy.publish')).toBe(false)
    expect(can('employee', 'audit.view')).toBe(false)
    expect(can('employee', 'checkin.submit')).toBe(true)
    expect(can('founder', 'checkin.note.view')).toBe(true)
    expect(can('founder', 'checkin.submit')).toBe(false)
  })
  it('메모와 초대 링크는 내용 없이 가린다', async () => {
    const { maskText, maskInvite, maskSession } = await import('@/domain/security')
    expect(maskText('리뷰 순서가 헷갈려요')).not.toContain('리뷰')
    expect(maskText('리뷰 순서가 헷갈려요')).toContain('(11자)')
    expect(maskInvite('https://a.com/app/#invite=%7B%22company%22')).toBe('https://a.com/app/#invite=••••••••••••')
    expect(maskSession('abcd12345678')).toBe('abcd••••')
  })
  it('활동 기록 CSV는 엑셀용 BOM과 한글 헤더를 갖고, 세션은 가린다', async () => {
    const { auditCsv } = await import('@/domain/security')
    const csv = auditCsv([
      { id: '1', at: '2026-12-04T06:00:00.000Z', actor: '박대표', role: 'founder', session: 'abcd12345678', category: 'view', action: '민감정보 열람', target: '김신입 체크인 메모', result: 'success' },
    ])
    expect(csv.startsWith('﻿"시간"')).toBe(true)
    expect(csv).toContain('"abcd••••"')
    expect(csv).not.toContain('abcd1234')
  })
  it('공개해도 활동 기록은 지워지지 않는다', () => {
    const audit = [{ id: '1', at: 'x', actor: '박대표', role: 'founder' as const, session: 's', category: 'change' as const, action: 'a', target: 't', result: 'success' as const }]
    expect(applyPublish({ ...base(), audit }, { ...INITIAL_CONFIG, company: '새회사' }).audit).toEqual(audit)
  })
})
