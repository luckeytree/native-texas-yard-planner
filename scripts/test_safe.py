"""Safety: every page runs under its content policy, doctored links can't run code or freeze the page, and the privacy page erases what it says. python scripts/test_safe.py"""
import base64, functools, http.server, json, os, pathlib, sys, threading, time, zlib
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"
def link(d): c = zlib.compressobj(9, zlib.DEFLATED, -15); return U + "yard-map.html#d=" + base64.urlsafe_b64encode(c.compress(json.dumps(d).encode()) + c.flush()).decode().rstrip("=")
bed = lambda **k: {"type": "bed", "name": "Bed", "pts": [[0, 0], [20, 0], [20, 10], [0, 10]], "plants": ["milkweed", "sage"], **k}
place = lambda w: {"at": [31, -97], "missing": [], "soil": {"kind": "clay", "word": w, "name": "x", "ph": 7, "drain": ""}}; O = {"lat": 31, "lon": -97}
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge")
    def fresh(yard=None):
        c = b.new_context(viewport={"width": 1366, "height": 860}, service_workers="block"); p = c.new_page(); p.set_default_timeout(20000); p.said = []; p.asked = []
        p.on("pageerror", lambda e: p.said.append(str(e)[:200])); p.on("console", lambda m: "Content Security" in m.text and p.said.append(m.text[:240]))
        def go(r):
            if "127.0.0.1" in r.request.url: return r.continue_()
            p.asked.append(r.request.url); r.abort()
        p.route("**/*", go); p.goto(U + "sw.js")
        if yard: p.evaluate("d=>{localStorage.setItem('yardMap',JSON.stringify(d));localStorage.setItem('yardTips','{\"off\":1}')}", yard)
        return p
    p = fresh()
    for f in ("index", "learn", "plant", "plant.html?p=milkweed", "quiz", "spot", "privacy", "growing", "growing.html?p=poisonivy", "yard-map"):
        p.goto(U + (f if "?" in f else f + ".html")); p.wait_for_timeout(350); check(f"{f} runs under its policy", p.evaluate("!!document.querySelector('meta[http-equiv]')") and not p.said, p.said); p.said.clear()
    check("opening pages asks nobody outside", not p.asked, p.asked); p.context.close()
    # the map's own tools still work
    p = fresh({"objs": [dict(bed(), id=1)], "origin": O, "noGuide": True}); p.goto(U + "yard-map.html"); p.click("#toView"); p.wait_for_function("window.__yardView&&__yardView.count()>0"); check("View loads and draws under the policy", not p.said, p.said); p.context.close()
    # doctored links
    p = fresh({"objs": [dict(bed(name="MINE"), id=1)], "noGuide": True}); p.goto(link({"objs": [bed()], "origin": O, "place": place("<base href=//ab.co>")})); p.click("#toView"); p.wait_for_function("window.__yardView&&__yardView.count()>0")
    check("a tag in the soil word stays text", p.evaluate("document.baseURI").startswith(U) and "MINE" in p.evaluate("localStorage.getItem('yardMap')") and not any("ab.co" in a for a in p.asked), p.asked)
    p.goto(U + "sw.js"); p.goto(link({"objs": [bed(name="<img src=x onerror=window.__x=1>")], "origin": O})); p.click("#toView"); p.wait_for_function("window.__yardView&&__yardView.count()>0"); p.click("#vWalk"); p.wait_for_timeout(500)
    check("a tag in a name stays text", p.evaluate("window.__x") is None and "<img" in p.inner_text("#vStand"), p.inner_text("#vStand")); 
    try: p.evaluate("()=>{const s=document.createElement('script');s.textContent='window.__y=1';document.body.append(s)}")
    except Exception: pass
    check("the policy stops a script that isn't ours", p.evaluate("window.__y") is None); p.context.close()
    p = fresh()
    for n, d in (("a 300 ft bed", {"objs": [bed(pts=[[0, 0], [300, 0], [300, 300], [0, 300]])]}), ("a 3,000 ft bed", {"objs": [bed(pts=[[0, 0], [3000, 0], [3000, 3000], [0, 3000]])]}), ("60,000 trees", {"objs": [{"type": "tree", "x": i % 300, "y": i // 300, "r": 5} for i in range(60000)]})):
        p.goto(U + "sw.js"); t = time.time(); p.goto(link(d)); p.wait_for_function("document.querySelector('#hello:not([hidden]) #helloNote,#hello[hidden]~.app #tip').innerText.length>5"); p.evaluate("1"); check(f"{n} doesn't freeze the page", time.time() - t < 10, time.time() - t)
    p.context.close()
    # the privacy page
    p = fresh({"objs": [dict(bed(), id=1)]}); p.evaluate("()=>{localStorage.setItem('yardShelf',JSON.stringify([{id:'a',doc:{objs:[]}}]));localStorage.setItem('skySpots','[{},{},{}]')}"); p.goto(U + "privacy.html"); check("it counts what's saved", "2 yards and 3 sun scans" in p.inner_text("#has"), p.inner_text("#has"))
    check("it lists the same services as the map", p.locator("section li", has_text="OpenStreetMap").count() >= 1 and "Find my trees" in p.inner_text("main"))
    p.click("#wipe"); p.click("#no"); check("Keep them keeps them", p.evaluate("!!localStorage.getItem('yardMap')")); p.click("#wipe"); p.click("#yes"); p.wait_for_function("/^Erased/.test(document.getElementById('has').textContent)", timeout=5000); check("Erase erases all of it", p.evaluate("localStorage.length") <= 0 or p.evaluate("!localStorage.getItem('yardMap')&&!localStorage.getItem('yardShelf')&&!localStorage.getItem('skySpots')"), p.evaluate("Object.keys(localStorage)")); check("and says so", "Erased" in p.inner_text("#has")); check("no policy trouble on the way", not p.said, p.said)
    b.close()
print(bad, "problems"); sys.exit(bool(bad))
