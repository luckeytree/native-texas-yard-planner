"""What eight pretend first-time visitors got stuck on, so it stays fixed.
Usage: python scripts/test_asked.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/"
box = lambda x, y, w, h: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
def yard(goal, objs): return {"app": "yard-map", "v": 1, "goal": goal, "blank": True, "origin": None, "turn": 0, "place": {"at": [29.7604, -95.3698], "zone": "9b", "missing": [], "region": {"l3": "34", "name": "Western Gulf Coastal Plain", "part": "", "state": "LA"}, "soil": {"kind": "clay", "word": "heavy clay", "name": "", "ph": 7}}, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": box(-20, -40, 40, 28)}] + objs}
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def open_(doc, w=1366, h=900, **k):
        c = b.new_context(viewport={"width": w, "height": h}, **k); c.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort()); g = c.new_page(); g.set_default_timeout(5000); g.on("pageerror", lambda e: errs.append(str(e)[:200]))
        g.goto(url + "privacy.html"); g.evaluate("d => localStorage.setItem('yardMap', JSON.stringify(d))", doc); g.goto(url + "yard-map.html"); g.wait_for_timeout(700); return g
    tip = lambda g: g.inner_text("#tip"); snap = lambda g, n: shots and g.screenshot(path=str(shots / (n + ".png")))
    D = lambda g: (g.wait_for_timeout(450), json.loads(g.evaluate("localStorage.getItem('yardMap')")))[1]

    g = open_(yard("plan", [])); check("a yard saved with the wrong state reads as Texas", "Louisiana" not in g.inner_text("body"))
    # drawing with only a keyboard
    g.focus("[data-tool=bed]"); g.keyboard.press("Enter"); check("picking a tool by key says what Enter does", "Press Enter to put a bed" in tip(g), tip(g)); check("and moves to the map", g.evaluate("document.activeElement.id") == "map")
    g.keyboard.press("Enter"); g.wait_for_timeout(200); check("Enter puts one there", tip(g).startswith("An 8 by 4 ft bed"), tip(g))
    check("the steps go on from the bed", "Add trees" not in g.inner_text("#guide .now"), g.inner_text("#guide .now")[:60])
    # a size typed in feet
    g.fill("#f-long", "15"); g.press("#f-long", "Tab"); g.fill("#f-short", "6"); g.press("#f-short", "Tab"); bed = D(g)["objs"][-1]["pts"]; X = [q[0] for q in bed]; Y = [q[1] for q in bed]
    check("a bed can be sized by typing", "15 by 6 feet" in tip(g) and abs((max(X) - min(X)) * (max(Y) - min(Y)) - 90) < 30, tip(g)); check("focus stays in the panel", g.evaluate("!!document.activeElement.closest('#inspect')"), g.evaluate("document.activeElement.outerHTML.slice(0,120)"))
    g.fill("#f-short", "0"); g.press("#f-short", "Tab"); check("a size of nothing is refused", "1 to 500" in tip(g) and g.input_value("#f-short") == "6", tip(g))
    # what's safe, and what it costs
    check("the toxic choice is in plain sight", g.is_visible("#f-safe")); g.click("#f-mix"); g.wait_for_timeout(900); n = len(D(g)["objs"][-1]["own"]); check("the bed shows a rough cost", "$" in g.inner_text("#bedCost"), g.inner_text("#bedCost")[:80])
    # adding a plant
    g.click("#allPlants > summary"); g.wait_for_timeout(300); y = g.evaluate("document.querySelector('#plantFind').getBoundingClientRect().y"); check("the list opens at the search box", 0 < y < 880, y); check("toxic plants say so in the list", "Toxic if eaten: " in g.inner_text("#plantList")); drawn = g.evaluate("[document.querySelectorAll('#plantList img[src]').length, document.querySelectorAll('#plantList img').length]"); check("only the plants in view get drawn", 3 < drawn[0] < 60 < drawn[1], drawn); snap(g, "list")
    g.fill("#plantFind", "winecup"); g.wait_for_timeout(300); g.locator("#plantList [data-plant]").first.click(); own = D(g)["objs"][-1]["own"]; check("ticking a plant puts one in the bed", len(own) == n + 1 and own[-1]["k"] == "winecup", tip(g)); snap(g, "added")
    # undo hands the tool back
    g.click("[data-tool=bed]"); m = g.locator("#map").bounding_box(); cx, cy = m["x"] + m["width"] / 2, m["y"] + m["height"] * 0.8; g.mouse.move(cx - 60, cy - 30); g.mouse.down(); g.mouse.move(cx + 40, cy + 30, steps=6); g.mouse.up(); g.wait_for_timeout(200); g.click("#undo"); g.wait_for_timeout(200)
    check("after undoing a drawing, the tool is still in hand", g.evaluate("document.querySelector('[data-tool][aria-pressed=true]').dataset.tool") == "bed")
    # the plan knows when to plant
    g.click("[data-tool=select]"); g.click("#planGo"); g.wait_for_timeout(700); check("the plan says when to plant", "When to plant" in g.inner_text("body")); snap(g, "plan")

    g = open_(yard("lawn", [])); g.focus("[data-tool=bed]"); g.keyboard.press("Enter"); g.keyboard.press("Enter"); g.wait_for_timeout(200); check("a bed drawn while replacing lawn offers the lawn", g.is_visible("#f-tolawn")); snap(g, "tolawn"); g.click("#f-tolawn"); g.wait_for_timeout(200); o = D(g)["objs"][-1]; check("and turns into one", o["type"] == "lawn" and g.evaluate("document.activeElement.id") == "f-turf", o["type"])
    g.select_option("#f-turf", "buffalo"); g.wait_for_timeout(200); check("seed comes with its rate", "3.3 pounds for every 1,000" in g.inner_text("#inspect")); snap(g, "lawn")

    g = open_(yard("plan", []), 683, 384); g.focus("#nextUp"); r = g.evaluate("(() => { const s = getComputedStyle(document.activeElement); return [s.outlineStyle, s.outlineOffset]; })()"); check("the next step shows its outline when zoomed in", r[0] != "none" and r[1] == "-3px", r)

    g = b.new_page(viewport={"width": 390, "height": 844}); g.on("pageerror", lambda e: errs.append(str(e)[:200]))
    for k, w in [("beautyberry", "haven't found a warning about eating"), ("coreopsis", "ASPCA lists coreopsis as non-toxic"), ("frogfruit", "aren't sure"), ("redyucca", "considered poisonous"), ("lantana", "Every part of the plant is toxic")]:
        g.goto(url + "plant.html?p=" + k); g.wait_for_timeout(250); t = " ".join(e.inner_text() for e in g.query_selector_all(".kids, .warn")); check(k + " says what's known about eating it", w in t, t[:110])
    g.goto(url + "plant.html?p=beautyberry"); g.wait_for_timeout(400); g.locator(".kids").scroll_into_view_if_needed(); snap(g, "kids")
    check("no page errors", not errs, errs[:3]); b.close()
sys.exit(0 if ok else 1)
