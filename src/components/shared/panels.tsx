import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Copy, Eye, EyeOff, Link2, Mail } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { inviteLink, topicOf, welcomeMail } from '@/domain/logic'
import { maskInvite } from '@/domain/security'
import type { Config, TopicId } from '@/domain/types'
import { useAppStore } from '@/store/AppStore'
import { PolicyCta, useCopy } from './index'

export function WelcomeMailPanel({ config, idPrefix }: { config: Config; idPrefix: string }) {
  const { actions } = useAppStore()
  const mail = useMemo(() => welcomeMail(config), [config])
  const ref = useRef<HTMLTextAreaElement>(null)
  const { status, copy } = useCopy()
  const id = `${idPrefix}-welcome-mail`
  return (
    <section aria-labelledby={`${id}-title`} className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`${id}-title`} className="flex items-center gap-2 text-sm font-semibold">
          <Mail className="size-4 text-muted-foreground" aria-hidden />
          입사 첫날 환영 메일 초안
        </h3>
        <Button size="sm" variant="outline" onClick={() => {
            copy(mail, ref.current, '메일 초안을 복사했어요.')
            actions.recordShare('환영 메일 초안 복사', `${config.company} 환영 메일`)
          }}>
          <Copy aria-hidden />
          메일 초안 복사
        </Button>
      </div>
      <Label htmlFor={id} className="sr-only">
        환영 메일 초안
      </Label>
      <Textarea id={id} ref={ref} readOnly value={mail} rows={9} className="field-sizing-fixed max-h-72 font-sans text-[13px]" />
      <p className="text-xs text-muted-foreground" role="status">
        {status || '발송 전에 [ ] 표시된 날짜, 장소, 담당자를 채워 주세요.'}
      </p>
    </section>
  )
}

export function InvitePanel({ config }: { config: Config }) {
  const { actions } = useAppStore()
  const ref = useRef<HTMLInputElement>(null)
  const { status, copy } = useCopy()
  const [shown, setShown] = useState(false)
  const link = inviteLink(config, location.href)
  return (
    <div className="space-y-2">
      <Label htmlFor="invite-link" className="flex items-center gap-2">
        <Link2 className="size-4 text-muted-foreground" aria-hidden />
        신입 초대 링크
      </Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="invite-link"
          ref={ref}
          readOnly
          value={shown ? link : maskInvite(link)}
          aria-describedby="invite-mask-note"
          className="text-[13px]"
          onFocus={(e) => e.currentTarget.select()}
        />
        <Button variant="outline" onClick={() => setShown(!shown)} aria-pressed={shown}>
          {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          {shown ? '가리기' : '링크 보기'}
        </Button>
        <Button
          onClick={() => {
            copy(link, shown ? ref.current : null, '초대 링크를 복사했어요. 새 탭이나 다른 브라우저에서 열어 보세요.')
            actions.recordShare('초대 링크 복사', `${config.company} 신입 초대`)
          }}
        >
          <Copy aria-hidden />
          초대 링크 복사
        </Button>
      </div>
      <p id="invite-mask-note" className="text-xs text-muted-foreground" role="status">
        {status || '링크를 가진 사람은 공개된 내규와 신청 URL을 볼 수 있어서 화면에서는 가려 두었어요. 복사한 기록은 활동 기록에 남아요.'}
      </p>
    </div>
  )
}

/** trigger를 DialogTrigger로 연결해 닫을 때 포커스가 버튼으로 돌아오게 한다. */
export function InviteDialog({ trigger, config }: { trigger: ReactNode; config: Config }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>신입 초대</DialogTitle>
          <DialogDescription>
            {config.company} · {config.job} 직무의 공개본을 초대 링크로 공유해요. (데모: 링크에 공개 내용이 담겨요)
          </DialogDescription>
        </DialogHeader>
        <InvitePanel config={config} />
        <Separator />
        <WelcomeMailPanel config={config} idPrefix="invite" />
      </DialogContent>
    </Dialog>
  )
}

export function PolicyDialog({ topic, config, onClose }: { topic: TopicId | null; config: Config; onClose: () => void }) {
  const policy = topic ? config.policies.find((item) => item.id === topic) : null
  return (
    <Dialog open={Boolean(policy)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {policy && (
          <>
            <DialogHeader>
              <DialogTitle>{topicOf(policy.id).label}</DialogTitle>
              <DialogDescription>{config.company} 사내 안내 · 대표 승인 공개본</DialogDescription>
            </DialogHeader>
            <div className="rounded-xl bg-surface p-4 text-sm leading-relaxed whitespace-pre-line">
              {policy.body || '등록된 세부 안내가 없어요.'}
            </div>
            <div className="flex flex-wrap gap-2">
              <PolicyCta policy={policy} size="default" />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
