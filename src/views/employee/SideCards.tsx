import { ProgressSummary } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { progressOf } from '@/domain/logic'
import { useAppStore } from '@/store/AppStore'

export function ProgressSideCard({ showLink = true }: { showLink?: boolean }) {
  const { state, actions } = useAppStore()
  return (
    <Card>
      <CardHeader>
        <CardTitle>온보딩 진행률
        </CardTitle>
        <CardDescription>홈과 4주 체크리스트가 같은 진행률을 써요.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ProgressSummary {...progressOf(state.config, state.done)} />
        {showLink && (
          <Button variant="link" size="sm" onClick={() => actions.setEmployeeTab('curriculum')}>
            4주 체크리스트 보기
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export function CheckinSideCard() {
  const { state, actions } = useAppStore()
  return (
    <Card>
      <CardHeader>
        <CardTitle>이번 주 체크인
        </CardTitle>
        <CardDescription>{state.checkin ? '이번 주 응답을 보냈어요.' : '적응도를 돌아보고 성장 팁을 받아보세요.'}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" size="sm" onClick={() => actions.setEmployeeTab('checkin')}>
          {state.checkin ? '성장 팁 다시 보기' : '체크인 작성하기'}
        </Button>
      </CardContent>
    </Card>
  )
}

export function FeedbackSideCard() {
  const { state } = useAppStore()
  const votes = state.messages.filter((message) => message.type === 'ai' && message.vote)
  const likes = votes.filter((message) => message.type === 'ai' && message.vote === 'yes').length
  const total = votes.length
  return (
    <Card aria-labelledby="feedback-title">
      <CardHeader>
        <CardTitle id="feedback-title">AI 답변 만족도
        </CardTitle>
        <CardDescription>사용자 평가예요. 답변 정확도 검증과는 따로 기록해요.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="numeral text-[36px]">{total ? Math.round((100 * likes) / total) + '%' : '—'}</p>
        <p className="text-[13px] text-muted-foreground">
          평가 {total}건 · 도움됐어요 {likes} · 아쉬워요 {total - likes}
        </p>
      </CardContent>
    </Card>
  )
}
