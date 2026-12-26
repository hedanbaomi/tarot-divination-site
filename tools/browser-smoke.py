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
            for name, selector in (("ai.html", "#aiPromptInput"), ("classic.html", "#deckSpread .deck-card")):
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
