"""Rain on the sample yard and on a drawn yard with real heights (from a saved file). python scripts/test_rain.py [--shots DIR]"""
import functools, http.server, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; tif = root / "scripts" / "fixtures" / "park-heights.tif"
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]).resolve() if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/yard-map.html"; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
YARD = {"bg": None, "origin": {"lat": 32.8, "lon": -96.8}, "objs": [
    {"id": "h", "type": "house", "name": "House", "pts": [[-20, -15], [20, -15], [20, 15], [-20, 15]]}, {"id": "l", "type": "line", "loop": True, "name": "Lot", "pts": [[-40, -55], [40, -55], [40, 55], [-40, 55]]},
    {"id": "b", "type": "bed", "name": "Low bed", "pts": [[-38, 30], [-18, 30], [-18, 48], [-38, 48]], "ground": {"wet": "days", "dip": 6}}]}
import json
def browser(pw): return pw.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
def watch(p, errs): p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: m.type == "error" and "404" not in m.text and "ERR_FAILED" not in m.text and errs.append(m.text))
with sync_playwright() as pw:
    b = browser(pw); errs = []
    p = b.new_page(viewport={"width": 1366, "height": 800}); p.set_default_timeout(9000); watch(p, errs); asked = []
    def net(r):
        u = r.request.url
        if "exportImage" in u and "3DEPElevation" in u: asked.append(u); r.fulfill(body=tif.read_bytes(), content_type="image/tiff", headers={"Access-Control-Allow-Origin": "*"}); return
        r.abort()
    p.route(lambda u: "127.0.0.1" not in u and not u.startswith("blob:"), net); p.add_init_script("localStorage.setItem('yardMap', " + json.dumps(json.dumps(YARD)) + ")"); p.goto(U); p.wait_for_timeout(500)
    p.click("#rainBtn"); check("nothing is sent until you ask", not asked and "Geological Survey" in p.inner_text("#rainNeed")); shots and p.screenshot(path=str(shots / "1-ask.png"))
    p.click("#rainLook"); p.wait_for_function("()=>document.querySelector('#rainSay').innerText.includes('ater ')&&!document.querySelector('#rainGo').disabled&&/hours after/.test(document.querySelector('#rainSay').innerText)", timeout=40000); t = p.inner_text("#rainSay"); print("     ", t.replace("\n", " "))
    check("one request, for a square of ground", len(asked) == 1 and "size=60,60" in asked[0], asked); check("it names the wet bed", "Low bed" in t, t); check("the storm odds show near Dallas", "once a year" in p.inner_text("#rainOdds"))
    p.evaluate("()=>{const r=document.getElementById('rainAt');r.value=28;r.dispatchEvent(new Event('input'))}"); p.wait_for_timeout(300); check("the slider moves time and stops playing", "minutes in" in p.inner_text("#rainClock") and p.inner_text("#rainGo") == "Play it again", p.inner_text("#rainClock")); check("arrows and water are drawn", p.evaluate("()=>!!document.getElementById('rainPic')&&document.getElementById('rainPic').getAttribute('href').length>400")); shots and p.screenshot(path=str(shots / "2-storm.png"))
    p.evaluate("()=>{const r=document.getElementById('rainAt');r.value=90;r.dispatchEvent(new Event('input'))}"); p.wait_for_timeout(300); shots and p.screenshot(path=str(shots / "3-after.png"))
    p.select_option("#rainStorm", "light"); p.wait_for_timeout(900); p.wait_for_function("()=>document.querySelector('#rainSay').innerText.includes('ater ')&&!document.querySelector('#rainGo').disabled&&/hours after/.test(document.querySelector('#rainSay').innerText)", timeout=40000); check("a new storm runs by itself, with no new request", len(asked) == 1)
    p.click("#sunBtn"); check("the sun layer takes over", p.is_hidden("#rainCard") and p.is_visible("#sunCard") and not p.query_selector("#rainPic")); p.click("#rainBtn"); p.wait_for_timeout(300); check("and rain takes it back", p.is_visible("#rainCard") and p.is_hidden("#sunCard")); p.click("#rainBtn"); check("the button puts it away", p.is_hidden("#rainCard")); p.close()
    # the sample yard, then View
    p = b.new_page(viewport={"width": 1366, "height": 800}); watch(p, errs); p.route(lambda u: "127.0.0.1" not in u and not u.startswith("blob:"), lambda r: r.abort()); p.goto(U); p.click("#demo"); p.wait_for_timeout(600); p.click("#rainBtn"); p.wait_for_function("()=>document.querySelector('#rainSay').innerText.includes('ater ')&&!document.querySelector('#rainGo').disabled&&/hours after/.test(document.querySelector('#rainSay').innerText)", timeout=40000)
    print("     ", p.inner_text("#rainSay").replace("\n", " ")); check("the sample says its ground is made up", "made-up ground" in p.inner_text("#rainNote")); p.evaluate("()=>{const r=document.getElementById('rainAt');r.value=29;r.dispatchEvent(new Event('input'))}"); shots and p.screenshot(path=str(shots / "4-sample.png"))
    p.click("#toView"); p.wait_for_function("()=>window.__yardView&&document.getElementById('toView').getAttribute('aria-pressed')==='true'", timeout=40000); p.wait_for_timeout(2500); shots and p.screenshot(path=str(shots / "5-view.png")); p.click("#rainGo"); p.wait_for_timeout(1500); shots and p.screenshot(path=str(shots / "6-view-rain.png")); check("rain plays in View", p.inner_text("#rainGo") == "Pause"); p.click("#rainBtn"); p.wait_for_timeout(300); p.close()
    # a phone, with less motion
    c = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, reduced_motion="reduce"); p = c.new_page(); watch(p, errs); p.route(lambda u: "127.0.0.1" not in u and not u.startswith("blob:"), lambda r: r.abort()); p.goto(U); p.click("#helloDemo"); p.wait_for_timeout(600); p.evaluate("()=>document.getElementById('rainBtn').click()"); p.wait_for_function("()=>document.querySelector('#rainSay').innerText.includes('ater ')&&!document.querySelector('#rainGo').disabled&&/hours after/.test(document.querySelector('#rainSay').innerText)", timeout=40000)
    check("with less motion it stops on the end of the storm", p.inner_text("#rainClock") == "the rain stops" and p.inner_text("#rainGo") != "Pause", p.inner_text("#rainClock")); check("the phone page doesn't scroll sideways", p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth")); shots and p.screenshot(path=str(shots / "7-phone.png"), full_page=True)
    SEE = "()=>{const R=i=>document.getElementById(i).getBoundingClientRect(),m=R('mapWrap'),s=R('rainAt'),i=R('inspect'),v=R('viewBar'),y=R('view');return{map:Math.round(Math.min(innerHeight,m.bottom)-Math.max(0,m.top)),slider:s.top>=0&&s.bottom<=innerHeight,over:i.left<m.right&&i.right>m.left&&i.top<m.bottom-1&&i.bottom>m.top,bar:v.height?v.top>=y.bottom-1:true,view:Math.round(y.height),side:document.documentElement.scrollWidth<=innerWidth}}"
    def size(w, h):  # the map and the storm's slider are on screen together, and nothing covers the yard
        q = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce").new_page(); watch(q, errs); q.route(lambda u: "127.0.0.1" not in u and not u.startswith("blob:"), lambda r: r.abort()); q.goto(U); q.click("#helloDemo"); q.wait_for_timeout(500); q.evaluate("()=>document.getElementById('rainBtn').click()"); q.wait_for_function("()=>/hours after/.test(document.querySelector('#rainSay').innerText)", timeout=40000); q.wait_for_timeout(400)
        r = q.evaluate(SEE); check(f"{w}x{h} rain: map and slider together", r["map"] >= min(230, h * .45) and r["slider"] and not r["over"] and r["side"], r); shots and q.screenshot(path=str(shots / f"8-{w}-plan.png"))
        q.evaluate("()=>document.getElementById('toView').click()"); q.wait_for_function("()=>window.__yardView&&__yardView.still&&__yardView.still()", timeout=40000); q.wait_for_timeout(900); r = q.evaluate(SEE); check(f"{w}x{h} View: controls below the yard", r["bar"] and (r["slider"] or w == 1024) and r["view"] >= min(300, h * .38) and r["side"], r); shots and q.screenshot(path=str(shots / f"9-{w}-view.png")); q.context.close()
    for w, h in ((390, 844), (844, 390), (683, 384), (820, 1180), (1024, 768)): size(w, h)
    check("no page errors", not errs, errs[:4]); b.close()
sys.exit(1 if bad else 0)
