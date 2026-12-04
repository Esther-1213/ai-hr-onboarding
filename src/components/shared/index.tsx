import { useCallback, useState, type ReactNode } from 'react'
import {
  AlertOctagon,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Package,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { topicOf, validLink, type SupportStatus } from '@/domain/logic'
import type { Policy, TopicId } from '@/domain/types'
import { cn } from '@/lib/utils'

export const TOPIC_ICONS: Record<TopicId, LucideIcon> = {
  leave: CalendarDays,
  meal: Utensils,
  equipment: Package,
  meeting: Users,
  other: Info,
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 id="page-title" tabIndex={-1} className="text-[28px] leading-tight font-extrabold tracking-[-0.045em] outline-none sm:text-[34px]">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-[60ch] text-[15px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

const STATUS: Record<SupportStatus, { label: string; variant: 'secondary' | 'danger' | 'warning' | 'success'; icon: LucideIcon }> = {
  waiting: { label: '체크인 대기', variant: 'secondary', icon: Clock },
  danger: { label: '위험', variant: 'danger', icon: AlertOctagon },
  caution: { label: '주의', variant: 'warning', icon: AlertTriangle },
  stable: { label: '안정', variant: 'success', icon: CheckCircle2 },
}

export function StatusBadge({ status }: { status: SupportStatus }) {
  const { label, variant, icon: Icon } = STATUS[status]
  return (
    <Badge variant={variant}>
      <Icon aria-hidden />
      {label}
    </Badge>
  )
}

export function FollowupBadge({ done }: { done: boolean }) {
  return done ? (
    <Badge variant="success">
      <CheckCircle2 aria-hidden />
      완료됨
    </Badge>
  ) : (
    <Badge variant="warning">
      <Clock aria-hidden />
      진행 중
    </Badge>
  )
}

/** 대표가 등록·승인한 URL이 있을 때만 신청 버튼을 보여준다. */
export function PolicyCta({ policy, size = 'sm', variant = 'default' }: { policy: Policy; size?: 'sm' | 'default'; variant?: 'default' | 'outline' }) {
  const url = validLink(policy.url)
  if (!url) return null
  return (
    <Button asChild size={size} variant={variant}>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {topicOf(policy.id).cta}
        <ExternalLink aria-hidden />
        <span className="sr-only">(새 탭에서 열림)</span>
      </a>
    </Button>
  )
}

export function ProgressSummary({ complete, all, percent, className }: { complete: number; all: number; percent: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-end justify-between gap-2">
        <span className="numeral text-[28px]">{percent}%</span>
        <span className="text-[13px] text-muted-foreground">
          {all}개 중 {complete}개 완료
        </span>
      </div>
      <Progress value={percent} aria-label="전체 온보딩 진행률" aria-valuetext={`${percent}% 완료`} />
    </div>
  )
}

export function EmptyState({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-surface px-4 py-9 text-center text-sm text-muted-foreground">
      <Icon className="size-5 text-[#9aa0aa]" aria-hidden />
      {children}
    </div>
  )
}

/** 클립보드 복사. 권한이 없으면 내용을 선택해 직접 복사할 수 있게 둔다. */
export function useCopy() {
  const [status, setStatus] = useState('')
  const copy = useCallback(async (text: string, field: HTMLInputElement | HTMLTextAreaElement | null, success: string) => {
    let copied = false
    try {
      if (!navigator.clipboard) throw new Error('Clipboard API unavailable')
      await navigator.clipboard.writeText(text)
      copied = true
    } catch {
      field?.select()
      try {
        copied = document.execCommand('copy')
      } catch {
        /* 선택 상태로 남겨 직접 복사하게 한다 */
      }
    }
    setStatus(copied ? success : '복사하지 못했어요. 선택된 내용을 직접 복사해 주세요.')
  }, [])
  return { status, copy, setStatus }
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[13px] font-bold text-muted-foreground', className)}>{children}</p>
}
