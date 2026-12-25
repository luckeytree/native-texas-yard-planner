"""A bed under a live oak, in a map with nothing looked up: what gets suggested, where it goes, and telling the app it is wrong about the light.
Usage: python scripts/test_shade.py [--shots DIR]"""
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
    def mix(): # two mixes can end up with the same number of plants, and so the same message, so wait for the planting to change
        now = "() => JSON.stringify(JSON.parse(localStorage.getItem('yardMap')).objs.map(o => o.own || 0))"; n = g.evaluate(now); g.click("#f-mix"); g.wait_for_function("n => JSON.stringify(JSON.parse(localStorage.getItem('yardMap')).objs.map(o => o.own || 0)) !== n", arg=n, timeout=30000); return B()
    g.click("#sunBtn"); g.wait_for_timeout(2500); g.click("#list button[data-pick]:has-text('Corner')"); g.wait_for_timeout(200); t = g.inner_text("#detail"); check("the bed asks if the light is right", g.is_visible("#f-light") and "grass won't grow" in t, t[t.find("sq ft") - 6:][:170])
    seen = set(); [seen.update(mix()["plants"]) for _ in range(6)]; d = B(); check("no red yucca in the shady corner", "redyucca" not in seen, sorted(seen)); check("it says nothing's been looked up", g.is_visible("#f-look"), g.inner_text(".why")); snap("estimate")
    g.select_option("#f-light", "shade"); g.wait_for_timeout(200); check("a light answer is kept", B().get("light") == "shade" and "You chose full shade" in g.inner_text("#detail")); snap("told")
    d = mix(); R = g.evaluate("k => k.map(q => PlantData.find(p => p.key === q).sun[0])", d["plants"]); check("shade means shade plants", max(R) <= 2, list(zip(d["plants"], R))); check("and says why", "what you chose" in g.inner_text(".why")); snap("shade-mix")
    g.reload(); g.wait_for_timeout(1000); check("it survives a reload", B().get("light") == "shade"); g.click("#list button[data-pick]:has-text('Corner')"); g.select_option("#f-light", ""); check("and can be taken back", "light" not in B())
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
