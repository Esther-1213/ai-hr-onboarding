import { useEffect, type ReactNode } from 'react'
import {
  Bot,
  Briefcase,
  Building2,
  ClipboardList,
  Activity,
  Home,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import type { EmployeeTab, FounderTab, Role } from '@/domain/types'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/AppStore'

type NavItem<T> = { key: T; label: string; icon: LucideIcon }

export const EMPLOYEE_NAV: NavItem<EmployeeTab>[] = [
  { key: 'home', label: '홈', icon: Home },
  { key: 'chat', label: 'AI 사수', icon: Bot },
  { key: 'curriculum', label: '4주 온보딩', icon: ClipboardList },
  { key: 'checkin', label: '주간 체크인', icon: Activity },
]

export const FOUNDER_NAV: NavItem<FounderTab>[] = [
  { key: 'overview', label: '신입 현황', icon: LayoutDashboard },
  { key: 'setup', label: '온보딩 세팅', icon: Settings2 },
  { key: 'security', label: '활동 기록', icon: ShieldCheck },
]

function RoleSwitch() {
  const { state, actions } = useAppStore()
  const items: { value: Role; label: string; short: string; icon: LucideIcon }[] = [
    { value: 'employee', label: '신입사원 뷰', short: '신입', icon: UserRound },
    { value: 'founder', label: '대표 뷰', short: '대표', icon: Briefcase },
  ]
  return (
    <div role="group" aria-label="데모 사용자 화면 전환" className="flex rounded-full bg-background p-1 ring-1 ring-border">
      {items.map(({ value, label, short, icon: Icon }) => {
        const active = state.role === value
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => {
              actions.setRole(value)
              window.scrollTo(0, 0)
            }}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
              active ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon className="size-4 max-sm:hidden" aria-hidden />
            <span className="sm:hidden">{short}</span>
            <span className="max-sm:hidden">{label}</span>
          </button>
        )
      })}
    </div>
  )
}

function useNav() {
  const { state, actions } = useAppStore()
  const employee = state.role === 'employee'
  const items = (employee ? EMPLOYEE_NAV : FOUNDER_NAV) as NavItem<string>[]
  const current = employee ? state.employeeTab : state.founderTab
  const go = (key: string) => {
    if (employee) actions.setEmployeeTab(key as EmployeeTab)
    else actions.setFounderTab(key as FounderTab)
    window.scrollTo(0, 0)
  }
  return { items, current, go }
}

/** 브랜드 마크: 코발트 블록(회사) 위에 오렌지 점(신입 한 사람). */
function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
        <rect width="28" height="28" rx="7" fill="var(--primary)" />
        <circle cx="19.5" cy="8.5" r="4.5" fill="var(--signal)" />
        <rect x="6" y="15" width="11" height="7" rx="2" fill="#fff" />
      </svg>
      <span className="text-[17px] font-extrabold tracking-[-0.05em]">AI 인사팀</span>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useAppStore()
  const { items, current, go } = useNav()
  const employee = state.role === 'employee'
  const pageLabel = items.find((item) => item.key === current)?.label
  const profile = employee
    ? { name: '김신입', detail: `${state.config.job} · 신입사원` }
    : { name: '박대표', detail: '워크스페이스 관리자' }

  // 요청된 요소로 포커스 이동(탭 전환 후 제목, 과제 질문 후 입력창 등)
  useEffect(() => {
    if (!state.focusTarget) return
    const element = document.getElementById(state.focusTarget.id)
    element?.focus({ preventScroll: state.focusTarget.id === 'page-title' })
    if (state.focusTarget.id !== 'page-title') element?.scrollIntoView({ block: 'nearest' })
  }, [state.focusTarget])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <a
        href="#main"
        onClick={(event) => {
          // 해시를 바꾸지 않고 본문으로 포커스만 옮긴다
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        본문으로 건너뛰기
      </a>

      {/* 데스크톱 고정 사이드바 */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-background lg:flex">
        <div className="flex h-16 items-center px-5">
          <Brand />
        </div>
        <div className="mx-3 mt-2 mb-5 flex items-center gap-2.5 rounded-xl bg-surface px-3 py-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-background text-muted-foreground">
            <Building2 className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{state.config.company}</p>
            <p className="text-xs text-muted-foreground">{employee ? '신입 온보딩' : '대표 워크스페이스'}</p>
          </div>
        </div>
        <nav aria-label="주 메뉴" className="grid gap-1 px-3">
          {items.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-current={current === key ? 'page' : undefined}
              onClick={() => go(key)}
              className={cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 text-left text-[15px] font-bold tracking-[-0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                current === key ? 'bg-surface text-foreground [&_svg]:text-primary' : 'text-muted-foreground hover:bg-surface hover:text-foreground',
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 px-5 py-5">
          <span className="grid size-9 place-items-center rounded-full bg-foreground text-sm font-bold text-background" aria-hidden>
            {profile.name[0]}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{profile.name}</p>
            <p className="truncate text-xs text-muted-foreground">{profile.detail}</p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 bg-background px-4 max-lg:border-b lg:h-16 lg:bg-surface/90 lg:px-10 lg:backdrop-blur">
          <div className="lg:hidden">
            <Brand />
          </div>
          <p className="hidden min-w-0 items-center gap-1.5 truncate text-sm font-medium text-muted-foreground lg:flex">
            {state.config.company}
            <span aria-hidden>/</span>
            <span className="font-bold text-foreground">{pageLabel}</span>
          </p>
          <div className="flex items-center gap-2.5">
            <Badge variant="secondary" className="max-md:hidden">
              데모 모드
            </Badge>
            <RoleSwitch />
          </div>
        </header>

        {/* 모바일 간결 메뉴 */}
        <nav aria-label="주 메뉴" className="sticky top-14 z-20 border-b bg-background lg:hidden">
          <div className="flex gap-1 overflow-x-auto px-3 py-2">
            {items.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-current={current === key ? 'page' : undefined}
                onClick={() => go(key)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                  current === key ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-surface',
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </nav>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 outline-none sm:px-6 lg:px-10 lg:pt-6">
          {children}
        </main>
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {state.announcement}
      </div>
    </div>
  )
}
