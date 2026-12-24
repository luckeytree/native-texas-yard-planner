"""Every plant page and the plant list render, with and without photos. Usage: python scripts/test_plants.py [--shots DIR]"""
import sys, pathlib, threading, http.server, functools, re
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[2]) if "--shots" in sys.argv else None; shots and shots.mkdir(parents=True, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/plant.html"
ok = True
def check(n, v, x=""):
    global ok; ok &= bool(v); print("PASS" if v else "FAIL", n, "" if v else x)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={"width": 1366, "height": 900}); errs = []; g.on("pageerror", lambda e: errs.append(g.url[-24:] + " " + str(e))); g.goto(url); keys = g.evaluate("PlantData.map(p => p.key)")
    check("the list shows every plant", g.locator(".grid li").count() == len(keys), g.locator(".grid li").count()); shots and g.screenshot(path=str(shots / "list.png"))
    bad = []
    for k in keys:
        g.goto(f"{url}?p={k}", wait_until="load"); r = g.evaluate("() => ({ h: (document.querySelector('h1') || {}).textContent, n: document.body.innerText.length, w: document.documentElement.scrollWidth, hero: (document.querySelector('.hero') || {}).naturalWidth, credit: /CC|Public domain/i.test(document.body.innerText), raw: /[{}]|undefined|\\bnull\\b/.test(document.body.innerText) })")
        if not (r["h"] and r["n"] > 800 and r["w"] <= 1366 and r["hero"] and r["credit"] and not r["raw"]): bad.append((k, r))
        if shots and k in ("cardinal", "palmetto", "emorysedge", "ironweed"): g.screenshot(path=str(shots / f"{k}.png"))
    check(f"all {len(keys)} pages render with photos, credits and no raw marks", not bad, bad[:3])
    html = (root / __import__("os").environ.get("YARD_SITE", "site") / "plant.html").read_text(encoding="utf-8"); cut = re.sub(r'"cardinal": \[', '"cardinalGone": [', html); cut = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', "", cut); check("the no-photo test changes something", cut != html)
    q = b.new_page(viewport={"width": 1366, "height": 900}); q.on("pageerror", lambda e: errs.append("no photos " + str(e))); q.route("**/plant.html*", lambda r: r.fulfill(body=cut, content_type="text/html")); q.goto(url); check("the list survives a plant with no photos", q.locator(".grid li").count() == len(keys))
    q.goto(url + "?p=cardinal"); check("so does its page", "Cardinal flower" in q.inner_text("h1") and "don't have photos" in q.inner_text("main, body")); shots and q.screenshot(path=str(shots / "nophoto.png"))
    print("page errors:", errs[:4] or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
