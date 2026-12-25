"""The practice yards: June's corner start to finish, Pearl's picture, leaving partway, your own map untouched, and a phone.
Usage: python scripts/test_lesson.py [--shots DIR]"""
import functools, http.server, json, pathlib, sys, tempfile, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d).replace("\n", " ")[:240])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    def page(**k):
        g = b.new_context(**k).new_page(); g.set_default_timeout(15000); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(url); g.wait_for_timeout(500); return g
    g = page(viewport={"width": 1366, "height": 900}); snap = lambda n: shots and g.screenshot(path=str(shots / (n + ".png")))
    said = lambda: g.inner_text("#lesson"); lit = lambda: g.evaluate("[...document.querySelectorAll('.lit')].map(e => e.id || e.dataset.tool || e.dataset.pick || e.tagName).join()")
    def step(n, words, target):
        g.wait_for_timeout(250); check(f"step {n} asks", words in said() and f"Step {n} of" in said(), said()); check(f"step {n} points the way", lit() == target if target else lit() != "", lit()); snap(f"june{n}")
    def until(word):  # she answers once the view has redrawn, which takes longer on a slow computer
        try: g.wait_for_function("w => document.getElementById('lesson').innerText.includes(w)", arg=word, timeout=15000)
        except Exception: pass  # the check after this says what she said instead
    def nxt(words): g.wait_for_selector("#lesson .go", timeout=20000); g.wait_for_timeout(150); check("she answers", words in said(), said()); g.click("#lesson .go")
    snap("first"); g.click("#helloLesson"); g.wait_for_timeout(500); check("June says hello", "June" in said() and g.is_hidden("#hello") and g.evaluate("document.activeElement.classList.contains('go')"), said()); snap("june0"); g.click("#lesson .go")
    # Show me: a ring flashes on the thing, every time it's pressed, even when it's already in sight
    RING = "id => { const f = document.querySelector('.flash'), t = document.querySelector(id); if (!f || !t) return null; const a = f.getBoundingClientRect(), b = t.getBoundingClientRect(); return Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 3 && Math.abs(a.y + a.height / 2 - b.y - b.height / 2) < 3; }"
    def flashes(q, on, n): q.click("#lesson .show"); q.wait_for_timeout(330); check(n, q.evaluate(RING, on), q.evaluate("document.querySelectorAll('.flash').length"))
    step(1, "Sun layer", "sunBtn"); flashes(g, "#sunBtn", "Show me flashes the button"); snap("flash1"); flashes(g, "#sunBtn", "and again on a second press"); check("one ring at a time", g.locator(".flash").count() == 1); g.wait_for_timeout(2500); check("then it goes", g.locator(".flash").count() == 0)
    g.click("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(800); flashes(g, "#sunBtn", "from View it goes back to the button"); g.click("#sunBtn"); nxt("pecan")
    step(2, "dashed box", "bed"); flashes(g, "[data-tool=bed]", "Show me flashes Bed"); g.click("[data-tool=bed]"); flashes(g, "#markBox", "with Bed picked, it flashes the dashed box"); snap("flash2"); q = g.evaluate("(() => { const p = [...document.querySelectorAll('#map > polygon')].pop().getBoundingClientRect(); return [p.x, p.y, p.right, p.bottom]; })()"); c = g.locator("#lesson").bounding_box()
    check("June doesn't cover the box", c["y"] > q[3] or c["x"] > q[2] or c["x"] + c["width"] < q[0], [q, c]); g.mouse.move(q[0] + 4, q[1] + 4); g.mouse.down(); g.mouse.move(q[2] - 4, q[3] - 4, steps=6); g.mouse.up(); nxt("Undo")
    step(3, "Suggest a planting", "f-mix"); g.click("#f-mix"); nxt("light")
    step(4, "toxic", None); check("Biscuit shows up", "Biscuit" in said()); g.click("#mixMore summary") if not g.is_visible("#f-safe") else None; g.wait_for_timeout(150); g.check("#f-safe"); g.wait_for_timeout(400); snap("june4b")
    if not g.is_visible("#lesson .go"): check("then swap the toxic ones", "Try another mix" in said() and lit() == "f-mix", said()); g.click("#f-mix"); g.wait_for_timeout(600)
    nxt("no list catches"); step(5, "Press View", "toView"); g.click("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(1500); check("then the season", "Time of year" in said() and lit() == "vWhen", said()); snap("june5b"); g.select_option("#vWhen", "1"); until("winter"); check("winter gets a winter answer", "winter" in said() and "better than" not in said(), said()); g.select_option("#vWhen", "10"); until("fall"); check("fall too", "fall" in said(), said()); g.select_option("#vWhen", "4"); nxt("better")
    step(6, "shopping list", "f-list"); g.click("#f-list"); g.wait_for_timeout(300); check("the list opens over it", g.is_visible("#sheet")); g.click("#paperClose"); g.wait_for_timeout(400); check("a warm finish", "Thank you" in said() and g.locator("#lesson [data-end]").count() == 4, said()); snap("june-end")
    check("nothing was saved over your map", g.evaluate("(JSON.parse(localStorage.getItem('yardMap') || '{\"objs\":[]}').objs || []).length") == 0)
    g.click("[data-end=pearl]"); g.wait_for_timeout(900); check("Pearl brings a picture", "Pearl" in said(), said()); snap("pearl0"); g.click("#lesson .go"); g.wait_for_timeout(300)
    im = lambda x, y: g.evaluate("([x, y]) => { const b = document.querySelector('#map image').getBoundingClientRect(); return [b.x + (x / 120 + 0.5) * b.width, b.y + (y / 84 + 0.5) * b.height]; }", [x, y])
    g.mouse.click(*im(32, -1)); g.mouse.click(*im(32, 39)); g.wait_for_timeout(200); snap("pearl1"); g.fill("#scaleFt", "20"); g.click("#scaleGo"); g.wait_for_timeout(400); check("a wrong length gets a hint", "not quite" in said(), said())
    g.click("#lesson .show"); g.click("#scaleAgain"); g.mouse.click(*im(32, -1)); g.mouse.click(*im(32, 39)); g.fill("#scaleFt", "40"); g.click("#scaleGo"); nxt("knows"); g.wait_for_timeout(200); snap("pearl2")
    g.click("[data-tool=house]"); g.mouse.move(*im(-21, -13)); g.mouse.down(); g.mouse.move(*im(21, 15), steps=5); g.mouse.up(); nxt("house"); g.click("[data-tool=tree]"); g.mouse.click(*im(-34, 14)); g.wait_for_timeout(300); check("she asks for the elm's size", "white dot" in said() and not g.is_visible("#lesson .go"), said()); a = g.evaluate("(() => { const r = document.querySelector('#map [data-r]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()"); g.mouse.move(*a); g.mouse.down(); g.mouse.move(im(-19, 14)[0], a[1], steps=5); g.mouse.up(); nxt("kind of tree"); g.click("#sunBtn"); g.wait_for_timeout(1500); snap("pearl4"); nxt("There it is"); g.wait_for_timeout(200); check("then your own yard", "try yours" in said(), said())
    g.click("[data-end=own]"); g.wait_for_timeout(400); check("your own yard starts with the address", g.is_visible("#helloLoc") and g.is_hidden("#lesson"), g.inner_text("#hello")); snap("own")
    own = {"app": "yard-map", "v": 1, "noGuide": True, "objs": [{"id": 1, "type": "house", "name": "My house", "tall": 18, "pts": [[0, 0], [50, 0], [50, 30], [0, 30]]}]}; f = pathlib.Path(tempfile.mkdtemp()) / "y.json"; f.write_text(json.dumps(own), encoding="utf-8"); g.set_input_files("#open", str(f)); g.wait_for_timeout(700)
    g.click("#practice"); g.wait_for_timeout(400); g.click("#lesson .go"); g.wait_for_timeout(200); g.click("#sunBtn"); g.wait_for_timeout(300); g.click("#lesson .leave"); g.wait_for_timeout(600); check("leaving brings your map back", "My house" in g.inner_text("#list") and g.is_hidden("#lesson") and not g.evaluate("document.querySelector('.lit')"), g.inner_text("#list"))
    # drawn twice: she watches the bed you're on, and doesn't praise the other one
    t = page(viewport={"width": 1366, "height": 900}); t.click("#helloLesson"); t.wait_for_timeout(400); t.click("#lesson .go"); t.wait_for_timeout(200); t.click("#sunBtn"); t.wait_for_selector("#lesson .go"); t.click("#lesson .go"); t.wait_for_timeout(300)
    def draw(x0, y0, x1, y1): t.click("[data-tool=bed]"); t.mouse.move(x0, y0); t.mouse.down(); t.mouse.move(x1, y1, steps=6); t.mouse.up(); t.wait_for_timeout(300)
    q = t.evaluate("(() => { const p = [...document.querySelectorAll('#map > polygon')].pop().getBoundingClientRect(); return [p.x, p.y, p.right, p.bottom]; })()"); draw(q[0] + 4, q[1] + 4, q[2] - 4, q[3] - 4); t.wait_for_selector("#lesson .go"); draw(q[0] + 8, q[1] + 8, q[2] - 8, q[3] - 8)
    beds = t.evaluate("[...document.querySelectorAll('#list [data-pick]')].filter(e => /bed/i.test(e.textContent)).map(e => e.dataset.pick)"); t.click("#lesson .go"); t.wait_for_timeout(300); asks = t.inner_text("#lesson"); t.click(f'#list [data-pick="{beds[-1]}"]'); t.wait_for_timeout(300)
    check("two beds: she still asks for a planting", "Suggest a planting" in t.inner_text("#lesson") and t.locator("#lesson .go").count() == 0, [beds, asks, t.inner_text("#lesson")]); t.click("#f-mix"); t.wait_for_timeout(900); check("and sees it in the bed you're on", t.locator("#lesson .go").count() == 1 and "light" in t.inner_text("#lesson"), t.inner_text("#lesson"))
    t.context.close()
    k = page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); fits = "(() => { const h = document.getElementById('hello'); return [h.scrollHeight, h.clientHeight]; })()"; h = k.evaluate(fits); check("the first screen fits a phone", h[0] <= h[1] + 1, h); shots and k.screenshot(path=str(shots / "phone-first.png"))
    k.tap("#helloLesson"); k.wait_for_timeout(400); k.tap("#lesson .go"); k.wait_for_timeout(300); shots and k.screenshot(path=str(shots / "phone1.png")); flashes(k, "#sunBtn", "a phone flashes too"); shots and k.screenshot(path=str(shots / "phone-flash.png")); k.tap("#sunBtn"); k.wait_for_selector("#lesson .go"); k.tap("#lesson .go"); k.wait_for_timeout(300); shots and k.screenshot(path=str(shots / "phone2.png")); check("the dashed box shows on a phone", k.evaluate("(() => { const p = [...document.querySelectorAll('#map > polygon')].pop().getBoundingClientRect(), m = document.getElementById('map').getBoundingClientRect(); return p.top >= m.top - 5 && p.bottom <= m.bottom + 5 && p.left >= m.left - 5 && p.right <= m.right + 5; })()"))
    check("nothing runs off the phone", k.evaluate("document.documentElement.scrollWidth <= innerWidth")); print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
