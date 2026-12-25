"""The Find my trees button, with a stand-in for the survey library. python scripts/test_trees.py"""
import functools, http.server, json, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"
YARD = {"objs": [{"id": 1, "type": "house", "name": "House", "pts": [[-20, -15], [20, -15], [20, 15], [-20, 15]]}, {"id": 2, "type": "tree", "name": "Mine", "x": 60, "y": 0, "r": 12}, {"id": 3, "type": "house", "name": "Shed", "pts": [[40, 40], [50, 40], [50, 50], [40, 50]], "tall": 9}], "origin": {"lat": 32.8, "lon": -96.7}, "noGuide": True}
FOUND = {"done": True, "year": 2018, "trees": [{"x": 62, "y": 1, "r": 11, "tall": 30}, {"x": -50, "y": 30, "r": 14.3, "tall": 41}, {"x": 0, "y": 0, "r": 4, "tall": 12}, {"x": 500, "y": 0, "r": 9, "tall": 20}], "houses": [{"id": 1, "tall": 22}, {"id": 3, "tall": 14}]}
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge")
    def run(reply, yard=YARD, w=1366):
        c = b.new_context(viewport={"width": w, "height": 860}, service_workers="block"); p = c.new_page(); p.set_default_timeout(8000); p.errs = []; p.on("pageerror", lambda e: p.errs.append(str(e))); p.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
        p.route("**/trees-worker.js", lambda r: r.fulfill(content_type="text/javascript", body="onmessage=e=>{postMessage({part:4,of:8});setTimeout(()=>postMessage(" + json.dumps(reply) + "),250)}")); p.goto(U + "sw.js"); p.evaluate("d=>{localStorage.setItem('yardMap',JSON.stringify(d));localStorage.setItem('yardTips','{\"off\":1}')}", yard); p.goto(U + "yard-map.html"); return p
    def objs(p): p.wait_for_timeout(1500); return p.evaluate("JSON.parse(localStorage.getItem('yardMap')).objs")
    p = run(FOUND); p.click("#treeGo"); p.wait_for_function("/survey\\./.test(document.querySelector('#treeMsg').innerText)"); L = objs(p); T = [o for o in L if o["type"] == "tree"]; t = p.inner_text("#treeMsg")
    check("adds only the new tree nearby", len(T) == 2 and T[1]["x"] == -50 and T[1]["r"] == 14.5 and T[1]["tall"] == 41, T); check("fills in the house's height and leaves yours alone", L[0].get("tall") == 22 and L[2 if L[2]["type"] == "house" else 1]["tall"] == 9, L); check("says what it did", "1 tree" in t and "2018" in t and "measured your house" in t, t)
    p.click("#undo"); L = objs(p); check("Undo takes back all of it", len([o for o in L if o["type"] == "tree"]) == 1 and "tall" not in L[0], L); check("no errors", not p.errs, p.errs); p.context.close()
    for e, w in (("none", "no survey we can use"), ("down", "isn't answering")):
        p = run({"done": True, "error": e}); p.click("#treeGo"); p.wait_for_function("document.querySelector('#treeGo').getAttribute('aria-disabled')===null"); check(f"{e}: says so and changes nothing", w in p.inner_text("#treeMsg") and len(objs(p)) == 3, p.inner_text("#treeMsg")); p.context.close()
    p = run(FOUND, dict(YARD, origin={"lat": 40.7, "lon": -74})); check("not offered where there's no index", not p.is_visible("#treeGo")); p.context.close()
    p = run(FOUND, dict(YARD, objs=YARD["objs"][:1], noGuide=False, goal="map"), 390); s = p.locator("#stepTrees"); check("the steps offer it on a phone", s.count() == 1, p.inner_text("#guide")[:200])
    if s.count(): s.click(); p.wait_for_function("/survey\\./.test(document.querySelector('#treeMsg').innerText)"); check("and it works from there", len([o for o in objs(p) if o["type"] == "tree"]) >= 1)
    b.close()
print(bad, "problems"); sys.exit(bool(bad))
