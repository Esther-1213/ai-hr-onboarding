import { useMemo, useState } from 'react'
import { Check, Download, Minus, ShieldCheck } from 'lucide-react'

import { EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  CATEGORY_LABEL,
  PERMISSIONS,
  ROLE_LABEL,
  auditCsv,
  can,
  maskSession,
  type AuditCategory,
  type AuditEvent,
} from '@/domain/security'
import type { Role } from '@/domain/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/AppStore'

type Filter = 'all' | AuditCategory | 'denied'

const timeFormat = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZone: 'Asia/Seoul',
})

function ResultBadge({ event }: { event: AuditEvent }) {
  return event.result === 'success' ? <Badge variant="secondary">성공</Badge> : <Badge variant="danger">권한 없음</Badge>
}

/** 실서비스 적용 범위를 정직하게 구분해 보여준다. */
const PROTECTIONS: { title: string; body: string; demo: boolean }[] = [
  { title: '역할별 접근 통제', body: '모든 행동 전에 역할 권한을 확인하고, 권한이 없으면 실행하지 않고 기록해요. 실서비스에서는 서버가 로그인 계정의 회사·역할로 다시 검사해요.', demo: true },
  { title: '활동 기록', body: '누가, 어느 세션에서, 언제, 무엇을, 누구의 정보에 했는지 남겨요. 질문 원문이나 메모 내용은 기록에 넣지 않아요.', demo: true },
  { title: '민감정보 마스킹', body: '체크인 메모와 초대 링크는 기본으로 가려 두고, 열람이나 복사는 기록해요.', demo: true },
  { title: '기록 보관', body: '실서비스는 개인정보취급자 접속기록을 1년 이상 보관하고, 고유식별정보나 민감정보를 다루면 2년 이상 보관해요. 데모는 이 브라우저에 최근 500건만 남겨요.', demo: false },
  { title: '암호화', body: '실서비스는 전송 구간 TLS, 저장 시 DB 암호화를 쓰고 체크인 메모는 별도 키로 필드 단위 암호화해요. 데모는 서버가 없어 브라우저 저장소를 쓰므로 암호화하지 않아요.', demo: false },
]

export function SecurityView() {
  const { state, actions, session } = useAppStore()
  const [filter, setFilter] = useState<Filter>('all')
  const events = useMemo(() => [...state.audit].reverse(), [state.audit])
  const visible = events.filter((event) => (filter === 'all' ? true : filter === 'denied' ? event.result === 'denied' : event.category === filter))

  const today = new Date().toDateString()
  const stats = [
    { label: '오늘 기록', value: events.filter((event) => new Date(event.at).toDateString() === today).length, unit: '건' },
    { label: '민감정보 열람', value: events.filter((event) => event.action === '민감정보 열람').length, unit: '건' },
    { label: '권한 거부', value: events.filter((event) => event.result === 'denied').length, unit: '건', signal: true },
  ]

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: '전체' },
    { value: 'access', label: CATEGORY_LABEL.access },
    { value: 'view', label: CATEGORY_LABEL.view },
    { value: 'change', label: CATEGORY_LABEL.change },
    { value: 'share', label: CATEGORY_LABEL.share },
    { value: 'denied', label: '권한 거부' },
  ]

  const download = () => {
    if (!actions.exportAudit()) return
    const blob = new Blob([auditCsv(events)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `activity-log-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader title="활동 기록과 접근 권한" description="누가 어떤 정보를 열람하고 바꿨는지 확인하고, 역할별로 할 수 있는 일을 관리해요." />

      <Card className="mb-3 grid grid-cols-3 gap-0 py-0 lg:mb-4">
        {stats.map(({ label, value, unit, signal }, index) => (
          <div key={label} className={cn('px-4 py-5 sm:px-7 sm:py-6', index > 0 && 'border-l')}>
            <p className="text-[13px] font-bold text-muted-foreground sm:text-sm">{label}</p>
            <p className={cn('numeral mt-3 text-[34px] sm:text-[48px]', signal && value > 0 && 'text-signal')}>
              {value}
              <span className="ml-1 font-sans text-sm font-bold tracking-normal text-muted-foreground">{unit}</span>
            </p>
          </div>
        ))}
      </Card>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-4">
        <Card aria-labelledby="audit-title">
          <CardHeader>
            <CardTitle id="audit-title">활동 기록</CardTitle>
            <CardDescription>
              지금 접속한 세션은 <span className="font-bold text-foreground">{maskSession(session)}</span>이에요. 메모 내용이나 질문 원문은 기록하지 않아요.
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" onClick={download} disabled={!events.length}>
                <Download aria-hidden />
                CSV 내보내기
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-3">
            <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
              <TabsList aria-label="기록 구분 필터" className="max-w-full">
                {filters.map(({ value, label }) => (
                  <TabsTrigger key={value} value={value}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {visible.length ? (
              <div className="-mx-6 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm [&_td]:pr-5 [&_th]:pr-5" data-testid="audit-table">
                  <caption className="sr-only">활동 기록, 최신순</caption>
                  <thead>
                    <tr className="border-b text-[13px] text-muted-foreground">
                      <th scope="col" className="py-2.5 pl-6 font-bold">
                        시간
                      </th>
                      <th scope="col" className="py-2.5 font-bold">
                        사용자
                      </th>
                      <th scope="col" className="py-2.5 font-bold">
                        행동
                      </th>
                      <th scope="col" className="py-2.5 font-bold">
                        대상
                      </th>
                      <th scope="col" className="py-2.5 pr-6 font-bold">
                        결과
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.slice(0, 100).map((event) => (
                      <tr key={event.id} className="border-b last:border-0">
                        <td className="tabular py-3 pl-6 whitespace-nowrap text-muted-foreground">
                          <time dateTime={event.at}>{timeFormat.format(new Date(event.at))}</time>
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          <span className="font-bold">{event.actor}</span>
                          <span className="block text-xs text-muted-foreground">
                            {ROLE_LABEL[event.role]}, 세션 {maskSession(event.session)}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="font-medium whitespace-nowrap">{event.action}</span>
                          <span className="block text-xs text-muted-foreground">{CATEGORY_LABEL[event.category]}</span>
                        </td>
                        <td className="py-3 text-muted-foreground">{event.target}</td>
                        <td className="py-3 pr-6">
                          <ResultBadge event={event} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={ShieldCheck}>이 구분에 해당하는 기록이 없어요.</EmptyState>
            )}
            {visible.length > 100 && <p className="text-xs text-muted-foreground">최근 100건을 보여줘요. 전체는 CSV로 내보내 확인하세요.</p>}
          </CardContent>
        </Card>

        <div className="grid gap-3 lg:gap-4">
          <Card aria-labelledby="matrix-title">
            <CardHeader>
              <CardTitle id="matrix-title">역할별 접근 권한</CardTitle>
              <CardDescription>신입은 자기 정보만, 대표는 자기 회사 정보만 다뤄요.</CardDescription>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <caption className="sr-only">역할별 허용 여부</caption>
                <thead>
                  <tr className="text-[13px] text-muted-foreground">
                    <th scope="col" className="pb-2 text-left font-bold">
                      권한
                    </th>
                    {(['employee', 'founder'] as Role[]).map((role) => (
                      <th key={role} scope="col" className="w-14 pb-2 text-center font-bold">
                        {ROLE_LABEL[role]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSIONS.map((permission) => (
                    <tr key={permission.id} className="border-t">
                      <th scope="row" className="py-2.5 pr-2 text-left font-medium">
                        {permission.label}
                        {permission.sensitive && <span className="ml-1.5 text-xs font-bold text-warning">민감</span>}
                      </th>
                      {(['employee', 'founder'] as Role[]).map((role) => (
                        <td key={role} className="py-2.5 text-center">
                          {can(role, permission.id) ? (
                            <Check className="mx-auto size-4 text-primary" aria-label="허용" />
                          ) : (
                            <Minus className="mx-auto size-4 text-[#b8bdc6]" aria-label="차단" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card aria-labelledby="protect-title">
            <CardHeader>
              <CardTitle id="protect-title">보호 조치</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {PROTECTIONS.map((item) => (
                  <li key={item.title}>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-bold tracking-[-0.02em]">{item.title}</p>
                      {item.demo ? <Badge variant="default">데모 적용</Badge> : <Badge variant="secondary">실서비스 적용 예정</Badge>}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
