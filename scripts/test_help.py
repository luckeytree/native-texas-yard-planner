"""The map offers one tip to someone who's stuck, and leaves everyone else alone. python scripts/test_help.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; bad = 0; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, good, d=""):
    global bad; bad += not good; print(("ok   " if good else "FAIL ") + n, "" if good else str(d)[:300])
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
Y = {"app": "yard-map", "v": 1, "goal": "bed", "blank": True, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": [[0, 0], [50, 0], [50, 30], [0, 30]]}]}
SEEN = {"undo": 1, "mix": 1, "lock": 1, "save": 1}
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def tab(yard=Y, tips=SEEN, w=1366, h=768, **k):
        c = b.new_context(viewport={"width": w, "height": h}, **k); c.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.clock.install(); g.goto(U)
        g.evaluate("([y,t])=>{localStorage.setItem('yardMap',JSON.stringify(y));localStorage.setItem('yardTips',JSON.stringify(t))}", [yard, tips]); g.reload(); g.clock.run_for(800); return g
    said = lambda g: g.inner_text("#coach") if g.is_visible("#coach") else ""
    def empty(g, n, gap=1500):
        q = g.locator("#map").bounding_box()
        for i in range(n):
            if said(g): return
            (g.touchscreen.tap if q["width"] < 500 else g.mouse.click)(q["x"] + 130 + i * 6, q["y"] + q["height"] - 14); g.clock.run_for(gap)
    snap = lambda g, n: shots and g.screenshot(path=str(shots / f"{n}.png"))
    def swap(g, n):  # change the name of the house, then take it back
        for i in range(n): g.evaluate("i=>{const L=document.querySelector('#list [data-pick]');L.click();const f=document.getElementById('f-name');f.value='House '+i;f.dispatchEvent(new Event('change',{bubbles:true}));f.dispatchEvent(new Event('blur'))}", i); g.clock.run_for(100)
    def pull(g, n):  # drag a corner of the house, a little further each time
        g.locator('#list [data-pick]').first.click(); g.evaluate('scrollTo(0, 0)'); g.clock.run_for(100)
        for i in range(n): r = g.locator('#map [data-v="0"]').last.bounding_box(); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2; g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + 8, y + 9, steps=3); g.mouse.up(); g.clock.run_for(100)
    # tapping where nothing happens
    g = tab(); empty(g, 3); check("three taps on nothing: quiet", not said(g), said(g)); empty(g, 2); check("four: it says how to add something", "First pick what it is" in said(g), said(g)); snap(g, "tap")
    check("it doesn't take the keyboard", not g.evaluate("document.getElementById('coach').contains(document.activeElement)")); g.click("#coachOk"); check("Start a bed picks the Bed tool", g.get_attribute("[data-tool=bed]", "aria-pressed") == "true" and not said(g), g.get_attribute("[data-tool=bed]", "class")); g.keyboard.press("Escape"); g.clock.run_for(60000); empty(g, 6); check("only one offer a visit", not said(g), said(g)); g.context.close()
    g = tab(); empty(g, 5); was = bool(said(g)); q = g.locator("#map").bounding_box(); g.mouse.click(q["x"] + 300, q["y"] + q["height"] - 20); g.clock.run_for(200); check("a tap anywhere else closes it", was and not said(g), said(g)); check("and doesn't turn tips off for good", "help" not in (g.evaluate("localStorage.getItem('yardTips')") or "")); g.context.close()
    # don't offer again lasts
    g = tab(); empty(g, 5); g.click("#coachOff"); check("Don't offer again closes it", not said(g)); g.reload(); g.clock.run_for(800); empty(g, 6); check("and it never asks again", not said(g), said(g)); g.context.close()
    g = tab(tips={**SEEN, "off": 1}); empty(g, 6); check("someone who turned tips off is left alone", not said(g), said(g)); g.context.close()
    # undo over and over
    g = tab(); swap(g, 6)
    for i in range(5): g.click("#undo"); g.clock.run_for(900)
    check("undoing a name says nothing about shapes", not said(g), said(g)); g.context.close()
    g = tab(); pull(g, 6)
    for i in range(3): g.click("#undo"); g.clock.run_for(900)
    check("three undos: quiet", not said(g), said(g)); g.click("#undo"); g.clock.run_for(200); check("a fourth: it says how to fix a shape", "drag its corners" in said(g), said(g)); snap(g, "undo"); g.click("#coachOk"); check("Show me selects that shape", g.locator("#h-detail").count() == 1 and "House" in g.inner_text("#h-detail"), g.inner_text("#detail")[:80]); g.context.close()
    # busy and getting nowhere
    g = tab()
    for i in range(24):
        if said(g): break
        g.locator("#list [data-pick]").first.click(); g.clock.run_for(5000)
    check("a minute and a half of tapping with no change: it names the next step", "Next on your list" in said(g) and "undefined" not in said(g), said(g)); check("not before then", i >= 17, i); snap(g, "step"); g.click("#coachOk"); g.clock.run_for(300); check("Show me goes there", not said(g)); g.context.close()
    # left alone: reading, a lesson, the sample yard
    g = tab()
    for i in range(12): g.locator("#list [data-pick]").first.click(); g.clock.run_for(40000)
    check("a tap every 40 seconds is just reading", not said(g), said(g)); g.context.close()
    g = tab(); g.evaluate("document.getElementById('demo').click()"); g.click("#nameForm [type=submit]"); g.clock.run_for(500); empty(g, 8); check("the sample yard stays quiet", not said(g), said(g)); g.context.close()
    g = tab(); g.evaluate("document.getElementById('practice').click()"); g.click("#nameForm [type=submit]"); g.clock.run_for(3000); empty(g, 8); check("so does June's lesson", not said(g), said(g)); g.context.close()
    # phones
    for w, h, big in ((375, 667, 0), (320, 640, 2)):
        g = tab(w=w, h=h, has_touch=True, is_mobile=True)
        if big: g.evaluate("localStorage.setItem('yard-see-v1','{\"big\":2}')"); g.reload(); g.clock.run_for(800)
        empty(g, 6); r = g.locator("#coach").bounding_box(); check(f"{w}: the tip fits the screen", r and r["x"] >= 0 and r["x"] + r["width"] <= w and r["y"] >= 0 and r["y"] + r["height"] <= h, r); check(f"{w}: and says tap", said(g) and "click" not in said(g).lower(), said(g)); check(f"{w}: buttons are easy to hit", g.evaluate("[...document.querySelectorAll('#coach button')].every(b=>b.getBoundingClientRect().height>=44)")); snap(g, f"phone-{w}"); r = g.locator("[data-tool=bed]").bounding_box(); check(f"{w}: the Bed button it names is in view", r["x"] >= 0 and r["x"] + r["width"] <= w, r); g.tap("#coachOk"); g.clock.run_for(300); r = g.locator("[data-tool=bed]").bounding_box(); check(f"{w}: Show me brings the Bed button into view", r["x"] >= 0 and r["x"] + r["width"] <= w and r["y"] >= 0, r); snap(g, f"phone-{w}-after"); g.context.close()
    for w, h, big in ((375, 667, 0), (320, 640, 2)):  # the undo tip leaves the shape in view, and Show me shows every corner
        g = tab(w=w, h=h, has_touch=True, is_mobile=True)
        if big: g.evaluate("localStorage.setItem('yard-see-v1','{\"big\":2}')"); g.reload(); g.clock.run_for(800)
        pull(g, 5)
        for i in range(4): g.locator("#undo").scroll_into_view_if_needed(); g.tap("#undo"); g.clock.run_for(700)
        c = g.locator("#coach").bounding_box(); m = g.locator("#map").bounding_box(); check(f"{w}: the undo tip sits low", "drag its corners" in said(g) and c["y"] + c["height"] > h - 20, [said(g), c]); snap(g, f"undo-{w}"); g.tap("#coachOk"); g.clock.run_for(400)
        m = g.locator("#map").bounding_box(); t = g.locator("#tip").bounding_box(); top = max(m["y"], t["y"] + t["height"] if t["y"] < m["y"] + 40 else m["y"]); V = g.evaluate("[...document.querySelectorAll('#map [data-v]')].map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.right,r.bottom]})")
        check(f"{w}: every corner can be reached", len(V) >= 4 and all(v[0] >= 0 and v[2] <= w and v[1] >= top - 1 and v[3] <= min(h, m["y"] + m["height"]) for v in V), [top, m, V]); snap(g, f"undo-{w}-after"); g.context.close()
    check("no errors on the page", not errs, errs[:3]); b.close()
srv.shutdown(); print(bad, "problems"); sys.exit(1 if bad else 0)
