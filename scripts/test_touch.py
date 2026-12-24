"""Editing by finger: pan before picking, drag a corner with the magnifier, step buttons, and View controls that never run off the side.
Usage: python scripts/test_touch.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
box = lambda x, y, w, h: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "turn": 0, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-20, -26, 40, 26)}, {"id": 2, "type": "bed", "name": "Bed 1", "pts": box(-12, 6, 24, 12), "own": [{"k": "susan", "x": 0, "y": 12}], "plants": ["susan"]}, {"id": 3, "type": "tree", "name": "Oak", "x": 24, "y": 24, "r": 8}]}
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"; tmp.write_text(json.dumps(yard), encoding="utf-8")
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    for w, h in ((375, 667), (320, 568), (820, 1180)):
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); cdp = c.new_cdp_session(g)
        def snap(n): shots and g.screenshot(path=str(shots / f"{w}-{n}.png"))
        def touch(kind, *P): cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(P)]}); g.wait_for_timeout(40)
        def drag(a, z, end=True):
            touch("touchStart", a)
            for i in range(1, 7): touch("touchMove", (a[0] + (z[0] - a[0]) * i / 6, a[1] + (z[1] - a[1]) * i / 6))
            if end: touch("touchEnd")
        O = lambda i: (g.wait_for_timeout(350), g.evaluate("i => JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.id === i)", i))[1]
        at = lambda s: g.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }", s)
        g.goto(url + "yard-map.html"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(900); g.evaluate("scrollTo(0, document.querySelector('.stage').offsetTop)"); g.wait_for_timeout(200)
        coach = lambda: g.locator("#coachOk").count() and g.locator("#coachOk").is_visible() and g.locator("#coachOk").tap()
        coach(); bed = at('#map g[data-id="2"] polygon'); was = O(2)["pts"]
        drag(bed, (bed[0] + 40, bed[1] + 20)); now = at('#map g[data-id="2"] polygon'); check(f"{w}: a finger on a bed nobody picked moves the map, not the bed", O(2)["pts"] == was and abs(now[0] - bed[0] - 40) < 8, now)
        side = lambda: [now[0] + 40 * (w / 375) ** 0.5, now[1] - 8]
        g.touchscreen.tap(*side()); g.wait_for_timeout(250); coach(); check(f"{w}: a tap picks it", g.locator("#h-detail").inner_text() == "Bed 1", g.locator("#h-detail").inner_text())
        big = g.evaluate("Math.min(...[...document.querySelectorAll('#map [data-v][fill=transparent]')].map(n => n.getBoundingClientRect().width))"); check(f"{w}: corners have room for a fingertip", big >= 43.9, big)
        g.evaluate("scrollTo(0, document.querySelector('.stage').offsetTop)"); g.wait_for_timeout(200)
        v = at('#map [data-v="3"]:not([fill=transparent])'); drag((v[0] + 12, v[1] + 9), (v[0] + 42, v[1] + 34), end=False)
        L = g.evaluate("(() => { const l = document.getElementById('loupe'), r = l.getBoundingClientRect(), m = document.getElementById('map').getBoundingClientRect(); return { on: !l.hasAttribute('hidden'), in: r.left >= m.left - 1 && r.right <= m.right + 1 && r.top >= m.top - 1 && r.bottom <= m.bottom + 1, x: r.x, y: r.y, b: r.bottom, r: r.right }; })()"); snap("loupe")
        clear = not (L["x"] < v[0] + 42 < L["r"] and L["y"] < v[1] + 34 < L["b"]); check(f"{w}: the magnifier shows, inside the map and clear of the finger", L["on"] and L["in"] and clear, L)
        touch("touchEnd"); check(f"{w}: the corner moved and the magnifier went away", O(2)["pts"][3] != was[3] and O(2)["pts"][0] == was[0] and g.locator("#loupe").evaluate("n => n.hasAttribute('hidden')"), O(2)["pts"][3])
        n0 = O(2)["pts"][0]; g.evaluate("document.querySelector('.nudge').scrollIntoView({ block: 'center' })"); snap("panel"); g.locator('[data-nudge="1,0"]').tap(); g.locator('[data-nudge="1,0"]').tap(); g.locator('[data-nudge="0,-1"]').tap(); n1 = O(2)["pts"]
        sz = g.locator('[data-nudge="1,0"]').bounding_box(); check(f"{w}: step buttons move it a foot at a time", sz["width"] >= 43.9 and sz["height"] >= 43.9, (n0, n1[0]))
        g.evaluate("document.getElementById('undo').click()"); check(f"{w}: Undo takes back one step", O(2)["pts"] != n1)
        g.evaluate("() => { window.menus = []; window.ends = 0; addEventListener('contextmenu', e => menus.push(e.defaultPrevented)); document.getElementById('map').addEventListener('pointercancel', () => ends++); scrollTo(0, document.querySelector('.stage').offsetTop); }"); g.wait_for_timeout(200)
        q = at('#map [data-v="2"]:not([fill=transparent])'); v2 = O(2)["pts"][2]; touch("touchStart", q); g.wait_for_timeout(1100); touch("touchMove", (q[0] - 8, q[1] - 6)); touch("touchMove", (q[0] - 16, q[1] - 12)); touch("touchEnd"); g.evaluate("document.getElementById('map').dispatchEvent(new PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType: 'touch' }))"); M = g.evaluate("[menus, ends]") # a test browser never sends the phone's own long press, so send one
        check(f"{w}: holding a corner still, then moving it, never opens the phone's picture menu", M[0] and all(M[0]) and not M[1] and O(2)["pts"][2] != v2, (M, v2, O(2)["pts"][2]))
        over = g.evaluate("document.documentElement.scrollWidth - innerWidth"); check(f"{w}: nothing runs off the side", over <= 0, over); c.close()
    for w, h in ((1366, 768), (1210, 800), (1100, 768), (1024, 768), (900, 700), (683, 384)):
        c = b.new_context(viewport={"width": w, "height": h}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(url + "yard-map.html"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(800); g.click("#toView"); g.wait_for_timeout(1800)
        for mode in ("above", "standing"):
            if mode == "standing": g.click("#vWalk"); g.wait_for_timeout(900)
            m = g.evaluate("(() => { const V = document.getElementById('view').getBoundingClientRect(), B = document.getElementById('viewBar').getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, out: [...document.querySelectorAll('#viewBar button, #viewBar input, #viewBar select')].filter(n => n.offsetParent && n.getBoundingClientRect().right > innerWidth).length, tall: Math.max(...[...document.querySelectorAll('#viewBar button')].filter(n => n.offsetParent).map(n => n.getBoundingClientRect().height)), clear: B.top >= V.bottom - 1, pic: V.height }; })()")
            check(f"{w}x{h} {mode}: View controls fit under the picture", m["over"] <= 0 and not m["out"] and m["tall"] < 52 and m["clear"] and m["pic"] > 150, m); shots and g.screenshot(path=str(shots / f"view-{w}-{mode}.png"))
        g.click("#vYear"); g.wait_for_timeout(300); g.click("#vYear"); check(f"{w}: the tip still says how to look around", "look around" in g.locator("#tip").inner_text(), g.locator("#tip").inner_text()[:60]); c.close()
    check("no page errors", not errs, errs[:3]); b.close()
sys.exit(0 if ok else 1)
