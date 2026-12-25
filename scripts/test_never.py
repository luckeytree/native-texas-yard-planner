"""Don't suggest this again: the plant leaves, something that fits takes its spots, every bed remembers, and it can be taken back.
Usage: python scripts/test_never.py [--shots DIR]"""
import functools, http.server, json, pathlib, sys, tempfile, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
box = lambda x, y, w, h: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
place = {"at": [32.78, -96.8], "zone": "8b", "region": {"l3": "32", "name": "Texas Blackland Prairies", "part": "", "state": "TX"}, "soil": {"kind": "clay", "word": "heavy clay", "name": "Houston Black", "ph": 7.9, "drain": "", "city": False}}
yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "turn": 0, "noGuide": True, "did": {"house": True}, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-24, -40, 50, 28)}, {"id": 2, "type": "fence", "name": "Fence", "tall": 6, "pts": [[-40, -12], [-40, 40], [40, 40], [40, -12]]}, {"id": 3, "type": "tree", "name": "Live oak", "kind": "liveoak", "evergreen": True, "x": -30, "y": 28, "r": 13, "tall": 24}, {"id": 4, "type": "bed", "name": "Corner", "mulch": 3, "soil": 0, "pts": [[-39, 14], [-34, 14], [-14, 30], [-8, 39], [-39, 39]]}, {"id": 5, "type": "bed", "name": "Sunny", "mulch": 3, "soil": 0, "pts": [[0, 8], [24, 8], [24, 16], [0, 16]]}]}
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    c = b.new_context(viewport={"width": 1366, "height": 900}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
    def snap(n): shots and g.screenshot(path=str(shots / (n + ".png")))
    tmp.write_text(json.dumps(yard), encoding="utf-8"); g.goto(url + "yard-map.html"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(1200)
    B = lambda: (g.wait_for_timeout(450), g.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.name === 'Corner')"))[1]
    def mix(): own = "JSON.stringify(JSON.parse(localStorage.getItem('yardMap')).objs.map(o => o.own || 0))"; n = g.evaluate(own); g.click("#f-mix"); g.wait_for_function("n => " + own + " !== n", arg=n, timeout=30000); return B()
    D = lambda: (g.wait_for_timeout(450), g.evaluate("JSON.parse(localStorage.getItem('yardMap'))"))[1]; bed = lambda n: [o for o in D()["objs"] if o["name"] == n][0]
    pickb = lambda n: (g.click(f"#list button[data-pick]:has-text('{n}')"), g.wait_for_timeout(200))
    pickb("Sunny"); check("nothing to rule out before a suggestion", g.locator("[data-never]").count() == 0); mix(); a = bed("Sunny"); k = g.locator("[data-never]").first.get_attribute("data-never"); n0 = [q for q in a["own"] if q["k"] != k]; check("each suggested plant can be ruled out", g.locator("[data-never]").count() == len(a["plants"]), a["plants"]); g.locator(".yours").scroll_into_view_if_needed(); snap("before")
    g.click(f"[data-never={k}]"); b2 = bed("Sunny"); new = [q for q in b2["plants"] if q not in a["plants"]]; check("it leaves and one plant takes over", k not in b2["plants"] and len(new) == 1, (k, "->", new, g.inner_text("#tip"))); check("the other plants stay put", [q for q in b2["own"] if q["k"] != new[0]] == n0); check("still explained as a suggestion", g.locator(".why").count() == 1); check("the keyboard keeps its place", g.evaluate("document.activeElement.id") == "nv-" + new[0], g.evaluate("document.activeElement.id")); snap("after"); vis = "k => { const b = document.getElementById('nv-' + k).closest('li').getBoundingClientRect(), p = (innerWidth > 800 ? document.getElementById('inspect') : document.documentElement).getBoundingClientRect(); return b.top >= Math.max(0, innerWidth > 800 ? p.top : 0) && b.bottom <= Math.min(innerHeight, innerWidth > 800 ? p.bottom : innerHeight); }"; check("its row is on screen and says what it replaced", g.evaluate(vis, new[0]) and "Replaced" in g.inner_text(f"li:has(#pl-{new[0]})"), g.inner_text(f"li:has(#pl-{new[0]})").replace(chr(10), " | "))
    seen = set(); [(mix(), seen.update(bed("Sunny")["plants"])) for _ in range(8)]; check("it stays out of new mixes", k not in seen, sorted(seen)); pickb("Corner"); [(mix(), seen.update(bed("Corner")["plants"])) for _ in range(5)]; check("in every bed", k not in seen)
    g.reload(); g.wait_for_timeout(1200); check("and after a reload", D()["skip"] == [k]); pickb("Sunny"); check("the choice is easy to find", g.is_visible(f"[data-again={k}]")); g.locator("#mixMore").scroll_into_view_if_needed(); snap("choices")
    g.evaluate("document.getElementById('allPlants').open = true"); g.wait_for_timeout(100); r = g.inner_text(f"li:has(#pl-{k})"); check("the full list says so, and you can still pick it", "said not to suggest" in r and g.is_enabled(f"#pl-{k}"), r.replace(chr(10), " | "))
    g.click(f"[data-again={k}]"); check("it can be taken back", D().get("skip") == [] and g.locator("[data-again]").count() == 0, g.inner_text("#tip"))
    mix(); own = bed("Sunny"); k = own["plants"][0]; g.click(f"[data-never={k}]"); g.wait_for_timeout(200); g.keyboard.press("Control+z"); check("undo brings its plants back", k in bed("Sunny")["plants"] and D()["skip"] == [k])
    for _ in range(60):
        if not g.locator("[data-never]").count(): break
        g.locator("[data-never]").first.click(); g.wait_for_timeout(60)
    check("ruling out plant after plant ends cleanly", len(D()["skip"]) > 5, (len(D()["skip"]), g.inner_text("#tip"))); snap("many")
    for w in (901, 1024, 1150):
        g.set_viewport_size({"width": w, "height": 768}); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(1000); pickb("Sunny"); q = g.evaluate("(() => { const a = document.querySelector('#map g[data-id] polygon[stroke-width=\"4\"]').getBoundingClientRect(), b = document.getElementById('inspect').getBoundingClientRect(); return [a.left, a.right, b.left, document.getElementById('map').getBoundingClientRect().left]; })()"); check(f"at {w} wide the bed shows beside its options", (q[0] + q[1]) / 2 < q[2] and min(q[1], q[2]) - max(q[0], q[3]) > (q[1] - q[0]) * 0.6, [round(x) for x in q]); snap(f"w{w}")
    g.set_viewport_size({"width": 1366, "height": 900})
    ph = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True).new_page(); ph.on("pageerror", lambda e: errs.append("phone " + str(e))); ph.goto(url + "yard-map.html"); ph.set_input_files("#open", str(tmp)); ph.wait_for_timeout(1000); ph.tap("#list button[data-pick]:has-text('Sunny')"); ph.tap("#f-mix"); ph.wait_for_selector("[data-never]", timeout=90000); ph.wait_for_timeout(300); s = ph.locator("[data-never]").first; s.scroll_into_view_if_needed(); check("big enough to tap on a phone", s.bounding_box()["height"] >= 24 and ph.evaluate("document.documentElement.scrollWidth") <= 390, s.bounding_box()); shots and ph.screenshot(path=str(shots / "phone.png")); ph.locator("[data-never]").last.tap(); ph.wait_for_timeout(300); r = ph.locator("li:has(.took)"); check("on a phone too", r.count() == 1 and ph.evaluate(vis, r.locator("[data-never]").get_attribute("data-never"))); shots and ph.screenshot(path=str(shots / "phone-after.png"))
    y2 = json.loads(json.dumps(yard)); y2["skip"] = ["yaupon", "nope"]; y2["objs"].append({"id": 9, "type": "bed", "name": "Hedge", "mulch": 3, "soil": 0, "plants": ["boxwood"], "pts": box(0, 24, 20, 6)}); tmp.write_text(json.dumps(y2), encoding="utf-8"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(1000); pickb("Hedge"); check("a ruled-out native isn't offered as a swap either", D()["skip"] == ["yaupon"] and g.locator("[data-swap$=yaupon]").count() == 0); g.click("[data-again=yaupon]"); check("until it's allowed again", g.locator("[data-swap$=yaupon]").count() == 1)
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
