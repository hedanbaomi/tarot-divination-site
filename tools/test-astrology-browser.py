"""Cross-window, calendar, and chart-frame checks using only synthetic local charts."""
import importlib.util
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

spec = importlib.util.spec_from_file_location("smoke", Path(__file__).with_name("browser-smoke.py"))
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)


def click(page, action, value=None):
    selector = f'[data-act="{action}"]'
    if value is not None:
        selector += f'[data-value="{value}"]'
    page.locator(selector).first.click()


def seed(page, changes=None, later=None, kind="natal", journal=None):
    """Seed a device's records before opening the archive on a clean tab."""
    return page.evaluate("""([a,b,type,journal])=>{
        const src={name:"",place:"Shanghai",date:"1990-01-01",time:"12:00",zone:"Asia/Shanghai",
          lat:31.23,lon:121.47,fold:0,unknown:false};
        const source={...src,...a};
        return AstroStore.save({title:"Synthetic "+type,notes:"",type,source,
          second:b?{...source,...b}:source,settings:{...AstroEngine.defaults},journal});
    }""", [changes or {}, later, kind, journal or []])


def open_record(page, url, index=0):
    page.goto(url)
    click(page, "page", "archive")
    click(page, "load", str(index))


def editor_roundtrip(context, url):
    p = smoke.page_for(context)
    p.goto(url)
    before = seed(p, {"name": "Archive fixture"}, journal=[{"topic": "Observation", "time": 1234, "text": "keep"}])
    open_record(p, url)
    click(p, "edit")
    kind = p.locator("#chart-type")
    method = p.locator("#analysis-method")
    source = p.locator('[data-side="source"]')
    title = p.locator('#chart-form [name="title"]')
    title.fill("Original chart title")
    kind.select_option("horary")
    title.fill("A different question")
    kind.select_option("natal")
    expect(title).to_have_value("Original chart title")
    expect(source.locator('[name="name"]')).to_have_value(before["source"]["name"], timeout=1000)
    expect(source.locator('[name="date"]')).to_have_value(before["source"]["date"])
    source.locator('[name="name"]').fill("Edited fixture")
    method.select_option("sports")
    source.locator('[name="date"]').fill("2026-01-16")
    method.select_option("auto")
    kind.select_option("natal")
    expect(source.locator('[name="name"]')).to_have_value("Edited fixture")
    expect(source.locator('[name="date"]')).to_have_value(before["source"]["date"])
    method.select_option("medical")
    kind.select_option("event")
    source.locator('[name="date"]').fill("2026-01-02")
    method.select_option("auto")
    kind.select_option("natal")
    expect(source.locator('[name="name"]')).to_have_value("Edited fixture")
    expect(source.locator('[name="date"]')).to_have_value(before["source"]["date"])
    p.locator("#chart-submit").click()
    click(p, "save")
    p.locator("#save-form .primary").click()
    rows = p.evaluate("AstroStore.list()")
    assert len(rows) == 1 and rows[0]["id"] == before["id"]
    assert rows[0]["title"] == "Original chart title"
    assert rows[0]["journal"] == before["journal"]
    assert rows[0]["source"] == {**before["source"], "name": "Edited fixture"}
    p.close()
    print("Editor: preserved source and journal across a round trip through horary and sports", flush=True)


def study_destinations(context, url):
    p = smoke.page_for(context)
    p.goto(url)
    p.evaluate("DivinationI18n.setLocale('en')")
    loc = p.locator

    def use_step(index):
        click(p, "page", "study")
        click(p, "study-tab", "books")
        click(p, "study-book", "horary-06")
        click(p, "book-tool", index)

    for index, rail, focus in [(1, "bodies", "Ascendant"), (2, "aspects", "Moon"), (3, "bodies", "Midheaven")]:
        use_step(index)
        expect(loc(".rail .tabs .active")).to_have_attribute("data-value", rail)
        expect(loc("#sheet-title")).to_have_text(focus)
        p.keyboard.press("Escape")
    use_step(0)
    expect(loc("#compare-times")).to_be_visible()
    for method in ("medical", "sports"):
        click(p, "page", "chart")
        click(p, "edit")
        loc("#analysis-method").select_option(method)
        loc('[data-side="source"] [name="date"]').fill("2026-02-20")
        loc('[data-side="source"] [name="time"]').fill("15:00")
        loc("#chart-submit").click()
        use_step(0)
        expect(loc("#analysis-method")).to_have_value("election")
        expect(loc("#chart-type")).to_have_value("election")
        loc("#chart-submit").click()
        expect(loc("#compare-times")).to_be_visible()
    p.close()
    print("Study: election comparison, chart points and aspects follow the selected exercise", flush=True)


def archive_checks(context, url):
    p, q = smoke.page_for(context), smoke.page_for(context)
    p.goto(url)
    p.evaluate("DivinationI18n.setLocale('en')")
    seed(p)
    for page in (p, q):
        open_record(page, url)
        click(page, "page", "tools")
        click(page, "method-note")
    for page, text in ((p, "first tab"), (q, "second tab")):
        page.locator("#save-form [name=notes]").fill(text)
        page.locator("#save-form .primary").click()
    assert p.evaluate("AstroStore.list()[0].journal.map(j=>j.text)") == ["second tab", "first tab"]
    click(p, "save")
    p.locator("#save-form [name=notes]").fill("conflicting change")
    p.locator("#save-form .primary").click()
    expect(p.locator("#save-error")).to_contain_text("another view", ignore_case=True)
    p.locator('#save-form [value="copy"]').click()
    assert len(p.evaluate("AstroStore.list()")) == 2
    q.close()

    diagram = {"ms": 1700000000000, "colors": ["#ededed"]*5, "houses": True, "planets": ["moon"]}
    for action, update, message in (
        ("append-log", {"zone": "Europe/Zone_Not_In_Device"}, "Unknown zone"),
        ("replay-diagram", {"zone": "America/New_York", "date": "2024-03-10", "time": "02:30"}, "skipped"),
    ):
        seed(p, update, journal=[{"topic": "Drawing", "text": "Fixture", "time": 1234567, "diagram": diagram}])
        p.goto(url)
        click(p, "page", "archive")
        click(p, "journal", "0")
        click(p, action)
        expect(p.locator("#form-error")).to_contain_text(message)
        p.locator('[data-side=source] [name=zone]').fill("UTC")
        p.locator("#chart-submit").click()
        if action == "append-log":
            expect(p.locator("#save-form")).to_be_visible()
            p.locator("#save-form [name=notes]").fill("timezone repaired")
            p.locator("#save-form .primary").click()
            assert p.evaluate("AstroStore.list()[0].source.zone") == "UTC"
        else:
            expect(p.locator("#study-date")).to_have_value("2023-11-14")
            click(p, "export")
            p.locator("#sheet a[data-backup]").click()
            expect(p.locator("#save-form")).to_be_visible()
            p.locator("#save-form .primary").click()
            expect(p.locator("#fullBackupDialog[open]")).to_be_visible()
            assert p.evaluate("AstroStore.list()[0].source.zone") == "UTC"
    p.close()
    print("Archive: concurrent journals, conflict copy, zone repair, replay and save-before-backup", flush=True)


def calculations(context, url):
    p = smoke.page_for(context)
    p.goto(url)
    p.evaluate("DivinationI18n.setLocale('en')")
    seed(p, later={"date": "2000-01-01"}, kind="davison")
    open_record(p, url)
    click(p, "page", "map")
    venus = p.locator("[data-map-body=venus]")
    expect(venus).to_have_attribute("aria-pressed", "true")
    venus.click()
    expect(venus).to_have_attribute("aria-pressed", "false")
    expect(p.locator("#sheet")).to_be_hidden()
    p.locator("[data-action=in]").click()
    expect(p.locator(".am-scale")).to_have_text("2×")
    p.locator("[data-action=use]").click()
    expect(p.locator('[data-side=source] [name=date]')).to_have_value("1995-01-01")
    expect(p.locator('[data-side=source] [name=time]')).to_have_value(re.compile(r"^04:00(:00)?$"))
    expect(p.locator('[data-side=second] [name=zone]')).to_have_value("Asia/Shanghai")
    p.locator("#chart-submit").click()
    expect(p.locator("#headline")).to_contain_text("1995.01.01")
    click(p, "page", "tools")
    click(p, "technique", "harmonic")
    p.locator("#harmonic").select_option("9")
    title = p.locator('[data-orbit="inner-sun"]').get_attribute("aria-label")
    p.locator('[data-orbit="inner-sun"]').click()
    expect(p.locator("#sheet-title")).to_contain_text("H9")
    expect(p.locator("#sheet-body")).to_contain_text(title.split(" · ")[1])
    p.keyboard.press("Escape")

    seed(p, {"date": "2500-12-01", "time": "09:00"}, kind="event")
    open_record(p, url)
    click(p, "page", "calendar")
    expect(p.locator("#cal-month")).to_have_value("2500-12")
    click(p, "cal-mode", "ephemeris")
    expect(p.locator(".ephemeris tbody tr")).to_have_count(31)

    seed(p, {"zone": "America/New_York", "date": "2025-11-02", "time": "01:30",
             "lat": 40.7, "lon": -74, "fold": 1}, kind="election")
    open_record(p, url)
    click(p, "page", "horary")
    p.locator("#compare-form button").click()
    expect(p.locator("#comparison .travel-comparison").first).to_contain_text("UTC−05:00")
    p.locator('[name="avoidVoid"]').uncheck()
    p.locator("#election button[type=submit]").click()
    expect(p.locator("#matches h3")).to_be_visible()
    rows = p.locator("#matches tbody tr")
    rows.nth(0).locator("[data-act=time-slot]").first.click()
    rows.nth(3).locator("[data-act=time-slot]").last.click()
    p.locator("#compare-form select").select_option("tour")
    p.locator("#compare-form button").click()
    expect(p.locator("#comparison .travel-comparison")).to_have_count(2)
    click(p, "compare-note")
    assert "2025-11-02" in p.locator("#save-form [name=notes]").input_value()
    p.locator("#save-form .primary").click()
    assert p.evaluate("AstroStore.list()[0].journal[0].lesson") == "horary-06"
    seed(p, later={"date": "2026-12-27"}, kind="transit")
    open_record(p, url)
    expect(p.locator('[data-act="layer"][data-value="cross"]')).to_have_attribute("aria-pressed", "true")
    click(p, "full-data")
    expect(p.locator('#sheet [data-body="sun"]')).to_have_attribute("data-layer", "inner")
    p.locator('#sheet [data-act="full-data"][data-value="outer"]').click()
    expect(p.locator('#sheet [data-body="sun"]')).to_have_attribute("data-layer", "outer")
    p.locator('#sheet [data-body="sun"]').click()
    expect(p.locator("#sheet-body")).to_contain_text("In the inner wheel")
    p.close()
    print("Charts: Davison relocation, harmonic detail, last calendar month, DST and election comparison", flush=True)


def workbooks(context, url):
    p = smoke.page_for(context)
    p.goto(url)
    p.evaluate("DivinationI18n.setLocale('en')")
    p.set_viewport_size({"width": 360, "height": 844})
    loc = p.locator
    click(p, "new")
    loc("#analysis-method").select_option("sports")
    expect(loc("#chart-type option")).to_have_count(2)
    loc('[data-side=source] [name=date]').fill("2025-09-03")
    loc('[data-side=source] [name=time]').fill("09:00")
    loc("#chart-submit").click()
    match = loc("#match-form")
    match.locator('[name=a]').fill("One <test>")
    match.locator('[name=b]').fill("Two")
    match.locator(".primary").click()
    expect(loc("#match-result .notice")).to_be_visible()
    match.locator("[name=side]").select_option("b")
    match.locator(".primary").click()
    expect(loc("#match-result h3").first).to_contain_text("Two")
    click(p, "work-swap")
    expect(loc("#match-result h3").first).to_contain_text("One <test>")
    click(p, "work-match-note")
    loc("#save-form .primary").click()
    saved = p.evaluate("AstroStore.list()[0]")
    assert saved["journal"][0]["lesson"] == "horary-03"
    click(p, "work-match-kind", "horary")
    loc("#chart-submit").click()
    click(p, "page", "chart")
    click(p, "rail", "reading")
    expect(loc('.chart-insight [data-source="horary-01"]')).to_have_count(1)
    loc("#guide-method").select_option("pet")
    loc('[data-side=source] [name=date]').fill("2026-03-05")
    loc('[data-side=source] [name=unknown]').check()
    loc("#chart-submit").click()
    click(p, "rail", "reading")
    expect(loc('.chart-insight [data-source="modern-05"]')).to_have_count(1)
    loc('.reading-controls [data-act="technique"][data-value="window"]').click()
    loc('#range-form [name=hi]').fill("2026-04-01T12:00")
    loc("#range-form .primary").click()
    expect(loc("#range-result tbody tr")).to_have_count(10)
    click(p, "work-range-note")
    loc("#save-form .primary").click()
    assert saved in p.evaluate("AstroStore.list()")
    click(p, "page", "chart")
    click(p, "settings")
    loc("#point-selection summary").click()
    loc('[name=points][value=chiron]').uncheck()
    loc('[name=points][value=pallas]').check()
    loc("#orb-settings summary").click()
    loc('[data-orb="0"]').fill("0")
    loc('[data-orb="90"]').fill("55")
    loc("#chart-submit").click()
    expect(loc("#form-error")).to_contain_text("15")
    loc('[data-orb="90"]').fill("3")
    loc("#chart-submit").click()
    click(p, "save")
    loc("#save-form .primary").click()
    open_record(p, url)
    expect(loc("[data-orbit=inner-pallas]")).to_be_visible()
    expect(loc("[data-orbit=inner-chiron]")).to_have_count(0)
    assert p.evaluate("AstroStore.list()[0].settings.orbs") == {"0": 0, "90": 3}
    click(p, "settings")
    loc("#orb-settings summary").click()
    loc("#reset-orbs").click()
    expect(loc('[data-orb="0"]')).to_have_value("8")
    smoke.fits(p)
    p.close()
    print("Methods: sports, uncertain birth, planets and individual orbs", flush=True)


def opening_chart(context, url):
    """Exercise both real origin policies against local files and fake edge data only."""
    lookup = "https://telemetry.luotianyi.fun/v1/sky-location"
    for android in (False, True):
        origin = "https://appassets.androidplatform.net" if android else "https://hedanbaomi.github.io"
        base = origin + ("/assets/www/" if android else "/tarot-divination-site/")
        folder = smoke.ANDROID if android else smoke.ROOT
        calls = []
        city = {"city": "Shanghai", "zone": "Asia/Shanghai", "lat": 31.2, "lon": 121.5}
        p = smoke.page_for(context)
        p.set_viewport_size({"width": 360 if android else 1300, "height": 840})

        def local(route):
            req = route.request
            if req.url == lookup:
                calls.append(req)
                route.fulfill(status=200 if city else 204, json=city if city else None,
                              headers={"Access-Control-Allow-Origin": origin, "Cache-Control": "private, no-store"})
            elif req.url.startswith(base):
                target = (folder / urlsplit(req.url[len(base):]).path).resolve()
                assert target.is_relative_to(folder.resolve())
                route.fulfill(path=target) if target.is_file() else route.fulfill(status=404)
            else:
                smoke.route_external(route)

        p.route("**/*", local)
        loc = p.locator
        p.goto(base + "astrology.html")
        p.evaluate("DivinationI18n.setLocale('zh-CN')")
        expect(loc("#quick-type")).to_have_value("event")
        expect(loc(".sky-summary")).to_be_visible()
        expect(loc('[data-act="reference"]')).to_contain_text("上海")
        assert len(calls) == 1 and calls[0].method == "GET" and not calls[0].post_data
        assert not any(k in calls[0].headers for k in ("referer", "cookie", "authorization"))
        assert p.evaluate("AstroStore.loadHome() === null && AstroStore.list().length === 0")
        click(p, "reference")
        loc("#reference-query").fill("北京")
        loc("#reference-options button").first.click()
        loc("#reference-once").click()
        expect(loc('[data-act="reference"]')).to_contain_text("北京")
        p.reload()
        expect(loc('[data-act="reference"]')).to_contain_text("上海")
        assert len(calls) == 2
        click(p, "reference")
        loc("#reference-query").fill("London")
        loc("#reference-options button").first.click()
        loc("#reference-save").click()
        assert p.evaluate("AstroStore.loadHome().zone") == "Europe/London"
        p.reload()
        expect(loc('[data-act="reference"]')).to_contain_text("默认地点")
        assert len(calls) == 2
        click(p, "reference")
        loc("#reference-reset").click()
        expect(loc('[data-act="reference"]')).to_contain_text("上海")
        assert len(calls) == 3
        assert p.evaluate("AstroStore.loadHome() === null")
        click(p, "pick-house")
        loc("#house-search").fill("瑞士")
        expect(loc("#house-results button")).to_have_count(1)
        loc('#house-results [data-house="R"]').click()
        expect(loc("#quick-house")).to_contain_text("芮氏制")
        loc("#quick-type").select_option("natal")
        expect(loc("#chart-type")).to_have_value("natal")
        expect(loc("#chart-house")).to_have_value("R")
        assert not loc("#chart-house").evaluate("e => !!e.closest('details')")
        p.keyboard.press("Escape")
        expect(loc("#quick-type")).to_have_value("event")
        loc(".timeline .jump").click()
        loc("#analysis-method").select_option("classical")
        expect(loc("#chart-type")).to_have_value("event")
        expect(loc("#method-help")).to_contain_text("上下册")
        loc("#house-aliases").click()
        loc("#house-search").fill("雷吉奥蒙塔努斯")
        loc("#house-search").press("Enter")
        expect(loc("#chart-house")).to_have_value("R")
        loc("#chart-submit").click()
        expect(loc(".rail .tabs button")).to_have_count(4)
        expect(loc("#guide-book, .assist-strip")).to_have_count(0)
        loc('.rail [data-body="mercury"]').first.click()
        loc("#sheet .method-sources summary").click()
        for volume in ("占星学（上）", "占星学（下）"):
            expect(loc("#sheet .source-list")).to_contain_text(volume)
        expect(loc("#sheet .chart-insight")).to_contain_text("水星映点")
        p.keyboard.press("Escape")
        click(p, "rail", "reading")
        loc("#guide-method").select_option("quareia")
        expect(loc(".chart-insight")).to_have_attribute("data-lens", "quareia")
        expect(loc("#quick-house")).to_contain_text("芮氏制")
        expect(loc("#quick-type")).to_have_value("event")
        smoke.fits(p)
        city.clear()
        p.on("dialog", lambda d: d.accept())
        p.reload()
        expect(loc('[data-act="reference"]')).to_contain_text("备用参考地")
        expect(loc("#wheel svg.astro-wheel")).to_be_visible()
        p.add_init_script("""{
          const network = window.fetch;
          window.fetch = (url, options) => {
            if (!String(url).endsWith('/v1/sky-location')) return network(url, options);
            return new Promise(resolve => {
              window.resolveCity = () => resolve(new Response(JSON.stringify({
                city:'Tokyo',zone:'Asia/Tokyo',lat:35.7,lon:139.7
              })));
            });
          };
        }""")
        p.reload()
        loc("#step").select_option("hour")
        p.evaluate("window.resolveCity()")
        expect(loc('[data-act="reference"]')).to_contain_text("IP")
        expect(loc("#step")).to_have_value("hour")
        p.reload()
        click(p, "reference")
        loc("#reference-query").fill("上海")
        loc("#reference-options button").first.click()
        loc("#reference-once").click()
        p.evaluate("window.resolveCity()")
        expect(loc('[data-act="reference"]')).to_contain_text("上海")
        p.evaluate("localStorage.setItem('quareia-astro-home-v1', '{')")
        p.reload()
        expect(loc('[data-act="reference"]')).to_contain_text("地点读取失败")
        assert not p.evaluate("!!window.resolveCity")
        p.evaluate("""localStorage.setItem('quareia-astro-home-v1',JSON.stringify({
            name:'待核对城市',nameEn:'Test city',zone:'Europe/Test_Zone',lat:50,lon:30
        }))""")
        p.reload()
        expect(loc('[data-act="reference"]')).to_contain_text("默认时区不可用")
        assert not p.evaluate("!!window.resolveCity")
        click(p, "reference")
        expect(loc("#sheet")).to_contain_text("Europe/Test_Zone")
        loc("#reference-query").fill("上海")
        loc("#reference-options button").first.click()
        loc("#reference-save").click()
        expect(loc('[data-act="reference"]')).to_contain_text("默认地点")
        assert p.evaluate("AstroStore.loadHome().zone") == "Asia/Shanghai"
        p.close()
    print("Sky: IP estimate, saved default, fresh lookup, fallback, house aliases and contextual readings", flush=True)


def main():
    proxy = smoke.serve(smoke.BlockProxy)
    local = smoke.serve(smoke.QuietHandler, directory=str(smoke.ROOT))
    try:
        with sync_playwright() as pw, pw.chromium.launch(channel="chrome", args=[
            f"--proxy-server=http://127.0.0.1:{proxy.server_port}", "--disable-quic", "--disable-background-networking"
        ]) as browser:
            for scenario in (editor_roundtrip, study_destinations, opening_chart, archive_checks, calculations, workbooks):
                with smoke.checked_context(browser, locale="en-US", reduced_motion="reduce",
                                           service_workers="block") as context:
                    context.route("**/*", smoke.route_external)
                    scenario(context, f"http://127.0.0.1:{local.server_port}/astrology.html")
    finally:
        for server in (local, proxy):
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
