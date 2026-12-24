"""The two design helpers on a planted bed: flowers for an empty month, and tall plants moved to the back. python scripts/test_helpers.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]).resolve() if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/"; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
own = [{"k": "bluestem", "x": 1.5 + i * 1.6, "y": 1.2} for i in range(12)] + [{"k": "winecup", "x": 1.5 + i * 1.6, "y": 7} for i in range(12)] + [{"k": "winecup", "x": 1.5 + i * 1.6, "y": 5.2} for i in range(12)]
yard = {"objs": [{"id": 1, "type": "fence", "name": "Fence", "tall": 6, "pts": [[0, 9.5], [21, 9.5]]}, {"id": 2, "type": "bed", "name": "Long bed", "pts": [[0, 0], [21, 0], [21, 9], [0, 9]], "own": own, "plants": ["bluestem", "winecup"]}]}
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge")
    for name, w, h in (("wide", 1366, 900), ("phone", 375, 667)):
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=name == "phone", is_mobile=name == "phone"); p = c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e))); p.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
        p.goto(U + "learn.html"); p.evaluate("d => localStorage.setItem('yardMap', JSON.stringify(d))", yard); p.goto(U + "yard-map.html"); p.wait_for_timeout(900); D = lambda: p.evaluate("()=>JSON.parse(localStorage.getItem('yardMap')).objs.find(o=>o.type==='bed')")
        p.evaluate("()=>[...document.querySelectorAll('#list [data-pick]')].find(e=>/Long bed/.test(e.textContent)).click()"); p.wait_for_timeout(300)
        check(f"{name}: it says the grass hides the winecups", p.locator("#f-talls").is_visible() and "Little bluestem may hide" in p.inner_text(".yours"), p.inner_text(".yours")[:300] if p.locator(".yours").count() else "")
        def shot(q, n):
            if shots: p.locator(q).scroll_into_view_if_needed(); p.screenshot(path=str(shots / f"{name}-{n}.png"))
        shot("#f-talls", "1front"); p.click("#f-talls"); p.wait_for_timeout(700); d = D(); mid = lambda k: sum(q["y"] for q in d["own"] if q["k"] == k) / max(1, sum(q["k"] == k for q in d["own"]))
        check(f"{name}: the grass moves back", mid("bluestem") > mid("winecup") + 1 and p.locator("#f-talls").count() == 0, (mid("bluestem"), mid("winecup"))); shot("#mixMsg", "2back")
        p.click("#f-bloom"); p.wait_for_timeout(700); e = D(); new = set(q["k"] for q in e["own"]) - {"bluestem", "winecup"}; check(f"{name}: one new plant blooms in the gap", len(new) == 1 and "Added " in p.inner_text("#mixMsg") and "Undo" in p.inner_text("#mixMsg"), (new, p.inner_text("#mixMsg"))); print("     ", p.inner_text("#mixMsg")); check(f"{name}: focus lands on it", p.evaluate("document.activeElement.id") == "pl-" + (list(new) or ["?"])[0], p.evaluate("document.activeElement.id")); shot("#mixMsg", "3bloom")
        p.click("#undo"); p.wait_for_timeout(600); check(f"{name}: Undo takes it back", len(D()["own"]) == len(d["own"])); check(f"{name}: no page errors", not errs, errs[:3]); c.close()
    b.close()
print("FAILED" if bad else "all good"); sys.exit(1 if bad else 0)
