"""View mode checks on a pretend yard: opens, turns, zooms, plants show and can be clicked, seasons change, errors are handled.
Usage: python scripts/test_view.py scripts/test-yard.json [--shots DIR]"""
import json, pathlib, sys, tempfile
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; site = root / __import__("os").environ.get("YARD_SITE", "site")
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d))
yard = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")); yard["objs"].append({"id": 50, "type": "bed", "name": "Oak bed", "mulch": 3, "soil": 0, "plants": ["oats", "turkscap", "nonsense"], "pts": [[-47, 26], [-36, 28], [-31, 40], [-30, 54], [-34, 68], [-47, 74]]})
yard["objs"].append({"id": 51, "type": "patio", "name": "Patio", "pts": [[8, 8], [24, 8], [24, 20], [8, 20]]})
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard.json"; tmp.write_text(json.dumps(yard), encoding="utf-8")
import functools, http.server, threading
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(site))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    g = b.new_page(viewport={"width": 1366, "height": 768}); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(url)
    g.click("[data-goal=draw]"); g.click("#helloBlank"); g.click("#toView"); check("an empty map explains itself", "first" in g.inner_text("#tip"), g.inner_text("#tip"))
    g.set_input_files("#open", str(tmp)); g.wait_for_timeout(600)
    def still(): g.wait_for_timeout(350); g.wait_for_function("window.__yardView && __yardView.still()", timeout=60000); g.wait_for_timeout(120)
    def snap(n): shots and g.screenshot(path=str(shots / (n + ".png")))
    g.click("#toView"); g.wait_for_function("window.__yardView && __yardView.count() > 0", timeout=60000); still()
    n0 = g.evaluate("__yardView.count()"); check("view opens with plants", n0 > 10 and g.is_visible("#viewBar") and not g.is_visible("[data-tool=bed]"), n0); snap("yard")
    g.click("#list button[data-pick]:has-text('Bed 1')"); g.evaluate("document.getElementById('allPlants').open = true"); g.wait_for_timeout(100); [g.check("#pl-" + k) for k in ("coneflower", "susan", "sage", "bluestem")]; g.wait_for_function(f"__yardView.count() > {n0}", timeout=20000); still(); n1 = g.evaluate("__yardView.count()")
    check("ticking plants fills the bed", n1 > n0 + 20, (n0, n1)); snap("planted")
    g.select_option("#plantShow", "shade"); check("the shade filter keeps shade plants and what's already picked", g.is_visible("#pl-oats") and g.is_visible("#pl-sage") and g.locator("#pl-muhly").count() == 0); g.select_option("#plantShow", "all")
    g.click("[data-about=milkweed]"); fr = g.frame_locator("#aboutFrame"); fr.locator("h1").wait_for(); check("the info button opens the plant's page over the map", fr.locator("h1").inner_text() == "Butterfly milkweed" and g.is_visible("#aboutClose") and not fr.locator(".nav").is_visible()); g.wait_for_timeout(700); snap("about"); g.click("#aboutClose"); check("and closes", not g.is_visible("#about"))
    yaw = g.evaluate("__yardView.state.want"); g.click("#vRight"); still(); check("turns a quarter", (g.evaluate("__yardView.state.want") - yaw) % 360 == 90); snap("turned"); g.click("#vRight"); still(); snap("front"); g.click("#vLeft"); still(); g.click("#vLeft"); still()
    q = g.evaluate("(() => { const s = __yardView.state; s.span = 34; const p = __yardView.screen(0, 88), c = document.getElementById('view').getBoundingClientRect(); __yardView.pan(c.x + c.width / 2 - p[0], c.y + c.height / 2 - p[1]); return __yardView.screen(0, 88); })()"); still(); snap("close")
    hit = g.evaluate("(([x, y]) => { for (let r = 0; r < 160; r += 6) for (let a = 0; a < 6.3; a += .5) { const h = __yardView.hit(x + Math.cos(a) * r, y + Math.sin(a) * r); if (h && h.plant) return [x + Math.cos(a) * r, y + Math.sin(a) * r, h.plant]; } return null; })", q); g.mouse.click(hit[0], hit[1]); check("clicking a plant names it", "ft tall" in g.inner_text("#tip"), g.inner_text("#tip"))
    for k, n in (("1", "winter"), ("10", "fall"), ("7", "summer")): g.select_option("#vWhen", k); still(); snap("close-" + n)
    g.click("#fit"); g.select_option("#vWhen", "1"); still(); snap("yard-winter"); g.select_option("#vWhen", "7"); g.evaluate("(() => { const e = document.getElementById('vHour'); e.value = 18.5; e.dispatchEvent(new Event('input')); })()"); still(); snap("yard-evening"); check("clock shows", g.inner_text("#vClock"), g.inner_text("#vClock"))
    fps = g.evaluate("(async () => { const a = performance.now(); for (let i = 0; i < 60; i++) { __yardView.state.yaw += 1; __yardView.state.want = __yardView.state.yaw; __yardView.ask(); await new Promise(requestAnimationFrame); } return 60000 / (performance.now() - a); })()"); print("     frames a second:", round(fps))
    c = g.locator("#view").bounding_box(); cx, cy = c["x"] + c["width"] / 2, c["y"] + 60; y0 = g.evaluate("__yardView.state.want"); x0 = g.evaluate("__yardView.state.x")
    g.mouse.move(cx, cy); g.mouse.down(); g.mouse.move(cx + 100, cy + 40, steps=5); g.mouse.up(); check("dragging turns and tilts", abs(g.evaluate("__yardView.state.want") - y0) > 20 and g.input_value("#vTilt") == str(round(g.evaluate("__yardView.state.tilt"))) and g.evaluate("__yardView.state.x") == x0, g.input_value("#vTilt"))
    g.keyboard.down("Shift"); g.mouse.move(cx, cy); g.mouse.down(); g.mouse.move(cx + 80, cy, steps=5); g.mouse.up(); g.keyboard.up("Shift"); check("Shift and drag slides", g.evaluate("__yardView.state.x") != x0)
    g.click("#list button[data-pick]:has(span:text-is('House'))"); g.select_option("#f-wall", "stone"); g.fill("#f-roofc", "#334455"); g.dispatch_event("#f-roofc", "change"); g.click("#list button[data-pick]:has-text('Crape myrtle')"); check("a tree's kind is read from its name", g.input_value("#f-kind") == "crape")
    g.click("#list button[data-pick]:has-text('Neighbor oak')"); g.select_option("#f-kind", "liveoak"); check("live oak keeps its leaves", g.is_checked("#f-ever")); g.select_option("#f-kind", "pecan"); check("pecan drops them", not g.is_checked("#f-ever")); still()
    check("a native tree says so and links its page", "Full-grown" in g.inner_text("#detail") and g.inner_text("#f-tree") == "About pecan" and not g.is_visible("#f-grown"), g.inner_text("#detail .hint >> nth=0")); g.check("#f-plan"); g.click("#f-grown"); check("a planned tree can jump to full size", g.input_value("#f-high") == "70" and g.input_value("#f-wide") == "60" and not g.is_visible("#f-grown")); g.click("#f-tree"); g.frame_locator("#aboutFrame").locator("h1").wait_for(); check("tree page opens over the map", g.frame_locator("#aboutFrame").locator("h1").inner_text() == "Pecan"); g.wait_for_timeout(400); snap("tree-page"); g.keyboard.press("Escape"); g.uncheck("#f-plan"); snap("tree-panel"); g.select_option("#f-kind", "other"); check("no kind, no facts, but a link to compare", not g.is_visible("#f-tree") and g.is_visible("#detail a[href*=trees]")); g.select_option("#f-kind", "pecan"); still()
    g.click("#toPlan"); check("back to the plan", g.is_visible("[data-tool=bed]") and not g.is_visible("#view") and g.evaluate("getComputedStyle(document.getElementById('map')).visibility") == "visible"); snap("plan")
    check("the page doesn't scroll", g.evaluate("document.documentElement.scrollHeight <= innerHeight"))
    g.evaluate("localStorage.yardBedOpen = '1'; ['turn', 'scan', 'lawn'].forEach(k => localStorage['sec-' + k] = '1')"); g.reload(); g.wait_for_timeout(800)
    m = g.locator("#map").bounding_box(); g.click("[data-tool=pot]"); g.mouse.click(m["x"] + m["width"] / 2, m["y"] + m["height"] / 2); check("a pot goes in, with soil to fill it", g.is_visible("#f-pot") and g.input_value("#f-soil") == "18", g.inner_text("#detail dl")); g.fill("#f-pot", "3"); g.press("#f-pot", "Tab"); check("pot resizes", g.input_value("#f-pot") == "3"); snap("pot")
    g.click("#list button[data-pick]:has-text('Oak bed')"); g.select_option("#f-bed", "raised"); check("raised bed asks its height and fills", g.input_value("#f-deep") == "12" and g.input_value("#f-soil") == "12"); g.select_option("#f-bed", ""); g.select_option("#f-cover", "chips"); g.evaluate("document.getElementById('allPlants').open = true"); g.wait_for_timeout(100); check("wood chips get their own depth and amount", "Wood chips" in g.inner_text("#detail dl") and "Wood chips depth" in g.inner_text("#detail"), g.inner_text("#totals")); snap("cover"); g.select_option("#lawn", "zoysia")
    n = g.evaluate("document.querySelectorAll('#map g[data-id]').length"); g.click("#scanHide"); check("scans hide", g.evaluate("document.querySelectorAll('#map g[data-id]').length") == n - 5); g.click("#scanHide"); check("and come back", g.evaluate("document.querySelectorAll('#map g[data-id]').length") == n)
    g.wait_for_timeout(500); g.reload(); g.wait_for_timeout(500); g.click("#list button[data-pick]:has-text('Bed 1')"); check("plants are saved", g.is_checked("#pl-sage") and not g.is_checked("#pl-oats"))
    D = g.evaluate("(() => { const d = JSON.parse(localStorage.getItem('yardMap')); return [d.lawn, d.objs.find(o => o.name === 'House').wall, d.objs.find(o => o.name === 'House').roofColor, d.objs.find(o => o.name === 'Neighbor oak').kind, d.objs.find(o => o.name === 'Pot 1').kind]; })()"); check("new choices are saved", D == ["zoysia", "stone", "#334455", "pecan", "pot"], D)
    check("unknown plants are dropped", g.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.name === 'Oak bed').plants") == ["oats", "turkscap"])
    g.route("**/yard-view.js*", lambda r: r.abort()); g.click("#toView"); g.wait_for_timeout(500); check("a failed load says so", "couldn't load" in g.inner_text("#tip") and g.is_visible("[data-tool=bed]"), g.inner_text("#tip"))
    g.unroute("**/yard-view.js*"); g.set_viewport_size({"width": 1100, "height": 750}); g.click("#toView"); g.wait_for_timeout(1500); still(); a = g.locator("#inspect").bounding_box(); c = g.locator("#viewBar").bounding_box(); check("at 1100 wide the panel leaves the controls clear", a["y"] + a["height"] <= c["y"] or c["y"] + c["height"] <= a["y"], (a, c)); snap("mid")
    g.click("#toPlan"); g.set_viewport_size({"width": 390, "height": 844}); g.evaluate("scrollTo(0, 0)"); g.click("#toView"); g.wait_for_timeout(1500); still(); y = g.locator("#view").bounding_box()["y"]; check("on a phone, View scrolls to the scene", 0 <= y < 200, y); snap("phone")
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
