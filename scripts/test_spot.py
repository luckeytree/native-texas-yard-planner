"""The "Which plant goes here?" quiz. python scripts/test_spot.py [--shots DIR]"""
import functools, http.server, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[2]) if "--shots" in sys.argv else None; site = root / os.environ.get("YARD_SITE", "site")
if shots: shots.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(site))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    def page(w, h, **k): g = b.new_context(viewport={"width": w, "height": h}, **k).new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(U + "spot.html"); return g
    snap = lambda g, n: shots and g.screenshot(path=str(shots / f"{n}.png"), full_page=True)
    g = page(1280, 820); snap(g, "0-start")
    r = g.evaluate("""()=>__spot.yards.map(y=>{const p=__spot.pools(y),t=p.ok.map(q=>y.ok(q)).concat(p.no.map(q=>y.no(q)));let d=0;for(let i=0;i<60;i++){const q=__spot.deal(y),K=new Set(q.picks);if(K.size!==3||!y.ok(YardPlants.any(q.right))||q.picks.some(k=>k!==q.right&&!y.no(YardPlants.any(k))))d++}return{id:y.id,ok:p.ok.length,no:p.no.length,both:p.ok.filter(q=>p.no.includes(q)).length,odd:t.filter(s=>typeof s!=='string'||/undefined|NaN|[{}]|\\u2014/.test(s)),d}})""")
    check("every yard has plenty of right and wrong plants", all(q["ok"] >= 8 and q["no"] >= 6 and not q["both"] for q in r), r); check("every reason is a sentence, and every deal has one answer", all(not q["odd"] and not q["d"] for q in r), r)
    g.click("[data-go]"); st = lambda: g.evaluate("(()=>{const s=__spot.state();return{at:s.at,n:s.line.length,right:s.line[s.at]&&s.line[s.at].deal&&s.line[s.at].deal.right,id:s.line[s.at]&&s.line[s.at].y.id,first:s.first}})()")
    check("focus is on the question", g.evaluate("document.activeElement.id") == "h"); snap(g, "1-ask"); check("tags stay hidden until you ask", g.locator(".tagline:visible").count() == 0); g.click("[data-clue]"); check("tags show light, height and water", g.locator(".tagline:visible").count() == 3 and "Water:" in g.inner_text(".picks")); snap(g, "2-tags"); check("picking still has the keyboard", g.evaluate("document.activeElement.dataset.pick") is not None)
    i = 0
    while g.locator("[data-pick]").count():
        s = st(); k = s["right"]
        if i in (1, 3): g.locator(f"[data-pick]:not([data-pick={k}])").first.click(); check("a wrong pick is tried in the yard", g.locator("canvas[data-sad]").count() == 1 and "would do" in g.inner_text("h2") and g.evaluate("document.activeElement.id") == "h", g.inner_text("h2")); snap(g, f"3-try-{i}"); g.click("[data-swapin]"); check("then the right one takes its place", not g.locator("canvas[data-sad]").count() and g.get_attribute("canvas[data-k]", "data-k") == k); check("a miss shows all three reasons", g.locator(".why li").count() == 3 and "your pick" in g.inner_text(".why") and "fits this spot" in g.inner_text("h2")); i == 1 and snap(g, "3-miss")
        else: g.click(f"[data-pick={k}]"); check("a hit says yes", g.inner_text("h2").startswith("Yes")); i == 0 and snap(g, "4-hit")
        g.click("[data-next]"); i += 1
        if i > 12: break
    check("two misses came back at the end", i == 8, i); check("it ends on the yards, with no score", g.inner_text("h1") == "Six yards, planted" and " of 6" not in g.inner_text("main") and g.locator(".six a").count() == 6, g.inner_text("h1")); check("all six yards are planted", g.locator(".six canvas[data-k]").count() == 6); snap(g, "5-end")
    for w, h in ((390, 844), (844, 390), (820, 1180)):
        q = page(w, h, has_touch=True); q.click("[data-go]"); q.wait_for_timeout(300); check(f"{w}x{h} doesn't scroll sideways", q.evaluate("document.documentElement.scrollWidth <= innerWidth")); check(f"{w}x{h} all three picks are in reach", w == 844 or q.evaluate("[...document.querySelectorAll('[data-pick]')].pop().getBoundingClientRect().bottom <= innerHeight"), "below the fold"); snap(q, f"6-{w}")
        q.locator("[data-pick]").first.click(); q.wait_for_timeout(200); snap(q, f"7-{w}")
    gone = [k for k in g.evaluate("PlantData.map(p=>p.key)") if not (site / "plants" / f"{k}-1.jpg").exists()]; check("every photo exists", not gone, gone); check("no page errors", not errs, errs[:3]); b.close()
print("FAILED" if bad else "all good"); sys.exit(1 if bad else 0)
