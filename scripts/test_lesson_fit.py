"""At every lesson step, on six screen sizes and with the biggest text: is the thing June or Pearl points at on screen, uncovered, and is their card on screen too?
Usage: python scripts/test_lesson_fit.py [d l t p w z b] [--shots DIR]"""
import functools, http.server, json, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; A = sys.argv[1:]; shots = pathlib.Path(A[A.index("--shots") + 1]) if "--shots" in A else None
if shots: shots.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
VP = {"d": ((1440, 900), False), "l": ((1024, 768), False), "t": ((820, 1180), True), "p": ((390, 844), True), "w": ((844, 390), True), "z": ((640, 400), False), "b": ((412, 800), True)}; ok = True
SEE = """() => { const free = e => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || (e.labels && [...e.labels].some(l => l.contains(h)))) ? 'ok' : 'hidden by ' + (h ? h.id || h.className || h.tagName : 'the edge'); };
 const L = document.getElementById('lesson'), b = L.getBoundingClientRect(), g = L.querySelector('.go, .show'); return { lit: [...document.querySelectorAll('.lit')].map(e => [e.id || e.dataset.tool || e.dataset.pick, free(e)]), card: b.top >= 0 && b.bottom <= innerHeight + 1, clip: L.scrollHeight - L.clientHeight, btn: g ? free(g) : '-', wide: document.documentElement.scrollWidth - innerWidth, h: Math.round(b.height) }; }"""
def run(p, tag):
    global ok
    (w, h), touch = VP[tag]; b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); g = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", has_touch=touch, is_mobile=touch).new_page(); g.set_default_timeout(9000); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); errs = []; g.on("pageerror", lambda e: errs.append(str(e)))
    def look(n):
        global ok
        g.wait_for_timeout(450); s = g.evaluate(SEE); good = s["card"] and s["btn"] == "ok" and s["clip"] <= 1 and s["wide"] <= 0 and all(q[1] == "ok" for q in s["lit"]); ok = ok and good; print("PASS" if good else "FAIL", tag, n, json.dumps(s), flush=True)
        if shots: g.screenshot(path=str(shots / f"{tag}-{n}.png"))
    hit = lambda q: g.tap(q) if touch else g.click(q)
    def nxt(): g.wait_for_selector("#lesson .go"); g.wait_for_timeout(200); hit("#lesson .go")
    at = lambda x, y: g.evaluate("([x, y]) => __yardAt(x, y)", [x, y])
    def drag(a, z): g.mouse.move(*a); g.mouse.down(); g.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, steps=3); g.mouse.move(*z, steps=3); g.mouse.up()
    def clear(n, x, y): # is this spot of the map free to press?
        global ok
        q = at(x, y); f = g.evaluate("([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('#map') || (e ? e.id || e.className || e.tagName : 'edge'); }", q); ok = ok and f is True; print("PASS" if f is True else "FAIL", tag, n, "spot is free", f, [round(v) for v in q], flush=True); return q
    def grow(): # her elm has to be about as wide as the one in the picture
        g.wait_for_timeout(400); look("pearl3-size"); a = g.evaluate("(() => { const r = document.querySelector('#map [data-r]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()"); t = g.evaluate("(() => { const b = document.querySelector('#map image').getBoundingClientRect(); return b.width / 120 * 17; })()"); c = im("middle again", -34, 14); drag(a, [c[0] + t, a[1]])
    try:
        if tag == "b": g.goto(url.replace("yard-map", "learn")); g.evaluate("localStorage.setItem('yard-see-v1', JSON.stringify({ big: 2, strong: true }))")
        g.goto(url); g.wait_for_selector("#helloLesson"); g.wait_for_timeout(300)
        if shots: g.screenshot(path=str(shots / f"{tag}-first.png"))
        r = g.evaluate("(() => { const r = document.getElementById('helloLesson').getBoundingClientRect(); return Math.round(r.top + 44 - innerHeight); })()"); ok = ok and r <= 0; print("PASS" if r <= 0 else "FAIL", tag, "the tutorial is in sight on the first screen", r)
        hit("#helloLesson"); look("june0"); nxt(); look("june1"); hit("#sunBtn"); g.wait_for_selector("#lesson .go"); look("june1-yes"); nxt(); look("june2"); hit("[data-tool=bed]"); look("june2-tool"); drag(clear("bed corner", -13, -52), clear("bed corner", 3, -40)); look("june2-yes"); nxt(); look("june3"); hit("#f-mix"); g.wait_for_selector("#lesson .go", timeout=30000); look("june3-yes"); nxt(); look("june4")
        if not g.is_visible("#f-safe"): hit("#mixMore summary"); look("june4-open")
        g.check("#f-safe"); g.wait_for_timeout(500); look("june4-safe")
        if not g.query_selector("#lesson .go"): hit("#f-mix")
        nxt(); look("june5"); hit("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(1200); look("june5-view"); g.select_option("#vWhen", "10"); g.wait_for_timeout(500); nxt(); look("june6")
        if g.query_selector("#f-list") and g.is_visible("#f-list"): hit("#f-list"); g.wait_for_timeout(400); hit("#paperClose")
        g.wait_for_selector("[data-end=pearl]"); look("june-end"); hit("[data-end=pearl]"); g.wait_for_timeout(700); look("pearl0"); hit("#lesson .go"); look("pearl1")
        im = lambda n, x, y: clear(n, *g.evaluate("([x, y]) => { const b = JSON.parse(JSON.stringify(__yardBg())); return [b.x + (x / 120 + 0.5) * b.w, b.y + (y / 84 + 0.5) * b.h]; }", [x, y]))
        g.mouse.click(*im("driveway top", 32, -1)); g.mouse.click(*im("driveway end", 32, 39)); look("pearl1-scale"); g.fill("#scaleFt", "40"); hit("#scaleGo"); nxt(); look("pearl2"); hit("[data-tool=house]"); drag(im("house corner", -21, -13), im("house corner", 21, 15)); nxt(); look("pearl3"); hit("[data-tool=tree]"); g.wait_for_timeout(300); g.mouse.click(*im("middle of the elm", -34, 14)); grow(); nxt(); look("pearl4"); hit("#sunBtn"); nxt(); g.wait_for_selector("[data-end=own]"); look("pearl-end")
    except Exception as e: ok = False; print("FAIL", tag, str(e)[:400]); shots and g.screenshot(path=str(shots / f"{tag}-stuck.png"))
    if errs: ok = False; print("FAIL", tag, "page errors", errs[:3])
    b.close()
with sync_playwright() as p:
    for t in [a for a in A if a in VP] or VP: run(p, t)
srv.shutdown(); sys.exit(0 if ok else 1)
