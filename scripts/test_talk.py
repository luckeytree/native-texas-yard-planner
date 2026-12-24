"""June's words type out: fast, finished by a tap, whole for a screen reader, never holding up a button, and off for anyone who asked for less motion.
Usage: python scripts/test_talk.py [--shots DIR]"""
import functools, http.server, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None; ok = True
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, good, more=""):
    global ok; ok = ok and bool(good); print("PASS" if good else "FAIL", n, "" if good else more, flush=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
LEFT = "(() => { const h = CSS.highlights.get('unsaid'); return h ? [...h].map(r => r.toString()).join('|').length : 0; })()"
WATCH = """() => { window.log = []; const L = document.getElementById('lesson'); (function f() { const p = L.querySelector('.who p'); if (p) log.push([performance.now(), p.textContent, (h => h ? [...h][0].toString().length : 0)(CSS.highlights.get('unsaid')), Math.round(L.getBoundingClientRect().height)]); requestAnimationFrame(f); })(); }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge"); errs = []
    def page(**k):
        g = b.new_context(viewport={"width": 412, "height": 800}, has_touch=True, is_mobile=True, **k).new_page(); g.set_default_timeout(9000); g.on("pageerror", lambda e: errs.append(str(e))); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g.goto(url); g.wait_for_timeout(500); return g
    g = page(); g.evaluate(WATCH); g.tap("#helloLesson"); g.wait_for_timeout(2600); g.tap("#lesson .go"); g.wait_for_timeout(300); shots and g.screenshot(path=str(shots / "typing.png")); g.wait_for_timeout(1700); log = g.evaluate("log")
    text = "First, is it too shady? Let's see how much sun that corner gets."; row = [r for r in log if r[1] == text]
    typed = [r for r in row if r[2]]; ms = typed[-1][0] - typed[0][0] if typed else 0
    check("the line types out in about half a second", typed and 350 < ms < 1300, ms); check("the whole line is there from the first moment", row and row[0][1] == text and row[0][2] > 40, row[:1]); check("the box never changes size while it types", len({r[3] for r in row}) == 1, {r[3] for r in row}); check("it finishes", g.evaluate(LEFT) == 0)
    g.tap("#lesson .prev"); g.wait_for_timeout(60); mid = g.evaluate(LEFT); g.locator("#lesson .who p").tap(); done = g.evaluate(LEFT); check("a tap finishes the line", mid > 0 and done == 0, (mid, done))
    g.tap("#lesson .go"); g.wait_for_timeout(40); mid = g.evaluate(LEFT); g.tap("#sunBtn"); g.wait_for_selector("#lesson .go"); check("you can do the step before she's done talking", mid > 0, mid); g.tap("#lesson .go"); g.wait_for_timeout(1500)
    n = g.evaluate("log.length"); g.tap("[data-tool=bed]"); g.wait_for_timeout(500); again = [r for r in g.evaluate(f"log.slice({n})") if r[2]]; check("she doesn't repeat herself when only the instruction changes", not again, again[:1])
    g.tap("#lesson .leave"); g.wait_for_timeout(200); check("leaving stops it", g.evaluate(LEFT) == 0)
    g = page(reduced_motion="reduce"); g.tap("#helloLesson"); check("less motion: the line is just there", g.evaluate(LEFT) == 0)
    check("no page errors", not errs, errs[:2]); b.close()
srv.shutdown(); sys.exit(0 if ok else 1)
