import type { Role } from './types'

/**
 * 접근 통제·활동 기록·마스킹 규칙.
 * 데모는 한 브라우저에서 역할을 전환하지만, 실서비스에서는 같은 규칙을 서버가
 * 로그인 계정의 회사·역할로 검사하고 활동 기록을 별도 저장소에 남긴다.
 */

export type Permission =
  | 'task.update'
  | 'ai.ask'
  | 'checkin.submit'
  | 'team.view'
  | 'checkin.note.view'
  | 'followup.manage'
  | 'policy.publish'
  | 'invite.share'
  | 'audit.view'

export const PERMISSIONS: { id: Permission; label: string; sensitive?: boolean }[] = [
  { id: 'task.update', label: '내 온보딩 과제 완료 처리' },
  { id: 'ai.ask', label: 'AI 사수에게 질문' },
  { id: 'checkin.submit', label: '주간 체크인 제출' },
  { id: 'team.view', label: '신입 상태·체크인 점수 보기' },
  { id: 'checkin.note.view', label: '체크인 선택 메모 열람', sensitive: true },
  { id: 'followup.manage', label: '1:1 후속 조치 기록' },
  { id: 'policy.publish', label: '내규 편집·공개' },
  { id: 'invite.share', label: '초대 링크·환영 메일 공유' },
  { id: 'audit.view', label: '활동 기록 보기·내보내기', sensitive: true },
]

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  employee: ['task.update', 'ai.ask', 'checkin.submit'],
  founder: ['team.view', 'checkin.note.view', 'followup.manage', 'policy.publish', 'invite.share', 'audit.view'],
}

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}

export const ROLE_LABEL: Record<Role, string> = { employee: '신입사원', founder: '대표' }
export const ACTOR: Record<Role, string> = { employee: '김신입', founder: '박대표' }

export type AuditCategory = 'access' | 'view' | 'change' | 'share'

export interface AuditEvent {
  id: string
  at: string
  actor: string
  role: Role
  session: string
  category: AuditCategory
  action: string
  target: string
  result: 'success' | 'denied'
}

export const CATEGORY_LABEL: Record<AuditCategory, string> = {
  access: '접속',
  view: '열람',
  change: '변경',
  share: '공유',
}

/** 실서비스 보관 목표(개인정보의 안전성 확보조치 기준 제8조: 1년 이상). 데모는 최근 기록만 유지. */
export const DEMO_AUDIT_LIMIT = 500

export function newSessionId(): string {
  const raw = globalThis.crypto?.randomUUID?.() || Math.random().toString(16).slice(2) + Date.now().toString(16)
  return raw.replace(/-/g, '').slice(0, 12)
}

export function maskSession(session: string): string {
  return session.slice(0, 4) + '••••'
}

/** 화면 기본값은 가림. 길이만 알려준다. */
export function maskText(text: string): string {
  const length = [...text].length
  return length ? `${'•'.repeat(Math.min(length, 18))} (${length}자)` : ''
}

/** 초대 링크는 주소만 보이고 공개본이 담긴 부분은 가린다. */
export function maskInvite(link: string): string {
  const index = link.indexOf('#invite=')
  return index < 0 ? link : link.slice(0, index) + '#invite=••••••••••••'
}

export function auditCsv(events: AuditEvent[]): string {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`
  const header = ['시간', '사용자', '역할', '세션', '구분', '행동', '대상', '결과']
  const rows = events.map((event) =>
    [
      event.at,
      event.actor,
      ROLE_LABEL[event.role],
      maskSession(event.session),
      CATEGORY_LABEL[event.category],
      event.action,
      event.target,
      event.result === 'success' ? '성공' : '권한 없음',
    ].map(quote),
  )
  return '﻿' + [header.map(quote), ...rows].map((row) => row.join(',')).join('\n')
}
