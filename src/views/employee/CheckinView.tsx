import { useState, type FormEvent } from 'react'
import { AlertCircle, Check, EyeOff, Sprout } from 'lucide-react'

import { PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SURVEY } from '@/domain/data'
import { growthTip } from '@/domain/logic'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/AppStore'
import { ProgressSideCard } from './SideCards'

type Errors = { scores: number[]; consent: boolean }

export function CheckinView() {
  const { state, actions } = useAppStore()
  const draft = state.survey
  const [errors, setErrors] = useState<Errors | null>(null)
  const tip = growthTip(state.checkin)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const missing = SURVEY.map((_, index) => index).filter((index) => !draft.scores[index])
    const next = { scores: missing, consent: !draft.confirmed }
    if (missing.length || next.consent) {
      setErrors(next)
      const target = missing.length ? document.querySelector<HTMLInputElement>(`input[name="score-${missing[0]}"]`) : document.getElementById('checkin-consent')
      target?.focus()
      return
    }
    setErrors(null)
    actions.submitCheckin({ scores: draft.scores as number[], note: draft.note.trim() })
  }

  const setScore = (index: number, score: number) => {
    const scores = [...draft.scores]
    scores[index] = score
    actions.setSurvey({ scores })
    if (errors) setErrors({ ...errors, scores: errors.scores.filter((i) => i !== index) })
  }

  const hasErrors = Boolean(errors && (errors.scores.length || errors.consent))

  return (
    <>
      <PageHeader title="이번 주는 어땠나요?" description="일과 팀에 적응하면서 도움이 필요한 부분을 알려주세요." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>주간 체크인</CardTitle>
            <CardDescription>1점은 ‘전혀 그렇지 않다’, 5점은 ‘매우 그렇다’예요.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {tip && (
              <div id="growth" tabIndex={-1} className="rounded-xl bg-success-soft p-5 outline-none focus-visible:outline-2 focus-visible:outline-ring">
                <p className="flex items-center gap-2 text-sm font-semibold text-success">
                  <Sprout className="size-4" aria-hidden />
                  다음 주 성장 팁
                </p>
                <p className="mt-1.5 text-sm leading-relaxed">김신입님, 체크인을 공유해 줘서 고마워요. {tip}</p>
              </div>
            )}

            <form onSubmit={submit} noValidate className="space-y-5" aria-describedby={hasErrors ? 'checkin-errors' : undefined}>
              {hasErrors && (
                <div id="checkin-errors" role="alert" className="flex gap-2 rounded-xl bg-danger-soft p-4 text-sm text-danger">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <div>
                    <p className="font-semibold">제출 전에 확인해 주세요.</p>
                    <ul className="mt-1 list-disc pl-4">
                      {errors!.scores.map((index) => (
                        <li key={index}>{SURVEY[index].title} 점수를 선택해 주세요.</li>
                      ))}
                      {errors!.consent && <li>공유 범위 확인에 체크해 주세요.</li>}
                    </ul>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {SURVEY.map((item, index) => {
                  const invalid = Boolean(errors?.scores.includes(index))
                  return (
                    <div
                      key={item.title}
                      role="radiogroup"
                      aria-labelledby={`q-${index}-title`}
                      aria-describedby={`q-${index}-detail`}
                      aria-required="true"
                      aria-invalid={invalid || undefined}
                      className={cn(
                        'flex flex-col gap-3 rounded-xl bg-surface p-4 sm:flex-row sm:items-center sm:justify-between',
                        invalid && 'bg-danger-soft ring-1 ring-danger/30',
                      )}
                    >
                      <div>
                        <p id={`q-${index}-title`} className="text-sm font-semibold">
                          {item.title}
                        </p>
                        <p id={`q-${index}-detail`} className="text-[13px] text-muted-foreground">
                          {item.detail}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((score) => (
                          <label key={score} className="relative">
                            <input
                              type="radio"
                              name={`score-${index}`}
                              value={score}
                              checked={draft.scores[index] === score}
                              onChange={() => setScore(index, score)}
                              aria-label={`${item.title} ${score}점`}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden
                              className="tabular grid size-10 cursor-pointer place-items-center rounded-full bg-background text-sm font-bold text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:text-foreground peer-checked:hover:bg-primary"
                            >
                              {score}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="space-y-2">
                <Label htmlFor="checkin-note">
                  이번 주 가장 헷갈리거나 도움이 필요했던 점은? <span className="font-normal text-muted-foreground">(선택)</span>
                </Label>
                <Textarea
                  id="checkin-note"
                  maxLength={800}
                  value={draft.note}
                  onChange={(event) => actions.setSurvey({ note: event.target.value })}
                  placeholder="예: 기획안 리뷰를 누구에게 먼저 요청해야 할지 헷갈렸어요."
                  aria-describedby="note-scope"
                />
              </div>

              <div id="checkin-disclosure" className={cn('rounded-xl border border-border p-5', errors?.consent && 'border-danger/40 bg-danger-soft')}>
                <p className="text-sm font-semibold">대표님께 공유되는 항목</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  <li className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />4개 문항 점수와 지원 필요 신호
                  </li>
                  <li id="note-scope" className="flex gap-2">
                    <EyeOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    선택 메모는 대표님의 1:1 면담 준비 화면에서만 표시돼요. 평가 지표로 쓰지 않아요.
                  </li>
                </ul>
                <div className="mt-3 flex items-center gap-2.5 border-t pt-3">
                  <Checkbox
                    id="checkin-consent"
                    checked={draft.confirmed}
                    aria-invalid={errors?.consent || undefined}
                    aria-describedby="checkin-disclosure"
                    aria-required="true"
                    onCheckedChange={(checked) => {
                      actions.setSurvey({ confirmed: checked === true })
                      if (errors) setErrors({ ...errors, consent: false })
                    }}
                  />
                  <Label htmlFor="checkin-consent">공유 범위를 확인했어요.</Label>
                </div>
              </div>

              <Button type="submit" size="lg">
                {state.checkin ? '체크인 다시 제출' : '체크인 제출하기'}
              </Button>
            </form>
          </CardContent>
        </Card>
        <div className="lg:sticky lg:top-20">
          <ProgressSideCard />
        </div>
      </div>
    </>
  )
}
