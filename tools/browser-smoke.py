"""Hermetic browser smoke: uv run --with playwright==1.65.2 python tools/browser-smoke.py [--chrome]."""
import argparse
import importlib.util
import json
import os
import re
import sys
import threading
import time
import traceback
from contextlib import contextmanager
from functools import partial
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ANDROID = ROOT / "android-demo/app/src/main/assets/www"
CURRENT_PAGE = None
sys.dont_write_bytecode = True


def failure_dir():
    return Path(os.environ.get("RUNNER_TEMP", os.environ.get("TEMP", "/tmp"))) / "browser-smoke-failure"


@contextmanager
def checked_context(browser, **kwargs):
    context = browser.new_context(**kwargs)
    errors = []
    context.on("page", lambda page: page.on("pageerror", lambda error: errors.append(str(error))))
    try:
        yield context
        assert not errors, errors
    except Exception:
        try:
            out = failure_dir()
            out.mkdir(parents=True, exist_ok=True)
            if CURRENT_PAGE and not CURRENT_PAGE.is_closed():
                CURRENT_PAGE.screenshot(path=str(out / "failure.png"))
        except Exception:
            pass
        raise
    finally:
        context.close()


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        if self.server.offline:
            self.close_connection = True
            return
        super().do_GET()


class BlockProxy(BaseHTTPRequestHandler):
    """Never forwards: also blocks service-worker traffic missed by routes."""
    def log_message(self, *_):
        pass

    def reject(self):
        self.server.blocked.append((self.command, self.path))
        self.send_error(502, "External network blocked by smoke test")

    do_GET = do_POST = do_CONNECT = do_HEAD = reject


class SmokeServer(ThreadingHTTPServer):
    # A cold page fetches many scripts at once. A short backlog can drop a script before its listener binds.
    request_queue_size = 128


def serve(handler, **kwargs):
    server = SmokeServer(("127.0.0.1", 0), partial(handler, **kwargs))
    server.blocked = []
    server.offline = False
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def fits(page, selector=None):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url
    if selector:
        el = page.locator(selector)
        expect(el).to_be_visible()
        rect = el.bounding_box()
        viewport = page.viewport_size
        assert rect and viewport, selector
        assert rect["x"] >= -1 and rect["x"] + rect["width"] <= viewport["width"] + 1, (selector, rect)
        assert rect["y"] >= -1 and rect["y"] + rect["height"] <= viewport["height"] + 1, (selector, rect)
        assert el.evaluate("e => e.scrollWidth <= e.clientWidth + 1"), selector


def dismiss(page):
    if page.locator("#telemetryDialog[open]").count():
        page.locator("#telemetryNoticeClose").click()


def route_external(route):
    host = urlsplit(route.request.url).hostname
    if host == "127.0.0.1":
        route.continue_()
    elif host == "assets.luotianyi.fun":
        route.fulfill(path=str(ROOT / "assets/icons/pwa-icon-192.png"), content_type="image/png",
                      headers={"Access-Control-Allow-Origin": "*"})
    else:
        route.fulfill(status=204, headers={"Access-Control-Allow-Origin": "*"})


def page_for(context):
    global CURRENT_PAGE
    CURRENT_PAGE = context.new_page()
    CURRENT_PAGE.set_default_timeout(10000)
    return CURRENT_PAGE


def verify_proxy(browser, base, proxy):
    with checked_context(browser, service_workers="block") as context:
        page = page_for(context)
        page.goto(base)
        for scheme in ("http", "https"):
            before = len(proxy.blocked)
            assert page.evaluate("async u => { try { await fetch(u); return false; } catch (_) { return true; } }",
                                 f"{scheme}://smoke-block.invalid/probe")
            assert any("smoke-block.invalid" in target for _, target in proxy.blocked[before:]), scheme
        print("Network: HTTP and HTTPS external attempts reach the non-forwarding proxy", flush=True)


def choose_lenormand(page, classic):
    expect(page.locator("header [href='lenormand.html'], #appMenu [href='lenormand.html']")).to_have_count(0)
    if classic:
        if not page.locator("#deckSelectTrigger").is_visible():
            page.locator("#settingsToggle").click()
        page.locator("#deckSelectTrigger").click()
        target = page.locator('#choiceOptions .choice-option[data-value="lenormand"]')
    else:
        if not page.locator("#settingsPanel").is_visible():
            page.locator("#settingsOpenBtn").click()
        group = page.locator('#settingsPanel .seg[data-for="deckSelect"]')
        expect(group.locator(".seg-btn")).to_have_count(4)
        expect(group.locator(".seg-thumb")).to_be_visible()
        assert group.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
        target = group.locator('[data-value="lenormand"]')
    expect(target).to_be_visible()
    target.click()


def bounds(browser, base, android=False):
    with checked_context(browser, viewport={"width": 360, "height": 860}, service_workers="block") as context:
        context.route("**/*", route_external)
        page = page_for(context)
        for name in ("index.html?view=modern", "classic.html", "ai.html"):
            page.goto(base + name, wait_until="domcontentloaded")
            dismiss(page)
            for width in (360, 768, 1280):
                page.set_viewport_size({"width": width, "height": 860})
                fits(page)
            page.set_viewport_size({"width": 360, "height": 860})
            if name == "ai.html":
                page.locator("#aiSettingsBtn").click()
                fits(page, "#aiSettingsModal .ai-modal")
                page.locator("#aiSettingsCloseBtn").click()
            else:
                if name.startswith("index"):
                    page.locator("#settingsOpenBtn").click()
                    fits(page, "#settingsPanel")
                    page.keyboard.press("Escape")
                    expect(page.locator("#settingsPanel")).to_be_hidden()
                question = "Question entered before shuffling"
                page.locator("#readingQuestionToggle").click()
                page.locator("#readingQuestion").fill(question)
                page.evaluate("window.addEventListener('quareia:shuffled', () => window.shuffleCompleted = true, { once: true })")
                page.locator("#shuffleBtn").click()
                page.wait_for_function("window.shuffleCompleted === true")
                page.locator("#deckSpread.is-shuffling").wait_for(state="detached")
                expect(page.locator("#readingQuestion")).to_have_value(question)
                for _ in range(3):
                    page.locator("#deckSpread .deck-card").first.press("Enter")
                if android:
                    page.locator("#menuToggle").click()
                page.locator("#astroOpenLink").click()
                page.locator("#confirmCancelBtn").click()
                expect(page.locator("#readingQuestion")).to_have_value(question)
                expect(page.locator("#spreadGrid .spread-card")).to_have_count(3)
                choose_lenormand(page, name == "classic.html")
                page.locator("#confirmCancelBtn").click()
                expect(page.locator("#deckSelect")).to_have_value("tarot")
                expect(page.locator("#readingQuestion")).to_have_value(question)
                expect(page.locator("#spreadGrid .spread-card")).to_have_count(3)
                if name.startswith("index"):
                    expect(page.locator('.seg[data-for="deckSelect"] .is-on')).to_have_attribute("data-value", "tarot")
                    page.keyboard.press("Escape")
                page.locator("#revealBtn").click()
                expect(page.locator("#resultsSection")).to_be_visible()
                for action in ("#readingAiBtn", "#readingImageBtn", "#readingMarkdownBtn"):
                    button = page.locator(action)
                    expect(button).to_be_visible()
                    expect(button).to_be_enabled()
                fits(page)
                expect(page.locator("#historySaveStatus")).to_have_text(page.evaluate("DivinationI18n.t('history.saved')"), timeout=15000)
                records = page.evaluate("async () => DivinationHistoryStore.createStore().listRecords('all')")
                assert records and len(records[0]["cards"]) == 3 and records[0].get("question") == question, records
                if android:
                    page.locator("#menuToggle").click()
                page.locator("#historyOpenBtn").click()
                fits(page, "#historyDialog")
                page.keyboard.press("Escape")
                expect(page.locator("#historyDialog")).to_be_hidden()
                if android:
                    page.locator("#menuToggle").click()
                elif name.startswith("index"):
                    page.locator("#settingsOpenBtn").click()
                page.locator("#fullBackupOpenBtn").click()
                fits(page, "#fullBackupDialog")
        print(f"{'Android assets' if android else 'Web'}: 3 pages, 3 widths, dialogs, modern/classic readings", flush=True)


def lenormand_flips(browser, base):
    with checked_context(browser, viewport={"width": 390, "height": 844}, locale="zh-CN",
                         reduced_motion="no-preference", service_workers="block") as context:
        context.route("**/*", route_external)
        page = page_for(context)
        page.goto(base + "lenormand.html")
        loc = page.locator
        loc("#action").click()
        expect(loc("#board img")).to_have_count(0)
        # Inspect the actual animations in the click task, before a slow runner can finish them.
        assert page.evaluate("""() => {
            const board = document.getElementById("board");
            const turn = i => board.children[i].querySelector(".turning")?.getAnimations()[0];
            board.children[0].click();
            const first = turn(0);
            if (!first || turn(1) || turn(2) || document.activeElement !== board.children[0]) return false;
            first.pause();
            board.children[0].click();
            if (document.querySelector("#detail[open]") || Lenormand.records().length) return false;
            document.getElementById("action").click();
            const same = first === turn(0);
            first.play();
            return same && first.effect.getKeyframes()[0].transform.includes("rotateY")
                && turn(1).effect.getTiming().delay === 0 && turn(2).effect.getTiming().delay > 0;
        }""")
        expect(loc("#board .turning")).to_have_count(0)
        expect(loc("#board .face")).to_have_count(3)
        assert page.evaluate("Lenormand.records().length") == 1
        loc("#board button").first.click()
        expect(loc("#detail")).to_be_visible()
        page.keyboard.press("Escape")
        loc("#action").click()
        expect(loc("#board .empty")).to_have_count(3)
        print("Lenormand: single flip, rapid tap, staggered reveal, details and reset", flush=True)


def lenormand(browser, base, android=False):
    """Draw a real layout and inspect the AI wire payload using a local, intercepted provider."""
    requests = []
    config = {"version": 1, "activeProfileId": "fixture", "profiles": [{
        "id": "fixture", "format": "openai-chat", "model": "fixture", "baseUrl": base + "v1",
        "apiKey": "local-fixture-only", "contextWindow": 65536
    }]}

    def intercept(route):
        if route.request.url == base + "v1/chat/completions":
            requests.append(route.request.post_data_json)
            response = {"choices": [{"index": 0, "delta": {"content": "local-fixture"}, "finish_reason": "stop"}]}
            route.fulfill(content_type="text/event-stream", body="data: " + json.dumps(response) + "\n\ndata: [DONE]\n\n")
        else:
            route_external(route)

    with checked_context(browser, viewport={"width": 390, "height": 844}, locale="zh-CN",
                         reduced_motion="reduce", service_workers="block") as context:
        context.route("**/*", intercept)
        context.add_init_script("if (location.hostname === '127.0.0.1') localStorage.setItem('quareia-ai-config-v1'," + json.dumps(json.dumps(config)) + ")")
        page = page_for(context)
        loc = page.locator
        page.goto(base + ("classic.html" if android else "index.html?view=modern"))
        dismiss(page)
        before = page.evaluate("localStorage.getItem('quareia-spread-selection-v1')")
        choose_lenormand(page, classic=android)
        expect(loc("#fan .pick")).to_have_count(36)
        assert page.evaluate("typeof DivinationHistoryStore") == "undefined"
        fits(page, "#action")
        loc("#themes").click()
        expect(loc("#themePanel [data-theme-id]")).to_have_count(8)
        loc('#themePanel [data-theme-id="dusk"]').click()
        page.keyboard.press("Escape")
        expect(loc("html")).to_have_attribute("data-theme", "dusk")
        loc("#switchSpread").click()
        loc("#spreads button").nth(5).click()
        loc("#edit").click()
        question = "Which direction? <fixture>"
        loc("#panel textarea").fill(question)
        loc("#panel .primary").click()
        loc("#shuffle").click()
        expect(loc("#questionText")).to_have_text(question)
        receiver = "androidTelemetry" if android else "DivinationWebTelemetry"
        page.evaluate("""receiver => {
            window.calls = [];
            window[receiver] = {isEnabled: () => true, logReadingCompleted: (...args) => calls.push(args)};
        }""", receiver)
        loc("#fan button").last.click()
        loc("#shuffle").click()
        loc("#confirmCancelBtn").click()
        expect(loc("#board button")).to_have_count(1)
        loc("#action").click()
        loc("#board button").first.click()
        expect(loc("#board .turning")).to_have_count(0)
        assert not page.evaluate("calls.length")
        loc("#languageToggle").click()
        expect(loc("#board img")).to_have_count(1)
        loc("#action").click()
        expect(loc("#board img")).to_have_count(36)
        expect(loc("#board .turning")).to_have_count(0)
        assert page.evaluate("async () => {const faces = [...document.querySelectorAll('#board img')];"
                             "await Promise.all(faces.map(e=>e.decode())); return new Set(faces.map(e=>e.src)).size===36;}")
        loc("#focus").select_option("29")
        loc("#board .focus").click()
        loc('[data-tab="pairs"]').click()
        expect(loc("#detail .pair-text")).to_contain_text("Example")
        loc('[data-tab="house"]').click()
        expect(loc("#detail .explanation")).to_contain_text("Current house")
        page.keyboard.press("Escape")
        assert page.evaluate("calls") == [["lenormand", 36]]
        assert page.evaluate("localStorage.getItem('quareia-spread-selection-v1')") == before
        entry = page.evaluate("Lenormand.records()[0]")
        assert entry["question"] == question and entry["spread"] == "grand8"
        page.reload()
        expect(loc("#board .empty")).to_have_count(36)
        loc("#history").click()
        loc("#panel summary").first.click()
        loc("#panel .record-ai").click()
        expect(loc(".ai-reading-card-deck")).to_have_text("Lenormand")
        expect(loc("#aiBackToReading")).to_have_attribute("href", f"lenormand.html#lenormand-{entry['time']}")
        assert not requests
        loc("#aiPromptInput").fill("Read this spread")
        loc("#aiSendBtn").click()
        expect(loc("#aiMessages")).to_contain_text("local-fixture")
        assert len(requests) == 1
        prompt = requests[0]["messages"][0]["content"]
        assert "Petit Lenormand" in prompt and "Quareia" not in prompt and question in prompt
        assert "R5C3" in prompt and "R5C6" in prompt and "R5C1" not in prompt
        assert [int(n) for n in re.findall(r"→ (\d+) ", prompt)] == entry["cards"]
        assert not page.evaluate("async () => (await DivinationHistoryStore.createStore().listRecords('all')).length")
        loc("#aiPickReadingsBtn").click()
        loc("#aiPickerDeckFilter").select_option("lenormand", force=True)
        expect(loc("#aiPickerList .ai-picker-item")).to_have_count(1)
        loc("#aiPickerCloseBtn").click()
        loc("#aiBackToReading").click()
        expect(loc("#board img")).to_have_count(36)
        assert page.evaluate("Lenormand.records()") == [entry]
        expect(loc("#questionText")).to_have_text(question)
        print(f"{'Android assets' if android else 'Web'}: Lenormand, 36 scans, theme, history, telemetry and AI", flush=True)


def astrology(browser, base, android=False):
    """Use the live chart editor, book selection and shared backup from a disposable profile."""
    spec = importlib.util.spec_from_file_location("backup_suite", ROOT / "tools/test-full-backup-browser.py")
    suite = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(suite)
    with checked_context(browser, viewport={"width": 390, "height": 844}, locale="zh-CN",
                         reduced_motion="reduce", accept_downloads=True, service_workers="block") as context:
        context.route("**/*", route_external)
        if android:
            context.add_init_script("""window.androidHistoryExport = { save(data, name) {
                window.savedBackup = data;
                setTimeout(() => window.__quareiaHistoryExportResult({ok:true, fileName:name}), 0);
                return true;
            }};""")
        page = page_for(context)
        loc = page.locator

        def act(action, value=None):
            loc(f'[data-act="{action}"]' + (f'[data-value="{value}"]' if value is not None else "")).first.click()

        def export():
            if not android:
                return suite.export_full_backup(page, False)[1]
            page.evaluate("delete window.savedBackup")
            loc("#fullBackupExportBtn").click()
            page.wait_for_function("typeof window.savedBackup === 'string'")
            return page.evaluate("window.savedBackup")

        page.goto(base + ("classic.html" if android else "index.html?view=modern"))
        dismiss(page)
        suite.seed_all_modules(page, android)
        if android:
            loc("#menuToggle").click()
        loc("#astroOpenLink").click()
        expect(loc("#wheel svg.astro-wheel")).to_be_visible()
        expect(loc("#footer > small:last-child")).to_contain_text("Disclaimer")
        act("lang")
        expect(loc("#astro-disclaimer")).to_contain_text("免责声明")
        act("expand")
        loc("#zoom-range").fill("2.5")
        expect(loc("#zoom-percent")).to_have_text("250%")
        assert loc("#zoom-box").evaluate("e=>e.scrollWidth>2*e.clientWidth && e.scrollLeft>0")
        page.keyboard.press("Escape")
        receiver = "androidTelemetry" if android else "DivinationWebTelemetry"
        page.evaluate("""receiver => {
            window.calls = [];
            window[receiver] = {isEnabled: () => true, logAstrologyChart: (...args) => calls.push(args)};
        }""", receiver)
        act("new")
        loc("#analysis-method").select_option("modern")
        loc('[data-side=source] [name=date]').fill("2000-01-01")
        loc('[data-side=source] [name=time]').fill("20:00")
        loc('[data-side=source] [name=place]').fill("上海")
        loc(".place-list button").first.click()
        loc("#chart-submit").click()
        expect(loc("#quick-type")).to_have_value("natal")
        expect(loc(".chart-observation")).to_have_attribute("data-lens", "modern")
        act("rail", "reading")
        expect(loc('.chart-insight [data-source="modern-02"]')).to_have_count(1)
        act("page", "study")
        act("study-tab", "pentagram")
        loc("#study-date").fill("2026-01-07")
        loc("#study-date").blur()
        act("study-write", "pentagram")
        loc('#save-form [name=notes]').fill("diagram fixture")
        loc('#save-form button[type=submit]').last.click()
        original = page.evaluate("AstroStore.list()[0]")
        assert original["journal"][0]["diagram"]["planets"]
        act("page", "chart")
        act("rail", "reading")
        loc("#guide-method").select_option("medical")
        loc("#chart-type").select_option("event")
        loc('[data-side=source] [name=date]').fill("2026-02-26")
        loc('[data-side=source] [name=time]').fill("10:20")
        loc("#chart-submit").click()
        expect(loc("#stage h2").first).to_contain_text("医学占星")
        act("medical-observe")
        loc("textarea[name=observation]").fill("private fixture")
        loc('#save-form button[type=submit]').last.click()
        assert page.evaluate("calls") == [["natal"], ["event"]]
        records = page.evaluate("AstroStore.list()")
        assert len(records) == 2 and original in records
        assert records[0]["journal"][0]["observation"] == "private fixture"
        fits(page)
        act("export")
        loc("#sheet a[data-backup]").click()
        expect(loc("#fullBackupDialog")).to_be_visible()
        expect(loc("#fullBackupIncludeAstrology")).to_be_checked()
        expect(loc('[data-backup-count-section="astrology"]')).to_contain_text("2")
        loc("#fullBackupIncludeAstrology").uncheck()
        smaller = export()
        assert "astrology" not in json.loads(smaller)["sections"] and "private fixture" not in smaller
        loc("#fullBackupIncludeAstrology").check()
        payload = export()
        sections = json.loads(payload)["sections"]
        assert len(sections) == 6 and suite.SECRET_TRAP not in payload
        assert sections["astrology"]["records"] == records
        page.evaluate("localStorage.removeItem('quareia-astrology-v1')")
        loc("#fullBackupImportInput").set_input_files({
            "name": "backup.json", "mimeType": "application/json", "buffer": payload.encode()})
        expect(loc("#fullBackupPreview")).to_be_visible()
        expect(loc("#fullBackupPreviewList input")).to_have_count(6)
        expect(loc('[data-backup-section="astrology"]')).to_be_checked()
        loc("#fullBackupConfirmBtn").click()
        expect(loc("#fullBackupStatus")).to_have_class(re.compile(r"\bis-success\b"))
        assert page.evaluate("AstroStore.list()") == records
        page.goto(base + "astrology.html")
        act("page", "archive")
        act("journal", "1")
        act("replay-diagram", "1:0")
        expect(loc("#study-date")).to_have_value("2026-01-07")
        print(f"{'Android assets' if android else 'Web'}: medical and Quareia journals, opt-out, shared backup and restore", flush=True)


def celestial(browser, base):
    with checked_context(browser, viewport={"width": 360, "height": 860}, service_workers="block") as context:
        context.route("**/*", route_external)
        page = page_for(context)
        art = []
        page.on("request", lambda request: art.append(urlsplit(request.url).path) if
                urlsplit(request.url).path.rsplit("/", 1)[-1].startswith(("sky-face-", "parchment-sun")) else None)
        page.goto(base + "index.html?view=modern")
        dismiss(page)
        moon = page.locator(".sky-moon")
        expect(moon).to_have_attribute("data-face", "hidden")
        assert not art and not moon.locator("img[src]").count(), art
        page.wait_for_function('document.querySelector(".sky-moon").style.transform.startsWith("translate3d")')
        box = moon.bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        try:
            expect(moon).to_have_attribute("data-face", "shown", timeout=8500)
        finally:
            page.mouse.up()
        img = moon.locator('img[data-src$="/sky-face-celestial.webp"]')
        assert img.evaluate("async e => { await e.decode(); return e.naturalWidth === 256; }")
        assert len(art) == 1 and art[0].endswith("sky-face-celestial.webp"), art
        print("Celestial: no cold art request; gesture loads and decodes face", flush=True)


def backup(browser, base):
    spec = importlib.util.spec_from_file_location("backup_suite", ROOT / "tools/test-full-backup-browser.py")
    suite = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(suite)
    with checked_context(browser, viewport={"width": 360, "height": 860}, accept_downloads=True, service_workers="block") as context:
        context.route("**/*", route_external)
        page = page_for(context)
        page.goto(base + "index.html?view=modern")
        suite.seed_all_modules(page, False)
        suite.open_backup_dialog(page, False, False)
        fits(page, "#fullBackupDialog")
        _, payload = suite.export_full_backup(page, False)
        data = json.loads(payload)
        assert len(data["sections"]) == 5 and suite.SECRET_TRAP not in payload
        suite.clear_all_modules(page, False)
        suite.open_backup_dialog(page, False, False)
        page.locator("#fullBackupImportInput").set_input_files({"name": "backup.json", "mimeType": "application/json", "buffer": payload.encode()})
        expect(page.locator("#fullBackupPreview")).to_be_visible()
        fits(page, "#fullBackupDialog")
        page.locator("#fullBackupConfirmBtn").click()
        expect(page.locator("#fullBackupStatus")).to_have_class(re.compile(r"\bis-success\b"))
        assert len(page.evaluate("DivinationCustomSpreadUi.list()")) == 2
        page.reload()
        persisted = page.evaluate("""async () => ({
          records: await DivinationHistoryStore.createStore().listRecords('all'),
          notes: await DivinationCardNotesStore.createStore({isKnownCard: () => true}).list(),
          chats: await DivinationAiChatStore.createStore().listConversations({archived: 'all'}),
          theme: DivinationTheme.getTheme(), locale: DivinationI18n.getLocale()
        })""")
        assert len(persisted["records"]) == len(persisted["notes"]) == len(persisted["chats"]) == 1, persisted
        assert persisted["records"][0]["question"] == suite.QUESTION_TEXT
        assert persisted["notes"][0]["text"] == suite.NOTE_XSS
        assert persisted["theme"] == "parchment" and persisted["locale"] == "en", persisted
        print("Full backup: five sections restored; persistent modules survive reload", flush=True)


def offline(browser, base, server, proxy):
    with checked_context(browser, viewport={"width": 360, "height": 860}) as context:
        context.route("https://**/*", route_external)
        page = page_for(context)
        page.goto(base + "index.html?view=modern")
        page.wait_for_function("!!navigator.serviceWorker.controller")
        remote = page.evaluate("lxxxiDeckFull[0].image")
        assert urlsplit(remote).hostname == "assets.luotianyi.fun", remote
        before = len(proxy.blocked)
        with page.expect_response(lambda response: response.url == remote) as response:
            assert page.evaluate("async url => (await fetch(url)).ok", remote)
        assert not response.value.from_service_worker
        protected_host = urlsplit(remote).hostname
        assert all(protected_host not in target for _, target in proxy.blocked[before:]), protected_host
        assert page.evaluate("""async u => !(await Promise.all((await caches.keys()).map(async k =>
          (await (await caches.open(k)).keys()).map(r => r.url)))).flat().includes(u)""", remote)
        server.offline = True
        context.set_offline(True)
        try:
            assert page.reload().from_service_worker
            for _ in range(3):
                page.locator("#deckSpread .deck-card").first.press("Enter")
            page.locator("#revealBtn").click()
            expect(page.locator("#historySaveStatus")).to_have_text(page.evaluate("DivinationI18n.t('history.saved')"), timeout=15000)
            expect(page.locator("#resultsSection")).to_be_visible()
            records = page.evaluate("async () => DivinationHistoryStore.createStore().listRecords('all')")
            assert len(records) == 1 and len(records[0]["cards"]) == 3, records
            for name, selector in (("lenormand.html", "#fan .pick"), ("astrology.html", "#wheel .astro-wheel"),
                                   ("ai.html", "#aiPromptInput"), ("classic.html", "#deckSpread .deck-card")):
                assert page.goto(base + name).from_service_worker
                expect(page.locator(selector).first).to_be_visible()
        finally:
            context.set_offline(False)
            server.offline = False
        print("PWA: LXXXI bypass, cached offline shell, draw/reveal and saved result", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--chrome", action="store_true", help="use locally installed Google Chrome")
    args = parser.parse_args()
    started = time.monotonic()
    web = serve(QuietHandler, directory=str(ROOT))
    android = serve(QuietHandler, directory=str(ANDROID))
    proxy = serve(BlockProxy)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome" if args.chrome else None, args=[
                f"--proxy-server=http://127.0.0.1:{proxy.server_port}", "--disable-quic",
                "--disable-background-networking"])
            try:
                base = f"http://127.0.0.1:{web.server_port}/"
                verify_proxy(browser, base, proxy)
                bounds(browser, base)
                bounds(browser, f"http://127.0.0.1:{android.server_port}/", True)
                lenormand_flips(browser, base)
                lenormand_flips(browser, f"http://127.0.0.1:{android.server_port}/")
                lenormand(browser, base)
                lenormand(browser, f"http://127.0.0.1:{android.server_port}/", True)
                astrology(browser, base)
                astrology(browser, f"http://127.0.0.1:{android.server_port}/", True)
                celestial(browser, base)
                backup(browser, base)
                offline(browser, base, web, proxy)
            except Exception:
                out = failure_dir()
                out.mkdir(parents=True, exist_ok=True)
                (out / "error.txt").write_text(traceback.format_exc(), encoding="utf-8")
                print(f"Failure diagnostics: {out}", flush=True)
                raise
            finally:
                browser.close()
    finally:
        for server in (web, android, proxy):
            server.shutdown()
            server.server_close()
    print(f"Browser smoke passed in {time.monotonic() - started:.1f}s", flush=True)


if __name__ == "__main__":
    main()
