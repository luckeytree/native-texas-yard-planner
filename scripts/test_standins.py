"""Stand-ins for store plants: finding one by name, planting it, its native swap, never suggested, and how each is drawn.
Usage: python scripts/test_standins.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, tempfile, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
bad = 0
def check(n, g, d=""):
    global bad; bad += not g; print(("PASS " if g else "FAIL ") + n + " : " + str(d)[:260])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
box = lambda x, y, w, h: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
place = {"at": [32.78, -96.8], "zone": "8b", "region": {"l3": "32", "name": "Texas Blackland Prairies", "part": "", "state": "TX"}, "soil": {"kind": "clay", "word": "heavy clay", "name": "Houston Black", "ph": 7.9, "drain": "Moderately well drained"}, "missing": []}
objs = [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-24, -26, 50, 28)}, {"id": 2, "type": "fence", "name": "Fence", "tall": 6, "pts": [[-40, 60], [40, 60]]}, {"id": 3, "type": "bed", "name": "Front", "pts": box(-20, 6, 40, 12), "mulch": 3, "soil": 0, "light": "full", "plants": []},
        {"id": 7, "type": "tree", "name": "Red cedar", "x": 70, "y": 20, "r": 3, "tall": 30, "kind": "redcedar"}, {"id": 5, "type": "tree", "name": "Tree", "x": 50, "y": 10, "r": 12, "kind": "shadetree"}, {"id": 6, "type": "tree", "name": "Italian cypress", "x": 60, "y": 40, "r": 3, "tall": 25}]
KEYS = None
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    def open_(w, h, O, **k):
        c = b.new_context(viewport={"width": w, "height": h}, **k); g = c.new_page(); g.set_default_timeout(6000); g.on("pageerror", lambda e: (errs.append(str(e)), print("PAGE ERROR", str(e)[:300], (e.stack or "")[:300]))); f = pathlib.Path(tempfile.mkdtemp()) / "yard.json"
        f.write_text(json.dumps({"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "place": place, "turn": 0, "next": 200, "objs": O}), encoding="utf-8"); g.goto(url + "yard-map.html"); g.set_input_files("#open", str(f)); g.wait_for_timeout(900); return g
    def snap(g, n): shots and g.screenshot(path=str(shots / (n + ".png")))
    g = open_(1366, 900, objs); P = lambda n: next(o for o in g.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs") if o["name"] == n)
    KEYS = g.evaluate("PlantStandins.map(p => p.key)"); blank = g.evaluate("PlantStandins.filter(p => [1,4,7,10].every(m => { const c = YardPlants.draw(p.key, YardPlants.season(p.key, m), 1), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n < 200 * (c.width / 64) ** 2; })).map(p => p.key)")
    check("every stand-in has a drawing", not blank, blank)
    if shots:
        g.evaluate("""() => { const d = document.createElement('div'); d.id = 'stsheet'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#cfe0b8;display:grid;grid-template-columns:repeat(7,1fr);font:11px sans-serif;color:#111;overflow:hidden'; PlantStandins.forEach(p => { const c = document.createElement('div'); [4, 7, 10, 1].forEach(m => { const i = new Image(44, 44); i.src = YardPlants.draw(p.key, YardPlants.season(p.key, m), 1).toDataURL(); i.style.imageRendering = 'pixelated'; c.append(i); }); c.append(document.createElement('br'), p.name); d.append(c); }); document.body.append(d); }"""); snap(g, "sheet"); g.evaluate("document.getElementById('stsheet').remove()")
    g.click("#list button[data-pick]:has-text('Front')"); g.wait_for_selector("#plantFind"); rows = lambda: g.locator("#plantList li").evaluate_all("L => L.map(l => l.innerText.replace(/\\n+/g, ' / '))")
    g.fill("#plantFind", "hos"); a = rows(); check("typing part of a name finds the stand-in", len(a) == 1 and "Stands in for hosta" in a[0], a); check("typing keeps the cursor in the box", g.evaluate("document.activeElement.id") == "plantFind")
    check("known trouble is named", "toxic to dogs and cats: hosta, hellebore" in a[0]); check("a stand-in has no page button", not g.locator("#plantList [data-about]").count()); g.wait_for_timeout(200); snap(g, "find")
    g.fill("#plantFind", "boxwood"); a = rows(); check("a plant with its own page comes first", a and a[0].startswith("Boxwood") and g.locator("#plantList [data-about=boxwood]").count() == 1, a[:2])
    g.fill("#plantFind", "ginkgo"); check("a tree points to the Tree tool", "Tree tool" in g.inner_text("#plantNote"), g.inner_text("#plantNote")); g.fill("#plantFind", "zzzz"); check("no match says what to do", "Stand-ins for other store plants" in g.inner_text("#plantNote"), g.inner_text("#plantNote")); snap(g, "none")
    g.fill("#plantFind", "<img src=x onerror=alert(1)>"); check("odd text is safe", not g.locator("#plantNote img, #plantList img[src=x]").count())
    g.fill("#plantFind", "karl foerster"); g.check("#pl-sttallgrass"); g.wait_for_timeout(700); check("ticking it plants it", P("Front")["plants"] == ["sttallgrass"], P("Front")["plants"]); check("the search clears after a tick", g.input_value("#plantFind") == "")
    t = g.inner_text("#detail"); check("a native swap is offered", "Lindheimer" in t and "for tall ornamental grass" in t, t[t.find("Native plants that"):][:160]); snap(g, "planted")
    g.fill("#plantFind", "karl"); check("a match already in the bed is said", "already in this bed" in g.inner_text("#plantNote"), g.inner_text("#plantNote")); g.fill("#plantFind", "")
    g.click("#f-list"); g.wait_for_timeout(700); t = g.evaluate("document.body.innerText"); check("the shopping list explains stand-ins", "stand-ins for a whole group" in t and "such as pampas grass" in t); snap(g, "list"); g.keyboard.press("Escape"); g.wait_for_timeout(300)
    if g.locator("#paper[open], .paper [id*=lose]").count(): g.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close())")
    g.click("[data-swap^=sttallgrass]"); g.wait_for_timeout(700); check("the swap goes through", "sttallgrass" not in P("Front")["plants"], P("Front")["plants"])
    n = g.evaluate("""() => { let bad = 0, plants = 0; const S = new Set(PlantStandins.map(p => p.key)); for (let r = 0; r < 60; r++) { const m = YardSuggest.suggest({ list: YardPlants.LIST, pts: [[0,0],[16,0],[16,8],[0,8]], sun: [7.5, 5, 3.5, 2][r % 4], inGround: true, roll: r, backs: [], skip: [], fill: '' }); JSON.stringify(m || '').replace(/"k":"(\\w+)"/g, (a, k) => { plants++; if (S.has(k)) bad++; }); } return [bad, plants]; }"""); check("never suggested in 60 beds", n[0] == 0 and n[1] > 300, n)
    g.click("#f-mix"); g.wait_for_timeout(2500); check("a fresh suggestion has none", not set(P("Front")["plants"]) & set(KEYS), P("Front")["plants"])
    g.click("#list button[data-pick]:has-text('Fence')"); g.wait_for_timeout(300); t = g.inner_text("#detail"); check("vine stand-ins are on fences", "Stands in for star jasmine" in t); g.click("#vf-stvine"); g.wait_for_timeout(600); check("one can cover a fence", len(P("Fence")["own"]) > 2)
    g.click("#list button[data-pick]:has-text('Tree')"); g.wait_for_timeout(300); check("general tree kinds are listed", g.locator("#f-kind option:has-text('Other shade tree')").count() == 1 and g.input_value("#f-kind") == "shadetree"); g.click("#list button[data-pick]:has-text('Italian cypress')"); g.wait_for_timeout(300); check("a tree's name sets its kind", g.input_value("#f-kind") == "narrowtree", g.input_value("#f-kind"))
    # every stand-in in one yard, in View
    O = objs[:2] + objs[3:] + [{"id": 20 + i, "type": "bed", "name": "Bed " + str(i), "pts": box(-60 + (i % 9) * 14, 64 + (i // 9) * 14, 9, 9), "mulch": 3, "soil": 0, "plants": [k]} for i, k in enumerate(KEYS)]
    v = open_(1366, 900, O); v.click("#toView"); v.wait_for_function("window.__yardView && __yardView.count() > 0", timeout=60000)
    for m in v.locator("#vWhen option").evaluate_all("L => L.map(o => o.value)"): v.select_option("#vWhen", m); v.wait_for_timeout(400); v.wait_for_function("__yardView.still()", timeout=60000); snap(v, "view-" + m)
    check("View draws them all", v.evaluate("__yardView.count()") > 34, v.evaluate("__yardView.count()"))
    s = open_(360, 740, objs, has_touch=True, is_mobile=True); s.evaluate("document.querySelector('#list button[data-pick]').click()"); s.locator("#list button[data-pick]:has-text('Front')").click(); s.fill("#plantFind", "holly"); s.wait_for_timeout(200); check("results show under the box on a phone", s.locator('#plantList li').first.bounding_box()['y'] < 640, s.locator('#plantList li').first.bounding_box()); snap(s, "phone"); check("fits a small phone", s.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
print("problems:", bad + len(errs)); sys.exit(1 if bad or errs else 0)
