"""Opens made-up yards in the real page and presses the real buttons, looking for errors, text that says NaN or undefined, and sideways scroll.
Usage: node scripts/sim_yards.js files 60 out/sim/yards && python scripts/sim_pages.py out/sim/yards [part of] [parts]"""
import functools, http.server, os, pathlib, re, sys, threading, time
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; F = sorted(pathlib.Path(sys.argv[1]).glob("*.json"), key=lambda p: int(p.stem)); a, b = (int(x) for x in (sys.argv[2:4] or ("0", "1"))); F = F[a::b]; bad = []
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"; ODD = re.compile(r"\bNaN\b|undefined|\[object|\bnull\b|Infinity"); t0 = time.time(); done = 0
with sync_playwright() as pw:
    br = pw.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    for i, f in enumerate(F):
        if time.time() - t0 > 95: break
        phone = i % 3 == 2; c = br.new_context(viewport={"width": 390, "height": 844} if phone else {"width": 1366, "height": 768}, has_touch=phone); g = c.new_page(); g.set_default_timeout(9000); step = "open"
        say = lambda w: bad.append((f.stem, "phone" if phone else "laptop", step, str(w)[:230])); g.on("pageerror", lambda e: say(e)); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
        def look():
            t = g.evaluate("document.body.innerText"); m = ODD.search(t); m and say("odd text: " + t[max(0, m.start() - 60):m.end() + 40].replace("\n", " / ")); g.evaluate("document.documentElement.scrollWidth > innerWidth + 1") and say("scrolls sideways")
        try:
            g.goto(U + "yard-map.html"); g.set_input_files("#open", str(f)); g.wait_for_selector("#list [data-pick]:has-text('Test bed')", state="attached"); look()
            step = "suggest"; g.evaluate("[...document.querySelectorAll('#list [data-pick]')].find(b => b.textContent.includes('Test bed')).click()"); g.wait_for_selector("#f-mix", state="attached"); g.evaluate("document.getElementById('f-mix').click()"); g.wait_for_timeout(500); look()
            step = "another mix"; g.evaluate("document.getElementById('f-mix').click()"); g.wait_for_timeout(350); look()
            step = "sun layer"; g.evaluate("document.getElementById('sunBtn').click()"); g.wait_for_timeout(900); look(); g.evaluate("document.getElementById('sunBtn').click()")
            step = "view"; g.evaluate("document.getElementById('toView').click()"); g.wait_for_function("document.querySelector('#view canvas, canvas#view, #viewBar') && document.getElementById('viewBar').offsetHeight > 0"); g.wait_for_timeout(900); look()
        except Exception as e: say(type(e).__name__ + " " + str(e).split("\n")[0])
        done += 1; c.close()
    br.close()
print(f"part {a}: {done} yards in {time.time() - t0:.0f}s, {len(bad)} problems"); [print("  ", *q, sep=" | ") for q in bad]
