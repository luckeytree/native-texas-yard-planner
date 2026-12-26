"""What people see right after they press something: the plants that landed, the picture they asked for, one bed's own list, one planting date.
Usage: python scripts/test_clear.py [--shots DIR] [--only pages|june|beds|laptop|taps1|taps2]"""
import functools, http.server, os, pathlib, re, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None; only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""; bad = 0
if shots: shots.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"
def check(n, ok, x=""):
    global bad; bad += not ok; print("PASS" if ok else "FAIL", n, "" if ok else str(x).replace("\n", " ")[:400])
SEEN = "q => { const e = document.querySelector(q); if (!e || !e.offsetParent) return false; const r = e.getBoundingClientRect(), L = document.querySelector('#lesson'), low = L && !L.hidden ? L.getBoundingClientRect().top : innerHeight; return r.top >= -2 && r.top < low - 20; }"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    def page(**k):
        g = b.new_context(**k).new_page(); g.set_default_timeout(20000); g.on("pageerror", lambda e: errs.append(str(e) + " " + str(e.stack)[:300])); g.route("**/*", lambda r: r.continue_() if r.request.url.startswith((U, "data:", "blob:")) else r.abort()); g.goto(U + "yard-map.html"); g.wait_for_timeout(500); return g
    snap = lambda g, n: shots and g.screenshot(path=str(shots / (n + ".png")))
    phone = dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    def pages():  # the bare address and a wrong one
        g = b.new_context().new_page(); g.goto(U + "?a=1#x"); g.wait_for_timeout(600); check("the bare address opens the planner", g.url.endswith("yard-map.html?a=1#x"), g.url)
        g.goto(U + "404.html"); check("a wrong address gets our own page", "isn't here" in g.inner_text("h1") and g.get_attribute(".btn", "href").endswith("/sky-sun-reader/yard-map.html") or "isn't here" in g.inner_text("h1"), g.inner_text("body")); snap(g, "404")
        rows = {}
        for f in ("learn.html", "plant.html", "plant.html?p=milkweed", "quiz.html", "spot.html", "growing.html", "privacy.html", "sun-scan.html"): g.goto(U + f); g.wait_for_selector(".nav"); rows[f] = g.eval_on_selector_all(".nav > *", "L => L.map(e => e.textContent).join('|')")
        check("every page has the same links in the same order", len(set(rows.values())) == 1, rows)
    def june():  # June on a phone
        g = page(**phone); t = lambda q: g.inner_text(q); go = lambda: (g.wait_for_selector("#lesson .go", timeout=30000), g.wait_for_timeout(150), g.tap("#lesson .go"), g.wait_for_timeout(400))
        g.tap("#helloLesson"); g.wait_for_timeout(400); go(); g.tap("#sunBtn"); go(); g.tap("[data-tool=bed]"); g.wait_for_timeout(300); q = g.eval_on_selector("#markBox", "e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"); g.touchscreen.tap(*q); go()
        g.tap("#f-mix"); g.wait_for_selector("#lesson .go"); g.wait_for_timeout(700); snap(g, "june-planted"); n = int(re.search(r"(\d+) plants?", t(".yours h3"))[1]); check("on a phone, the plants that landed are on screen", g.evaluate(SEEN, ".yours h3") and g.evaluate(SEEN, "#detail .yours .plants li"), t(".yours h3")); check("June's bed starts small", n < 60, n)
        go(); check("June says where the toxic box is", "Change the look or the choices" in t("#lesson") and "Skip plants" in t("#lesson"), t("#lesson")); g.check("#f-safe"); g.wait_for_timeout(300)
        if not g.is_visible("#lesson .go"): g.tap("#f-mix"); g.wait_for_timeout(600)
        go(); g.tap("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(2500); snap(g, "june-view"); top = g.eval_on_selector("#view", "e => e.getBoundingClientRect().top"); low = g.evaluate("[document.querySelector('#vWhen').getBoundingClientRect().bottom, document.querySelector('#lesson').getBoundingClientRect().top]"); check("View opens on the picture, with the season box clear of June", -120 <= top < 160 and low[0] <= low[1], [top, low])
        g.evaluate("(() => { const w = document.querySelector('#vWhen'); window.__months = new Set([w.value]); setInterval(() => __months.add(w.value), 100); document.querySelector('#vYear').click(); })()"); g.wait_for_timeout(1800); check("the month is in sight while the year plays", g.evaluate(SEEN, "#tip") and re.match(r"(January|February|March|April|May|June|July|August|September|October|November|December)\.", t("#tip")), t("#tip")); check("June waits for the year to finish", not g.is_visible("#lesson .go"), t("#lesson")); snap(g, "june-year")
        g.wait_for_selector("#lesson .go", timeout=60000); seasons = set(g.evaluate("[...__months]")); check("the season box follows the months", len(seasons) == 12, seasons); check("and goes back to where it was", g.input_value("#vWhen") == "7", g.input_value("#vWhen"))
        go(); g.wait_for_timeout(500); g.evaluate("document.querySelector('#toPlan').click()"); g.wait_for_timeout(400); g.tap("#f-list"); g.wait_for_timeout(500); s = t("#sheet"); snap(g, "june-list"); check("June's list is for her bed", "Shopping list for" in s and "B. " not in s, s[:300]); check("and opens at the list", g.evaluate(SEEN, ".shop h2"))
    def beds():  # the counter, on a sample bed
        g = page(**phone); t = lambda q: g.inner_text(q); g.tap("#helloDemo"); g.wait_for_timeout(700); g.evaluate("document.querySelector(\"#list [data-pick]\").click()"); g.wait_for_timeout(400); k = g.get_attribute("[data-plus]", "data-plus"); num = lambda: int(re.search(r"\d+", t(f"li:has([data-plus={k}]) .count b"))[0]) if g.locator(f"[data-plus={k}]").count() else 0; a = num()
        g.evaluate(f"document.querySelector('[data-plus={k}]').scrollIntoView({{block:'center'}})"); y0 = g.eval_on_selector(f"[data-plus={k}]", "e => e.getBoundingClientRect().top"); g.tap(f"[data-plus={k}]"); g.wait_for_timeout(300); y1 = g.eval_on_selector(f"[data-plus={k}]", "e => e.getBoundingClientRect().top"); check("plus adds one", num() == a + 1, [a, num()]); check("and stays put", abs(y1 - y0) < 60, [y0, y1]); snap(g, "counter"); g.tap(f"[data-less={k}]"); g.wait_for_timeout(300); check("minus takes one", num() == a, num())
        g.uncheck(f"#pl-{k}"); g.wait_for_timeout(300); snap(g, "gone"); check("unticking says what left, with Undo beside it", g.evaluate(SEEN, ".gone") and "taken out" in t(".gone")); g.tap("#f-undo"); g.wait_for_timeout(300); check("and Undo brings it back", num() == a, num())
        c0 = t(".yours h3"); g.tap("#f-mix"); g.wait_for_timeout(1500); snap(g, "remix"); check("another mix shows its plants", g.evaluate(SEEN, ".said") and g.evaluate(SEEN, "#detail .yours .plants li"), t(".yours h3")); g.tap("#f-undo"); g.wait_for_timeout(400); check("Undo sits beside the news", t(".yours h3") == c0, [c0, t(".yours h3")])
        # one planting date everywhere, one bed's list, fewer plants from the Budget page
        g.select_option("#f-grass", "bermuda"); g.wait_for_timeout(300); g.evaluate("document.querySelector('#f-list').click()"); g.wait_for_timeout(500); s = t("#sheet"); d = re.search(r"plan to plant in ([A-Z]\w+(?: \d{4})?)", s); check("the plan gives the bed's own planting date", d, s[:900]); snap(g, "one-bed")
        g.tap("[data-page=care]"); g.wait_for_timeout(300); check("Care gives the same date", d and ("plant in " + d[1]) in t("#sheet"), t("#sheet")[:400]); g.tap("[data-page=plan]"); g.wait_for_timeout(200); g.tap("#paperAll"); g.wait_for_timeout(400); check("the whole yard is one press away", "Shopping list for" not in t("#sheet"))
        g.tap("[data-page=trips]"); g.wait_for_timeout(300); f = re.search(r"(\d+) trips, (\d+) plants", t("#sheet")); snap(g, "budget")
        if g.locator("#tripFewer").count(): g.tap("#tripFewer"); g.wait_for_timeout(1500); f2 = re.search(r"(\d+) trips?, (\d+) plants", t("#sheet")); check("the Budget page can plant fewer", f2 and int(f2[2]) < int(f[2]) or "already have" in t("#paperMsg"), [f and f[0], f2 and f2[0], t("#paperMsg")])
    def laptop():  # laptop: keys in sight, nothing left on, straight to setup
        g = page(viewport={"width": 1366, "height": 768}); t = lambda q: g.inner_text(q); g.click("#helloDemo"); g.wait_for_timeout(700); g.evaluate("document.querySelector(\"#list [data-pick]\").click()"); g.wait_for_timeout(300); g.evaluate("document.querySelector('#inspect').scrollTop = 900"); g.click("#sunBtn"); g.wait_for_timeout(500); check("turning on a layer shows its key", g.evaluate(SEEN, "#h-sun")); snap(g, "lap-sun")
        g.click("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(1500); check("no second Time of year box in View", not g.is_visible("#sunWhen")); snap(g, "lap-view"); g.click("#toPlan")
        g.click("#rainBtn"); g.wait_for_timeout(500); g.click("#goHome"); g.wait_for_timeout(500); check("Start my own goes straight to setup", g.is_visible("#goals"), t("#hello")[:200]); check("and Rain is off", g.get_attribute("#rainBtn", "aria-pressed") == "false"); snap(g, "lap-start")
    def taps1(): taps(0)
    def taps2(): taps(1)
    def taps(half):  # in two halves, so they can run side by side
        # on a phone, every main control changes something in sight besides itself
        import io
        from PIL import Image, ImageChops
        g = page(**phone); g.on("download", lambda d: None); g.on("dialog", lambda d: d.dismiss()); g.evaluate("window.print = () => { document.title = 'printed' }")
        shot = lambda: Image.open(io.BytesIO(g.screenshot())).convert("L"); quiet = []
        ids = "toHome toView sunBtn rainBtn zin zout fit picHide air treeGo matchGo scaleAgain lockAll scanHide rectGo guestGo planGo tripGo careGo hoaGo square turnL turnR northUp swapLawn save share".split()[half::2]
        for i in ids:
            g.evaluate("localStorage.clear(); indexedDB.deleteDatabase('yardCopies')"); g.goto(U + "yard-map.html"); g.tap("#helloDemo"); g.wait_for_timeout(500)
            g.evaluate("i => { const e = document.getElementById(i); for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; e.scrollIntoView({block: 'center'}) }", i); g.wait_for_timeout(250)
            if not g.is_visible("#" + i) or g.is_disabled("#" + i): quiet.append(i); continue
            r = g.eval_on_selector("#" + i, "e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }"); a = shot(); g.tap("#" + i); g.wait_for_timeout(900); z = shot()
            d = ImageChops.difference(a, z).point(lambda v: 255 if v > 24 else 0); d.paste(0, [int(r[0]) - 6, int(r[1]) - 6, int(r[2]) + 6, int(r[3]) + 6]); n = d.histogram()[255]
            if n < 400: snap(g, "tap-" + i)
            check(f"pressing {i} shows something", n >= 400, f"{n} pixels changed outside the button")
        print("not offered on the sample yard:", " ".join(quiet) or "none")
    for part in (pages, june, beds, laptop, taps1, taps2):
        if only and part.__name__ != only: continue
        try: part()
        except Exception as e: check(part.__name__ + " finished", False, str(e)[:300])
    check("no page errors", not errs, errs); b.close()
print("all good" if not bad else f"{bad} problems"); sys.exit(bad > 0)
