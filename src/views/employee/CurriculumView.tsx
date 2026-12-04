import { useState } from 'react'
import { ChevronDown, MessageSquare } from 'lucide-react'

import { PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { WEEK_TITLES } from '@/domain/data'
import { curriculum } from '@/domain/logic'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/AppStore'
import { CheckinSideCard, ProgressSideCard } from './SideCards'

export function CurriculumView() {
  const { state, actions } = useAppStore()
  const weeks = curriculum(state.config)
  const firstOpen = weeks.findIndex((week) => week.some((task) => !state.done.includes(task.id)))
  const [open, setOpen] = useState<Set<number>>(() => new Set([Math.max(firstOpen, 0)]))

  const toggleWeek = (index: number) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })

  return (
    <>
      <PageHeader title="나의 4주 온보딩" description="이번 주에 익힐 일을 확인하고, 끝낸 단계에 체크해 보세요." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div className="space-y-2.5">
          {weeks.map((week, index) => {
            const complete = week.filter((task) => state.done.includes(task.id)).length
            const expanded = open.has(index)
            return (
              <Card key={index} className="gap-0 py-0" data-week={index}>
                <h2>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`week-panel-${index}`}
                    onClick={() => toggleWeek(index)}
                    className="flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                  >
                    <span className="numeral w-12 shrink-0 text-[28px] text-primary">
                      {index + 1}<span className="font-sans text-sm font-bold tracking-normal">주</span>
                    </span>
                    <span className="min-w-0 flex-1 text-[16px] font-bold tracking-[-0.03em]">{WEEK_TITLES[index]}</span>
                    <Badge variant={complete === week.length ? 'success' : 'secondary'} className="tabular" id={`week-count-${index}`}>
                      {complete} / {week.length}
                      {complete === week.length && <span className="sr-only">모두 완료</span>}
                    </Badge>
                    <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', expanded && 'rotate-180')} aria-hidden />
                  </button>
                </h2>
                <ul id={`week-panel-${index}`} hidden={!expanded} className="mx-5 border-t">
                  {week.map((task) => {
                    const done = state.done.includes(task.id)
                    return (
                      <li key={task.id} className="flex flex-col gap-2 border-b py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            id={`task-${task.id}`}
                            checked={done}
                            onCheckedChange={(checked) => actions.toggleTask(task.id, checked === true)}
                            className="mt-0.5"
                          />
                          <label
                            htmlFor={`task-${task.id}`}
                            className={cn('cursor-pointer text-sm leading-snug', done ? 'text-muted-foreground line-through' : 'font-medium')}
                          >
                            {task.name}
                          </label>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="self-start text-primary max-sm:ml-5 sm:self-auto"
                          aria-label={`${task.name} 단계 AI에게 질문하기`}
                          onClick={() => actions.askTask(task)}
                        >
                          <MessageSquare aria-hidden />
                          이 단계 AI에게 질문하기
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            )
          })}
        </div>
        <div className="grid gap-4 lg:sticky lg:top-20">
          <ProgressSideCard showLink={false} />
          <CheckinSideCard />
        </div>
      </div>
    </>
  )
}
