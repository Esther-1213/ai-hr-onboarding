import { useState } from 'react'
import { Bot, CalendarCheck, CheckCircle2, FileText, MessageSquare, PartyPopper } from 'lucide-react'

import { EmptyState, FollowupBadge, PageHeader, PolicyCta, TOPIC_ICONS } from '@/components/shared'
import { PolicyDialog } from '@/components/shared/panels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Checkbox } from '@/components/ui/checkbox'
import { SCENARIOS } from '@/domain/data'
import { curriculum, dateLabel, progressOf, topicOf } from '@/domain/logic'
import type { TopicId } from '@/domain/types'
import { useAppStore } from '@/store/AppStore'

function TodayCard() {
  const { state, actions } = useAppStore()
  const weeks = curriculum(state.config)
  const firstOpen = weeks.findIndex((week) => week.some((task) => !state.done.includes(task.id)))
  const remaining = firstOpen < 0 ? [] : weeks[firstOpen].filter((task) => !state.done.includes(task.id))
  const today = remaining.slice(0, 2)
  const progress = progressOf(state.config, state.done)

  const toggle = (id: string, checked: boolean) => {
    actions.toggleTask(id, checked)
    // 체크한 과제가 목록에서 빠지므로 다음 과제로 포커스를 옮긴다
    requestAnimationFrame(() => {
      const next = document.querySelector<HTMLElement>('[data-today-task]') || document.getElementById('page-title')
      next?.focus()
    })
  }

  return (
    <Card aria-labelledby="today-title" className="gap-6 bg-primary py-7 text-primary-foreground">
      <div className="flex items-start justify-between gap-4 px-6 sm:px-7">
        <div>
          <CardTitle id="today-title" className="text-[22px] font-extrabold">
            오늘 할 일
          </CardTitle>
          <p className="mt-1 text-sm text-white/75">
            {firstOpen < 0 ? '4주 온보딩을 모두 마쳤어요' : `${firstOpen + 1}주차에 남은 과제 ${remaining.length}개`}
          </p>
        </div>
        <div className="text-right">
          <p className="numeral text-[44px] sm:text-[56px]" aria-hidden>
            {progress.percent}
            <span className="text-[0.5em]">%</span>
          </p>
          <p className="mt-1 text-xs text-white/75">
            {progress.all}개 중 {progress.complete}개 완료
          </p>
        </div>
      </div>
      <div className="px-6 sm:px-7">
        <Progress
          value={progress.percent}
          aria-label="전체 온보딩 진행률"
          aria-valuetext={`${progress.percent}% 완료`}
          className="h-2.5 bg-white/20"
          indicatorClassName="bg-white"
        />
      </div>
      <div className="space-y-2 px-3 sm:px-4">
        {today.length ? (
          <ul className="space-y-2">
            {today.map((task) => (
              <li key={task.id} className="flex flex-col gap-3 rounded-xl bg-background p-4 text-foreground sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id={`today-${task.id}`}
                    data-today-task
                    checked={false}
                    onCheckedChange={(checked) => toggle(task.id, checked === true)}
                    className="mt-0.5"
                  />
                  <label htmlFor={`today-${task.id}`} className="cursor-pointer text-[15px] leading-snug font-bold tracking-[-0.02em]">
                    {task.name}
                  </label>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="self-start max-sm:ml-8 sm:self-auto"
                  aria-label={`${task.name} 단계 AI에게 질문하기`}
                  onClick={() => actions.askTask(task)}
                >
                  <MessageSquare aria-hidden />
                  이 단계 AI에게 질문하기
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-2 rounded-xl bg-white/10 p-4 text-sm">
            <PartyPopper className="size-4" aria-hidden />
            4주 온보딩 할 일을 모두 완료했어요.
          </div>
        )}
        <Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={() => actions.setEmployeeTab('curriculum')}>
          4주 온보딩 전체 보기
        </Button>
      </div>
    </Card>
  )
}

function AskCard() {
  const { actions } = useAppStore()
  return (
    <Card aria-labelledby="ask-title">
      <CardHeader>
        <CardTitle id="ask-title" className="flex items-center gap-2">
          <Bot className="size-[18px] text-primary" aria-hidden />
          AI 사수에게 묻기
        </CardTitle>
        <CardDescription>사내 규칙과 신청 절차를 바로 확인해요.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {SCENARIOS.map((scene) => (
            <Button key={scene.chip} variant="secondary" size="sm" className="rounded-full" onClick={() => actions.askQuestion(scene.chip.slice(1) + ' 알려주세요.')}>
              {scene.chip}
            </Button>
          ))}
        </div>
        <Button variant="outline" className="w-full" onClick={() => actions.setEmployeeTab('chat')}>
          직접 질문하기
        </Button>
      </CardContent>
    </Card>
  )
}

function PoliciesCard({ onOpen }: { onOpen: (id: TopicId) => void }) {
  const { state } = useAppStore()
  const policies = state.config.approved ? state.config.policies.filter((policy) => policy.body || policy.url) : []
  return (
    <Card aria-labelledby="policies-title">
      <CardHeader>
        <CardTitle id="policies-title">사내 안내 &amp; 신청 링크</CardTitle>
        <CardDescription>대표님이 승인해 공개한 내용만 보여요.</CardDescription>
      </CardHeader>
      <CardContent>
        {policies.length ? (
          <ul className="-mx-2 divide-y divide-border">
            {policies.map((policy) => {
              const Icon = TOPIC_ICONS[policy.id]
              const topic = topicOf(policy.id)
              return (
                <li key={policy.id} className="flex flex-col gap-3 px-2 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-foreground">
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold tracking-[-0.02em]">{topic.label}</h3>
                      {policy.body && <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{policy.body.replace(/\s+/g, ' ')}</p>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5 max-sm:pl-[52px]">
                    {policy.body && (
                      <Button variant="secondary" size="sm" onClick={() => onOpen(policy.id)} aria-label={`${topic.label} 안내 보기`}>
                        안내 보기
                      </Button>
                    )}
                    <PolicyCta policy={policy} />
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState icon={FileText}>대표님이 안내나 신청 링크를 공개하면 여기에 표시돼요.</EmptyState>
        )}
      </CardContent>
    </Card>
  )
}

function FollowupCard() {
  const { state } = useAppStore()
  const followup = state.followups.kim
  return (
    <Card aria-labelledby="followup-title">
      <CardHeader>
        <CardTitle id="followup-title">대표님의 1:1 후속 조치</CardTitle>
        {followup && (
          <CardAction>
            <FollowupBadge done={followup.done} />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {followup ? (
          <div className="space-y-2 rounded-xl bg-surface p-4" data-testid="employee-followup">
            <p className="text-[15px] leading-snug font-bold tracking-[-0.02em]">{followup.action}</p>
            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <CalendarCheck className="size-3.5" aria-hidden />
              <time dateTime={followup.date}>{dateLabel(followup.date)}</time>까지 함께 확인해요
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">대표님이 1:1 후속 조치를 공유하면 여기에 표시돼요.</p>
        )}
      </CardContent>
    </Card>
  )
}

function CheckinCard() {
  const { state, actions } = useAppStore()
  const submitted = Boolean(state.checkin)
  return (
    <Card aria-labelledby="home-checkin-title">
      <CardHeader>
        <CardTitle id="home-checkin-title">이번 주 체크인</CardTitle>
        <CardDescription>매주 금요일, 4문항이면 끝나요.</CardDescription>
        <CardAction>
          {submitted ? (
            <Badge variant="success">
              <CheckCircle2 aria-hidden />
              제출 완료
            </Badge>
          ) : (
            <Badge variant="secondary">작성 전</Badge>
          )}
        </CardAction>
      </CardHeader>
      <CardContent>
        <Button variant={submitted ? 'outline' : 'default'} className="w-full" onClick={() => actions.setEmployeeTab('checkin')}>
          {submitted ? '성장 팁 다시 보기' : '체크인 작성하기'}
        </Button>
      </CardContent>
    </Card>
  )
}

export function HomeView() {
  const { state, actions } = useAppStore()
  const [openPolicy, setOpenPolicy] = useState<TopicId | null>(null)
  const open = (id: TopicId) => {
    actions.recordView('사내 안내 열람', topicOf(id).label)
    setOpenPolicy(id)
  }
  return (
    <>
      <PageHeader title="안녕하세요, 김신입님!" description={`${state.config.company} ${state.config.job}팀에서 보내는 첫 4주예요. 오늘 할 일부터 확인해 보세요.`} />
      {/* 모바일은 오늘 할 일 → 질문 → 신청 → 후속 조치 → 체크인 순서의 한 열, 데스크톱은 2열 */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-4">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <div className="order-1">
            <TodayCard />
          </div>
          <div className="order-3">
            <PoliciesCard onOpen={open} />
          </div>
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <div className="order-4 lg:order-1">
            <FollowupCard />
          </div>
          <div className="order-5 lg:order-2">
            <CheckinCard />
          </div>
          <div className="order-2 lg:order-3">
            <AskCard />
          </div>
        </div>
      </div>
      <PolicyDialog topic={openPolicy} config={state.config} onClose={() => setOpenPolicy(null)} />
    </>
  )
}
