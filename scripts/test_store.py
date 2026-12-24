"""Plants that aren't native: labels, warnings, one-click native swaps, never suggested, and how they look in View.
Usage: python scripts/test_store.py [--shots DIR]"""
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
beds = [("Front", box(-24, 6, 24, 7), ["boxwood", "nandina", "rose", "liriope"]), ("Flowers", box(4, 6, 22, 7), ["petunia", "begonia", "marigold", "vinca", "pansy", "daylily"]), ("Shade", box(-24, 16, 24, 9), ["azalea", "hydrangea", "asianjasmine", "loropetalum"]), ("Hedge", box(4, 16, 24, 9), ["photinia", "privet", "burford"]), ("Dry", box(-24, 28, 24, 9), ["rosemary", "blackberry", "lantana", "maidengrass"]), ("Mixed", box(4, 28, 24, 8), ["abelia", "hawthorn"])]
trees = ["peach", "plum", "apple", "fig", "crape", "pear", "jmaple", "pistache"]; size = {"peach": (9, 18), "plum": (9, 20), "apple": (9, 18), "fig": (6, 12), "crape": (8, 20), "pear": (12, 35), "jmaple": (7, 15), "pistache": (12, 35)}
objs = [{"id": 2, "type": "fence", "name": "Fence", "tall": 4, "pts": [[-72, 2], [-72, 98], [62, 98], [62, 2]]}, {"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-24, -26, 50, 28)}] + [{"id": 10 + i, "type": "bed", "name": n, "mulch": 3, "soil": 0, "pts": p, "plants": k} for i, (n, p, k) in enumerate(beds)] + [{"id": 30 + i, "type": "tree", "name": "Tree " + k, "kind": k, "x": -58 + (i % 4) * 34, "y": 52 + (i // 4) * 30, "r": size[k][0], "tall": size[k][1]} for i, k in enumerate(trees)]
yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "place": place, "turn": 0, "next": 60, "objs": objs}
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    c = b.new_context(viewport={"width": 1366, "height": 900}); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
    old = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")) if len(sys.argv) > 1 and sys.argv[1].endswith(".json") else {}
    tmp.write_text(json.dumps({**old, **yard}), encoding="utf-8")
    def snap(n): shots and g.screenshot(path=str(shots / (n + ".png")))
    g.goto(url + "yard-map.html"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(900)
    g.click("#list button[data-pick]:has-text('Front')"); g.wait_for_timeout(300); t = g.inner_text("#detail")
    check("store plants are labeled", "Not a Texas native" in t and "Invasive in Texas" in t); check("toxic plants are named", "Boxwood (people and pets)" in t, t[t.find("Toxic"):][:120])
    check("swaps are offered", g.locator("[data-swap]").count() >= 2, g.locator("[data-swap]").evaluate_all("L => L.map(b => b.dataset.swap)")); g.locator(".swaps").scroll_into_view_if_needed(); snap("swaps")
    k = g.locator("[data-swap^=boxwood]"); new = k.get_attribute("data-swap").split(",")[1]; k.click(); g.wait_for_timeout(200)
    P = lambda n: g.evaluate("n => JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.name === n)", n); g.wait_for_timeout(500)
    check("a swap trades the plant", new in P("Front")["plants"] and "boxwood" not in P("Front")["plants"], P("Front")["plants"]); g.keyboard.press("Control+z"); g.wait_for_timeout(600); check("undo brings it back", "boxwood" in P("Front")["plants"], P("Front")["plants"])
    if g.locator("#f-hand").count(): g.click("#f-hand"); g.wait_for_timeout(600)
    a = [q["k"] for q in P("Front")["own"]]; g.click("[data-swap^=boxwood]"); g.wait_for_timeout(600); z = [q["k"] for q in P("Front")["own"]]; check("a swap keeps hand-placed spots", a.count("boxwood") >= z.count(new) > 0 and "boxwood" not in z and a.count("rose") == z.count("rose"), (a.count("boxwood"), z.count(new)))
    g.click("#f-mix"); g.wait_for_timeout(1500); g.wait_for_function("JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.name === 'Front').mix", timeout=60000); g.wait_for_timeout(700); A = g.evaluate("PlantData.filter(p => p.adapted).map(p => p.key)"); check("suggestions are natives only", P("Front")["plants"] and not set(P("Front")["plants"]) & set(A), P("Front")["plants"])
    g.click("#list button[data-pick]:has-text('Shade')"); g.wait_for_timeout(300); t = g.inner_text("#detail"); check("acid lovers get a soil warning", "too alkaline" in t, t[max(0, t.find("may struggle") - 30):][:200])
    g.evaluate("document.getElementById('allPlants').open = true"); g.wait_for_timeout(100); g.select_option("#plantShow", "store"); g.wait_for_timeout(200); check("the store filter shows only store plants", g.locator("#allPlants [data-plant]").count() > 10 and g.evaluate("[...document.querySelectorAll('#allPlants [data-plant]')].every(e => PlantData.find(p => p.key === e.dataset.plant).adapted)")); snap("filter")
    g.click("#list button[data-pick]:has-text('Tree peach')"); g.wait_for_timeout(200); check("a fruit tree has its page", g.inner_text("#f-tree") == "About peach or nectarine", g.inner_text("#detail .hint >> nth=0")); check("tree list has its groups", g.locator("#f-kind optgroup").evaluate_all("L => L.map(o => o.label + ' ' + o.children.length)"), g.locator("#f-kind optgroup").evaluate_all("L => L.map(o => o.label + ' ' + o.children.length)")); snap("tree")
    tmp.write_text(json.dumps({**old, **yard}), encoding="utf-8"); g.set_input_files("#open", str(tmp)); g.wait_for_timeout(900)
    def still(): g.wait_for_timeout(350); g.wait_for_function("window.__yardView && __yardView.still()", timeout=90000); g.wait_for_timeout(150)
    g.click("#toView"); g.wait_for_function("window.__yardView && __yardView.count() > 0", timeout=90000); still()
    for i, s in enumerate(g.locator("#vWhen option").evaluate_all("L => L.map(o => o.value)")): g.select_option("#vWhen", s); still(); snap("view-" + str(i) + "-" + s)
    D = g.evaluate("Object.fromEntries(PlantData.filter(p => p.adapted).map(p => [p.key, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => YardPlants.look(p.key, m))]))"); check("pansies bloom through winter and quit in summer", D["pansy"][0] == "bloom" and D["pansy"][6] == "gone", D["pansy"]); check("petunias are gone by August", D["petunia"][7] == "gone")
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
