import type { AuditEvent } from './security'

export type Role = 'employee' | 'founder'
export type EmployeeTab = 'home' | 'chat' | 'curriculum' | 'checkin'
export type FounderTab = 'overview' | 'setup' | 'security'
export type JobRole = '개발' | '기획' | '마케팅' | '영업'
export type TopicId = 'leave' | 'meal' | 'equipment' | 'meeting' | 'other'

export interface Policy {
  id: TopicId
  body: string
  url: string
}

export interface Config {
  company: string
  job: JobRole
  tools: string[]
  notes: string
  approved: boolean
  policies: Policy[]
  workspace?: string
  revision?: number
}

export interface Task {
  id: string
  name: string
  tip: string
}

export interface Checkin {
  scores: number[]
  note: string
}

export interface CheckinMetrics {
  mean: number
  worst: number
  risk: boolean
}

export interface Followup {
  action: string
  date: string
  done: boolean
}

export interface UserMessage {
  type: 'user'
  text: string
}

/** AI 답변: 핵심 안내 → 근거 → 신청 버튼 순서로 렌더링한다. */
export interface AiMessage {
  type: 'ai'
  lead: string
  companyLines: string[]
  detail: string
  emptyNote?: string
  legal: string
  legalUrl?: string
  policyLabel: string
  topic: TopicId | null
  vote?: 'yes' | 'no'
}

export type ChatMessage = UserMessage | AiMessage

export interface PersistedState {
  config: Config
  done: string[]
  messages: ChatMessage[]
  checkin: Checkin | null
  followups: Record<string, Followup>
  audit: AuditEvent[]
}

export type PersistedKey = keyof PersistedState
