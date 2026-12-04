# AI 인사팀 · 온보딩 프로토타입 v2 (React)

인사 전담자가 없는 초기 스타트업의 대표와 첫 4주 신입을 위한 온보딩 도구입니다.
기존 단일 `index.html`의 데모 동작을 유지하고 React 컴포넌트로 다시 구성했습니다.

## 실행

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/ (상대 경로 빌드라 정적 호스팅 가능)
npm test             # 도메인·저장 로직 단위 테스트 (Vitest)

# 시연 1~6단계 E2E (Python Playwright + Chromium 필요)
npm run build && npx vite preview --port 4173 &
npm run test:e2e     # 결과 스크린샷: e2e/screenshots/
```

## 스택

- Vite + React 19 + TypeScript, Tailwind CSS v4
- shadcn/ui (new-york, Radix 기반): Button, Card, Dialog, Tabs, Input, Textarea, Label, Badge, Checkbox, Progress, Separator — `src/components/ui`
- 아이콘 lucide-react, 글꼴 Pretendard(한글) + Inter(영문·숫자), 로컬 번들
- 디자인 토큰: `src/index.css` (White/Slate 기본, Royal Blue `#2f55d4`는 주요 버튼·선택 상태, 8px 모서리, 상태 색은 항상 텍스트와 함께)
- Tremor는 사용하지 않았습니다. 지금은 의사결정에 필요한 시계열·분포 데이터가 없어 진행률 바와 상태 카드로 충분합니다.

## 구조

```
src/domain/      types · data(Mock) · logic(내규 분류, 커리큘럼, AI 답변 규칙, 지원 신호, 초대 링크, 공개)
src/store/       persistence(localStorage, 초대 링크 부트) · AppStore(Context, 탭 간 storage 동기화)
src/components/  ui(shadcn) · layout(AppShell: 고정 사이드바/모바일 메뉴, 역할 전환) · shared(배지, 모달, 복사)
src/views/       employee(Home, Chat, Curriculum, Checkin) · founder(Overview, Setup)
tests/           Vitest   e2e/  Playwright 시연 시나리오
```

## 보안 (데모)

- 접근 통제: `src/domain/security.ts`의 역할별 권한을 모든 store 행동 전에 검사, 권한 없으면 실행하지 않고 '권한 없음' 기록
- 활동 기록: 대표 뷰 › 활동 기록. 누가(사용자·역할·세션)·언제·무엇을·대상·결과, 필터·CSV 내보내기. 메모·질문 원문은 기록하지 않음
- 마스킹: 체크인 메모·초대 링크 기본 가림, 열람·복사 시 기록
- 서버 검증·암호화·1년 이상 보관은 실서비스 요구사항으로 `docs/ai-hr-product-brief.md`에 정리

## 데모 범위 (기획서 '현재 HTML의 범위'와 동일)

- 한 브라우저에서 역할 전환, 상태는 localStorage(`ai-hr-onboarding-v2`)에 저장. 같은 브라우저의 다른 탭은 storage 이벤트로 실시간 동기화.
- 초대 링크 해시에 공개본(회사·직무·툴·내규·URL)이 담김. 다른 브라우저에서 열면 초대 전용 저장소에 불러옴.
- AI 답변·내규 분류는 로컬 규칙, Slack·이메일은 모의 발송. 이신입·최신입은 비교용 예시 데이터.
- 실제 MVP 전환 시 교체 지점: `store/persistence.ts`(서버 API·토큰 초대), `domain/logic.ts`의 `answer`(LLM + 법령 출처).
