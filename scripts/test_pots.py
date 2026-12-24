"""Planting in pots with no yard: the questions, the finished pots, changing one, the printout, a phone, and pots beside a mapped yard.
Usage: python scripts/test_pots.py [--shots DIR]"""
import re, functools, http.server, json, pathlib, sys, tempfile, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d)[:260])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); errs = []
    def page(**k):
        g = b.new_context(**k).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(url); g.wait_for_selector("#hello:not([hidden])"); return g
    g = page(viewport={"width": 1366, "height": 900}); snap = lambda n, q=None: shots and (q or g).screenshot(path=str(shots / (n + ".png")))
    doc = lambda q=None: ((q or g).wait_for_timeout(450), (q or g).evaluate("JSON.parse(localStorage.getItem('yardMap'))"))[1]; pots = lambda d: [o for o in d["objs"] if o.get("kind") == "pot"]
    snap("ask"); g.click("[data-goal=pots]"); check("no address asked", g.is_visible("#potsSun") and g.is_hidden("#helloLoc"), g.evaluate("document.activeElement.id")); snap("questions")
    g.click("#potsGo"); check("sun has to be answered", "how much sun" in g.inner_text("#potsMsg") and g.evaluate("document.activeElement.id") == "potsSun", g.inner_text("#potsMsg"))
    g.click("#potsBack"); check("back works", g.is_visible("[data-goal=pots]") and g.evaluate("document.activeElement.dataset.goal") == "pots"); g.click("[data-goal=pots]")
    g.select_option("#potsSun", "part"); g.click("#potsGo"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(2500); snap("view")
    d = doc(); P = pots(d); check("three planted pots on a balcony", len(P) == 3 and all(o["own"] for o in P) and any(o["type"] == "patio" and o["surface"] == "deck" for o in d["objs"]), [o["plants"] for o in P])
    check("each pot is different", len({tuple(o["plants"]) for o in P}) == 3); check("the next step is the list", "shopping list" in g.inner_text("#guide .now"), g.inner_text("#guide .now")); check("the tip says what to do", "Click one" in g.inner_text("#tip"), g.inner_text("#tip"))
    g.click("#toPlan"); g.wait_for_timeout(300); snap("plan"); g.click("#list button[data-pick]:has-text('Pot 2')"); g.wait_for_timeout(300); snap("panel"); t = g.inner_text("#detail"); check("the panel talks about a pot", "In this pot" in t and "How many plants?" not in t and "Does water sit" not in t, t[:200])
    was = pots(doc())[1]["plants"]; g.click("#f-mix"); g.wait_for_timeout(500); check("another mix changes it", pots(doc())[1]["plants"] != was, [was, pots(doc())[1]["plants"]])
    each = []
    for k in range(g.locator("#list button[data-pick]:has-text('Pot ')").count()):
        g.locator("#list button[data-pick]:has-text('Pot ')").nth(k).click(); g.evaluate("()=>{document.getElementById('bedMore').open=true}"); d = g.inner_text("#detail"); each.append(float(re.search(r"about ([\d.]+) cubic feet", d)[1])); bad = [w for w in ("this bed", "Delete bed", "Mulch depth", "Soil to add", "Edging") if w in d]; bad and check("a pot is never called a bed", False, bad)
    tot = float(re.search(r"about ([\d.]+) cubic feet", g.inner_text("#totals"))[1]); check("each pot's mix adds up to the total", each and abs(sum(each) - tot) <= 0.06 * len(each), (each, tot)); snap("potdetail")
    g.click("#f-list"); g.wait_for_timeout(400); s = g.inner_text("#sheet"); snap("paper"); check("the printout is about pots", "Potting mix" in s and "811" not in s and "Edging" not in s and "before you dig" not in s.lower() and "holes" in s, s[:900])
    g.keyboard.press("Escape"); g.wait_for_timeout(200); snap('tip-save'); check('a tip about saving', 'this browser only' in g.inner_text('#coach'), g.inner_text('#coach')); g.click('#coachOk'); check('and it goes away', g.is_hidden('#coach')); d = doc(); g.reload(); g.wait_for_timeout(900); check("pots survive a reload", [o["own"] for o in pots(doc())] == [o["own"] for o in pots(d)])
    # a mapped yard keeps its drawings
    yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "noGuide": True, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": [[0, 0], [50, 0], [50, 30], [0, 30]]}]}; f = pathlib.Path(tempfile.mkdtemp()) / "y.json"; f.write_text(json.dumps(yard), encoding="utf-8")
    g.set_input_files("#open", str(f)); g.wait_for_timeout(700); g.select_option("#goalPick", "pots"); g.wait_for_timeout(200); check("the questions open over a mapped yard", g.is_visible("#potsSun")); snap("over"); g.select_option("#potsSun", "full"); g.select_option("#potsN", "2"); g.click("#potsGo"); g.wait_for_selector("#view:not([hidden])"); g.wait_for_timeout(1500); d = doc()
    check("two pots join the yard, off the house", len(pots(d)) == 2 and sum(o["type"] == "house" for o in d["objs"]) == 1 and not any(o["type"] == "patio" for o in d["objs"]) and all(not (0 < o["pts"][0][0] < 50 and 0 < o["pts"][0][1] < 30) for o in pots(d)), [o["plants"] for o in pots(d)])
    g.click("#toPlan"); g.select_option("#goalPick" if g.is_visible("#goalPick") else "#goalPick", "pots") if False else None
    for light in ("full", "partsun", "part", "shade"):
        for size in ("small", "medium", "large"):
            r = g.evaluate("""([l, s]) => { const P = YardPots.setUp(6, s, l, 'deck').slice(1), used = {}, out = []; P.forEach((o, i) => { const h = {full: 7.5, partsun: 5.2, part: 3.7, shade: 2}[l], a = YardPots.fill({pts: o.pts, list: YardPlants.LIST, sun: h, spots: null, place: null, inGround: false, pot: YardPots.inches(o.pts), used, seat: i, roll: 0, skip: []}); a.kinds.forEach(p => used[p.key] = (used[p.key] || 0) + 1); out.push(a.kinds.map(p => p.key).join('+')); }); return out; }""", [light, size]); check(f"six {size} pots in {light}", all(r), r)
    k = page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True); snap("phone-ask", k); k.tap("[data-goal=pots]"); k.wait_for_timeout(300); snap("phone-questions", k); k.select_option("#potsSun", "full"); k.tap("#potsGo"); k.wait_for_selector("#view:not([hidden])", timeout=60000); k.wait_for_timeout(2500); snap("phone-view", k); check("phone gets its pots", len(pots(doc(k))) == 3)
    check("nothing runs off the phone", k.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
