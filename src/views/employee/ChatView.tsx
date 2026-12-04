import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, Building2, Scale, SendHorizontal, ThumbsDown, ThumbsUp } from 'lucide-react'

import { PageHeader, PolicyCta, SectionLabel } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SCENARIOS } from '@/domain/data'
import type { AiMessage } from '@/domain/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/AppStore'
import { FeedbackSideCard, ProgressSideCard } from './SideCards'

function BotAvatar() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground" aria-hidden>
      <Bot className="size-4" />
    </span>
  )
}

function AiAnswer({ message, index }: { message: AiMessage; index: number }) {
  const { state, actions } = useAppStore()
  const policy = message.topic ? state.config.policies.find((item) => item.id === message.topic) : null
  return (
    <div className="flex items-start gap-2.5" data-testid="ai-answer">
      <BotAvatar />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-[13px] font-semibold">AI 사수</p>
        <div className="space-y-3 rounded-2xl rounded-tl-md bg-background p-4 text-sm">
          {/* 1. 핵심 안내 */}
          <p className="leading-relaxed font-medium whitespace-pre-line">{message.lead}</p>
          {message.companyLines.length > 0 && (
            <div className="rounded-xl bg-info-soft px-3.5 py-3">
              <SectionLabel className="mb-1 text-accent-foreground">우리 회사 안내</SectionLabel>
              <ul className="space-y-1 leading-relaxed">
                {message.companyLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          {message.emptyNote && <p className="rounded-md bg-warning-soft px-3 py-2 text-warning">{message.emptyNote}</p>}
          {message.detail && <p className="leading-relaxed text-muted-foreground">{message.detail}</p>}

          {/* 2. 근거 */}
          <div className="space-y-1.5 border-t pt-3">
            <SectionLabel>근거</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {message.legalUrl ? (
                <Badge asChild variant="outline" className="hover:bg-secondary">
                  <a href={message.legalUrl} target="_blank" rel="noopener noreferrer">
                    <Scale aria-hidden />
                    법령 · {message.legal}
                    <span className="sr-only">(국가법령정보센터, 새 탭)</span>
                  </a>
                </Badge>
              ) : (
                <Badge variant="outline">
                  <Scale aria-hidden />
                  법령 · {message.legal}
                </Badge>
              )}
              <Badge variant="outline">
                <Building2 aria-hidden />
                사내 · {message.policyLabel}
              </Badge>
            </div>
          </div>

          {/* 3. 실제 신청 버튼 (승인된 URL이 있을 때만) */}
          {policy?.url && (
            <div className="border-t pt-3">
              <PolicyCta policy={policy} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="이 답변 평가">
          <span className="text-xs text-muted-foreground">도움이 됐나요?</span>
          {(
            [
              ['yes', '도움됐어요', ThumbsUp],
              ['no', '아쉬워요', ThumbsDown],
            ] as const
          ).map(([key, label, Icon]) => (
            <Button
              key={key}
              variant="ghost"
              size="sm"
              aria-pressed={message.vote === key}
              onClick={() => actions.vote(index, key)}
              className={cn('h-7 px-2 text-xs text-muted-foreground', message.vote === key && 'bg-accent text-accent-foreground')}
            >
              <Icon className="size-3.5" aria-hidden />
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ChatView() {
  const { state, actions } = useAppStore()
  const [question, setQuestion] = useState('')
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [state.messages.length])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!question.trim()) return
    actions.send(question)
    setQuestion('')
  }

  return (
    <>
      <PageHeader title="AI 사수" description="업무부터 사내 규칙까지, 처음엔 물어보기 애매한 질문도 편하게 남겨주세요." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <Card className="gap-0 py-0">
          <div className="flex items-center gap-3 border-b px-5 py-4">
            <BotAvatar />
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold">AI 사수</h2>
              <p className="text-xs text-muted-foreground">{state.config.company} 온보딩 도우미</p>
            </div>
            <Badge variant="success" className="ml-auto">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              질문 가능
            </Badge>
          </div>
          <div className="border-b px-5 py-3.5">
            <SectionLabel className="mb-2">빠른 질문</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {SCENARIOS.map((scene) => (
                <Button key={scene.chip} variant="secondary" size="sm" className="rounded-full" onClick={() => actions.send(scene.chip.slice(1) + ' 알려주세요.')}>
                  {scene.chip}
                </Button>
              ))}
            </div>
          </div>
          <div
            ref={logRef}
            role="log"
            aria-label="AI 사수와의 대화"
            tabIndex={0}
            className="h-[min(56dvh,520px)] space-y-5 overflow-y-auto overscroll-contain bg-surface px-4 py-5 focus-visible:outline-offset-[-2px]"
          >
            <div className="flex items-start gap-2.5">
              <BotAvatar />
              <div className="min-w-0 space-y-2">
                <p className="text-[13px] font-semibold">AI 사수</p>
                <div className="rounded-2xl rounded-tl-md bg-background p-4 text-sm leading-relaxed">
                  반가워요, 김신입님! 저는 첫 4주를 함께할 AI 사수예요.
                  <br />
                  휴가 신청, 식대 정산, 팀의 회의 방식처럼 처음엔 물어보기 애매한 질문도 편하게 남겨주세요.
                </div>
              </div>
            </div>
            {state.messages.map((message, index) =>
              message.type === 'user' ? (
                <div key={index} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">{message.text}</p>
                </div>
              ) : (
                <AiAnswer key={index} message={message} index={index} />
              ),
            )}
          </div>
          <form onSubmit={submit} className="space-y-1.5 border-t px-5 py-4">
            <label htmlFor="chat-input" className="sr-only">
              AI 사수에게 질문
            </label>
            <div className="flex gap-2">
              <Input
                id="chat-input"
                autoComplete="off"
                maxLength={400}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="궁금한 내용을 입력해 주세요"
              />
              <Button type="submit" size="icon" aria-label="질문 보내기" disabled={!question.trim()}>
                <SendHorizontal aria-hidden />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">데모 답변은 공개된 사내 내규와 미리 준비된 시나리오를 사용해요.</p>
          </form>
        </Card>
        <div className="grid gap-4">
          <ProgressSideCard />
          <FeedbackSideCard />
        </div>
      </div>
    </>
  )
}
