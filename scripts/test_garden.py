"""The first planting ends in the garden, the year under the picture, plants first in the bed panel, one job on the plan, the quiet toolbar, and a plant sent over from its own page.
Usage: python scripts/test_garden.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, tempfile, threading
import pagewait; pagewait.LAND = True
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d)[:400])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
box = lambda x, y, w, h: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
place = {"at": [32.78, -96.8], "zone": "8b", "region": {"l3": "32", "name": "Texas Blackland Prairies", "part": "", "state": "TX"}, "soil": {"kind": "clay", "word": "heavy clay", "name": "Houston Black", "ph": 7.9, "drain": "", "city": False}}
house = {"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-24, -40, 50, 28)}
def bed(i, n, y, **k): return {"id": i, "type": "bed", "name": n, "mulch": 3, "soil": 0, "pts": box(-20, y, 16, 8), **k}
def yard(*b): return {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "place": place, "turn": 0, "goal": "bed", "noGuide": True, "did": {"house": True}, "next": 30, "objs": [house, *b]}
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    def page(d, w=1366, h=820, **k):
        c = b.new_context(viewport={"width": w, "height": h}, **k); g = c.new_page(); g.set_default_timeout(9000); g.on("pageerror", lambda e: errs.append(str(e)))
        g.route("**/*", lambda r: r.continue_() if r.request.url.startswith((url, "data:", "blob:")) else r.abort()); g.goto(url + "yard-map.html")
        if d: tmp.write_text(json.dumps(d)); g.set_input_files("#open", str(tmp)); g.wait_for_function("document.querySelector('#list [data-pick]')"); g.wait_for_timeout(300)
        return g
    def snap(g, n): shots and g.screenshot(path=str(shots / (n + ".png")))
    def pick(g, i): g.wait_for_selector(f'#list [data-pick="{i}"]', state="attached"); g.evaluate("i => document.querySelector('#list [data-pick=\"' + i + '\"]').click()", str(i)); g.wait_for_timeout(200)
    def saved(g, i): g.wait_for_timeout(500); return g.evaluate("i => JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.id === i)", i)

    # the first planting ends in the garden
    for n, w, h, k in (("laptop", 1366, 820, {}), ("phone", 390, 844, {"has_touch": True, "is_mobile": True})):
        g = page(yard(bed(2, "Front bed", -11)), w, h, **k); pick(g, 2); g.click("#f-mix"); g.wait_for_function("document.querySelector('.app').classList.contains('walking')"); g.wait_for_timeout(1500); snap(g, "land-" + n)
        check(n + ": the first planting puts you at the bed", g.is_visible("#view") and "Here's Front bed" in g.inner_text("#tip"), g.inner_text("#tip"))
        r = g.locator("#vWhen").bounding_box(); check(n + ": the year is on screen", r["y"] + r["height"] <= h, r)
        hit = []
        for i in range(12): g.mouse.click(r["x"] + (i + .5) * r["width"] / 12, r["y"] + r["height"] / 2); g.wait_for_timeout(40); hit.append(g.input_value("#vWhen"))
        check(n + ": pressing a month picks that month", hit == [str(i) for i in range(1, 13)], hit)
        g.fill("#vWhen", "7"); g.wait_for_timeout(200); check(n + ": it says what's in bloom", "July." in g.inner_text("#tip"), g.inner_text("#tip")); check(n + ": and says it aloud", g.get_attribute("#vWhen", "aria-valuetext").startswith("July. "), g.get_attribute("#vWhen", "aria-valuetext"))
        offers = []
        for i in range(1, 13):
            g.fill("#vWhen", str(i)); g.wait_for_timeout(60)
            if g.is_visible("#vFill"): offers.append((i, g.inner_text("#vFill")))
        if offers:
            i, t = offers[0]; g.fill("#vWhen", str(i)); g.wait_for_timeout(100); was = [q["k"] for q in saved(g, 2)["own"]]; g.click("#vFill"); g.wait_for_timeout(300); check(n + ": a quiet month can be filled", [q["k"] for q in saved(g, 2)["own"]] != was, (t, g.inner_text("#tip"))); check(n + ": and then it isn't quiet", not g.is_visible("#vFill") and "Nothing in bloom" not in g.get_attribute("#vWhen", "aria-valuetext"), g.get_attribute("#vWhen", "aria-valuetext")); g.click("#vUndo"); g.wait_for_timeout(300); check(n + ": Undo takes just that back", [q["k"] for q in saved(g, 2)["own"]] == was)
        g.click("#vUndo"); g.wait_for_timeout(300); check(n + ": Undo takes the planting out", not saved(g, 2).get("plants"), saved(g, 2).get("plants"))
        g.click("#toPlan"); g.wait_for_timeout(300); g.click("#f-mix"); g.wait_for_timeout(1200); check(n + ": the next one stays on the map", g.is_visible("#map") and saved(g, 2).get("plants"), g.inner_text("#tip")); g.context.close()
    g = page(None); g.click("#helloDemo"); g.wait_for_selector("#view:not([hidden])", timeout=60000); check("the sample yard opens in View", g.is_visible("#view")); g.context.close()

    # the bed panel: plants first, a reason for each, and Swap
    g = page(yard(bed(2, "Front bed", -11, plants=["coneflower", "bluestem", "frostweed"]))); pick(g, 2); g.wait_for_function("/full sun|part/.test(document.getElementById('detail').innerText)"); g.wait_for_timeout(600); snap(g, "panel")
    y = lambda s: g.locator(s).first.bounding_box()["y"]; check("plants come before the ways to change them", y(".whyThis") < min(y("#mixWays"), y("#allPlants")), "")
    why = g.locator(".whyThis").all_inner_texts(); check("each plant says why", len(why) >= 2 and all(len(t) > 8 for t in why), why)
    g.evaluate("localStorage.setItem('yardGarden', '1')"); g.click("#f-mix"); g.wait_for_timeout(1500); one = g.locator("[data-other]").first.get_attribute("data-other"); check("never again waits inside Swap", not g.locator("[data-never]").count()); g.click("#sw-" + one); g.wait_for_timeout(200); to = g.locator("[data-swap]"); check("Swap offers what fits", to.count() and g.locator("#nv-" + one).count(), to.all_inner_texts()); snap(g, "swap")
    k = to.first.get_attribute("data-swap").split(",")[1]; to.first.click(); P = saved(g, 2)["plants"]; check("and puts it in", k in P and one not in P, P); g.click("#undo"); check("Undo brings the old one back", one in saved(g, 2)["plants"], saved(g, 2)["plants"])

    # the toolbar
    g.click("#moreDraw"); check("More to draw opens", g.is_visible("#moreTools")); snap(g, "more"); g.keyboard.press("Escape"); check("Escape closes it", not g.is_visible("#moreTools")); g.click("#moreDraw"); g.click("#moreTools [data-tool=fence]"); check("and it names the tool in use", "Fence" in g.inner_text("#moreDraw") and not g.is_visible("#moreTools"), g.inner_text("#moreDraw")); g.keyboard.press("Escape"); g.context.close()
    for w in (320, 390, 768, 1280):
        g = page(yard(bed(2, "Front bed", -11)), w, 800); check(f"{w}: nothing runs off the side", g.evaluate("document.documentElement.scrollWidth") <= w, g.evaluate("document.documentElement.scrollWidth")); snap(g, f"bar-{w}")
        if w == 1280: check("what's drawn comes before the photo section", g.evaluate("!!(document.getElementById('drawn').compareDocumentPosition(document.getElementById('sec-photo')) & 4)"))
        g.context.close()

    # one job at the top of the plan, and Care before planting
    pl = ["coneflower", "bluestem", "frostweed"]
    def plan(*beds): g = page(yard(*beds)); g.evaluate("document.getElementById('planGo').click()"); g.wait_for_timeout(400); return g
    g = plan(bed(2, "Front bed", -11, plants=pl)); check("the plan asks what's growing there first", g.locator("#sheet .first #p-grass").count() == 1, g.inner_text("#sheet .first")); g.select_option("#p-grass", "bermuda"); g.wait_for_timeout(400); one = g.locator("#sheet .first"); check("then gives one job", one.count() == 1 and "Do this first" in one.inner_text() and not g.locator("#p-grass").count(), one.inner_text()); snap(g, "plan")
    check("and something to go and see", "Go and see" in g.inner_text("#sheet")); g.click(".paperBar [data-page=care]"); g.wait_for_timeout(300); check("Care says there's nothing to look after yet", "Nothing to look after yet" in g.inner_text("#sheet")); snap(g, "care"); g.context.close()
    g = plan(bed(2, "Front bed", -11, plants=pl, grow={"at": "2026-10"})); g.click(".paperBar [data-page=care]"); g.wait_for_timeout(300); check("but not once it's planted", "Nothing to look after yet" not in g.inner_text("#sheet")); g.context.close()

    # a plant sent over from its own page
    g = page(yard(bed(2, "Front bed", -11, plants=["bluestem"]), bed(3, "Side bed", 20), {"id": 4, "type": "fence", "name": "Back fence", "tall": 6, "pts": [[-40, 40], [40, 40]]})); g.wait_for_timeout(400)
    def send(k): g.goto(url + "plant.html?p=" + k); g.click(".put a"); g.wait_for_selector("#pend:not([hidden])"); return g.inner_text("#pend")
    t = send("coneflower"); check("it asks which bed", "purple coneflower" in t and "Front bed" in t and "Side bed" in t and "Back fence" not in t, t); check("the address is tidied", "add=" not in g.url, g.url); snap(g, "pend")
    g.click('[data-put="3"]'); check("it goes in that bed, with what's there", saved(g, 3)["plants"] == ["coneflower"] and not g.is_visible("#pend"), saved(g, 3)["plants"]); send("coneflower"); g.click('[data-put="3"]'); check("a second time says it's there", "already in Side bed" in g.inner_text("#tip"), g.inner_text("#tip"))
    v = g.evaluate("PlantData.find(p => p.vine && !p.tree).key"); t = send(v); check("a vine can go on a fence", "Back fence" in t, t); g.click("#pendNo"); check("Not now puts it away", not g.is_visible("#pend"))
    send("buroak"); g.click("#pendNew"); m = g.locator("#map").bounding_box(); g.mouse.click(m["x"] + 60, m["y"] + 90); g.wait_for_timeout(400); T = g.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs.filter(o => o.type === 'tree').map(o => [o.name, o.kind])"); check("a tree goes where you press", T == [["Bur oak", "buroak"]], T)
    g.goto(url + "yard-map.html?add=%3Cimg%20src%3Dx%3E"); g.wait_for_timeout(400); check("a made-up plant is ignored", not g.is_visible("#pend") and "add=" not in g.url, g.url); g.context.close()
    check("no page errors", not errs, errs[:3]); b.close()
sys.exit(0 if ok else 1)
