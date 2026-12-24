"""Vines on fences: place, cover, slide, remove, undo, reload, bend the fence, share, print and see them in View.
Usage: python scripts/test_vines.py [--shots DIR]"""
import functools, http.server, json, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright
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
yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "place": place, "turn": 0, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-24, -26, 50, 28)}, {"id": 2, "type": "fence", "name": "Back fence", "tall": 6, "pts": [[-40, 0], [-40, 50], [40, 50], [40, 0]], "own": [{"k": "coneflower", "x": 0, "y": 50}, {"k": "nope", "x": 0, "y": 50}]}, {"id": 3, "type": "bed", "name": "Bed 1", "mulch": 3, "soil": 0, "plants": ["honeysuckle", "sage"], "pts": box(-10, 20, 20, 8)}]}
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    c = b.new_context(viewport={"width": 1366, "height": 900}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
    def snap(n): shots and g.screenshot(path=str(shots / (n + ".png")))
    tmp.write_text(json.dumps(yard), encoding="utf-8"); g.goto(url + "yard-map.html"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(900)
    F = lambda: (g.wait_for_timeout(450), g.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.type === 'fence')"))[1]
    onit = lambda f: all(g.evaluate("([o, q]) => YardPlants.cling(o, [q.x, q.y]).d < .01", [f, q]) for q in f.get("own", []))
    check("only vines load onto a fence", "own" not in F(), F().get("own"))
    g.click("#list button[data-pick]:has-text('Back fence')"); g.wait_for_timeout(200); check("the fence offers every vine", g.locator("[data-vine]").count() == g.evaluate("PlantData.filter(p => p.vine && !p.adapted).length") >= 5)
    m = g.locator("#map").bounding_box(); S = g.evaluate("(() => { const b = document.querySelector('#map g polyline').getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; })()"); X = lambda t: (S[0] + S[2] * t, S[1] + S[3] - 9)
    g.click("[data-vine=crossvine]"); g.mouse.click(X(.5)[0], X(.5)[1] - 150); check("a click off the fence explains itself", "own" not in F() and "fence itself" in g.inner_text("#tip"), g.inner_text("#tip"))
    g.mouse.click(*X(.3)); g.mouse.click(*X(.7)); f = F(); check("vines land on the fence", len(f["own"]) == 2 and onit(f), f["own"]); g.click("#f-done"); snap("placed")
    a = f["own"][1]["x"]; g.mouse.move(*X(.7)); g.mouse.down(); g.mouse.move(X(.7)[0] + 20, X(.7)[1] - 30, steps=4); g.mouse.move(X(.8)[0], X(.8)[1] - 60, steps=6); g.mouse.up(); f = F(); check("dragging slides it along the fence", f["own"][1]["x"] > a + 4 and onit(f), (a, f["own"][1]))
    g.mouse.click(*X(.8)); g.wait_for_timeout(150); check("clicking one offers to remove it", g.is_visible("#f-off") and "crossvine" in g.inner_text("#f-off")); g.click("#f-off"); check("remove takes one out", len(F()["own"]) == 1)
    g.click("[data-cover=honeysuckle]"); f = F(); n = len(f["own"]); D = [q for q in f["own"] if q["k"] == "honeysuckle"]; check("cover fills the fence at its spacing", 25 < n < 45 and onit(f), n); snap("covered"); g.click("[data-cover=honeysuckle]"); check("covering twice adds nothing", len(F()["own"]) == n, g.inner_text("#tip"))
    v = g.locator("#map [data-v='1']").first.bounding_box(); g.mouse.move(v["x"] + v["width"] / 2, v["y"] + v["height"] / 2); g.mouse.down(); g.mouse.move(v["x"] - 40, v["y"] + 50, steps=6); g.mouse.up(); f = F(); check("vines follow when the fence bends", onit(f) and f["pts"][1] != [-40, 50], f["pts"][1]); g.keyboard.press("Control+z"); check("undo puts the fence back", F()["pts"][1] == [-40, 50])
    g.click("#f-list"); g.wait_for_timeout(400); t = g.evaluate("document.body.innerText"); check("the plan lists fence vines", "Coral honeysuckle" in t and "Back fence" in t and "ft of fence" in t); snap("paper"); g.keyboard.press("Escape"); g.wait_for_timeout(200)
    d = g.evaluate("(async () => { const d = JSON.parse(localStorage.getItem('yardMap')); return (await YardShare.unpack(await YardShare.pack(d))).objs.find(o => o.type === 'fence').own.length; })()"); check("a shared link carries them", d == n, d)
    g.reload(); g.wait_for_timeout(800); check("they survive a reload", len(F()["own"]) == n)
    def still(): g.wait_for_timeout(350); g.wait_for_function("window.__yardView && __yardView.still()", timeout=90000); g.wait_for_timeout(150)
    g.click("#toView"); g.wait_for_function("window.__yardView && __yardView.count() > 0", timeout=90000); still(); check("View draws them", g.evaluate("__yardView.count()") >= n, g.evaluate("__yardView.count()"))
    for w in ("4", "7", "1"): g.select_option("#vWhen", w); still(); snap("view-" + w)
    g.click("#toPlan"); g.click("#list button[data-pick]:has-text('Back fence')"); g.click("[data-strip=honeysuckle]"); f = F(); check("take out clears one kind", {q["k"] for q in f.get("own", [])} == {"crossvine"}); g.click("[data-strip=crossvine]"); check("and leaves a plain fence", "own" not in F()); g.click("[data-cover=passionflower]"); check("toxic vines are named", "Toxic if eaten" in g.inner_text("#detail")); g.click("#f-lock"); check("a locked fence can't be planted", g.locator("[data-vine]:enabled").count() == 0); g.click("#f-lock")
    g.click("#toView"); still(); g.select_option("#vWhen", "7"); still(); snap("view-passion"); g.select_option("#vWhen", "1"); still(); snap("view-passion-winter")
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
