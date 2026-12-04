import { useState, type FormEvent } from 'react'
import { ArrowLeft, Check, CheckCircle2, Link2, RotateCcw, ShieldCheck, UserRound } from 'lucide-react'

import { PageHeader, PolicyCta, SectionLabel, TOPIC_ICONS } from '@/components/shared'
import { InviteDialog, InvitePanel, WelcomeMailPanel } from '@/components/shared/panels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { ROLES, TOOLS, WEEK_TITLES } from '@/domain/data'
import { curriculum, topicOf, validLink } from '@/domain/logic'
import type { Config, JobRole, TopicId } from '@/domain/types'
import { cn } from '@/lib/utils'
import { useAppStore, type SetupStep } from '@/store/AppStore'

const STEPS: { step: SetupStep; label: string }[] = [
  { step: 1, label: '사내 메모 입력' },
  { step: 2, label: '내규·URL 편집' },
  { step: 3, label: '미리보기' },
  { step: 4, label: '공개' },
]

function Stepper({ current }: { current: SetupStep }) {
  return (
    <ol aria-label="온보딩 세팅 단계" className="mb-4 grid grid-cols-4 gap-1.5 sm:gap-2">
      {STEPS.map(({ step, label }) => {
        const done = step < current || current === 4
        const active = step === current
        return (
          <li key={step} aria-current={active ? 'step' : undefined} className="min-w-0">
            <div className={cn('h-1 rounded-full', done || active ? 'bg-primary' : 'bg-surface-strong')} aria-hidden />
            <p className={cn('mt-2 flex items-center gap-1.5 text-xs font-semibold sm:text-[13px]', active ? 'text-accent-foreground' : done ? 'text-foreground' : 'text-muted-foreground')}>
              <span
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded-full text-[11px] max-sm:hidden',
                  done ? 'bg-primary text-primary-foreground' : active ? 'border border-primary text-primary' : 'border text-muted-foreground',
                )}
                aria-hidden
              >
                {done ? <Check className="size-3" strokeWidth={3} /> : step}
              </span>
              <span className="truncate">
                <span className="sm:hidden">{step}. </span>
                {label}
              </span>
              {done && <span className="sr-only">(완료)</span>}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

function StepTitle({ children, description }: { children: string; description: string }) {
  return (
    <CardHeader className="border-b">
      <CardTitle id="setup-step-title" tabIndex={-1} className="text-[19px] outline-none">
        {children}
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
  )
}

function MemoStep() {
  const { state, actions } = useAppStore()
  const { input } = state.setup
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!input.company.trim()) {
      setError('기업명을 입력해 주세요.')
      document.getElementById('company')?.focus()
      return
    }
    setError('')
    actions.createDraft()
  }

  return (
    <Card>
      <StepTitle description="회사·직무·협업 툴과 Slack·Notion 등에 흩어진 운영 메모를 붙여넣어 주세요.">1. 사내 메모 입력</StepTitle>
      <form onSubmit={submit} noValidate>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="company">기업명</Label>
              <Input
                id="company"
                required
                maxLength={60}
                value={input.company}
                onChange={(event) => {
                  actions.setSetupInput({ company: event.target.value })
                  if (error) setError('')
                }}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? 'company-error' : undefined}
              />
              {error && (
                <p id="company-error" className="text-xs font-medium text-danger">
                  {error}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="job">신입 직무</Label>
              <select
                id="job"
                value={input.job}
                onChange={(event) => actions.setSetupInput({ job: event.target.value as JobRole })}
                className="h-11 w-full appearance-none rounded-lg border border-transparent bg-surface bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%2364748b%22%20stroke-width=%222%22%3E%3Cpath%20d=%22m6%209%206%206%206-6%22/%3E%3C/svg%3E')] bg-[right_0.6rem_center] bg-no-repeat px-3 pr-8 text-sm focus-visible:border-ring focus-visible:bg-background focus-visible:outline-none"
              >
                {ROLES.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </div>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">협업 툴</legend>
            <div className="flex flex-wrap gap-2 pt-1">
              {TOOLS.map((tool) => {
                const checked = input.tools.includes(tool)
                return (
                  <div key={tool} className={cn('flex items-center gap-2 rounded-full bg-surface px-3.5 py-2', checked && 'bg-accent')}>
                    <Checkbox
                      id={`tool-${tool}`}
                      checked={checked}
                      onCheckedChange={(value) =>
                        actions.setSetupInput({ tools: value === true ? TOOLS.filter((t) => t === tool || input.tools.includes(t)) : input.tools.filter((t) => t !== tool) })
                      }
                    />
                    <Label htmlFor={`tool-${tool}`} className="font-medium">
                      {tool}
                    </Label>
                  </div>
                )
              })}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="notes">사내 내규 및 운영 메모</Label>
              <span className="tabular text-xs text-muted-foreground">{input.notes.length} / 4500</span>
            </div>
            <Textarea
              id="notes"
              maxLength={4500}
              rows={7}
              value={input.notes}
              onChange={(event) => actions.setSetupInput({ notes: event.target.value })}
              placeholder="휴가, 식대, 비품, 회의 안내를 한 줄에 하나씩 붙여넣어 주세요."
              aria-describedby="notes-hint"
              className="min-h-40"
            />
            <p id="notes-hint" className="text-xs text-muted-foreground">
              한 줄씩 휴가·반차, 식대·경비, 비품, 팀 회의, 기타 안내로 자동 분류해요. 메모 속 URL은 신청 링크 후보로 가져와요.
            </p>
          </div>
        </CardContent>
        <CardFooter className="mt-5 justify-end border-t">
          <Button type="submit">
            카테고리별 초안 만들기
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

function EditStep({ review }: { review: Config }) {
  const { actions } = useAppStore()
  const [errors, setErrors] = useState<Partial<Record<TopicId, string>>>({})
  const urlError = (value: string) => (value.trim() && !validLink(value) ? 'http:// 또는 https://로 시작하는 올바른 주소를 입력해 주세요.' : undefined)

  const update = (id: TopicId, patch: { body?: string; url?: string }) =>
    actions.updateReview({ ...review, policies: review.policies.map((policy) => (policy.id === id ? { ...policy, ...patch } : policy)) })

  const next = () => {
    const found = Object.fromEntries(review.policies.map((policy) => [policy.id, urlError(policy.url)]).filter(([, message]) => message))
    setErrors(found)
    const first = review.policies.find((policy) => found[policy.id])
    if (first) return document.getElementById(`policy-url-${first.id}`)?.focus()
    actions.updateReview({ ...review, policies: review.policies.map((policy) => ({ ...policy, body: policy.body.trim(), url: validLink(policy.url) })) })
    actions.setSetupStep(3)
  }

  return (
    <Card>
      <StepTitle description="AI가 분류한 초안이에요. 신입에게 보여줄 문구와 신청·정산 URL을 확인해 고쳐 주세요.">2. 카테고리별 내규·URL 편집</StepTitle>
      <CardContent className="space-y-3">
        {review.policies.map((policy) => {
          const topic = topicOf(policy.id)
          const Icon = TOPIC_ICONS[policy.id]
          const error = errors[policy.id]
          return (
            <section key={policy.id} aria-labelledby={`policy-title-${policy.id}`} className="space-y-3 rounded-xl bg-surface p-4">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-background">
                  <Icon className="size-4" aria-hidden />
                </span>
                <h3 id={`policy-title-${policy.id}`} className="text-sm font-semibold">
                  {topic.label}
                </h3>
                <Badge variant={policy.body || policy.url ? 'default' : 'secondary'} className="ml-auto">
                  {policy.body || policy.url ? '공개 예정' : '비어 있음 · 미공개'}
                </Badge>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`policy-body-${policy.id}`} className="text-[13px]">
                  신입에게 보여줄 안내
                </Label>
                <Textarea
                  id={`policy-body-${policy.id}`}
                  maxLength={4500}
                  rows={2}
                  value={policy.body}
                  onChange={(event) => update(policy.id, { body: event.target.value })}
                  className="min-h-16"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`policy-url-${policy.id}`} className="text-[13px]">
                  {topic.cta.replace(' 열기', '')} URL <span className="font-normal text-muted-foreground">(선택)</span>
                </Label>
                <Input
                  id={`policy-url-${policy.id}`}
                  type="url"
                  inputMode="url"
                  maxLength={1200}
                  value={policy.url}
                  placeholder="https://"
                  onChange={(event) => {
                    update(policy.id, { url: event.target.value })
                    if (error) setErrors({ ...errors, [policy.id]: urlError(event.target.value) })
                  }}
                  onBlur={(event) => setErrors({ ...errors, [policy.id]: urlError(event.target.value) })}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? `policy-url-error-${policy.id}` : undefined}
                />
                {error && (
                  <p id={`policy-url-error-${policy.id}`} className="text-xs font-medium text-danger">
                    {error}
                  </p>
                )}
              </div>
            </section>
          )
        })}
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link2 className="size-3.5" aria-hidden />
          승인된 URL만 신입 홈과 AI 사수 답변의 신청 버튼으로 표시돼요.
        </p>
      </CardContent>
      <CardFooter className="justify-between gap-2 border-t">
        <Button variant="outline" onClick={() => actions.setSetupStep(1)}>
          <ArrowLeft aria-hidden />
          메모 수정
        </Button>
        <Button onClick={next}>
          미리보기
        </Button>
      </CardFooter>
    </Card>
  )
}

function PreviewStep({ review }: { review: Config }) {
  const { actions } = useAppStore()
  const policies = review.policies.filter((policy) => policy.body || policy.url)
  return (
    <Card>
      <StepTitle description="신입 화면에 보일 내용과 환영 메일을 확인한 뒤 공개해 주세요. 공개 전까지 신입은 이전 공개본을 봐요.">3. 미리보기</StepTitle>
      <CardContent className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <section aria-labelledby="preview-policies" className="space-y-2">
            <SectionLabel>
              <span id="preview-policies">신입 홈 · 사내 안내 &amp; 신청 링크</span>
            </SectionLabel>
            {policies.length ? (
              <ul className="space-y-2">
                {policies.map((policy) => (
                  <li key={policy.id} className="space-y-1.5 rounded-xl bg-surface p-4">
                    <p className="text-sm font-semibold">{topicOf(policy.id).label}</p>
                    {policy.body && <p className="text-[13px] leading-relaxed whitespace-pre-line text-muted-foreground">{policy.body}</p>}
                    {policy.url ? <PolicyCta policy={policy} variant="outline" /> : <p className="text-xs text-muted-foreground">신청 링크 없음</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-surface p-4 text-sm text-muted-foreground">공개할 안내가 없어요. 이전 단계에서 내용을 입력해 주세요.</p>
            )}
          </section>
          <section aria-labelledby="preview-weeks" className="space-y-2">
            <SectionLabel>
              <span id="preview-weeks">
                4주 맞춤 온보딩 · {review.company} {review.job}
              </span>
            </SectionLabel>
            <ol className="space-y-2">
              {curriculum(review).map((week, index) => (
                <li key={index} className="rounded-xl bg-surface p-4">
                  <p className="text-[13px] font-semibold">
                    {index + 1}주 · {WEEK_TITLES[index]}
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-muted-foreground">
                    {week.map((task) => (
                      <li key={task.id}>{task.name}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="lg:sticky lg:top-20 lg:self-start">
          <WelcomeMailPanel config={review} idPrefix="preview" />
        </div>
      </CardContent>
      <CardFooter className="justify-between gap-2 border-t">
        <Button variant="outline" onClick={() => actions.setSetupStep(2)}>
          <ArrowLeft aria-hidden />
          내규 수정
        </Button>
        <Button onClick={actions.publish}>
          <ShieldCheck aria-hidden />
          확정하고 신입에게 공개
        </Button>
      </CardFooter>
    </Card>
  )
}

function PublishedStep() {
  const { state, actions } = useAppStore()
  return (
    <Card>
      <StepTitle description="신입 홈과 새 AI 사수 답변에 공개본이 반영됐어요.">4. 공개 완료</StepTitle>
      <CardContent className="space-y-5">
        <div className="flex gap-2.5 rounded-xl bg-success-soft p-4 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          <p>
            <span className="font-semibold">{state.config.company}</span> · {state.config.job} 직무 온보딩을 공개했어요. 초대 링크를 신입에게 보내 주세요.
          </p>
        </div>
        <InvitePanel config={state.config} />
        <Separator />
        <WelcomeMailPanel config={state.config} idPrefix="published" />
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-2 border-t">
        <Button variant="outline" onClick={actions.restartSetup}>
          <RotateCcw aria-hidden />새 초안 만들기
        </Button>
        <Button
          onClick={() => {
            actions.setRole('employee')
            actions.setEmployeeTab('home')
          }}
        >
          <UserRound aria-hidden />
          신입 뷰에서 확인
        </Button>
      </CardFooter>
    </Card>
  )
}

export function SetupView() {
  const { state, actions } = useAppStore()
  const { step, review } = state.setup
  const published = state.config.approved

  return (
    <>
      <PageHeader title="우리 회사 온보딩 10분 세팅" description="사내 메모를 붙여넣으면 카테고리별 초안을 만들고, 검토 후 신입에게 공개해요." />
      {published && step !== 4 && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl bg-background p-4 sm:flex-row sm:items-center sm:px-6">
          <Badge variant="success" className="self-start sm:self-auto">
            <CheckCircle2 aria-hidden />
            공개 중
          </Badge>
          <p className="flex-1 text-sm text-muted-foreground">
            신입은 <span className="font-semibold text-foreground">{state.config.company} · {state.config.job}</span> 공개본을 보고 있어요. 초안을 고치는 동안에도 공개본은 바뀌지 않아요.
          </p>
          <InviteDialog
            config={state.config}
            trigger={
              <Button variant="outline" size="sm" onClick={() => actions.ensureWorkspace()}>
                <Link2 aria-hidden />
                초대 링크 확인
              </Button>
            }
          />
        </div>
      )}
      <Stepper current={step} />
      {step === 1 && <MemoStep />}
      {step === 2 && review && <EditStep review={review} />}
      {step === 3 && review && <PreviewStep review={review} />}
      {step === 4 && <PublishedStep />}
    </>
  )
}
