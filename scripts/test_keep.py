"""Trying to lose a yard: damage, two tabs, erasing, starting over. python scripts/test_keep.py [--shots DIR]"""
import functools, http.server, json, os, pathlib, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None; bad = 0
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, g, d=""):
    global bad; bad += not g; print(("ok   " if g else "FAIL ") + n, "" if g else str(d)[:400])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f"http://127.0.0.1:{srv.server_port}/"
def yard(name, n=1): return {"name": name, "noGuide": True, "origin": {"lat": 32.78, "lon": -96.8}, "objs": [{"id": i + 1, "type": "bed", "name": f"Bed {i + 1}", "mulch": 3, "soil": 0, "pts": [[i * 20, 0], [i * 20 + 12, 0], [i * 20 + 12, 8], [i * 20, 8]], "plants": ["coneflower"]} for i in range(n)]}
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def ctx(w=1366, h=768, init=None, **k):
        c = b.new_context(viewport={"width": w, "height": h}, accept_downloads=True, **k); c.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); init and c.add_init_script(init); return c
    def tab(c, page="yard-map.html"): g = c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(URL + page); return g
    def seed(c, keys): g = tab(c, "learn.html"); g.evaluate("k => Object.entries(k).forEach(([a, v]) => v === null ? localStorage.removeItem(a) : localStorage.setItem(a, v))", keys); g.close()
    ls = lambda g, k="yardMap": g.evaluate("k => localStorage.getItem(k)", k); now = lambda g: json.loads(ls(g) or "null"); copies = lambda g: g.evaluate("YardCopies.list()"); snap = lambda g, n: shots and g.screenshot(path=str(shots / (n + ".png")))
    def copied(g, n=1): g.wait_for_function("n => YardCopies.list().then(L => L.length >= n)", arg=n, timeout=8000)

    # damage
    c = ctx(); seed(c, {"yardMap": json.dumps(yard("Front", 2))}); g = tab(c); copied(g); L = copies(g); check("opening the map keeps a copy", len(L) == 1 and L[0]["name"] == "Front" and len(json.loads(L[0]["text"])["objs"]) == 2, L); g.close()
    cut = json.dumps(yard("Front", 2))[:200]; seed(c, {"yardMap": cut}); g = tab(c); g.wait_for_selector("#h-copies"); snap(g, "damaged"); T = g.inner_text("#homeBox")
    check("a damaged save says so and offers the last good copy", "was damaged" in T and "Front" in T and "2 beds" in T, T); check("the damaged text is kept", any(x.get("broken") and x["text"] == cut for x in copies(g)))
    with g.expect_download() as d: g.click("#homeList :text('Save the damaged file')")
    check("and can be saved", pathlib.Path(d.value.path()).read_text(encoding="utf-8") == cut); g.click("[data-copy]"); g.wait_for_timeout(700); check("the copy opens as a yard", len(now(g)["objs"]) == 2 and now(g)["name"].startswith("Front, "), now(g)); check("with nothing in the way", not g.is_visible("#homeBox") and "copy from today" in g.inner_text("#tip"), g.inner_text("#tip")); g.reload(); g.wait_for_timeout(500); check("and is there after a reload", len(now(g)["objs"]) == 2 and not g.is_visible("#homeBox")); c.close()
    c = ctx(375, 667, has_touch=True, is_mobile=True); seed(c, {"yardMap": "{oops", "yardShelf": "[1,"}); g = tab(c); g.wait_for_selector("#h-copies"); T = g.inner_text("#homeBox"); check("with no copy it says that plainly", "there's no earlier copy" in T, T); check("both damaged pieces are kept", sorted(x["text"] for x in copies(g)) == ["[1,", "{oops"], copies(g)); check("it fits a phone", g.evaluate("document.querySelector('#homeBox').scrollWidth <= document.querySelector('#homeBox').clientWidth")); snap(g, "damaged-phone"); c.close()
    c = ctx(init="Object.defineProperty(window, 'indexedDB', { value: undefined })"); seed(c, {"yardMap": "{oops"}); g = tab(c); g.wait_for_selector("#h-copies"); T = g.inner_text("#homeBox"); g.click("#homeClose"); g.evaluate("dispatchEvent(new Event('pagehide'))"); g.wait_for_timeout(400); check("if it can't be copied, it isn't written over", ls(g) == "{oops", ls(g)); check("and it says nothing is being saved", "Nothing is saved until you do" in T and "Nothing you do now is being saved" in (g.text_content("#saveMsg") or ""), T); check("the start screen says so too", "Nothing you do now is being saved" in g.inner_text("#helloNote"), g.inner_text("#helloNote")); g.click("#toHome"); g.wait_for_selector("#copiesFresh")
    with g.expect_download() as d: g.click("#homeList :text('Save the damaged file')")
    check("the damaged yard can still be saved as a file", pathlib.Path(d.value.path()).read_text(encoding="utf-8") == "{oops"); g.click("#copiesFresh"); g.wait_for_timeout(300); check("choosing an empty map starts saving again", now(g) and now(g)["objs"] == [] and not g.text_content("#saveMsg"), ls(g)); g.close()
    seed(c, {"yardMap": json.dumps(yard("Plain"))}); g = tab(c); g.wait_for_timeout(3000); check("without the larger storage the map works as before", len(now(g)["objs"]) == 1); g.click("#toHome"); g.wait_for_timeout(300); check("and offers no copies", not g.is_visible("#copiesAt")); c.close()

    # missing
    c = ctx(); seed(c, {"yardMap": json.dumps(yard("Front", 3))}); g = tab(c); copied(g); g.close(); seed(c, {"yardMap": None}); g = tab(c); g.wait_for_selector("#h-copies"); T = g.inner_text("#homeBox"); check("a yard the browser cleared is offered back", "is missing" in T and "3 beds" in T, T); g.click("[data-copy]"); g.wait_for_timeout(600); check("and comes back", len(now(g)["objs"]) == 3)
    # start over, delete
    g.wait_for_timeout(200); g.evaluate("document.getElementById('fresh').click()"); g.evaluate("document.getElementById('fresh').click()"); g.wait_for_timeout(600); check("Start over clears the map and says how to undo it", not now(g)["objs"] and "earlier copy" in g.inner_text("#helloNote") and g.is_visible("#helloNote"), g.inner_text("#helloNote")); shots and g.screenshot(path=str(shots / "startover.png"))
    g.evaluate("document.getElementById('toHome').click()"); g.wait_for_selector("#copiesAt:not([hidden])"); snap(g, "home"); g.click("#copiesAt button"); g.wait_for_selector("#h-copies"); snap(g, "copies"); n = g.locator("[data-copy]").count(); g.locator("[data-copy]").first.click(); g.wait_for_timeout(600); check("a cleared map comes back", n >= 1 and len(now(g)["objs"]) == 3, n)
    g.click("#toHome"); g.click("[data-to=new]"); g.wait_for_timeout(400); g.click("#toHome"); g.click("[data-drop]"); g.click("[data-drop]"); g.wait_for_timeout(500); check("a deleted yard says how to get it back", "earlier copy" in g.inner_text("#homeMsg") and json.loads(ls(g, "yardShelf")) == [], g.inner_text("#homeMsg"))
    g.wait_for_selector("#copiesAt:not([hidden])"); g.click("#copiesAt button"); g.wait_for_selector("#copiesGone"); g.click("#copiesGone"); check("deleting the copies asks first", "for good?" in g.inner_text("#copiesGone") and copies(g)); g.click("#copiesGone"); g.wait_for_timeout(500); check("then deletes them all", copies(g) == [] and "Deleted" in g.inner_text("#homeMsg")); c.close()

    # Start over on small phones, at every text size: the way back has to be on screen
    for big in (0, 2):
        c = ctx(320, 640, has_touch=True, is_mobile=True); seed(c, {"yardMap": json.dumps(yard("Front", 2)), **({"yard-see-v1": json.dumps({"big": big})} if big else {})}); g = tab(c); g.wait_for_timeout(400); g.locator("#fresh").scroll_into_view_if_needed(); g.tap("#fresh"); g.tap("#fresh"); g.wait_for_timeout(900)
        r = g.locator("#helloNote").bounding_box(); h = g.locator("#toHome").bounding_box(); check(f"text size {big}: with the Home button in sight", h and h["y"] >= 0, h); check(f"text size {big}: a phone shows how to undo Start over", r and r["y"] >= 0 and r["y"] + r["height"] <= 640 and "earlier copy" in g.inner_text("#helloNote"), r); shots and g.screenshot(path=str(shots / f"startover-phone-{big}.png")); c.close()

    # two tabs
    c = ctx(); seed(c, {"yardMap": json.dumps(yard("Front", 2))}); a = tab(c); z = tab(c); a.wait_for_timeout(400); add = "n => { const m = JSON.parse(localStorage.yardMap); return m.objs.map(o => o.name) }"
    a.click("#list [data-pick]"); a.fill("#f-name", "Rose bed"); a.locator("#f-name").blur(); a.wait_for_timeout(700); check("the other tab shows the change", "Rose bed" in z.inner_text("#list") and "another tab" in z.inner_text("#tip"), z.inner_text("#list"))
    check("without undoing anything in the first", a.input_value("#f-name") == "Rose bed" and a.is_enabled("#undo")); z.locator("#list [data-pick]").nth(1).click(); z.fill("#f-name", "Shade bed"); z.locator("#f-name").blur(); z.wait_for_timeout(700); check("and changes go both ways", [o["name"] for o in now(a)["objs"]] == ["Rose bed", "Shade bed"] and "Shade bed" in a.inner_text("#list"), now(a)["objs"])
    a.click("#toHome"); a.click("[data-to=new]"); a.wait_for_timeout(700); check("switching yards in one tab doesn't lose the old one", len(json.loads(ls(a, "yardShelf"))) == 1 and z.is_visible("#hello"), ls(a, "yardShelf")); z.close(); a.wait_for_timeout(300); check("closing the other tab changes nothing", not now(a)["objs"] and len(json.loads(ls(a, "yardShelf"))) == 1)
    # a tab that never heard: it was asleep while another one saved
    a.close(); seed(c, {"yardMap": json.dumps(yard("Asleep", 1)), "yardShelf": "[]"}); a = tab(c); a.wait_for_timeout(300); newer = json.dumps(yard("Newer", 4)); a.evaluate("t => localStorage.setItem('yardMap', t)", newer); a.evaluate("dispatchEvent(new Event('pagehide'))"); check("an idle tab doesn't write over a newer save", ls(a) == newer)
    a.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); a.wait_for_timeout(300); check("and catches up when you come back", a.locator("#list [data-pick]").count() == 4)
    a.evaluate("t => localStorage.setItem('yardMap', t)", json.dumps(yard("Third", 5))); a.click("#list [data-pick]"); a.fill("#f-name", "Busy"); a.locator("#f-name").blur(); a.wait_for_timeout(900); check("a busy tab keeps a copy of what it writes over", now(a)["objs"][0]["name"] == "Busy" and any(json.loads(x["text"])["name"] == "Third" for x in copies(a)), [x["name"] for x in copies(a)])

    # erasing
    q = tab(c, "privacy.html"); q.wait_for_timeout(300); check("the privacy page mentions the copies", "earlier copies" in q.inner_text("main")); q.click("#wipe"); q.click("#yes"); q.wait_for_function("document.getElementById('has').textContent.startsWith('Erased')"); check("erasing takes the copies too", ls(q) is None and copies(q) == []); a.wait_for_timeout(400); a.close(); check("an open map doesn't bring the yard back", ls(q) is None or not json.loads(ls(q))["objs"], ls(q)); q.reload(); q.wait_for_timeout(300); check("nothing is left", "No yards or scans" in q.inner_text("#has"), q.inner_text("#has")); c.close()

    # which copies go: a week of heavy use
    c = ctx(); g = tab(c, "privacy.html"); r = g.evaluate("""() => { const D = 864e5, noon = new Date(2026, 5, 20, 12).getTime(), L = []; let id = 1; for (let d = 0; d < 10; d++) for (let k = 0; k < 5; k++) L.push({ id: id++, name: 'Front', when: noon - d * D - k * 6e5 }); const X = YardCopies.extra(L), K = L.filter(c => !X.includes(c.id)); const M = []; for (let i = 0; i < 60; i++) M.push({ id: i, name: 'y' + i, when: noon - i }); const B = [1, 2, 3].map(i => ({ id: i, name: 'Damaged', broken: true, when: i })); return [K.length, new Set(K.map(c => new Date(c.when).toDateString())).size, 60 - YardCopies.extra(M).length, YardCopies.extra(B)]; }""")
    check("it keeps the newest three and one a day for a week, forty in all", r == [9, 7, 40, [1]], r); c.close()
    check("no page errors", not errs, errs[:3]); b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
