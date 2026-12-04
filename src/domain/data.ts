import type { Checkin, JobRole, TopicId } from './types'

/** 실제 AI·백엔드 연결 전까지 사용하는 Mock Data. 기존 index.html의 예시 데이터를 그대로 옮겼다. */

export const ROLES: JobRole[] = ['개발', '기획', '마케팅', '영업']
export const TOOLS = ['Slack', 'Notion', 'Jira', 'Google Workspace', 'Figma']

export const DEFAULT_NOTES = [
  '연차·반차는 Slack #휴가-공유에 일정 등록 후 팀 리드에게 알려요.',
  '점심 식대는 1인 12,000원, 20시 이후 야근 식대는 15,000원 한도예요. 영수증은 Notion 경비 정산에 올려요.',
  '비품은 Notion 비품 신청 페이지에서 품목과 사용 목적을 제출해요.',
  '매일 오전 10시에 10분 데일리, 월요일 오후 2시에 주간 회의가 있어요. 회의록과 결정 사항은 Notion에 남겨요.',
].join('\n')

export const WEEK_TITLES = ['환경 세팅 & 문화', '팀 역할과 업무 흐름 익히기', '첫 실무 과제 진행', '회고 & 실무 안착']

export const JOB_TASKS: Record<JobRole, string[]> = {
  개발: ['저장소 접근 권한과 로컬 실행 환경 확인', '최근 PR을 읽고 코드 리뷰 규칙 정리', '작은 버그를 수정하고 첫 PR 올리기', '리뷰 피드백을 반영하고 다음 배포 범위 합의'],
  기획: ['제품 소개와 최신 로드맵 읽기', '최근 기획서와 사용자 피드백 살펴보기', '작은 개선 과제의 문제 정의와 기획안 공유', '기획안 피드백을 정리하고 다음 실험 제안'],
  마케팅: ['브랜드 가이드와 주요 채널 확인', '최근 캠페인과 채널별 성과 기록 리뷰', '콘텐츠 초안과 발행 계획 공유', '캠페인 결과를 회고하고 다음 실험 제안'],
  영업: ['세일즈 자료와 CRM 접근 권한 확인', '고객 미팅에 동석하고 주요 질문 정리', '첫 잠재 고객의 연락 메시지와 미팅 안건 준비', '첫 미팅을 리뷰하고 후속 연락 일정 합의'],
}

export const JOB_GUIDES: Record<JobRole, string[]> = {
  개발: ['README의 설치 순서를 따라 로컬에서 테스트를 실행해 보세요. 권한 오류가 나면 저장소 주소와 오류 메시지를 팀에 공유해요.', '최근 병합된 PR 한 건에서 변경 이유와 리뷰 의견을 읽고, 필수 검사와 승인 조건을 확인해요.', '버그 재현 조건과 수정 범위를 먼저 적고, PR 설명에 전후 동작과 테스트 결과를 붙여주세요.', '리뷰 의견을 반영했는지 다시 확인하고, 배포 일정과 모니터링 담당자를 리드와 맞춰요.'],
  기획: ['로드맵에서 이번 분기 목표와 현재 가장 중요한 사용자 문제를 찾아요. 이해한 내용을 한 문장으로 정리해 리드에게 확인해 보세요.', '최근 출시한 기능 하나를 골라 기획서의 가설과 출시 후 사용자 반응을 나란히 읽어보세요.', '대상 사용자, 현재 문제, 성공 판단 기준을 세 줄로 작성해 팀에 공유해요.', '피드백을 반영 여부와 근거로 정리하고, 다음 실험에서 확인할 지표를 하나 고르세요.'],
  마케팅: ['브랜드 가이드에서 금지 표현과 기본 톤을 확인하고, 채널별 대표 콘텐츠를 하나씩 읽어보세요.', '최근 캠페인의 목표, 타깃, 결과를 한 줄씩 정리하고 채널마다 지표 정의가 같은지 확인해요.', '타깃, 메시지, 발행 채널, 확인할 지표를 넣은 짧은 초안을 먼저 공유해 보세요.', '가설과 관측 결과를 비교하고, 다음 캠페인에서 한 요소만 바꿔 검증해 보세요.'],
  영업: ['최신 제품 소개 자료를 열고 자주 나오는 문의 세 가지를 찾아요. CRM에 테스트 기록을 어디에 남기는지도 확인하세요.', '미팅 전에 고객 업종과 문의 배경을 확인해요. 미팅 후 반복 질문과 후속 조치를 CRM에 남기면 돼요.', '고객이 관심을 보인 문제를 첫 문장에 짚고, 미팅에서 확인할 질문을 두세 개 준비해요.', '고객이 약속한 조치와 우리가 보낼 자료를 구분하고, CRM에 다음 연락 날짜를 기록해요.'],
}

export interface SurveyItem {
  title: string
  detail: string
  signal: string
  tip: string
  prompt: string
}

export const SURVEY: SurveyItem[] = [
  { title: '업무 명확성', detail: '해야 할 일과 우선순위가 분명했어요.', signal: '업무 방향성 혼란', tip: '월요일에 리드와 15분만 잡고 이번 주 우선순위 1개와 완료 기준을 맞춰보세요.', prompt: '“이번 주에 무엇을 먼저 끝내야 할지 함께 정해볼까요?”' },
  { title: '질문 심리적 안정감', detail: '막히는 점을 편하게 질문할 수 있었어요.', signal: '질문하기 어려움', tip: '자주 연락할 수 있는 동료 한 사람에게 어느 채널로 질문하면 편한지 물어보세요.', prompt: '“어떤 순간에 질문하기가 가장 어려웠나요? 편한 질문 채널을 함께 정해봐요.”' },
  { title: '업무량 적정성', detail: '업무량이 감당할 수 있는 수준이었어요.', signal: '업무량 조정 필요', tip: '진행 중인 일을 시간 순으로 적고, 이번 주에 꼭 해야 할 일을 리드와 골라보세요.', prompt: '“이번 주 일 중 마감이나 범위를 조정하면 가장 도움이 되는 일은 무엇인가요?”' },
  { title: '조직 적응도', detail: '팀의 일하는 방식이 점점 익숙해졌어요.', signal: '팀 적응에 지원 필요', tip: '동료 한 명과 15분 커피챗을 잡고 회의나 협업에서 헷갈린 규칙 하나를 물어보세요.', prompt: '“팀의 일하는 방식 중 아직 낯선 부분이 있나요? 같이 한 번 해봐요.”' },
]

export interface Scenario {
  chip: string
  pattern: RegExp
  match: RegExp
  legal: string
  url?: string
  intro: string
  context: string
}

export const SCENARIOS: Scenario[] = [
  { chip: '#연차/반차 기준', pattern: /연차|반차|휴가/, match: /연차|반차|휴가/, legal: '공통 근로기준법 제60조', url: 'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1034322879', intro: '휴가 낼 때 어디부터 확인할지 같이 볼게요!', context: '상시 5명 이상 사업장을 가정하면, 입사 1년 미만에는 1개월 개근 시 유급휴가 1일이 생겨요. 1년간 80% 이상 출근하면 15일이 부여돼요. 반차 운영 방식은 회사 규정을 확인해 주세요.' },
  { chip: '#점심·야근 식대', pattern: /식대|점심|야근|영수증|경비/, match: /식대|점심|야근|영수증|경비/, legal: '식대 한도는 사내 기준', intro: '식대 한도와 정산 절차를 찾아봤어요.', context: '위 금액과 증빙 절차는 이 회사의 운영 기준이에요.' },
  { chip: '#비품 신청법', pattern: /비품|장비|물품|모니터|키보드/, match: /비품|장비|물품/, legal: '신청 절차는 사내 기준', intro: '일에 필요한 비품은 아래 절차로 신청해 보세요.', context: '품목, 수량, 사용 목적을 적어두면 승인하는 사람이 바로 확인할 수 있어요.' },
  { chip: '#우리 팀 회의 방식', pattern: /회의|스탠드업|데일리|주간 회의/, match: /회의|데일리|스탠드업/, legal: '회의 운영은 사내 기준', intro: '첫 회의에는 지금 하는 일과 막힌 점만 챙겨 와도 충분해요.', context: '회의에서 나온 결정과 담당자는 팀이 사용하는 문서에 남겨두면 좋아요.' },
]

export interface Topic {
  id: TopicId
  label: string
  cta: string
}

export const TOPICS: Topic[] = [
  { id: 'leave', label: '휴가·반차', cta: '휴가 신청 페이지 열기' },
  { id: 'meal', label: '식대·경비 정산', cta: '경비 정산 페이지 열기' },
  { id: 'equipment', label: '비품 신청', cta: '비품 신청 폼 열기' },
  { id: 'meeting', label: '팀 회의', cta: '팀 회의 문서 열기' },
  { id: 'other', label: '기타 안내', cta: '기타 신청·참고 링크 열기' },
]

/** 대표 화면의 데모용 동료 신입(김신입만 실제 상태와 연동). */
export interface MockEmployee {
  id: string
  name: string
  job: JobRole
  progress: number
  checkin: Checkin | null
}

export const EMPLOYEE_NAMES: Record<string, string> = { kim: '김신입', lee: '이신입', choi: '최신입' }

export const MOCK_EMPLOYEES: MockEmployee[] = [
  { id: 'lee', name: '이신입', job: '개발', progress: 42, checkin: { scores: [2, 4, 3, 3], note: '' } },
  { id: 'choi', name: '최신입', job: '마케팅', progress: 67, checkin: { scores: [4, 5, 4, 4], note: '' } },
]
