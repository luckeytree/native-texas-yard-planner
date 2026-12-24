"""What's already growing here: the list, its filters, every plant's page, and that every native, photo and source it names exists. python scripts/test_growing.py"""
import functools, http.server, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; bad = 0; site = root / os.environ.get("YARD_SITE", "site")
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(site))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge"); p = b.new_page(viewport={"width": 1280, "height": 900}); p.set_default_timeout(8000); errs = []; p.on("pageerror", lambda e: errs.append(str(e)[:200])); p.on("response", lambda r: r.status > 399 and errs.append(r.url)); p.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
    p.goto(U + "growing.html"); L = p.evaluate("YardWeeds.map(w=>({k:w.key,s:w.swaps,t:w.twins.map(t=>t[0]).filter(Boolean),g:w.group,n:w.src.length,p:w.photos.length,refs:JSON.stringify([w.know,w.twins,w.do,w.back,w.care,w.law||'']).match(/\\{[\\d,]+\\}/g)||[]}))"); have = set(p.evaluate("PlantData.map(d=>d.key)"))
    check("three groups", p.locator("[data-part] h2").count() == 3 and p.locator("#leave .grid li").count() == 3 and p.locator("#keep .grid li").count() == 7, p.inner_text("main")[:300])
    check("natives it names are real, and none is a store plant", all(k in have for w in L for k in w["s"] + w["t"]) and p.evaluate("YardWeeds.every(w=>w.swaps.every(k=>!PlantData.find(d=>d.key===k).adapted))"))
    check("each has two credited photos on disk", all(w["p"] == 2 and all((site / f"weeds/{w['k']}-{i}.jpg").exists() for i in (1, 2)) for w in L)); check("every source number exists", all(int(n) <= w["n"] for w in L for r in w["refs"] for n in r.strip("{}").split(",")))
    p.click("[data-kind=vine]"); check("the vine filter shows only vines", p.locator("#leave .grid li").count() == 1 and not p.is_visible("#keep") and "Showing" in p.inner_text("#say"), p.inner_text("#say")); check("and says it's on", p.get_attribute("[data-kind=vine]", "aria-pressed") == "true")
    if shots: p.click("[data-kind='']"); p.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); p.wait_for_timeout(900); p.screenshot(path=str(shots / "list.png"), full_page=True)
    for w in L:
        p.goto(U + "growing.html?p=" + w["k"]); t = p.inner_text("main"); ok = "{" not in t and "undefined" not in t and "How to know it" in t and "What to do" in t and p.evaluate("[...document.querySelectorAll('sup a')].every(a=>document.querySelector(a.getAttribute('href')))"); ok or check(w["k"] + " page", False, t[:200])
        if w["g"] == "leave": check(w["k"] + " says not to touch it", "Don't touch it" in t)
        if shots and w["k"] in ("poisonivy", "chinaberry"): p.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); p.wait_for_timeout(500); p.screenshot(path=str(shots / (w["k"] + ".png")), full_page=True)
    p.goto(U + "plant.html?p=nandina"); p.click("text=How to take it out"); p.wait_for_function("document.title.includes('Nandina')"); check("an invasive store plant leads here", True)
    p.set_viewport_size({"width": 360, "height": 740})
    for u in ("growing.html", "growing.html?p=poisonivy", "growing.html?p=treeofheaven", "privacy.html"): p.goto(U + u); check(u + " fits a small phone", p.evaluate("document.documentElement.scrollWidth<=innerWidth"), p.evaluate("document.documentElement.scrollWidth"))
    if shots: p.goto(U + "growing.html?p=treeofheaven"); p.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); p.wait_for_timeout(500); p.screenshot(path=str(shots / "phone.png"), full_page=True); p.set_viewport_size({"width": 1280, "height": 900}); p.goto(U + "privacy.html"); p.screenshot(path=str(shots / "privacy.png"), full_page=True)
    check("no errors or missing files", not errs, errs[:6]); b.close()
print(bad, "problems"); sys.exit(bool(bad))
