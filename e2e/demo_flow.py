"""고객 인터뷰 시연 1~6단계를 실제 Chromium에서 재현하는 E2E 검증.

실행: npm run build && npx vite preview --port 4173 &  →  python3 e2e/demo_flow.py
"""
import os
import re
import sys

from playwright.sync_api import Page, expect, sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:4173/")
SHOTS = os.path.join(os.path.dirname(__file__), "screenshots")
os.makedirs(SHOTS, exist_ok=True)
results: list[tuple[str, bool, str]] = []


def check(name: str, fn):
    try:
        fn()
        results.append((name, True, ""))
        print(f"PASS  {name}")
    except Exception as error:  # noqa: BLE001
        results.append((name, False, str(error).splitlines()[0]))
        print(f"FAIL  {name}: {error}")


def role(page: Page, label: str):
    page.get_by_role("group", name="데모 사용자 화면 전환").get_by_role("button", name=label).click()


def nav(page: Page, label: str):
    page.get_by_role("navigation", name="주 메뉴").locator("visible=true").get_by_role("button", name=label).click()


def shot(page: Page, name: str, full=True):
    page.screenshot(path=os.path.join(SHOTS, f"{name}.png"), full_page=full)


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE.rstrip("/"))
    page = ctx.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.goto(BASE)

    # ── 0. 첫 화면 ──
    def first_screen():
        expect(page.get_by_role("heading", level=1)).to_have_text("안녕하세요, 김신입님!")
        menu = page.locator("aside nav button")
        expect(menu).to_have_text(["홈", "AI 사수", "4주 온보딩", "주간 체크인"])
        expect(page.locator("aside nav button[aria-current=page]")).to_have_text("홈")
        shot(page, "01-employee-home-before")
    check("신입 뷰는 홈으로 열리고 메뉴 순서가 홈→AI 사수→4주 온보딩→주간 체크인", first_screen)

    def role_switch():
        role(page, "대표 뷰")
        expect(page.get_by_role("heading", level=1)).to_have_text("신입 온보딩 현황")
        role(page, "신입사원 뷰")
        expect(page.get_by_role("heading", level=1)).to_have_text("안녕하세요, 김신입님!")
    check("시연 공통: 상단 신입사원/대표 데모 전환 즉시 작동", role_switch)

    def keyboard_skip_link():
        fresh = ctx.new_page()
        fresh.goto(BASE)
        expect(fresh.get_by_role("heading", level=1)).to_be_visible()
        fresh.keyboard.press("Tab")
        expect(fresh.get_by_role("link", name="본문으로 건너뛰기")).to_be_focused()
        fresh.keyboard.press("Enter")
        expect(fresh.locator("#main")).to_be_focused()
        fresh.close()
    check("접근성: 첫 Tab에 '본문으로 건너뛰기' 링크 포커스", keyboard_skip_link)

    # ── 1. 대표: 초안 생성 → 13,000원 + 정산 URL → 확정 ──
    invite_url = {"value": ""}
    progress_expect = {"value": ""}

    def step1():
        role(page, "대표 뷰")
        nav(page, "온보딩 세팅")
        expect(page.get_by_label("기업명")).to_have_value("플로우랩")
        page.get_by_role("button", name="카테고리별 초안 만들기").click()
        expect(page.locator("#setup-step-title")).to_have_text("2. 카테고리별 내규·URL 편집")
        body = page.locator("#policy-body-meal")
        body.fill(body.input_value().replace("12,000원", "13,000원"))
        # 잘못된 URL 처리
        page.locator("#policy-url-meal").fill("pay-example")
        page.get_by_role("button", name="미리보기").click()
        expect(page.locator("#policy-url-error-meal")).to_contain_text("http:// 또는 https://")
        expect(page.locator("#policy-url-meal")).to_be_focused()
        page.locator("#policy-url-meal").fill("https://pay.example.com/meal")
        shot(page, "02-founder-setup-edit")
        page.get_by_role("button", name="미리보기").click()
        expect(page.locator("#setup-step-title")).to_have_text("3. 미리보기")
        expect(page.get_by_text("13,000원").first).to_be_visible()
        page.get_by_role("button", name="메일 초안 복사").click()
        expect(page.get_by_text("메일 초안을 복사했어요.")).to_be_visible()
        assert "[플로우랩] 입사를 환영합니다" in page.evaluate("navigator.clipboard.readText()")
        shot(page, "03-founder-setup-preview")
        page.get_by_role("button", name="확정하고 신입에게 공개").click()
        expect(page.locator("#setup-step-title")).to_have_text("4. 공개 완료")
        expect(page.locator("#invite-link")).to_have_value(re.compile(r"#invite=•+$"))
        page.get_by_role("button", name="초대 링크 복사").click()
        expect(page.get_by_text("초대 링크를 복사했어요.", exact=False)).to_be_visible()
        invite_url["value"] = page.evaluate("navigator.clipboard.readText()")
        assert "#invite=" in invite_url["value"]
        shot(page, "04-founder-setup-published")
    check("시연 1: 초안 생성 → 식대 13,000원·정산 URL 입력(잘못된 URL 차단) → 확정·공개", step1)

    # ── 2. 신입 홈과 AI 사수에 새 금액·링크 ──
    def step2():
        role(page, "신입사원 뷰")
        nav(page, "홈")
        card = page.locator("li", has=page.get_by_role("heading", name="식대·경비 정산"))
        expect(card).to_contain_text("13,000원")
        expect(card.get_by_role("link", name=re.compile("경비 정산 페이지 열기"))).to_have_attribute("href", "https://pay.example.com/meal")
        card.get_by_role("button", name="식대·경비 정산 안내 보기").click()
        dialog = page.get_by_role("dialog")
        expect(dialog).to_contain_text("13,000원")
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        nav(page, "AI 사수")
        page.get_by_role("button", name="#점심·야근 식대").click()
        answer = page.get_by_test_id("ai-answer").last
        expect(answer).to_contain_text("13,000원")
        expect(answer).to_contain_text("근거")
        expect(answer.get_by_role("link", name=re.compile("경비 정산 페이지 열기"))).to_have_attribute("href", "https://pay.example.com/meal")
        shot(page, "05-employee-chat-meal")
    check("시연 2: 신입 홈·안내 모달·AI 사수 답변에 13,000원과 정산 링크 표시", step2)

    # ── 3. 홈 과제 체크 → 4주 탭 반영, 과제 질문 자동 전송 ──
    def step3():
        nav(page, "홈")
        bar = page.get_by_role("progressbar", name="전체 온보딩 진행률")
        before = int(bar.get_attribute("aria-valuenow"))
        expected = round(100 * (round(before * 12 / 100) + 1) / 12)
        progress_expect["value"] = f"{expected}% 완료"
        first = page.locator("[data-today-task]").first
        task_id = first.get_attribute("id").replace("today-", "")
        task_name = page.locator(f"label[for=today-{task_id}]").inner_text()
        first.click()
        expect(page.locator(f"#today-{task_id}")).to_have_count(0)
        nav(page, "4주 온보딩")
        expect(page.locator(f"#task-{task_id}")).to_have_attribute("data-state", "checked")
        expect(page.get_by_role("progressbar", name="전체 온보딩 진행률")).to_have_attribute("aria-valuetext", progress_expect["value"])
        print(f"      progress {before}% -> {progress_expect['value']}")
        page.locator("[data-week='1'] h2 button").click()
        page.get_by_role("button", name="팀 데일리 또는 주간 회의에 참여하기 단계 AI에게 질문하기").click()
        expect(page.get_by_role("heading", level=1)).to_have_text("AI 사수")
        expect(page.get_by_role("log")).to_contain_text("“팀 데일리 또는 주간 회의에 참여하기” 단계는 어떻게 하면 되나요?")
        expect(page.locator("#chat-input")).to_be_focused()
        print("      checked task:", task_name)
    check("시연 3: 홈에서 과제 체크 → 4주 탭·진행률 반영, 과제 질문 버튼이 AI 사수로 자동 전송", step3)

    # ── 4. 체크인 ──
    def step4():
        nav(page, "주간 체크인")
        page.get_by_role("button", name="체크인 제출하기").click()
        expect(page.get_by_role("alert")).to_contain_text("업무 명확성 점수를 선택해 주세요.")
        expect(page.get_by_role("alert")).to_contain_text("공유 범위 확인에 체크해 주세요.")
        shot(page, "06-employee-checkin-errors")
        page.get_by_label("업무 명확성 1점").check(force=True)
        for title in ["질문 심리적 안정감", "업무량 적정성", "조직 적응도"]:
            page.get_by_label(f"{title} 4점").check(force=True)
        page.get_by_label(re.compile("가장 헷갈리거나")).fill("리뷰를 누구에게 먼저 요청할지 헷갈렸어요.")
        page.get_by_role("button", name="체크인 제출하기").click()
        expect(page.get_by_role("alert")).to_contain_text("공유 범위 확인")
        page.get_by_role("checkbox", name="공유 범위를 확인했어요.").click()
        page.get_by_role("button", name="체크인 제출하기").click()
        expect(page.locator("#growth")).to_contain_text("우선순위")
        expect(page.locator("#growth")).to_be_focused()
        shot(page, "07-employee-checkin-tip")
    check("시연 4: 필수 항목 검증 → 업무 명확성 1점·나머지 4점 제출 → 성장 팁", step4)

    # ── 5. 대표: 지원 신호, 1:1, 후속 조치 ──
    def step5():
        role(page, "대표 뷰")
        nav(page, "신입 현황")
        expect(page.get_by_role("alert")).to_contain_text("업무 명확성 응답이 1점")
        kim = page.get_by_test_id("employee-kim")
        expect(kim).to_contain_text("업무 명확성 1/5")
        expect(kim).to_contain_text("주의")
        expect(page.locator("main")).not_to_contain_text("리뷰를 누구에게 먼저 요청할지")  # 메모는 1:1 화면에서만
        # 상태 필터
        page.get_by_role("tab", name=re.compile("안정")).click()
        expect(page.get_by_test_id("employee-kim")).to_have_count(0)
        expect(page.get_by_test_id("employee-choi")).to_be_visible()
        page.get_by_role("tab", name=re.compile("지원 필요")).click()
        shot(page, "08-founder-overview-signal")
        page.get_by_test_id("employee-kim").click()
        expect(page.locator("#coach-title")).to_be_focused()
        panel = page.locator("#coach-panel")
        expect(panel).to_contain_text("이번 주에 무엇을 먼저 끝내야 할지")
        # 민감정보: 메모는 기본 가림 → '메모 보기'로 열람(기록됨)
        expect(panel).not_to_contain_text("리뷰를 누구에게 먼저 요청할지")
        expect(panel).to_contain_text(re.compile(r"\(\d+자\)"))
        panel.get_by_role("button", name="메모 보기").click()
        expect(page.get_by_test_id("note-text")).to_have_text("리뷰를 누구에게 먼저 요청할지 헷갈렸어요.")
        page.get_by_role("button", name="후속 조치 저장하기").click()
        expect(page.get_by_text("신입과 공유할 조치를 입력해 주세요.")).to_be_visible()
        page.get_by_label("후속 조치 내용").fill("첫 과제 완료 기준을 함께 정하기")
        page.get_by_label("확인 날짜").fill("2026-12-11")
        page.get_by_role("button", name="후속 조치 저장하기").click()
        expect(page.get_by_test_id("founder-followup")).to_contain_text("진행 중")
        shot(page, "09-founder-coach-followup")
    check("시연 5: 대표 화면 지원 신호(업무 명확성 1/5)·필터·1:1 질문·메모·후속 조치 저장", step5)

    # ── 6. 신입 홈 진행 중 → 완료됨, 새로고침 복원, 다른 탭 동기화 ──
    def step6():
        role(page, "신입사원 뷰")
        nav(page, "홈")
        follow = page.get_by_test_id("employee-followup")
        expect(follow).to_contain_text("첫 과제 완료 기준을 함께 정하기")
        expect(follow).to_contain_text("12월 11일")
        expect(page.locator("#followup-title").locator("xpath=ancestor::*[@data-slot='card']")).to_contain_text("진행 중")
        # 다른 탭(같은 브라우저)에서 신입 홈을 열어 둔다
        other = ctx.new_page()
        other.goto(BASE)
        expect(other.get_by_test_id("employee-followup")).to_contain_text("첫 과제")
        role(page, "대표 뷰")
        page.get_by_test_id("employee-kim").click()
        page.get_by_role("button", name="완료 처리").click()
        expect(page.get_by_test_id("founder-followup")).to_contain_text("완료됨")
        card = other.locator("#followup-title").locator("xpath=ancestor::*[@data-slot='card']")
        expect(card).to_contain_text("완료됨")  # storage 이벤트로 새로고침 없이 반영
        other.close()
        page.reload()
        card = page.locator("#followup-title").locator("xpath=ancestor::*[@data-slot='card']")
        expect(card).to_contain_text("완료됨")
        expect(page.get_by_role("progressbar", name="전체 온보딩 진행률")).to_have_attribute("aria-valuetext", progress_expect["value"])
        shot(page, "10-employee-home-after")
    check("시연 6: 완료 처리 → 신입 홈 '진행 중'→'완료됨'(다른 탭 실시간), 새로고침 후 복원", step6)

    # ── 보안: 활동 기록 ──
    def audit_log():
        role(page, "대표 뷰")
        nav(page, "활동 기록")
        table = page.get_by_test_id("audit-table")
        for text in ["민감정보 열람", "김신입 체크인 메모", "후속 조치 완료 처리", "주간 체크인 제출", "내규 확정·공개", "초대 링크 복사", "AI 사수 질문", "과제 완료"]:
            expect(table).to_contain_text(text)
        expect(table).to_contain_text("김신입")
        expect(table).to_contain_text("박대표")
        expect(table).not_to_contain_text("리뷰를 누구에게")  # 메모 원문은 기록하지 않음
        expect(table).not_to_contain_text("식대 알려주세요")  # 질문 원문도 기록하지 않음
        page.get_by_role("tab", name="공유").click()
        expect(table.locator("tbody tr").first).to_contain_text("공유")
        page.get_by_role("tab", name="전체").click()
        with page.expect_download() as info:
            page.get_by_role("button", name="CSV 내보내기").click()
        assert info.value.suggested_filename.endswith(".csv")
        shot(page, "14-founder-audit-log", full=False)
        # 권한 매트릭스: 신입은 메모 열람 차단
        row = page.get_by_role("row", name=re.compile("체크인 선택 메모 열람"))
        expect(row.get_by_label("차단")).to_have_count(1)
        expect(row.get_by_label("허용")).to_have_count(1)
    check("보안: 활동 기록(누가·무엇을·대상), 원문 미기록, 필터, CSV, 권한표", audit_log)

    # ── 초대 링크 ──
    def invite_same_browser():
        tab = ctx.new_page()
        tab.goto(invite_url["value"])
        card = tab.locator("li", has=tab.get_by_role("heading", name="식대·경비 정산"))
        expect(card).to_contain_text("13,000원")
        expect(card.get_by_role("link", name=re.compile("경비 정산"))).to_have_attribute("href", "https://pay.example.com/meal")
        tab.close()
    check("초대 링크: 같은 브라우저 새 탭에서 공개 내규·신청 URL 로드", invite_same_browser)

    def invite_other_browser():
        other = browser.new_context(viewport={"width": 1280, "height": 800})
        tab = other.new_page()
        tab.goto(invite_url["value"])
        card = tab.locator("li", has=tab.get_by_role("heading", name="식대·경비 정산"))
        expect(card).to_contain_text("13,000원")
        expect(card.get_by_role("link", name=re.compile("경비 정산"))).to_have_attribute("href", "https://pay.example.com/meal")
        expect(tab.get_by_role("progressbar", name="전체 온보딩 진행률")).to_have_attribute("aria-valuetext", "0% 완료")
        tab.reload()
        expect(tab.locator("li", has=tab.get_by_role("heading", name="식대·경비 정산"))).to_contain_text("13,000원")
        other.close()
    check("초대 링크: 저장소가 빈 별도 브라우저에서도 공개본 로드·새로고침 유지", invite_other_browser)

    def invite_dialog_a11y():
        role(page, "대표 뷰")
        nav(page, "온보딩 세팅")
        trigger = page.get_by_role("button", name="초대 링크 확인")
        trigger.click()
        dialog = page.get_by_role("dialog", name="신입 초대")
        expect(dialog).to_be_visible()
        for _ in range(8):
            page.keyboard.press("Tab")
            assert page.evaluate("document.activeElement.closest('[role=dialog]') !== null"), "포커스가 모달 밖으로 나감"
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        expect(trigger).to_be_focused()
    check("접근성: 초대 모달 포커스 트랩·Esc 닫기·트리거로 포커스 복귀", invite_dialog_a11y)

    # ── 모바일 ──
    def mobile():
        m = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = m.new_page()
        mp.goto(BASE)
        mp.evaluate("localStorage.clear()")
        mp.reload()
        expect(mp.locator("aside")).to_be_hidden()
        titles = mp.locator("main [data-slot=card] [data-slot=card-title]")
        order = [t for _, t in sorted((titles.nth(i).bounding_box()["y"], titles.nth(i).inner_text()) for i in range(titles.count()))]
        assert order[:3] == ["오늘 할 일", "AI 사수에게 묻기", "사내 안내 & 신청 링크"], order
        overflow = mp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        assert overflow <= 0, f"가로 넘침 {overflow}px"
        shot(mp, "11-mobile-employee-home")
        mp.get_by_role("button", name="대표").click()
        expect(mp.get_by_role("heading", level=1)).to_have_text("신입 온보딩 현황")
        assert mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0
        shot(mp, "12-mobile-founder-overview")
        mp.get_by_role("navigation", name="주 메뉴").locator("visible=true").get_by_role("button", name="온보딩 세팅").click()
        assert mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0
        shot(mp, "13-mobile-founder-setup")
        m.close()
    check("모바일(390px): 사이드바 숨김·한 열·오늘 할 일→질문→신청 순서·가로 넘침 없음", mobile)

    def no_errors():
        assert not errors, errors[:3]
    check("콘솔·런타임 오류 없음", no_errors)
    browser.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
