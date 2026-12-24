"""Ready-made gardens, the theme choice on a bed, and Who might visit. python scripts/test_gardens.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None; ok = True
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d)[:260])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []; asked = []; mode = {"up": True}
    def page(w, h, **k):
        c = b.new_context(viewport={"width": w, "height": h}, **k); g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
        def net(r):
            u = r.request.url
            if "inaturalist" in u: asked.append(u); return r.fulfill(json={"results": [{"count": 2941, "taxon": {"name": "Danaus plexippus", "preferred_common_name": "Monarch"}}, {"count": 12, "taxon": {"name": "Strymon melinus", "preferred_common_name": "Gray Hairstreak"}}]}, headers={"Access-Control-Allow-Origin": "*"}) if mode["up"] else r.abort()
            r.abort()
        c.route(lambda u: "127.0.0.1" not in u, net); g.goto(url); g.wait_for_selector("#hello:not([hidden])"); return g
    doc = lambda g: (g.wait_for_timeout(450), g.evaluate("JSON.parse(localStorage.getItem('yardMap'))"))[1]; snap = lambda g, n: shots and g.screenshot(path=str(shots / (n + ".png")))
    fits = lambda g: g.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    for w, h, k in ((1366, 768, {}), (375, 667, {"has_touch": True, "is_mobile": True}), (320, 524, {"has_touch": True, "is_mobile": True})):
        t = f"{w}: "; g = page(w, h, **k); snap(g, f"{w}-ask"); g.click("[data-goal=ready]"); snap(g, f"{w}-pick"); check(t + "no address asked, and it fits", g.is_visible("#readySun") and g.is_hidden("#helloLoc") and fits(g))
        g.click("#readyGo"); check(t + "the sun has to be answered", "how much sun" in g.inner_text("#readyMsg") and g.evaluate("document.activeElement.id") == "readySun", g.inner_text("#readyMsg"))
        g.select_option("#readySun", "shade" if w == 375 else "full"); g.locator("#readyLooks label").nth(1 if w == 375 else 0).click(); g.click("#readyGo"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(1500); snap(g, f"{w}-view"); d = doc(g); o = d["objs"][0]
        check(t + "one planted bed, in View", len(d["objs"]) == 1 and len(o["own"]) > 3 and o["mix"]["theme"] == ("hummer" if w == 375 else "butterfly") and o["light"] == ("shade" if w == 375 else "full"), [o["name"], o["plants"]]); check(t + "the tip says what to do next", "Here's your" in g.inner_text("#tip"), g.inner_text("#tip")); check(t + "next step is the list", "shopping list" in g.inner_text("#guide .now"), g.inner_text("#guide .now"))
        g.click("#toPlan"); g.locator("#list [data-pick]").first.click(); g.wait_for_timeout(300); why = g.inner_text("#detail .why"); check(t + "it says how the plants fit the look", ("hummingbirds" if w == 375 else "caterpillars") in why, why[:200])
        g.select_option("#f-theme", "tidy"); g.wait_for_timeout(700); o = doc(g)["objs"][0]; tall = g.evaluate("k => Math.max(...k.map(q => YardPlants.get(q).tall))", o["plants"]); check(t + "changing what you want changes the plants", o["mix"]["theme"] == "tidy" and tall < 3 and g.evaluate("document.activeElement.id") == "f-theme", [o["plants"], tall]); snap(g, f"{w}-panel")
        g.click("#undo"); check(t + "undo brings the old ones back", doc(g)["objs"][0]["mix"]["theme"] != "tidy"); g.reload(); g.wait_for_timeout(600); check(t + "it survives a reload", doc(g)["objs"][0]["mix"]["theme"] in ("butterfly", "hummer"))
        g.click("#guestGo"); s = g.inner_text("#guests"); check(t + "who might visit, with no address", "Hummingbirds" in s and "Caterpillars your plants can feed" in s and "Add your address" in s and not g.locator("#guestNear").count() and fits(g), s[:300]); snap(g, f"{w}-guests"); g.click("#guestClose"); check(t + "closing returns to the button", g.evaluate("document.activeElement.id") == "guestGo")
    check("nothing was sent anywhere yet", not asked, asked)
    yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.7801, "lon": -96.8003}, "noGuide": True, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": [[0, 0], [50, 0], [50, 30], [0, 30]]}, {"id": 2, "type": "bed", "name": "Bed 1", "mulch": 3, "soil": 0, "pts": [[0, 40], [12, 40], [12, 48], [0, 48]], "plants": ["milkweed", "swampmilkweed", "aster"]}]}; f = pathlib.Path(tempfile.mkdtemp()) / "y.json"; f.write_text(json.dumps(yard), encoding="utf-8")
    g = page(1366, 900); g.set_input_files("#open", str(f)); g.wait_for_timeout(700); g.click("#guestGo"); mode["up"] = False; g.click("#guestNear"); g.wait_for_timeout(500); check("says so when sightings are down", "isn't answering" in g.inner_text("#guestMsg") and g.evaluate("document.activeElement.id") == "guestNear", g.inner_text("#guestMsg")); mode["up"] = True; g.click("#guestNear"); g.wait_for_timeout(600); s = g.inner_text("#guests"); snap(g, "near"); check("sightings near you", "Logged 2,941 times" in s and s.index("Monarch") < s.index("Gray hairstreak"), s[-900:]); check("only a rough spot is sent", all("lat=32.8&lng=-96.8&" in u for u in asked), asked[-1][:120]); g.click("#guestClose")
    g.select_option("#goalPick", "ready"); g.wait_for_timeout(200); g.select_option("#readySun", "map"); g.click("#readyGo"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(800); d = doc(g); n = [o for o in d["objs"] if o["type"] == "bed"][-1]; check("on a mapped yard it uses the map's sun and stays off the house", not n.get("light") and n["own"] and all(not (0 < x < 50 and 0 < y < 30) for x, y in n["pts"]), [n["name"], n["mix"]["sun"]]); snap(g, "mapped")
    g.click("#toPlan"); g.select_option("#goalPick", "ready") if g.is_visible("#goalPick") else None; g.wait_for_timeout(200); g.click("#readyBack"); check("back closes it", g.is_hidden("#hello")); bad = {"app": "yard-map", "v": 1, "objs": [dict(yard["objs"][1], mix={"theme": "constructor", "roll": 0})]}; f.write_text(json.dumps(bad), encoding="utf-8"); g.set_input_files("#open", str(f)); g.wait_for_timeout(500); check("a made-up look is dropped", doc(g)["objs"][0]["mix"]["theme"] == "")
    check("no page errors", not errs, errs[:3]); b.close()
sys.exit(0 if ok else 1)
