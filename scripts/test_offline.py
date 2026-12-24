"""Pages open, save and show photos with no signal, and a new version replaces the old one. python scripts/test_offline.py"""
import functools, http.server, json, os, pathlib, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; src = root / os.environ.get("YARD_SITE", "site"); bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
tmp = pathlib.Path(tempfile.mkdtemp()) / "yard"; (tmp / "plants").mkdir(parents=True)
for f in src.iterdir():
    if f.is_file(): shutil.copy(f, tmp)
for f in (src / "plants").glob("turkscap-*.jpg"): shutil.copy(f, tmp / "plants")
for f in (src / "plants").glob("oats-*.jpg"): shutil.copy(f, tmp / "plants")
down = {"on": False}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if down["on"]: self.connection.close(); return
        super().do_GET()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(tmp.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/yard/"
yard = {"objs": [{"id": 1, "type": "bed", "name": "Shade bed", "mulch": 3, "soil": 0, "pts": [[0, 0], [12, 0], [12, 8], [0, 8]], "plants": ["turkscap"]}], "bg": None, "origin": None}
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); c = b.new_context(viewport={"width": 390, "height": 844}); g = c.new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e)))
    c.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
    g.add_init_script("if (!localStorage.getItem('yardMap')) localStorage.setItem('yardMap', " + json.dumps(json.dumps(yard)) + ")"); g.goto(U + "yard-map.html?offline"); g.evaluate("navigator.serviceWorker.ready.then(() => 1)"); g.wait_for_timeout(1200); g.reload(); g.wait_for_selector("#offReady", state="visible"); check("says it works without a signal, once it does", "without a signal" in g.inner_text("#offReady")); check("no offline note while online", not g.is_visible("#offNote"))
    g.wait_for_timeout(6000); K = g.evaluate("caches.open('yard-photos').then(c => c.keys()).then(k => k.map(r => new URL(r.url).pathname))"); check("photos of the planned plants are kept", len(K) == 3 and all("turkscap" in k for k in K), K)
    down["on"] = True; c.set_offline(True); g.reload(); g.wait_for_selector("#map"); check("the map opens offline with the yard in it", "Shade bed" in g.inner_text("#list")); check("and says what needs a signal", g.is_visible("#offNote"))
    g.evaluate("document.querySelector('#list [data-pick]').click()"); g.fill("#f-name", "Oak bed"); g.locator("#f-name").blur(); g.wait_for_timeout(500); g.reload(); check("changes made offline are saved", "Oak bed" in g.inner_text("#list"))
    g.click("#toView"); g.wait_for_function("window.__yardView && __yardView.count() > 0", timeout=20000); check("View opens offline", True)
    for p, w in (("plant.html?p=turkscap", "Turk's cap"), ("learn.html", ""), ("quiz.html", ""), ("spot.html", ""), ("", "")):
        g.goto(U + p); check("offline: " + (p or "the scanner"), g.locator("h1").count() > 0 and w in g.inner_text("body"), g.inner_text("body")[:80])
        if w: g.wait_for_timeout(300); check("its photo shows", g.evaluate("[...document.images].some(i => /turkscap/.test(i.src) && i.naturalWidth > 0)"))
    down["on"] = False; c.set_offline(False); m = tmp / "yard-map.html"; m.write_text(m.read_text(encoding="utf-8").replace("<h2 id=\"h-save\">Save</h2>", "<h2 id=\"h-save\">Save it</h2>"), encoding="utf-8"); g.goto(U + "yard-map.html?offline"); check("a new version shows on the very next visit", g.inner_text("#h-save") == "Save it", g.inner_text("#h-save"))
    s = tmp / "sw.js"; s.write_text(s.read_text(encoding="utf-8").replace("var V = 'yard-", "var V = 'yard-x"), encoding="utf-8"); g.evaluate("navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => 1)"); g.wait_for_timeout(2500); k = g.evaluate("caches.keys()"); check("the old copy is cleaned up", len(k) == 2 and any("yard-x" in x for x in k) and "yard-photos" in k, k)
    i = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1").new_page(); i.add_init_script("if (!localStorage.getItem('yardMap')) localStorage.setItem('yardMap', " + json.dumps(json.dumps(yard)) + ")"); i.goto(U + "yard-map.html")
    B = [i.locator(q).bounding_box() for q in ("#toHome", "#toView", "#undo", "[data-tool=select]")]; check("on a phone Undo comes right after View, in sight", B[1]["x"] < B[2]["x"] < B[3]["x"] and B[2]["x"] + B[2]["width"] <= 390, B); check("an iPhone says Safari can clear the map", i.locator("#iosNote").is_visible())
    i.click("#toHome"); 
    with i.expect_download() as d: i.click("[data-to=file]")
    check("and Home can save a file", d.value.suggested_filename.endswith((".json", ".txt")) and "File saved" in i.inner_text("#homeMsg"), d.value.suggested_filename); i.screenshot(path=str(root / "out" / "ios.png")) if (root / "out").exists() else None
    check("others don't see the iPhone note", g.goto(U + "yard-map.html") and not g.locator("#iosNote").is_visible()); m = json.loads((tmp / "app.webmanifest").read_text(encoding="utf-8")); check("it can go on a home screen", all((tmp / x["src"]).exists() for x in m["icons"]) and m["start_url"] == "yard-map.html")
    check("no page errors", not errs, errs[:3]); b.close()
sys.exit(1 if bad else 0)
