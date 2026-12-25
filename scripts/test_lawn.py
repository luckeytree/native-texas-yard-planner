"""Replace some lawn: the path from the first screen, the seed amounts, the dates, the printout and the 3D view. Run from the project root."""
import sys, json, threading, functools, http.server, pathlib
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"; ok = True; errs = []
def check(name, good, got=""):
    global ok; ok = ok and bool(good); print("PASS" if good else "FAIL", name, ":", got if got != "" else "")
yard = {"app": "yard-map", "v": 1, "did": {"house": True}, "origin": {"lat": 32.82, "lon": -96.72}, "lawn": "bermuda", "goal": "lawn", "objs": [{"id": 1, "type": "house", "name": "House", "pts": [[-20, -10], [20, -10], [20, 15], [-20, 15]]}, {"id": 2, "type": "fence", "name": "Back fence", "tall": 6, "pts": [[-40, -60], [40, -60]]}, {"id": 3, "type": "tree", "name": "Oak", "kind": "liveoak", "x": 34, "y": -30, "r": 14, "tall": 35}]}
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    def page(doc=None, **k):
        c = b.new_context(**k); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.set_default_timeout(15000)
        g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); c.add_init_script("if (!localStorage.getItem('yardTips')) { localStorage.setItem('yardTips', JSON.stringify({undo:1,mix:1,lock:1,save:1})); const d = " + json.dumps(json.dumps(doc) if doc else "") + "; if (d) localStorage.setItem('yardMap', d); }"); g.goto(url); return g
    D = lambda g: json.loads(g.evaluate("localStorage.getItem('yardMap')")); L = lambda g: [o for o in D(g)["objs"] if o["type"] == "lawn"]
    snap = lambda g, n: shots and g.screenshot(path=str(shots / (n + ".png")))
    g = page(viewport={"width": 1440, "height": 900}); g.click("#helloMine"); check("setup offers it", g.is_visible("[data-goal=lawn]"), g.inner_text("[data-goal=lawn]")); snap(g, "first")
    g = page(yard, viewport={"width": 1440, "height": 900}); g.wait_for_timeout(600)
    check("the steps are its own", "Mark the part to replace" in g.inner_text("body") and "Pick what goes there" in g.inner_text("body")); g.locator("[data-step]", has_text="Mark the part").first.click()
    m = g.locator("#map").bounding_box(); P = lambda x, y: g.evaluate("([x, y]) => { const s = document.getElementById('map'), h = [...s.querySelectorAll('polygon')][0].getBoundingClientRect(); return [h.x + (x + 20) / 40 * h.width, h.y + (y + 10) / 25 * h.height]; }", [x, y])
    a, z = P(-30, -45), P(10, -20); g.mouse.move(*a); g.mouse.down(); g.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, steps=4); g.mouse.move(*z, steps=4); g.mouse.up(); g.wait_for_timeout(300)
    o = L(g)[0]; check("dragging marks an area", len(L(g)) == 1 and len(o["pts"]) == 4, o["name"]); snap(g, "marked")
    g.select_option("#f-turf", "mix"); g.wait_for_timeout(2500); t = g.inner_text("#detail"); snap(g, "mix"); check("it says how much seed", "Seed to buy: about 3 pounds" in t, t[t.find("Seed to"):][:60]); check("the grass you named is filled in", L(g)[0]["prep"]["grass"] == "bermuda"); check("sowing has a month", "Plan to sow in " in t, t[t.find("Plan to sow"):][:40])
    g.locator("#prepMore").scroll_into_view_if_needed(); snap(g, "steps")
    g.select_option("#f-turf", "meadow"); t = g.inner_text("#detail"); check("a meadow takes less seed", "ounces" in t[t.find("Seed to"):][:60], t[t.find("Seed to"):][:60]); check("it's sown in fall", any(q in t for q in ("sow in September", "sow in October", "sow in November")))
    g.select_option("#f-light", "shade"); g.wait_for_timeout(200); check("shade is refused plainly", "too shady" in g.inner_text("#detail") and g.is_visible("#f-asbed")); snap(g, "shade")
    g.click("#f-asbed"); g.wait_for_timeout(300); check("it can become a bed", not L(g) and D(g)["objs"][-1]["type"] == "bed" and g.is_visible("#f-mix"), [[o["type"] for o in D(g)["objs"]], g.locator("#f-mix").count(), g.inner_text("#h-detail")]); snap(g, "asbed"); g.click("#undo"); g.wait_for_timeout(300); check("undo brings the lawn back", len(L(g)) == 1)
    g.click(f"#list [data-pick]:has-text('{L(g)[0]['name']}')"); g.select_option("#f-light", ""); g.click("#f-list"); t = g.inner_text("#paper"); check("the printout has the seed and the first year", "seed mix" in t.lower() and "The first year" in t and "Plan to sow in" in t, t[:0]); g.locator("#paper").screenshot(path=str(shots / "paper.png")) if shots else 0; check("no plants needed for a list", "undefined" not in t and "NaN" not in t)
    g.keyboard.press("Escape"); g.wait_for_timeout(200)
    if g.is_visible("#paper"): g.locator("#paper button", has_text="Close").first.click()
    g.click("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(3000); snap(g, "view-meadow"); g.select_option("#vWhen", "1"); g.wait_for_timeout(700); snap(g, "view-meadow-winter")
    g.select_option("#vWhen", "7"); g.click("#toPlan"); g.click(f"#list [data-pick]:has-text('{L(g)[0]['name']}')"); g.select_option("#f-turf", "buffalo"); g.click("#toView"); g.wait_for_timeout(2500); snap(g, "view-buffalo")
    g.reload(); g.wait_for_timeout(500); check("it's still there after a reload", L(g)[0]["turf"] == "buffalo")
    n = g.evaluate("(async () => { const d = JSON.parse(localStorage.getItem('yardMap')), t = await YardShare.pack(d), u = await YardShare.unpack(t); return u.objs.find(o => o.type === 'lawn').turf; })()"); check("a shared link keeps it", n == "buffalo", n)
    k = page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); k.click("#helloMine"); snap(k, "phone-first"); r = k.evaluate("(() => { const e = document.querySelector('#hello'), b = e.getBoundingClientRect(); return [b.top, b.bottom, e.scrollHeight, e.clientHeight, innerHeight]; })()"); check("the first screen still works on a phone", r[2] <= r[3] + 2 and k.evaluate("document.documentElement.scrollWidth <= innerWidth"), r)
    k = page(D(g), viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); k.wait_for_timeout(500); k.locator(f"#list [data-pick]:has-text('{L(g)[0]['name']}')").tap(); k.wait_for_timeout(300); k.evaluate("document.getElementById('f-turf').scrollIntoView({block: 'center'})"); snap(k, "phone-panel"); check("nothing runs off the phone", k.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
