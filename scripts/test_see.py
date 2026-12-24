"""Bigger text and stronger contrast on every page, sharp plants left out, and the request for a school or church. python scripts/test_see.py [--shots DIR]"""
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
WIDE = "()=>{const W=document.documentElement.clientWidth;return [document.documentElement.scrollWidth-W,[...document.querySelectorAll('main *, .bar *, .side *, .inspect *, footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+2&&!e.closest('svg,canvas,.tools,.bar,.sr,[aria-hidden=true]')&&getComputedStyle(e).position!=='absolute'}).slice(0,3).map(e=>e.tagName+'.'+e.className+' '+(e.textContent||'').slice(0,40))]}"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge")
    for name, w, h, scheme in (("wide", 1366, 768, "light"), ("tablet", 820, 1180, "light"), ("phone", 375, 667, "dark")):
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=name != "wide", is_mobile=name == "phone", color_scheme=scheme); p = c.new_page(); errs = []
        p.on("pageerror", lambda e: errs.append(str(e))); p.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
        p.goto(U + "learn.html"); size = lambda q: p.eval_on_selector(q, "e=>parseFloat(getComputedStyle(e).fontSize)"); was = size(".first"); go = p.locator("[data-see]").first
        go.click(); check(f"{name}: the box opens and takes focus", p.locator("#seeBox").is_visible() and p.evaluate("document.activeElement.id") == "h-see"); p.check("[name=seeBig][value='2']"); p.check("#seeStrong"); p.wait_for_timeout(100)
        if shots: p.screenshot(path=str(shots / f"{name}-box.png"))
        p.click("#seeDone"); check(f"{name}: focus goes back", p.evaluate("document.activeElement.hasAttribute('data-see')")); check(f"{name}: text grows by 40 percent", abs(size(".first") / was - 1.4) < 0.01, (was, size(".first")))
        for page in ("learn.html", "plant.html", "plant.html?p=milkweed", "plant.html?p=centuryplant", "quiz.html", "spot.html", "index.html", "yard-map.html"):
            p.goto(U + page); p.wait_for_timeout(700); check(f"{name}: {page} remembers", p.evaluate("document.documentElement.classList.contains('strong') && document.documentElement.dataset.big === '2'")); s = p.evaluate(WIDE); check(f"{name}: {page} fits with the biggest text", s[0] <= 0 and not s[1], s)
            if shots: p.screenshot(path=str(shots / f"{name}-{page.replace('.html', '').replace('?p=', '-')}.png"))
        p.click("#helloDemo" if name != "wide" else "#demo"); p.wait_for_timeout(1500); s = p.evaluate(WIDE); check(f"{name}: a yard fits with the biggest text", s[0] <= 0 and not s[1], s)
        if shots: p.screenshot(path=str(shots / f"{name}-yard.png"))
        p.evaluate("()=>document.getElementById('planGo').click()"); p.wait_for_timeout(300); p.click("[data-page=hoa]"); p.wait_for_timeout(700); t = p.inner_text("#sheet"); check(f"{name}: the request starts with an HOA", "architectural committee" in t)
        p.select_option("#askWho", "group"); p.wait_for_timeout(500); t = p.inner_text("#sheet"); check(f"{name}: and can be for a school or church", all(q in t for q in ("look after the grounds", "[Names] will water", "36 inches", "Access Board")) and not any(q in t for q in ("architectural", "Property Code", "approval")), t[:500]); check(f"{name}: the menu keeps focus", p.evaluate("document.activeElement.id") == "askWho")
        over = p.evaluate("()=>{const e=document.getElementById('paper');return e.scrollWidth-e.clientWidth}"); check(f"{name}: the request fits with the biggest text", over <= 0, over)
        if shots: p.screenshot(path=str(shots / f"{name}-ask.png"))
        check(f"{name}: no page errors", not errs, errs[:3]); c.close()
    # skipping sharp plants: the choice is kept, and new beds start with it
    c = b.new_context(viewport={"width": 1366, "height": 768}); p = c.new_page(); p.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); p.goto(U + "learn.html")
    bed = lambda i, x: {"id": i, "type": "bed", "name": f"Bed {i}", "pts": [[x, 0], [x + 14, 0], [x + 14, 10], [x, 10]], "mix": {"theme": "", "roll": 1, "tallest": 0, "natives": False}}
    key = "yardMap"
    p.evaluate("([k, d]) => localStorage.setItem(k, JSON.stringify(d))", [key, {"objs": [bed(1, 0), bed(2, 30)]}]); p.goto(U + "yard-map.html"); p.wait_for_timeout(1000)
    p.evaluate("()=>document.querySelectorAll('#list [data-pick]')[0].click()"); p.wait_for_timeout(200); p.evaluate("()=>document.getElementById('mixMore').open=true"); p.check("#f-gentle"); p.wait_for_timeout(900); check("the choice stays checked and focused", p.is_checked("#f-gentle") and p.evaluate("document.activeElement.id") == "f-gentle")
    p.evaluate("()=>document.querySelectorAll('#list [data-pick]')[1].click()"); p.wait_for_timeout(200); check("another bed starts with it", p.is_checked("#f-gentle") and not p.is_checked("#f-safe")); p.uncheck("#f-gentle"); p.wait_for_timeout(900); p.reload(); p.wait_for_timeout(900)
    p.evaluate("()=>document.querySelectorAll('#list [data-pick]')[0].click()"); p.wait_for_timeout(200); check("each bed keeps its own answer after a reload", p.is_checked("#f-gentle"))
    n = p.evaluate("()=>{const S=window.YardSuggest,L=window.YardPlants.LIST;const f=g=>L.filter(p=>S.fits(p,{gentle:g,place:null,inGround:false}).includes('thorny or sharp')).length;return [f(true),f(false),Object.keys(S.SHARP).filter(k=>!window.PlantData.some(p=>p.key===k))]}"); check("sharp plants are left out only when asked", n[0] >= 15 and n[1] == 0 and not n[2], n)
    b.close()
print("FAILED" if bad else "all good"); sys.exit(1 if bad else 0)
