import { useMemo, useState, type FormEvent } from 'react'
import { AlertTriangle, BellRing, ChevronRight, Eye, EyeOff, MessageCircleQuestion, NotebookPen, Users } from 'lucide-react'

import { EmptyState, FollowupBadge, PageHeader, SectionLabel, StatusBadge } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MOCK_EMPLOYEES, SURVEY } from '@/domain/data'
import { maskText } from '@/domain/security'
import { checkinMetrics, dateLabel, progressOf, supportStatus, type SupportStatus } from '@/domain/logic'
import type { Checkin, CheckinMetrics, Followup, JobRole } from '@/domain/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/AppStore'

interface Row {
  id: string
  name: string
  job: JobRole
  progress: number
  checkin: Checkin | null
  metrics: CheckinMetrics | null
  status: SupportStatus
  followup?: Followup
  demo: boolean
}

type Filter = 'support' | 'all' | 'waiting' | 'stable'
const needsSupport = (row: Row) => row.status === 'danger' || row.status === 'caution'

function useRows(): Row[] {
  const { state } = useAppStore()
  return useMemo(() => {
    const kimMetrics = checkinMetrics(state.checkin)
    const kim: Row = {
      id: 'kim',
      name: '김신입',
      job: state.config.job,
      progress: progressOf(state.config, state.done).percent,
      checkin: state.checkin,
      metrics: kimMetrics,
      status: supportStatus(kimMetrics),
      followup: state.followups.kim,
      demo: false,
    }
    const mocks = MOCK_EMPLOYEES.map((employee) => {
      const metrics = checkinMetrics(employee.checkin)
      return { ...employee, metrics, status: supportStatus(metrics), followup: state.followups[employee.id], demo: true }
    })
    const rank: Record<SupportStatus, number> = { danger: 0, caution: 1, waiting: 2, stable: 3 }
    return [kim, ...mocks].sort((a, b) => rank[a.status] - rank[b.status])
  }, [state.checkin, state.config, state.done, state.followups])
}

function Evidence({ row }: { row: Row }) {
  if (!row.metrics || !row.checkin) return <span className="text-muted-foreground">이번 주 체크인 대기 중</span>
  if (row.metrics.risk) {
    const item = SURVEY[row.metrics.worst]
    return (
      <span className="inline-flex items-center gap-1 font-bold text-warning">
        <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
        <span>
          {item.title} <span className="tabular">{row.checkin.scores[row.metrics.worst]}/5</span> · {item.signal}
        </span>
      </span>
    )
  }
  return (
    <span className="text-muted-foreground">
      체크인 평균 <span className="tabular">{row.metrics.mean.toFixed(1)}/5</span>
    </span>
  )
}

function EmployeeRow({ row, selected, onSelect }: { row: Row; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-controls="coach-panel"
      data-testid={`employee-${row.id}`}
      className={cn(
        'flex w-full items-center gap-3.5 rounded-xl p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        selected ? 'bg-accent ring-1 ring-primary/30' : 'hover:bg-surface',
      )}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-strong text-[15px] font-bold" aria-hidden>
        {row.name[0]}
      </span>
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[15px] font-bold tracking-[-0.02em]">{row.name}</span>
          <span className="text-xs text-muted-foreground">{row.job}</span>
          <StatusBadge status={row.status} />
          {row.followup && <FollowupBadge done={row.followup.done} />}
        </span>
        <span className="block text-[13px]">
          <Evidence row={row} />
        </span>
        <span className="flex items-center gap-2">
          <Progress value={row.progress} className="h-1.5 max-w-40" indicatorClassName="bg-foreground" aria-label={`${row.name} 온보딩 진행률`} />
          <span className="tabular text-xs text-muted-foreground">온보딩 {row.progress}%</span>
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-[#9aa0aa]" aria-hidden />
    </button>
  )
}

function FollowupForm({ id }: { id: string }) {
  const { state, actions } = useAppStore()
  const item = state.followups[id]
  const [action, setAction] = useState(item?.action || '')
  const [date, setDate] = useState(item?.date || '')
  const [errors, setErrors] = useState<{ action?: string; date?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = {
      action: action.trim() ? undefined : '신입과 공유할 조치를 입력해 주세요.',
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? undefined : '확인 날짜를 선택해 주세요.',
    }
    setErrors(next)
    if (next.action) return document.getElementById('followup-action')?.focus()
    if (next.date) return document.getElementById('followup-date')?.focus()
    actions.saveFollowup(id, action.trim(), date)
  }

  return (
    <section aria-labelledby="followup-form-title" className="space-y-3">
      <SectionLabel>
        <span id="followup-form-title">후속 조치 기록</span>
      </SectionLabel>
      {item && (
        <div className={cn('space-y-2 rounded-xl p-4', item.done ? 'bg-success-soft' : 'bg-surface')} data-testid="founder-followup">
          <div className="flex flex-wrap items-center gap-2">
            <FollowupBadge done={item.done} />
            <span className="text-xs text-muted-foreground">대표 담당</span>
          </div>
          <p className="text-sm font-semibold">{item.action}</p>
          <p className="text-[13px] text-muted-foreground">확인 예정일 {dateLabel(item.date)}</p>
          <Button variant={item.done ? 'outline' : 'default'} size="sm" aria-pressed={item.done} onClick={() => actions.toggleFollowup(id)}>
            {item.done ? '완료 처리 취소' : '완료 처리'}
          </Button>
        </div>
      )}
      <form onSubmit={submit} noValidate className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="followup-action">후속 조치 내용</Label>
          <Input
            id="followup-action"
            maxLength={100}
            required
            value={action}
            onChange={(event) => setAction(event.target.value)}
            placeholder="예: 첫 과제 완료 기준을 함께 정하기"
            aria-invalid={Boolean(errors.action) || undefined}
            aria-describedby={errors.action ? 'followup-action-error' : undefined}
          />
          {errors.action && (
            <p id="followup-action-error" className="text-xs font-medium text-danger">
              {errors.action}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="followup-date">확인 날짜</Label>
          <Input
            id="followup-date"
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={Boolean(errors.date) || undefined}
            aria-describedby={errors.date ? 'followup-date-error' : undefined}
          />
          {errors.date && (
            <p id="followup-date-error" className="text-xs font-medium text-danger">
              {errors.date}
            </p>
          )}
        </div>
        <Button type="submit" className="w-full">
          {item ? '후속 조치 업데이트' : '후속 조치 저장하기'}
        </Button>
        <p className="text-xs text-muted-foreground">{id === 'kim' ? '저장하면 김신입님 홈에 조치와 날짜가 표시돼요.' : '데모 예시 신입이에요. 저장 내용은 이 브라우저에만 남아요.'}</p>
      </form>
    </section>
  )
}

/** 민감정보: 체크인 메모는 기본으로 가리고, 열람하면 활동 기록에 남긴다. */
function MaskedNote({ id, note }: { id: string; note: string }) {
  const { actions } = useAppStore()
  const [revealed, setRevealed] = useState(false)
  return (
    <section className="space-y-2 rounded-xl bg-warning-soft p-4" aria-labelledby="note-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="note-title" className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
          <NotebookPen className="size-3.5" aria-hidden />
          1:1 면담 준비용 메모 (민감정보)
        </p>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={revealed}
          onClick={() => (revealed ? setRevealed(false) : actions.revealNote(id) && setRevealed(true))}
        >
          {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          {revealed ? '다시 가리기' : '메모 보기'}
        </Button>
      </div>
      {revealed ? (
        <p className="text-sm whitespace-pre-line" data-testid="note-text">
          {note}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          <span aria-hidden className="tracking-widest">
            {maskText(note)}
          </span>
          <span className="sr-only">가려진 메모</span>
          <span className="mt-1 block text-xs">열람하면 누가 언제 봤는지 활동 기록에 남아요.</span>
        </p>
      )}
    </section>
  )
}

function CoachPanel({ row }: { row: Row | undefined }) {
  const { state } = useAppStore()
  if (!row) {
    return (
      <Card id="coach-panel">
        <CardContent>
          <EmptyState icon={Users}>신입을 선택하면 체크인 근거, 1:1 질문, 후속 조치 폼이 열려요.</EmptyState>
        </CardContent>
      </Card>
    )
  }
  const prompt = row.metrics?.risk
    ? SURVEY[row.metrics.worst].prompt
    : row.followup
      ? '“이전 면담에서 정한 조치가 업무에 어떤 도움이 됐나요?”'
      : '“지금까지 가장 도움이 됐던 것과 아직 헷갈리는 것은 무엇인가요?”'
  const note = row.id === 'kim' ? state.checkin?.note : ''

  return (
    <Card id="coach-panel" aria-labelledby="coach-title">
      <CardHeader className="border-b">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle id="coach-title" tabIndex={-1} className="text-[19px] outline-none">
            {row.name} · 1:1 준비
          </CardTitle>
          <StatusBadge status={row.status} />
        </div>
        <CardDescription>
          {row.job} · 온보딩 {row.progress}%{row.demo && ' · 데모 예시 데이터'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <section aria-labelledby="evidence-title" className="space-y-2">
          <SectionLabel>
            <span id="evidence-title">체크인 근거</span>
          </SectionLabel>
          {row.checkin ? (
            <ul className="space-y-1.5" data-testid="checkin-evidence">
              {SURVEY.map((item, index) => {
                const score = row.checkin!.scores[index]
                const low = score <= 2
                return (
                  <li key={item.title} className="flex items-center gap-3 text-sm">
                    <span className="w-32 shrink-0">{item.title}</span>
                    <Progress value={score * 20} className="h-1.5" indicatorClassName={low ? 'bg-signal' : 'bg-foreground'} aria-label={`${item.title} ${score}점`} />
                    <span className={cn('tabular w-16 shrink-0 text-right font-bold', low && 'text-warning')}>
                      {score}/5{low && <span className="ml-1 text-xs">지원</span>}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">아직 이번 주 체크인을 제출하지 않았어요.</p>
          )}
        </section>

        <section aria-labelledby="questions-title" className="space-y-2">
          <SectionLabel className="flex items-center gap-1.5">
            <MessageCircleQuestion className="size-3.5" aria-hidden />
            <span id="questions-title">AI 추천 1:1 면담 질문</span>
          </SectionLabel>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
            <li>15분을 잡고 시간을 내 준 점에 감사를 전해요.</li>
            <li className="font-semibold">{prompt}</li>
            <li>함께 정한 조치와 확인 날짜를 아래에 기록해요.</li>
          </ol>
        </section>

        {note && <MaskedNote key={row.id} id={row.id} note={note} />}

        <FollowupForm key={row.id} id={row.id} />
      </CardContent>
    </Card>
  )
}

export function OverviewView() {
  const { state, actions } = useAppStore()
  const rows = useRows()
  const [filter, setFilter] = useState<Filter>('support')
  const support = rows.filter(needsSupport)
  const submitted = rows.filter((row) => row.checkin).length
  const kim = rows.find((row) => row.id === 'kim')!
  const selected = rows.find((row) => row.id === state.selected)

  const filters: { value: Filter; label: string; rows: Row[] }[] = [
    { value: 'support', label: '지원 필요', rows: support },
    { value: 'all', label: '전체', rows },
    { value: 'waiting', label: '체크인 대기', rows: rows.filter((row) => row.status === 'waiting') },
    { value: 'stable', label: '안정', rows: rows.filter((row) => row.status === 'stable') },
  ]

  const kpis = [
    { label: '온보딩 중', value: rows.length, unit: '명' },
    { label: '체크인 제출', value: submitted, unit: `/ ${rows.length}` },
    { label: '지원 필요', value: support.length, unit: '명', tone: support.length ? 'text-signal' : '' },
  ]

  return (
    <>
      <PageHeader title="신입 온보딩 현황" description="지원 신호가 있는 신입부터 확인하고 1:1을 준비하세요." />

      {needsSupport(kim) && kim.metrics && kim.checkin && (
        <div role="alert" className="mb-3 flex flex-col gap-3 rounded-2xl bg-foreground p-5 text-background sm:flex-row sm:items-center">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-signal text-foreground">
            <BellRing className="size-[18px]" aria-hidden />
          </span>
          <div className="flex-1 text-sm">
            <p className="text-[15px] font-bold">적응 지원 알림</p>
            <p>
              김신입님의 {SURVEY[kim.metrics.worst].title} 응답이 {kim.checkin.scores[kim.metrics.worst]}점이에요.{' '}
              <span className="text-white/60">Slack·이메일 발송은 시뮬레이션이에요.</span>
            </p>
          </div>
          <Button className="bg-background text-foreground hover:bg-surface" onClick={() => actions.selectEmployee('kim')}>
            김신입 1:1 준비 열기
          </Button>
        </div>
      )}

      <Card className="mb-3 grid grid-cols-3 gap-0 py-0 lg:mb-4">
        {kpis.map(({ label, value, unit, tone }, index) => (
          <div key={label} className={cn('px-4 py-5 sm:px-7 sm:py-6', index > 0 && 'border-l')}>
            <p className="text-[13px] font-bold text-muted-foreground sm:text-sm">{label}</p>
            <p className={cn('numeral mt-3 text-[34px] sm:text-[56px]', tone)}>
              {value}
              <span className="ml-1 font-sans text-sm font-bold tracking-normal text-muted-foreground sm:text-base">{unit}</span>
            </p>
          </div>
        ))}
      </Card>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-4">
        <Card>
          <CardHeader>
            <CardTitle>신입 목록</CardTitle>
            <CardDescription>카드를 누르면 1:1 질문과 후속 조치 폼이 열려요.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
              <TabsList aria-label="상태 필터" className="w-full sm:w-fit">
                {filters.map(({ value, label, rows: list }) => (
                  <TabsTrigger key={value} value={value}>
                    {label}
                    <span className="tabular text-xs opacity-60">{list.length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              {filters.map(({ value, rows: list }) => (
                <TabsContent key={value} value={value} className="-mx-3.5 space-y-1">
                  {list.length ? (
                    list.map((row) => <EmployeeRow key={row.id} row={row} selected={state.selected === row.id} onSelect={() => actions.selectEmployee(row.id)} />)
                  ) : (
                    <EmptyState icon={Users}>
                      {value === 'support' ? '지금은 지원 신호가 있는 신입이 없어요.' : '이 상태의 신입이 없어요.'}
                    </EmptyState>
                  )}
                </TabsContent>
              ))}
            </Tabs>
            <p className="mt-4 flex items-start gap-1.5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
              <Badge variant="secondary" className="shrink-0">
                데모
              </Badge>
              김신입은 신입사원 뷰와 실시간 연동되고, 이신입·최신입은 비교용 예시 데이터예요. 지원 신호 규칙(한 문항 2점 이하 또는 평균 3점 미만)은 인터뷰로 조정할 가설이며 평가 지표가 아니에요.
            </p>
          </CardContent>
        </Card>
        <div className="lg:sticky lg:top-20">
          <CoachPanel row={selected} />
        </div>
      </div>
    </>
  )
}
