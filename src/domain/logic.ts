import { DEFAULT_NOTES, JOB_GUIDES, JOB_TASKS, ROLES, SCENARIOS, SURVEY, TOOLS, TOPICS } from './data'
import type { AiMessage, Checkin, CheckinMetrics, Config, JobRole, Policy, PersistedState, Task, TopicId } from './types'

export function unique<T>(items: T[]): T[] {
  return [...new Set(items.filter(Boolean))]
}

export function splitNotes(text: string): string[] {
  return unique(text.split('\n').map((line) => line.replace(/^\s*[-•]\s*/, '').trim()))
}

/** http(s)만 허용하고 계정 정보가 들어간 주소는 거절한다. 유효하지 않으면 빈 문자열. */
export function validLink(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value.trim())
    return !url.username && !url.password && ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function policyLines(config: Pick<Config, 'policies'>): string[] {
  return unique(config.policies.flatMap((policy) => splitNotes(policy.body)))
}

export function topicOf(id: TopicId) {
  return TOPICS.find((topic) => topic.id === id)!
}

export interface SetupInput {
  company: string
  job: JobRole
  tools: string[]
  notes: string
}

/** 붙여넣은 메모를 휴가·식대·비품·회의·기타 카테고리로 정리한다. 이전 URL은 유지한다. */
export function organize(input: SetupInput & Partial<Config>, previous: Policy[] = []): Config {
  const lines = splitNotes(input.notes)
  const otherLines = lines.filter((line) => !SCENARIOS.some((scene) => scene.match.test(line)))
  const policies: Policy[] = TOPICS.map((topic, index) => {
    const scene = SCENARIOS[index]
    const matching = scene ? lines.filter((line) => scene.match.test(line)) : otherLines
    const extracted = matching
      .flatMap((line) => line.match(/https?:\/\/[^\s<>"']+/g) || [])
      .map((link) => validLink(link.replace(/[.,)\]]+$/, '')))
      .find(Boolean)
    const old = previous.find((item) => item.id === topic.id)
    return { id: topic.id, body: matching.join('\n'), url: extracted || old?.url || '' }
  })
  return { approved: false, ...input, policies }
}

export function normalizeConfig(config: Partial<Config> & SetupInput): Config {
  if (!Array.isArray(config.policies)) return organize(config)
  return {
    approved: Boolean(config.approved),
    ...config,
    policies: TOPICS.map((topic) => {
      const existing = config.policies!.find((policy) => policy.id === topic.id)
      return { id: topic.id, body: typeof existing?.body === 'string' ? existing.body : '', url: validLink(existing?.url) }
    }),
  }
}

export const INITIAL_CONFIG: Config = normalizeConfig({
  company: '플로우랩',
  job: '기획',
  tools: ['Slack', 'Notion'],
  notes: DEFAULT_NOTES,
  approved: true,
})

export function curriculum(config: Config): Task[][] {
  const policy = policyLines(config)
  const toolList = config.tools.join(' · ') || '사내 시스템'
  const core = TOPICS.filter((topic, index) => topic.id !== 'other' && config.policies[index]?.body).map((topic) => topic.label)
  const otherBody = config.policies.find((p) => p.id === 'other')?.body || ''
  const extras = ([[/보안|권한/, '보안·권한'], [/재택|유연근무/, '근무 방식']] as const)
    .filter(([pattern]) => pattern.test(otherBody))
    .map(([, label]) => label)
  const names = [...core, ...extras].join(' · ')
  const job = config.job
  return [
    [
      { id: 'tools', name: toolList + ' 계정 만들고 접속하기', tip: toolList + '에 회사 계정으로 로그인해요. 초대 메일이 없다면 첫날 담당자에게 가입할 이메일과 필요한 권한을 알려주세요.' },
      {
        id: 'handbook',
        name: names ? names + ' 안내 확인' : policy.length ? '사내 메모에서 첫 주에 확인할 규칙 정리' : '팀 소개와 사내 가이드 읽기',
        tip: policy.length
          ? '첫 주에 알아두면 좋은 사내 안내예요.\n' + policy.slice(0, 4).join('\n')
          : '팀 소개 문서에서 담당자와 질문 채널을 확인해요. 가이드 위치를 모르겠다면 입사 담당자에게 물어보세요.',
      },
      { id: 'job-0', name: JOB_TASKS[job][0], tip: JOB_GUIDES[job][0] },
    ],
    [
      { id: 'meet', name: '팀 데일리 또는 주간 회의에 참여하기', tip: '진행 중인 일과 도움이 필요한 일이 있다면 한 문장씩 준비해요. 회의 후 담당과 기한을 정리해 보세요.' },
      { id: 'job-1', name: JOB_TASKS[job][1], tip: JOB_GUIDES[job][1] },
      { id: 'goals', name: '리드와 첫 달 목표 및 질문 채널 합의', tip: '첫 달에 스스로 할 수 있으면 좋은 일을 한 가지 정하고, 막힐 때 연락할 사람과 채널을 함께 정해요.' },
    ],
    [
      { id: 'job-2', name: JOB_TASKS[job][2], tip: JOB_GUIDES[job][2] },
      { id: 'review', name: '팀원에게 초안 피드백 받기', tip: '초안과 함께 막힌 점을 하나 골라 두 가지 선택지를 적어보세요. 어떤 판단을 받고 싶은지 먼저 말하면 피드백이 빨라요.' },
      { id: 'share', name: '진행 상황과 다음 단계 공유', tip: '완료한 일, 막힌 일, 다음으로 할 일을 각각 한 줄로 적어 팀 채널에 공유하세요.' },
    ],
    [
      { id: 'job-3', name: JOB_TASKS[job][3], tip: JOB_GUIDES[job][3] },
      { id: 'retro', name: '첫 달 회고를 작성하고 1:1에서 나누기', tip: '처음보다 쉬워진 일, 아직 막히는 일, 다음 달에 도움받고 싶은 일을 하나씩 적어요.' },
      { id: 'handoff', name: '루틴과 반복 업무의 담당 범위 확인', tip: '내가 독립적으로 맡을 일과 아직 동료 리뷰가 필요한 일을 나눠 리드와 합의해요.' },
    ],
  ]
}

export function progressOf(config: Config, done: string[]) {
  const all = curriculum(config).flat()
  const complete = all.filter((task) => done.includes(task.id)).length
  return { all: all.length, complete, percent: Math.round((100 * complete) / all.length) }
}

/** 프로토타입 규칙: 한 문항이라도 2점 이하이거나 평균 3점 미만이면 지원 신호. 동점이면 먼저 나온 문항. */
export function checkinMetrics(result: Checkin | null): CheckinMetrics | null {
  if (!result) return null
  const mean = result.scores.reduce((sum, value) => sum + value, 0) / SURVEY.length
  const worst = result.scores.indexOf(Math.min(...result.scores))
  const risk = result.scores.some((value) => value <= 2) || mean < 3
  return { mean, worst, risk }
}

export type SupportStatus = 'waiting' | 'danger' | 'caution' | 'stable'

export function supportStatus(metrics: CheckinMetrics | null): SupportStatus {
  if (!metrics) return 'waiting'
  if (!metrics.risk) return 'stable'
  return metrics.mean < 3 ? 'danger' : 'caution'
}

export function growthTip(checkin: Checkin | null): string | null {
  const metrics = checkinMetrics(checkin)
  if (!metrics) return null
  return metrics.risk || metrics.mean < 4
    ? SURVEY[metrics.worst].tip
    : '이번 주에 새로 익힌 일 하나를 정리해서 팀에 공유해 보세요. 다음에 합류하는 동료에게도 좋은 가이드가 될 거예요.'
}

const NO_LEGAL = '별도 법령 근거 없음'

/** 로컬 규칙 기반 AI 사수 답변(Mock). 답변 시점의 공개 내규를 사용한다. */
export function answer(config: Config, question: string, task?: Task): AiMessage {
  const lines = policyLines(config)
  if (task) {
    const meetingLines = task.id === 'meet' ? splitNotes(config.policies[3].body) : []
    return {
      type: 'ai',
      lead: task.tip,
      companyLines: meetingLines,
      detail: '',
      legal: NO_LEGAL,
      policyLabel: meetingLines.length || (task.id === 'handbook' && lines.length) ? '우리 회사 내규' : '맞춤 커리큘럼',
      topic: task.id === 'meet' ? 'meeting' : null,
    }
  }
  const scene = SCENARIOS.find((item) => item.pattern.test(question))
  if (scene) {
    const index = SCENARIOS.indexOf(scene)
    const matching = splitNotes(config.policies[index].body)
    return {
      type: 'ai',
      lead: scene.intro,
      companyLines: matching,
      detail: scene.context,
      emptyNote: matching.length ? undefined : '지금 등록된 사내 내규에서 관련 안내를 찾지 못했어요. 적용 방법은 팀 리드에게 물어보세요.',
      legal: scene.legal,
      legalUrl: scene.url,
      policyLabel: matching.length ? '우리 회사 내규' : '관련 내규 미등록',
      topic: TOPICS[index].id,
    }
  }
  const words = question.match(/[가-힣A-Za-z0-9]{2,}/g) || []
  const relevant = config.policies.find((policy) =>
    words.some((word) => word.length > 2 && policy.body.toLowerCase().includes(word.toLowerCase())),
  )
  const matching = relevant ? splitNotes(relevant.body).slice(0, 3) : []
  return {
    type: 'ai',
    lead: matching.length ? '사내 메모에서 관련 내용을 찾았어요.' : '지금 등록된 자료에서 이 질문의 답을 찾지 못했어요.',
    companyLines: matching,
    detail: matching.length
      ? ''
      : '어떤 절차나 상황인지 조금 더 구체적으로 물어봐 주세요. 팀에 확인할 때는 “제가 확인한 내용은 A인데, B 상황에도 같은 기준을 적용하나요?”처럼 질문해 보세요.',
    legal: NO_LEGAL,
    policyLabel: matching.length ? '우리 회사 내규' : '관련 내규 미등록',
    topic: relevant?.id ?? null,
  }
}

export function welcomeMail(config: Config): string {
  const agenda = curriculum(config)[0].map((task) => '• ' + task.name)
  const selectedTools = config.tools.join(', ') || '[가입할 협업 툴 입력]'
  const guidance = config.policies
    .filter((policy) => policy.body || validLink(policy.url))
    .map((policy) => {
      const url = validLink(policy.url)
      return '• ' + topicOf(policy.id).label + (policy.body ? '\n' + policy.body : '') + (url ? '\n' + url : '')
    })
  return [
    '제목: [' + config.company + '] 입사를 환영합니다 | 첫날 온보딩 안내',
    '',
    '안녕하세요, [신입 이름]님.',
    config.company + '의 ' + config.job + ' 팀에 합류하신 것을 환영합니다!',
    '',
    '첫 출근 안내',
    '• 일시: [첫 출근일 및 시간]',
    '• 장소/접속 링크: [오피스 주소 또는 화상회의 링크]',
    '• 첫날 담당자: [이름 및 연락처]',
    '• 협업 툴: ' + selectedTools,
    '',
    '첫 주에 함께 확인할 일',
    ...agenda,
    ...(guidance.length ? ['', '자주 찾는 사내 안내', ...guidance] : []),
    '',
    '궁금한 점은 언제든 편하게 말씀해 주세요. 첫날 뵙겠습니다!',
    '',
    config.company + ' 온보딩 담당 드림',
  ].join('\n')
}

/** 데모 초대 링크: 해시에 공개본(회사·직무·툴·내규·링크)을 담는다. 실제 서비스에서는 서버 발급 토큰으로 대체. */
export function inviteLink(config: Config, href: string): string {
  const url = new URL(href)
  url.hash =
    'invite=' +
    encodeURIComponent(
      JSON.stringify({
        company: config.company,
        job: config.job,
        tools: config.tools,
        workspace: config.workspace,
        revision: config.revision,
        policies: config.policies,
      }),
    )
  return url.href
}

export function parseInvite(hash: string): Config | null {
  if (!hash.startsWith('#invite=')) return null
  try {
    const data = JSON.parse(decodeURIComponent(hash.slice(8)))
    if (typeof data.company !== 'string' || !data.company.trim() || !ROLES.includes(data.job) || !Array.isArray(data.tools)) return null
    const workspace = typeof data.workspace === 'string' && /^[a-z0-9-]{1,80}$/.test(data.workspace) ? data.workspace : ''
    const revision = Number.isSafeInteger(data.revision) && data.revision > 0 ? data.revision : 0
    const policies: Policy[] = TOPICS.map((topic) => {
      const item = Array.isArray(data.policies) && data.policies.find((policy: Policy) => policy?.id === topic.id)
      return {
        id: topic.id,
        body: typeof item?.body === 'string' ? item.body.slice(0, 4500) : '',
        url: typeof item?.url === 'string' ? validLink(item.url.slice(0, 1200)) : '',
      }
    })
    const config: Config = {
      company: data.company.trim().slice(0, 60),
      job: data.job,
      tools: unique((data.tools as unknown[]).filter((tool): tool is string => typeof tool === 'string' && TOOLS.includes(tool))),
      workspace,
      revision,
      approved: Array.isArray(data.policies),
      policies,
      notes: '',
    }
    return { ...config, notes: policyLines(config).join('\n') }
  } catch {
    return null
  }
}

export function newWorkspaceId(): string {
  return globalThis.crypto?.randomUUID?.() || 'workspace-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}

/** 확정·공개: 회사가 바뀌면 진행 데이터를 초기화하고, 직무·툴·내규가 바뀐 과제만 다시 미완료로 돌린다. */
export function applyPublish(state: PersistedState, next: Config, now = Date.now()): PersistedState {
  const previous = state.config
  let { done, messages, checkin, followups } = state
  if (previous.company !== next.company) {
    done = []
    messages = []
    checkin = null
    followups = {}
  } else {
    if (previous.job !== next.job) done = done.filter((id) => !id.startsWith('job-'))
    if (previous.tools.join() !== next.tools.join()) done = done.filter((id) => id !== 'tools')
    if (policyLines(previous).join('\n') !== policyLines(next).join('\n')) done = done.filter((id) => id !== 'handbook')
  }
  const workspace = previous.company === next.company && previous.workspace ? previous.workspace : newWorkspaceId()
  const config: Config = {
    ...next,
    notes: policyLines(next).join('\n'),
    workspace,
    revision: Math.max(now, (previous.revision || 0) + 1),
    approved: true,
  }
  return { ...state, config, done, messages, checkin, followups }
}

export function dateLabel(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'Asia/Seoul' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  )
}
