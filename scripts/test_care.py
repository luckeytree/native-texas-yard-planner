"""The three pages to print: the plan with where to buy, care through the year, and the HOA request. python scripts/test_care.py [--shots DIR]"""
import functools, http.server, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]).resolve() if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_port}/yard-map.html"; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge")
    for name, w, h in (("wide", 1280, 860), ("phone", 390, 844)):
        c = b.new_context(viewport={"width": w, "height": h}, has_touch=name == "phone", is_mobile=name == "phone"); c.grant_permissions(["clipboard-read", "clipboard-write"]); p = c.new_page(); errs = []
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: m.type == "error" and "favicon" not in m.text and "404" not in m.text and errs.append(m.text))
        p.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); p.goto(U); p.click("#helloDemo" if name == "phone" else "#demo"); p.wait_for_timeout(1200)
        def shot(n):
            if not shots: return
            p.evaluate("()=>{const q=document.getElementById('paper');q.style.position='absolute';q.style.overflow='visible';q.style.bottom='auto'}"); p.screenshot(path=str(shots / f"{name}-{n}.png"), full_page=True); p.evaluate("()=>document.getElementById('paper').removeAttribute('style')")
        side = lambda: p.evaluate("()=>{const e=document.getElementById('paper');return e.scrollWidth-e.clientWidth}")
        p.evaluate("()=>document.getElementById('planGo').click()"); p.wait_for_timeout(300); t = p.inner_text("#sheet")
        check(f"{name}: the plan says where to buy and what to ask", "Where to buy" in t and "Ask before you buy" in t and "neonicotinoids" in t); check(f"{name}: nothing runs off the plan's side", side() <= 0, side()); shot("plan")
        p.click("[data-page=care]"); p.wait_for_timeout(200); t = p.inner_text("#sheet"); check(f"{name}: care shows this month, watering and the year", all(q in t for q in ("Through the year", "While your plants settle in", "Month by month", "Sources")), t[:200]); check(f"{name}: no undefined or NaN", "undefined" not in t and "NaN" not in t); check(f"{name}: care fits", side() <= 0, side()); check(f"{name}: no copy button on care", p.is_hidden("#paperCopy")); shot("care")
        p.click("[data-page=hoa]"); p.wait_for_timeout(900); t = p.inner_text("#sheet"); check(f"{name}: the request has a letter, drawing, plants and photos", all(q in t for q in ("Request to plant", "architectural committee", "The yard, to scale", "The plants", "What they look like")), t[:300])
        check(f"{name}: every photo loads", p.evaluate("()=>[...document.querySelectorAll('#sheet .pics img')].length>0&&[...document.querySelectorAll('#sheet .pics img')].every(i=>i.complete&&i.naturalWidth>0)")); check(f"{name}: the request fits", side() <= 0, side()); print("     ", p.inner_text("#letter").replace("\n", " ")[:900])
        p.locator("#letter p").nth(1).evaluate("e=>e.scrollIntoView({block:'center'})"); p.click("#letter p:nth-child(2)"); p.keyboard.press("End"); p.keyboard.type(" TYPED"); p.click("#paperCopy"); p.wait_for_timeout(300); check(f"{name}: copy takes the letter with changes", "TYPED" in p.evaluate("()=>navigator.clipboard.readText()")); shot("hoa")
        if shots and name == "wide":
            for g in ("plan", "care", "hoa"): p.click(f"[data-page={g}]"); p.wait_for_timeout(500); p.pdf(path=str(shots / f"{g}.pdf"), format="Letter", print_background=True)
        p.keyboard.press("Escape"); p.wait_for_timeout(200); check(f"{name}: Escape closes it", p.is_hidden("#paper")); check(f"{name}: no page errors", not errs, errs[:3]); c.close()
    b.close()
sys.exit(1 if bad else 0)
