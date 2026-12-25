"""June's lesson, done out of order: suggesting early, resizing or moving her bed, a bed in the wrong place, Undo. She must never ask for a button that isn't there.
Usage: python scripts/test_lesson_order.py [--shots DIR]"""
import functools, http.server, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d).replace("\n", " ")[:240])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def start(**k):  # as far as step 2, with Bed picked; returns the page and the middle of the dashed box
        g = b.new_context(**(k or {"viewport": {"width": 1366, "height": 900}})).new_page(); g.set_default_timeout(15000); g.on("pageerror", lambda e: errs.append(str(e))); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g.goto(url); g.wait_for_timeout(300)
        g.click("#helloLesson"); g.wait_for_timeout(300); g.click("#lesson .go"); g.wait_for_timeout(150); g.click("#sunBtn"); nxt(g); g.click("[data-tool=bed]"); g.wait_for_timeout(150); r = g.evaluate("(() => { const r = document.getElementById('markBox').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()"); return g, r
    said = lambda g: g.inner_text("#lesson")
    def nxt(g): g.wait_for_selector("#lesson .go"); g.click("#lesson .go"); g.wait_for_timeout(300)
    def mix(g): own = "JSON.stringify([...document.querySelectorAll('[data-plant]:checked')].map(e => e.dataset.plant))"; n = g.evaluate(own); g.click("#f-mix"); g.wait_for_function("n => JSON.stringify([...document.querySelectorAll('[data-plant]:checked')].map(e => e.dataset.plant)) !== n", arg=n); g.wait_for_timeout(300)
    def size(g, a, c): g.fill("#f-long", a); g.press("#f-long", "Tab"); g.fill("#f-short", c); g.press("#f-short", "Tab"); g.wait_for_timeout(300)
    # she asks only for what the button says
    names = lambda g: g.evaluate("(() => { const m = document.getElementById('f-mix'), t = document.getElementById('lesson').innerText; return !m || !/Suggest a planting|Try another mix/.test(t) || t.includes(m.textContent); })()")
    g, m = start(); g.mouse.click(*m); g.wait_for_timeout(300); mix(g); nxt(g); check("suggested early: she moves on", "light back there" in said(g) and g.locator("#lesson .go").count() == 1, said(g)); g.context.close()
    g, m = start(); g.mouse.click(*m); nxt(g); size(g, "40", "20"); check("a resized bed is still hers", names(g) and "Suggest a planting" in said(g), said(g)); mix(g); check("and she sees it planted", g.locator("#lesson .go").count() == 1, said(g)); snap = shots and g.screenshot(path=str(shots / "resized.png")); nxt(g); check("then Biscuit", "Biscuit" in said(g), said(g))
    g.evaluate("(() => { const e = document.getElementById('f-safe'); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); })()"); g.wait_for_timeout(300); check("she names the button that's there", names(g), said(g)); g.context.close()
    g, m = start(); g.mouse.click(*m); nxt(g); mix(g); g.click("#undo"); g.wait_for_timeout(300); nxt(g); g.evaluate("(() => { const e = document.getElementById('f-safe'); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); })()"); g.wait_for_timeout(300); check("after Undo too", names(g) and "Suggest a planting" in said(g), said(g)); g.context.close()
    g, m = start(); g.mouse.move(m[0] + 260, m[1] + 260); g.mouse.down(); g.mouse.move(m[0] + 380, m[1] + 340, steps=6); g.mouse.up(); g.wait_for_timeout(300); check("a bed in the wrong place: she says so", "still bare" in said(g), said(g)); shots and g.screenshot(path=str(shots / "wrong.png")); g.click("[data-tool=bed]"); g.mouse.click(*m); g.wait_for_timeout(300); check("then the right one counts", g.locator("#lesson .go").count() == 1, said(g)); g.context.close()
    k, m = start(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); k.touchscreen.tap(*m); k.wait_for_timeout(300); mix(k); nxt(k); check("early on a phone", "light back there" in said(k) and k.locator("#lesson .go").count() == 1, said(k)); shots and k.screenshot(path=str(shots / "phone.png"))
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
