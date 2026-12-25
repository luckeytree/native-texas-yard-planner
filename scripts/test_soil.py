"""The soil triangle and the jar test: survey only, a jar, bad input, undo by removing it, a reload, dark mode and a phone.
Usage: python scripts/test_soil.py [--shots DIR]"""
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
yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "turn": 0, "noGuide": True, "did": {"house": True}, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-24, -40, 50, 28)}, {"id": 2, "type": "fence", "name": "Fence", "tall": 6, "pts": [[-40, -12], [-40, 40], [40, 40], [40, -12]]}, {"id": 3, "type": "tree", "name": "Live oak", "kind": "liveoak", "evergreen": True, "x": -30, "y": 28, "r": 13, "tall": 24}, {"id": 4, "type": "bed", "name": "Corner", "mulch": 3, "soil": 0, "pts": [[-39, 14], [-34, 14], [-14, 30], [-8, 39], [-39, 39]]}]}
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    c = b.new_context(viewport={"width": 1366, "height": 900}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
    def snap(n): shots and g.screenshot(path=str(shots / (n + ".png")))
    tmp.write_text(json.dumps(yard), encoding="utf-8"); g.goto(url + "yard-map.html"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(1200)
    B = lambda: (g.wait_for_timeout(450), g.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.name === 'Corner')"))[1]
    def mix(): own = "JSON.stringify(JSON.parse(localStorage.getItem('yardMap')).objs.map(o => o.own || 0))"; n = g.evaluate(own); g.click("#f-mix"); g.wait_for_function("n => " + own + " !== n", arg=n, timeout=30000); return B()
    y3 = json.loads(json.dumps(yard)); y3["place"] = {"at": [32.78, -96.8], "zone": "8b", "region": {"l3": "32", "name": "Texas Blackland Prairies", "part": "", "state": "TX"}, "soil": {"kind": "clay", "word": "heavy clay", "name": "X", "ph": 7.9, "drain": "", "city": False, "sand": 22, "clay": 52}, "land": {"slope": 1}}
    tmp.write_text(json.dumps(y3), encoding="utf-8"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(1000); T = lambda: g.inner_text("#soilMix"); P = lambda: g.evaluate("JSON.parse(localStorage.getItem('yardMap')).place")
    P_now = lambda: (g.wait_for_timeout(500), P()["mySoil"])[1]
    see = lambda n: (g.evaluate("document.getElementById('soilMix').scrollIntoView()"), g.wait_for_timeout(150), snap(n))
    check("the summary says what it is", "Clay, about 22% sand, 26% silt and 52% clay" in T(), T()[:120]); g.click("#soilMix summary"); check("clay is lit up", g.locator(".tri .hit").count() == 1 and g.locator(".tri .tag + text").text_content() == "Clay"); see("survey")
    g.click("#jarGo"); check("empty boxes get help", "all three" in g.inner_text("#jarSay") and g.evaluate("document.activeElement.id") == "jarSand")
    g.fill("#jarSand", "2"); g.fill("#jarSilt", "1"); g.fill("#jarClay", "3"); g.click("#jarGo"); check("lines out of order get help", "one before it" in g.inner_text("#jarSay") and g.evaluate("document.activeElement.id") == "jarSilt"); see("order")
    g.fill("#jarSand", "1.5"); g.fill("#jarSilt", "3"); g.fill("#jarClay", "4"); g.click("#jarGo"); g.wait_for_timeout(300); check("a jar test names the soil", "Loam, about 38% sand, 37% silt and 25% clay" in T() or "Loam, about 38% sand, 38% silt and 24% clay" in T(), T()[:120]); check("both dots show", g.locator(".tri .dot").count() == 2 and g.locator(".tri circle").count() == 1 and "Soil survey: clay" in T()); check("plants now match loam", g.input_value("#mySoil") == "jar" and P_now() == "loam" and "Saved" in g.inner_text("#jarDone") and "counts as loam" in g.inner_text("#placeBox")); see("jar")
    g.wait_for_timeout(700); check("it's saved", P().get("jar") and P()["mySoil"] == "loam", P()); g.reload(); g.wait_for_timeout(1000); check("a reload keeps it", "Loam" in T())
    g.select_option("#mySoil", "sand"); g.wait_for_timeout(700); check("picking another soil keeps the jar", P().get("jar") and P()["mySoil"] == "sand" and "You picked sand" in T() and g.locator(".tri .hit").count() == 0, T()[:80]); g.click("#soilMix summary") if not g.is_visible("#jarNo") else None; see("hand")
    g.select_option("#mySoil", "jar"); check("and it can be picked again", "Loam" in T() and g.locator(".tri .hit").count() == 1)
    g.click("#soilMix summary") if not g.is_visible("#jarNo") else None; g.click("#jarNo"); g.wait_for_timeout(200); check("removing it goes back to the survey", g.input_value("#mySoil") == "" and "52% clay" in T() and g.locator("#jarNo").count() == 0 and "survey again" in g.inner_text("#jarDone"))
    g.click("#jarGo"); g.fill("#jarClay", "0"); g.fill("#jarSilt", "0"); g.fill("#jarSand", "0"); g.click("#jarGo"); check("all zeros get help", "higher than 0" in g.inner_text("#jarSay"))
    del y3["place"]["soil"]["sand"], y3["place"]["soil"]["clay"]; tmp.write_text(json.dumps(y3), encoding="utf-8"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(1000); check("an older saved spot can look it up", "soil mix" in g.inner_text("#landGo") and "See what your soil" in T()); see("old")
    y3["place"]["soil"].update(sand=22, clay=52); y3["place"]["jar"] = {"sand": 60, "clay": 12}; y3["place"]["mySoil"] = "loam"; tmp.write_text(json.dumps(y3), encoding="utf-8")
    for name, opts in (("phone", dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)), ("dark", dict(viewport={"width": 1366, "height": 900}, color_scheme="dark"))):
        q = b.new_context(**opts).new_page(); q.on("pageerror", lambda e: errs.append(name + " " + str(e))); q.goto(url + "yard-map.html"); q.set_input_files("#open", str(tmp)); q.wait_for_timeout(1000); q.locator("#soilMix summary").click(); q.evaluate("document.getElementById('soilMix').scrollIntoView()"); q.wait_for_timeout(200); check(name + " fits", q.evaluate("document.documentElement.scrollWidth") <= opts["viewport"]["width"]); shots and q.screenshot(path=str(shots / (name + ".png")))
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
