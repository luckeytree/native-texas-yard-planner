"""When something breaks: the message, what it says about the yard, and what the report holds. python scripts/test_oops.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, threading, urllib.parse
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None; bad = 0
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, g, d=""):
    global bad; bad += not g; print(("ok   " if g else "FAIL ") + n, "" if g else str(d)[:500])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
site = root / os.environ.get("YARD_SITE", "site"); srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(site))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f"http://127.0.0.1:{srv.server_port}/"
yard = {"name": "Front", "noGuide": True, "origin": {"lat": 32.78, "lon": -96.8}, "objs": [{"id": 1, "type": "bed", "name": "Bed 1", "mulch": 3, "soil": 0, "pts": [[0, 0], [12, 0], [12, 8], [0, 8]]}]}
boom = "m => { setTimeout(() => { throw new TypeError(m) }, 0) }"
with sync_playwright() as p:
    b = p.chromium.launch()
    def ctx(w=1366, h=768, init=None, **k):
        c = b.new_context(viewport={"width": w, "height": h}, **k); c.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); init and c.add_init_script(init); return c
    def tab(c, page, keys=None):
        g = c.new_page()
        if keys is not None: g.goto(URL + "learn.html"); g.evaluate("k => Object.entries(k).forEach(([a, v]) => localStorage.setItem(a, v))", keys)
        g.goto(URL + page); g.wait_for_timeout(400); return g
    snap = lambda g, n: shots and g.screenshot(path=str(shots / (n + ".png"))); pre = lambda g: g.locator("#oops pre").text_content()
    c = ctx()
    for page in ("sun-scan.html", "yard-map.html", "plant.html", "plant.html?p=cardinal", "learn.html", "quiz.html", "spot.html", "growing.html", "privacy.html"):
        g = tab(c, page); quiet = not g.locator("#oops").count(); g.evaluate(boom, "zed"); g.wait_for_timeout(150); check(page + ": quiet until something breaks, then says so", quiet and g.is_visible("#oops") and "stopped working" in g.inner_text("#oops") and "TypeError: zed" in pre(g), (quiet, g.locator("#oops").count())); g.click("#oopsShut"); check(page + ": and closes", not g.locator("#oops").count()); g.close()
    # the map, with a yard
    g = tab(c, "yard-map.html", {"yardMap": json.dumps(yard)}); g.evaluate(boom, "one"); g.wait_for_timeout(150); check("it says the yard is saved, when it is", "Your yard is saved" in g.inner_text("#oops"), g.inner_text("#oops")); snap(g, "map")
    g.evaluate(boom, "one"); g.wait_for_timeout(100); check("the same problem doesn't stack up", g.locator("#oops").count() == 1); g.click("#oopsLoad"); g.wait_for_timeout(600); check("Reload brings the yard back", not g.locator("#oops").count() and g.locator("#list [data-pick]").count() == 1)
    g.evaluate("() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError') } }"); g.click("#list [data-pick]"); g.fill("#f-name", "New name"); g.locator("#f-name").blur(); g.evaluate(boom, "two"); g.wait_for_timeout(150); check("and that it may not be, when it isn't", "may not be saved" in g.inner_text("#oops"), g.inner_text("#oops"))
    with g.expect_download() as d: g.click("#oopsFile")
    check("one press saves what's on screen to a file", json.loads(pathlib.Path(d.value.path()).read_text(encoding="utf-8"))["yards"][0]["objs"][0]["name"] == "New name"); g.close(); g = tab(c, "yard-map.html"); g.evaluate("document.getElementById('demo').click()"); g.wait_for_timeout(300); g.evaluate(boom, "v"); g.wait_for_timeout(150); check("in a sample yard it doesn't claim changes are saved", "Your own yard is safe" in g.inner_text("#oops") and "aren't saved" in g.inner_text("#oops"), g.inner_text("#oops")); g.close()
    g = tab(c, "yard-map.html"); g.click("#toHome"); g.evaluate(boom, "three"); g.wait_for_timeout(150); g.click("#oopsShut", timeout=3000); check("it can be used over an open dialog", not g.locator("#oops").count()); g.evaluate(boom, "four"); g.wait_for_timeout(150); g.keyboard.press("Escape"); g.wait_for_timeout(150); check("and outlives the dialog", g.is_visible("#oops"))
    g.evaluate("() => { document.querySelector('#oops').remove(); Promise.reject(new Error('later')) }"); g.wait_for_timeout(150); check("a promise nobody caught counts too", g.locator("#oops").count() == 0 or "later" in pre(g)); g.close()
    g = tab(c, "learn.html"); g.evaluate("() => { const a = new DOMException('stop', 'AbortError'); Promise.reject(a); const e = new Error('theirs'); e.stack = 'Error: theirs\\n at chrome-extension://abc/x.js:1:2'; Promise.reject(e); dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.' })) }"); g.wait_for_timeout(150); check("add-ons and browser chatter stay quiet", not g.locator("#oops").count())
    for i in range(6): g.evaluate(boom, "n" + str(i)); g.wait_for_timeout(60); g.evaluate("() => { const c = document.getElementById('oopsShut'); if (c) c.click() }")
    g.evaluate(boom, "last"); g.wait_for_timeout(100); check("it stops after three", not g.locator("#oops").count()); g.close()
    # what the report holds
    secret = "221 Baker Street"; tries = ["Unexpected token 'M', ...\"name\":\"Mom's yard\",\"lat\":32.78123\"... is not valid JSON", f"no match for '{secret}, Dallas'", "bad spot 32.781234, -96.801234", "Failed at https://example.org/yard-map.html#d=SECRETDESIGN:12:3", "Failed to fetch https://geo.test/search?q=221+Baker+Street&x=1"]
    for t in tries:
        g = tab(c, "learn.html"); g.evaluate(boom, t); g.wait_for_timeout(120); s = pre(g); check("nothing personal in: " + s.split("\n")[1][:90], not any(x in s for x in ("Mom", "Baker", "Dallas", "32.78", "96.80", "SECRET")), s); g.close()
    g = tab(c, "yard-map.html"); g.evaluate("() => { location.hash = 'd=SECRETDESIGN'; try { null.x } catch (e) { e.stack = e.stack + '\\n    at go (' + location.href + ':9:9)'; Promise.reject(e) } }"); g.wait_for_timeout(300); s = pre(g); check("the stack keeps line numbers, not the shared design", "SECRET" not in s and "yard-map.html:9:9" in s and "(reading 'x')" in s, s)
    g.click("#oops summary"); h = urllib.parse.unquote(g.get_attribute("#oops a", "href") or ""); check("the report opens our form with the same words", "template=something-broke.yml" in h and s in h, h); check("the form exists", (root / "open/.github/ISSUE_TEMPLATE/something-broke.yml").exists() or (root / ".github/ISSUE_TEMPLATE/something-broke.yml").exists()); g.click("#oopsCopy"); g.wait_for_timeout(200); check("copying answers either way", g.inner_text("#oopsDid") in ("Copied.", "We couldn't copy it. It's highlighted, so you can copy it yourself.")); snap(g, "details"); g.close(); c.close()
    # a yard the page can't even start with
    c = ctx(375, 667, has_touch=True, is_mobile=True); c.route("**/yard-map.html*", lambda r: r.fulfill(body=(site / "yard-map.html").read_text(encoding="utf-8").replace("window.YardSaved = function", "if ((localStorage.getItem('yardMap') || '').indexOf('poison') > 0) throw new Error('cannot start'); window.YardSaved = function").replace('http-equiv="Content-Security-Policy"', 'name="off"'), content_type="text/html"))
    g = tab(c, "yard-map.html", {"yardMap": json.dumps({**yard, "name": "poison"})}); g.wait_for_timeout(300); T = g.inner_text("#oops"); check("a page that can't start offers to set the yard aside", "still in this browser" in T and g.is_visible("#oopsAside"), T); snap(g, "stuck-phone"); check("it fits a phone", g.evaluate("(() => { const r = document.getElementById('oops').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight })()"))
    g.click("#oopsAside"); g.wait_for_timeout(1200); check("then the map starts, and the yard is kept", not g.locator("#oops").count() and any("poison" in x["text"] for x in g.evaluate("YardCopies.list()")) and "poison" not in (g.evaluate("localStorage.getItem('yardMap')") or "") and "We set your yard aside" in g.inner_text("#homeBox") and g.locator("#homeList :text('Save the damaged file')").count() == 1, g.inner_text("#homeBox")); c.close()
    for w, big, dark in ((320, 2, False), (375, 0, True)):
        c = ctx(w, 568, has_touch=True, is_mobile=True, color_scheme="dark" if dark else "light"); g = tab(c, "yard-map.html", {"yard-see-v1": json.dumps({"big": big})}); g.evaluate(boom, "x"); g.wait_for_timeout(150); g.click("#oops summary"); check(f"{w}: everything can be reached, open", g.evaluate("(() => { const o = document.getElementById('oops'), r = o.getBoundingClientRect(); return o.scrollWidth <= o.clientWidth && r.top >= 0 && r.bottom <= innerHeight })()")); snap(g, f"{w}"); c.close()
    b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
