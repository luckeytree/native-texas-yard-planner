"""On an iPhone the saved mark comes with the warning that Safari may erase the yard, and a way to keep a copy. Usage: python scripts/test_keep.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d).replace("\n", " ")[:240])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
yard = json.dumps({"app": "yard-map", "v": 1, "name": "Front yard", "objs": [{"id": 1, "type": "bed", "pts": [[0, 0], [12, 0], [12, 5], [0, 5]]}]})
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"; MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def at(ua, script="", **k):
        c = b.new_context(user_agent=ua, accept_downloads=True, **k) if ua else b.new_context(**k); c.add_init_script("if (!localStorage.getItem('yardMap')) localStorage.setItem('yardMap', " + json.dumps(yard) + ");" + script); g = c.new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: errs.append(str(e))); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g.goto(url); g.wait_for_timeout(500); return g
    share = "navigator.canShare = () => true; navigator.share = async d => { window.sent = d.files[0].name + ' ' + (await d.files[0].text()).length; %s };"
    phone = dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    g = at(IPHONE, share % "", **phone); T = g.inner_text("#kept"); check("an iPhone warns beside the saved mark", "Saved in this browser" in T and "open this page for about a week" in T, T); g.locator("#kept").scroll_into_view_if_needed(); shots and g.screenshot(path=str(shots / "iphone.png"))
    r = g.locator("#keepCopy").bounding_box(); check("a finger can hit it", r["height"] >= 44, r); g.click("#keepCopy"); g.wait_for_timeout(400); T = g.inner_text("#kept"); check("it opens the share sheet with the yard", (g.evaluate("window.sent") or "").startswith("my-yard.txt")); check("then it says when", "You kept a copy on" in T and "Keep a new copy" in T, T); shots and g.screenshot(path=str(shots / "iphone-kept.png")); check("and nothing sticks out", g.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    g.reload(); g.wait_for_timeout(500); check("it remembers after a reload", "You kept a copy on" in g.inner_text("#kept"), g.inner_text("#kept")); g.context.close()
    g = at(IPHONE, share % "throw new DOMException('no', 'AbortError')", **phone); g.click("#keepCopy"); g.wait_for_timeout(300); check("backing out of the share sheet doesn't count", "open this page for about a week" in g.inner_text("#kept")); g.context.close()
    g = at(MAC, viewport={"width": 1366, "height": 800}); T = g.inner_text("#kept"); check("Safari on a Mac warns too", "Safari may erase it" in T, T); shots and g.screenshot(path=str(shots / "mac.png"))
    with g.expect_download() as d: g.click("#keepCopy")
    check("there it saves a file", d.value.suggested_filename == "my-yard.json"); f = root / "out" / "tmp" / "kept.json"; f.parent.mkdir(parents=True, exist_ok=True); d.value.save_as(f); g.context.close()
    g = at(None, viewport={"width": 1366, "height": 800}); check("other browsers don't", "erase" not in g.inner_text("#kept") and g.locator("#keepCopy").count() == 0, g.inner_text("#kept")); g.set_input_files("#open", str(f)); g.wait_for_timeout(400); check("the file opens", "Front yard" in g.inner_text("#kept"), g.inner_text("#saveMsg"))
    print("page errors:", errs or "none"); b.close(); srv.shutdown()
sys.exit(0 if ok and not errs else 1)
