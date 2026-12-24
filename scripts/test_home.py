"""Finding the exact house, picking a different one, and getting home from anywhere. Every outside service is pretend. python scripts/test_home.py [--shots DIR]"""
import base64, functools, http.server, io, json, os, pathlib, sys, threading, urllib.parse
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[2]) if "--shots" in sys.argv else None; bad = 0
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
im = Image.effect_noise((1400, 1400), 60).convert("RGB"); d = ImageDraw.Draw(im); [d.rectangle((x, y, x + 70, y + 60), fill="#8a7a6a") for x in range(40, 1400, 160) for y in range(60, 1400, 260)]; b = io.BytesIO(); im.save(b, "JPEG", quality=60); PIC = b.getvalue()
LAT, LON = 32.78, -96.8; asked = []; mode = {"point": True, "osm": False}
def serve(r):
    u = r.request.url; asked.append(u); J = lambda o: r.fulfill(json=o, headers={"Access-Control-Allow-Origin": "*"})
    if "nominatim" in u: return J([{"lat": str(LAT), "lon": str(LON), "display_name": "Oak Lane, Dallas", "address": {"road": "Oak Lane", "postcode": "75218"}}])
    if "Address_Points" in u: return J({"features": [{"attributes": {"full_addr": "100 OAK LN", "st_name": "OAK", "st_postyp": "LN", "post_comm": "Dallas", "post_code": "75218"}, "geometry": {"x": LON + 0.002, "y": LAT + 0.001}}] if mode["point"] else []})
    if "exportImage" in u: return r.fulfill(body=PIC, content_type="image/jpeg", headers={"Access-Control-Allow-Origin": "*"})
    if "MSBFP2" in u:
        g = [float(x) for x in urllib.parse.parse_qs(urllib.parse.urlparse(u).query)["geometry"][0].split(",")]; x, y = (g[0] + g[2]) / 2, (g[1] + g[3]) / 2; ring = lambda a, c: [[a - 6e-5, c - 4e-5], [a + 6e-5, c - 4e-5], [a + 6e-5, c + 4e-5], [a - 6e-5, c + 4e-5], [a - 6e-5, c - 4e-5]]
        return J({"features": [{"geometry": {"rings": [ring(x + 3e-4, y)]}}, {"geometry": {"rings": [ring(x, y)]}}]})
    return r.abort()
near = lambda a, c, e=2e-6: abs(a - c) < e
with sync_playwright() as pw:
    br = pw.chromium.launch(); errs = []
    def page(w=1366, h=768, **k): c = br.new_context(viewport={"width": w, "height": h}, **k); g = c.new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: errs.append(str(e))); g.route(lambda u: "127.0.0.1" not in u, serve); g.goto(U); return g
    snap = lambda g, n: shots and g.screenshot(path=str(shots / f"{n}.png")); saved = lambda g: (g.wait_for_timeout(450), g.evaluate("JSON.parse(localStorage.getItem('yardMap'))"))[1]; shelf = lambda g: g.evaluate("JSON.parse(localStorage.getItem('yardShelf') || '[]')")
    def find(g): g.click("[data-goal=bed], [data-goal]"); g.fill("#helloLoc", "100 Oak Ln, Dallas, TX"); g.click("#helloGo"); g.wait_for_timeout(1500)
    for w, h, n in ((1366, 768, "laptop"), (390, 844, "phone")):
        mode["point"] = True; g = page(w, h, has_touch=w < 500); find(g); s = saved(g)
        check(n + ": lands on the exact house", near(s["origin"]["lat"], LAT + 0.001) and near(s["origin"]["lon"], LON + 0.002), s["origin"]); check(n + ": asks if it's the right one", g.is_visible("#mineAsk")); snap(g, n + "-1-ask")
        g.click("#mineNo"); g.wait_for_timeout(1200); check(n + ": a wider photo, and says to tap", "Tap your house" in g.inner_text("#tip") and saved(g)["bg"]["w"] == 1200, g.inner_text("#tip")); snap(g, n + "-2-wide")
        m = g.locator("#map").bounding_box(); k = g.evaluate("(()=>{const i=document.querySelector('#map image').getBoundingClientRect();return i.width/1200})()"); g.mouse.click(m["x"] + m["width"] / 2 + 60, m["y"] + m["height"] / 2 - 40); g.wait_for_timeout(1500); s2 = saved(g)
        dx = (s2["origin"]["lon"] - s["origin"]["lon"]) * 364567 * 0.8407; dy = (s2["origin"]["lat"] - s["origin"]["lat"]) * 364567; check(n + ": moves to where you tapped", abs(dx - 60 / k) < 3 and abs(dy - 40 / k) < 3, (dx, dy, 60 / k, 40 / k)); H = [o for o in s2["objs"] if o["type"] == "house"]
        check(n + ": the new house is the one outlined", len(H) == 2 and H[0]["name"] == "House" and abs(sum(p[0] for p in H[0]["pts"])) < 4 and s2["bg"]["w"] == 400, H); check(n + ": doesn't ask again", not g.is_visible("#mineAsk")); snap(g, n + "-3-mine")
        # Home
        g.click("#toHome"); check(n + ": Home offers to keep going", "Keep working on this yard" in g.inner_text("#homeBox") and g.evaluate("document.documentElement.scrollWidth <= innerWidth")); g.fill("#yardName", "Mom's <b>yard</b>"); g.locator("#yardName").blur(); check(n + ": a new name shows right away", "Mom's" in g.inner_text("#homeBox .main")); check(n + ": the toolbar stays on one row", w < 500 or g.locator(".app > .bar").bounding_box()["height"] < 64, g.locator(".app > .bar").bounding_box()); snap(g, n + "-4-home")
        g.click("[data-to=june]"); g.wait_for_timeout(500); check(n + ": the tutorial opens", g.is_visible("#lesson")); g.click("#toHome"); check(n + ": and Home gets back out of it", "Go back to my yard" in g.inner_text("#homeBox")); snap(g, n + "-5-lesson-home"); g.click("[data-to=back]"); g.wait_for_timeout(400); check(n + ": back in my yard", not g.is_visible("#lesson") and len(saved(g)["objs"]) == 2)
        g.click("#toHome"); g.click("[data-to=new]"); g.wait_for_timeout(500); L = shelf(g); check(n + ": a new yard starts clean", g.is_visible("#hello") and not saved(g)["objs"]); check(n + ": the old one is put away without its photo", len(L) == 1 and L[0]["photo"] and not L[0]["doc"]["bg"] and L[0]["doc"]["name"] == "Mom's <b>yard</b>", str(L)[:200])
        g.click("#toHome"); snap(g, n + "-6-two"); check(n + ": it's listed, as plain text", "Mom's <b>yard</b>" in g.inner_text("#homeBox") and g.locator("#homeBox b").count() == 0); g.click("[data-open]"); g.wait_for_timeout(1500); s3 = saved(g)
        check(n + ": opening it brings everything back, photo too", len(s3["objs"]) == 2 and s3["bg"] and s3["bg"]["w"] == 400 and "Microsoft" in s3["bg"]["homes"] and not shelf(g), (len(s3["objs"]), bool(s3["bg"]), len(shelf(g)))); check(n + ": and doesn't ask about the house", not g.is_visible("#mineAsk"))
        g.click("#toHome"); g.click("[data-to=new]"); g.wait_for_timeout(300); g.click("#toHome"); g.click("[data-drop]"); check(n + ": deleting asks first", "Delete for good?" in g.inner_text("#homeBox") and len(shelf(g)) == 1); g.click("[data-drop]"); g.wait_for_timeout(200); check(n + ": then deletes", not shelf(g)); g.keyboard.press("Escape"); check(n + ": Escape closes it", not g.is_visible("#homeBox")); g.close()
    mode["point"] = True
    for how in ("list", "map"):
        g = page(1000, 700); find(g); was = g.is_visible("#mineAsk")
        if how == "list": g.locator("#list [data-pick]").first.click()
        else: m = g.locator("#map").bounding_box(); g.mouse.click(m["x"] + m["width"] / 2, m["y"] + m["height"] / 2)
        g.wait_for_timeout(200); check(f"picking the house on the {how} clears the question", was and g.is_visible("#h-detail") and not g.is_visible("#mineAsk"), (was, g.is_visible("#h-detail"))); snap(g, "picked-" + how)
        for w in (1000, 1100, 820): g.set_viewport_size({"width": w, "height": 700}); g.wait_for_timeout(150); q, i = g.locator("#quick").bounding_box(), g.locator(".inspect").bounding_box(); check(f"{w} wide: It matches is clear of the panel", q and q["x"] + q["width"] <= i["x"] + 1 and q["x"] >= 0, (q, i))
        snap(g, "picked820-" + how); 
        for w, h in ((390, 844), (844, 390)): g.set_viewport_size({"width": w, "height": h}); g.wait_for_timeout(150); q, m = g.locator("#f-fits").bounding_box(), g.locator("#map").bounding_box(); check("on a phone it's centered and on one line, " + str(w), q["height"] < 48 and abs(q["x"] + q["width"] / 2 - m["x"] - m["width"] / 2) < 3, q)
        g.close()
    mode["point"] = False; g = page(390, 844, has_touch=True); find(g); s = saved(g); check("only the street found: shows the block and asks you to tap", "find your exact house. Tap it" in g.inner_text("#tip") and s["bg"]["w"] == 1200 and not s["objs"], g.inner_text("#tip")); snap(g, "street"); g.close()
    g = page(); g.add_init_script("""if (!localStorage.getItem('yardShelf')) localStorage.setItem('yardMap', JSON.stringify({objs:[{id:1,type:'tree',name:'Tree',x:0,y:0,r:9}],bg:null,origin:null}))"""); g.reload(); g.evaluate("Storage.prototype.setItem = function () { throw new Error('full'); }; 0"); g.click("#toHome"); g.click("[data-to=new]"); check("a full browser keeps your yard and says so", "out of room" in g.inner_text("#homeMsg") and g.evaluate("(()=>{const m=document.getElementById('homeMsg').getBoundingClientRect(),b=document.getElementById('homeBox').getBoundingClientRect();return m.top>=b.top&&m.bottom<=b.bottom})()") and g.locator("#list [data-pick]").count() == 1, g.inner_text("#homeMsg"))
    for w, h in ((1366, 768), (390, 844), (844, 390)):
        g = page(w, h); g.evaluate("localStorage.setItem('yardShelf', JSON.stringify([1,2,3].map(i=>({id:'y'+i,when:Date.now()-i*1e8,doc:{objs:[],name:'W'.repeat(40)}}))))"); g.click("#toHome"); o = g.evaluate("(()=>{const b=document.getElementById('homeBox');return [b.scrollWidth-b.clientWidth,...[...b.querySelectorAll('[data-drop]')].map(e=>e.getBoundingClientRect().right-b.getBoundingClientRect().right),Math.min(...[...b.querySelectorAll('[data-drop]')].map(e=>e.offsetHeight))]})()")
        check(f"{w}x{h}: long names stay in the window and Delete is easy to tap", o[0] <= 0 and max(o[1:4]) < 0 and o[4] >= 44, o); snap(g, f"long-{w}"); g.close()
    # what a friend ran into on a small, zoomed iPhone
    for w, h in ((320, 524), (375, 667)):
        mode["point"] = True; n = f"{w}x{h}: "; g = page(w, h, has_touch=True, is_mobile=True); g.click("[data-goal]"); g.fill("#helloLoc", "100 Oak Ln"); g.click("#helloGo"); g.wait_for_timeout(200); check(n + "a street with no town asks for one", "city or ZIP" in g.inner_text("#helloMsg"), g.inner_text("#helloMsg"))
        g.fill("#helloLoc", "100 Oak Ln, Dallas, TX"); g.click("#helloGo"); g.wait_for_timeout(1500); o = g.evaluate("(()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),a=r('#mineAsk'),h=[...document.querySelectorAll('#map [data-id]')].map(e=>e.getBoundingClientRect()).find(b=>Math.abs(b.x+b.width/2-innerWidth/2)<12),m=r('#map'),t=r('#tip');return {card:a.top,house:h&&[h.top,h.bottom],map:[m.top,m.bottom],tip:t.bottom,win:innerHeight}})()")
        check(n + "the question doesn't cover the house", o["house"] and o["house"][1] <= o["card"] and o["house"][0] >= o["tip"] - 2, o); check(n + "some of the page shows under the map", o["win"] - o["map"][1] >= 60, o); snap(g, f"small{w}-1-ask")
        g.tap("#mineYes"); g.locator("#sunBtn").scroll_into_view_if_needed(); g.tap("#sunBtn"); g.wait_for_timeout(900); check(n + "the colors are explained on the map", g.is_visible("#mapKey") and "6+" in g.inner_text("#mapKey")); check(n + "and why it's all sunny", "no trees or fences" in g.inner_text("#tip"), g.inner_text("#tip")); snap(g, f"small{w}-2-sun"); g.close()
        for how in ("tap", "drag"):
            g = page(w, h, has_touch=True, is_mobile=True); g.click("#helloLesson"); g.click("#lesson .go"); check(n + "Back is there from the first step", g.is_visible("#lesson .prev")); g.evaluate("document.getElementById('sunBtn').click()"); g.wait_for_selector("#lesson .go"); snap(g, f"small{w}-3-colors"); check(n + "June's colors have a key", g.is_visible("#mapKey"))
            g.click("#lesson .go"); g.wait_for_timeout(300); snap(g, f"small{w}-4-box"); q = g.evaluate("(()=>{const p=[...document.querySelectorAll('#map > polygon')].pop().getBoundingClientRect();return [p.x+p.width/2,p.y+p.height/2]})()"); g.mouse.move(*q); g.mouse.down()
            if how == "drag": g.mouse.move(q[0] + 40, q[1] + 25, steps=5)
            g.mouse.up(); g.wait_for_timeout(400); check(n + f"{how} the dashed box, with no tool picked, and it's a bed", "a bed!" in g.inner_text("#lesson"), g.inner_text("#lesson"))
            g.click("#lesson .prev"); check(n + "Back shows the step before", "too shady" in g.inner_text("#lesson") and "Step 1 of" in g.inner_text("#lesson"), g.inner_text("#lesson")); g.click("#lesson .prev"); check(n + "and the start before that", "I'm June" in g.inner_text("#lesson")); [g.click("#lesson .go") for _ in range(3)]; check(n + "and forward again without redoing it", "shade" in g.inner_text("#lesson") and "Step 3" in g.inner_text("#lesson"), g.inner_text("#lesson")); g.evaluate("document.getElementById('f-mix').click()"); g.wait_for_selector("#lesson .go", timeout=20000); t = g.inner_text(".yours .plants"); check(n + "plants say tall and wide", " tall" in t and " wide" in t, t[:200])
            if how == "tap": g.locator(".yours .plants").scroll_into_view_if_needed(); snap(g, f"small{w}-5-plants")
            g.close()
    check("no page errors", not errs, errs[:3]); br.close()
sys.exit(1 if bad else 0)
