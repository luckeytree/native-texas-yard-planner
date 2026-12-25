"""Bed map checks: the math, then the whole trip (save a spot in the scanner, send the file, place it, draw a bed).
The aerial photo and building outlines are faked, so no location leaves this machine. --live fetches a generic public point.
Usage: python scripts/test_map.py [--shots DIR] [--live]"""
import json, pathlib, re, sys, tempfile
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
site = root / __import__("os").environ.get("YARD_SITE", "site")
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
live = "--live" in sys.argv
ok = True
def check(name, good, detail=""):
    global ok; ok = ok and bool(good); print(("PASS " if good else "FAIL ") + name + " : " + str(detail))

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    cx = b.new_context(viewport={"width": 1366, "height": 768}, accept_downloads=True)
    pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
    # --- scanner: save a spot and send it
    pg.goto((site / "sun-scan.html").as_uri())
    pg.evaluate("document.getElementById('onePhoto').open = true"); pg.set_input_files("#file", str(root / "web" / "test-sky.png"))
    pg.wait_for_function("!document.getElementById('viewer').hidden")
    check("no save button before a location", not pg.is_visible("#spotSave"))
    pg.fill("#latlon", "40.0, -90.0"); pg.dispatch_event("#latlon", "change"); pg.wait_for_selector("#spotSave", state="visible")
    pg.fill("#spotName", "Back <b>fence</b>"); pg.click("#spotSave")
    check("spot saved and listed", "Back <b>fence</b>, " in pg.inner_text("#spotList"), pg.inner_text("#spotList"))
    if shots: pg.set_viewport_size({"width": 390, "height": 844}); pg.locator("#spots").scroll_into_view_if_needed(); pg.screenshot(path=str(shots / "spots.png")); pg.set_viewport_size({"width": 1366, "height": 768})
    with pg.expect_download() as d: pg.click("#spotSend")
    tmp = pathlib.Path(tempfile.mkdtemp()); f = tmp / "yard-scans.txt"; d.value.save_as(f)
    sc = json.loads(f.read_text(encoding="utf-8")); one = sc["scans"][0]
    check("file holds the spot", sc["app"] == "sky-scans" and len(one["months"]) == 12 and one["mask"].startswith("data:image/png"), f"{f.stat().st_size} bytes, {one['sun']} h")
    # --- laptop: a separate browser
    cx2 = b.new_context(viewport={"width": 1366, "height": 768}, accept_downloads=True); mp = cx2.new_page()
    mp.on("pageerror", lambda e: errors.append(str(e))); asked = []
    if not live:
        pic = mp.context.new_page(); pic.set_content("<canvas id=c width=1400 height=1400></canvas>")
        data = pic.evaluate("""() => { const x = c.getContext('2d'); for (let i = 0; i < 4000; i++) { x.fillStyle = `hsl(${80 + Math.random() * 50} 25% ${35 + Math.random() * 25}%)`; x.fillRect(Math.random() * 1400, Math.random() * 1400, 60, 60); } return c.toDataURL('image/jpeg', .9).split(',')[1]; }""")
        pic.close(); import base64; jpg = base64.b64decode(data)
        mp.route("**/imagery.nationalmap.gov/**", lambda r: (asked.append(r.request.url), r.fulfill(body=jpg, content_type="image/jpeg", headers={"access-control-allow-origin": "*"})))
        k = 1 / 111320; house = [(40 + a * k, -90 + c * k / .766) for a, c in ((5, -6), (5, 8), (-7, 8), (-7, -6), (5, -6))]
        ring = [[x, y] for y, x in house]
        mp.route("**/services.arcgis.com/**", lambda r: (asked.append(r.request.url), r.fulfill(json={"features": [{"geometry": {"rings": [ring]}}]}, headers={"access-control-allow-origin": "*"})))
        mp.route("**/overpass-api.de/**", lambda r: (asked.append(r.request.url), r.fulfill(json={"elements": [{"geometry": [{"lat": y, "lon": x} for y, x in house]}]}, headers={"access-control-allow-origin": "*"})))
    mp.goto((site / "yard-map.html").as_uri()); mp.evaluate("document.querySelectorAll('.sec').forEach(d => d.open = true)")
    M = lambda js: mp.evaluate("(Y => " + js + ")(YardMath)")
    sq = "[[0,0],[10,0],[10,4],[0,4]]"
    check("area, edging, middle", M(f"[Y.area({sq}), Y.perimeter({sq}), ...Y.mid({sq})]") == [40, 28, 5, 2])
    v = M("Y.volume(40, 3)"); check("3 in of mulch on 40 sq ft = 10 cu ft, 5 bags", abs(v["cuft"] - 10) < 1e-9 and v["bags"] == 5 and abs(v["cuyd"] - .37037) < 1e-4, v)
    check("crossed outline is caught", M("Y.crosses([[0,0],[10,10],[10,0],[0,10]])") and not M(f"Y.crosses({sq})"))
    S = "[{x:5,y:2,sun:7,name:'a'},{x:12,y:2,sun:4,name:'b'},{x:60,y:2,sun:1,name:'c'}]"
    check("bed sun uses scans within 6 ft", M(f"Y.bedSun({sq}, {S})") == {"kind": "here", "lo": 4, "hi": 7, "n": 2})
    check("nearby and none", M(f"Y.bedSun({sq}, [{{x:25,y:2,sun:4,name:'b'}}]).kind") == "near" and M(f"Y.bedSun({sq}, [{{x:60,y:2,sun:4,name:'b'}}]).kind") == "none")
    e = M("Y.llToFt(40.001, -90, {lat: 40, lon: -90})"); n = M("Y.llToFt(40, -89.999, {lat: 40, lon: -90})")
    check("north is up, east is right, in feet", abs(e[1] + 365) < 3 and abs(e[0]) < .01 and abs(n[0] - 279.6) < 2, (e, n))
    check("nothing is requested before the button", asked == [])
    if shots: mp.screenshot(path=str(shots / "map-empty.png"))
    mp.set_input_files("#scanFile", str(f)); mp.wait_for_selector("#f-ok")
    check("scan import fills the location", mp.input_value("#loc") == "40.00000, -90.00000", mp.inner_text("#scanMsg"))
    check("names are shown as text, not markup", mp.locator("#detail h2 b").count() == 0 and "Back <b>fence</b>" in mp.inner_text("#h-detail"))
    if live: mp.fill("#loc", "32.80, -96.80")
    mp.click("#air"); mp.wait_for_function("/outlined|draw your house|didn.t load/.test(document.getElementById('airMsg').textContent)", timeout=60000)
    check("photo and buildings load", "outlined" in mp.inner_text("#airMsg"), mp.inner_text("#airMsg"))
    box = mp.locator("#map").bounding_box(); X = box["x"] + box["width"] / 2; Yc = box["y"] + box["height"] / 2
    ftpx = mp.evaluate("document.getElementById('map').clientHeight / 160")
    def at(x, y): return X + x * ftpx, Yc + y * ftpx
    mp.set_input_files("#scanFile", str(f)); mp.wait_for_function("/already/.test(document.getElementById('scanMsg').textContent)"); check("same scan twice is refused", True)
    # draw a 20 x 10 bed south of the house
    mp.click('[data-tool="bed"]')
    for q in ((-10, 45), (10, 45), (10, 55), (-10, 55)): mp.mouse.move(*at(*q)); mp.mouse.click(*at(*q))
    if shots: mp.mouse.move(*at(-20, 50)); mp.screenshot(path=str(shots / "map-drawing.png"))
    mp.mouse.click(*at(-10, 45)); mp.wait_for_selector("#bedMore"); mp.click("#bedMore summary"); mp.wait_for_selector("#f-mulch")
    t = mp.inner_text("#detail"); check("bed drawn: about 200 sq ft, 50 cu ft of mulch", any(f"{a}" in t for a in ("199", "200", "201")) and "25 bags" in t or "26 bags" in t, t.replace("\n", " ")[:260])
    check("bed has no sun until the scan is placed", "not known yet" in t or "from what you've drawn" in t)
    if not live:
        mp.mouse.move(*at(0, 0)); mp.mouse.down(); mp.mouse.move(*at(3, 20), steps=4); mp.mouse.move(*at(0, 50), steps=4); mp.mouse.up()
        row = mp.inner_text("#list"); check("dragging the scan into the bed gives it sun", f"{one['sun']:.1f}".rstrip("0").rstrip(".") + " h," in row, row.replace("\n", " | "))
        mp.click("#list button >> nth=0"); mp.fill("#f-mulch", "2"); mp.press("#f-mulch", "Tab")
        check("changing the depth changes the bags", "17 bags" in mp.inner_text("#detail"), mp.inner_text("#detail").replace("\n", " ")[60:260])
        if shots: mp.screenshot(path=str(shots / "map-full.png"))
        mp.click('[data-tool="tree"]'); mp.mouse.click(*at(50, 30)); mp.wait_for_selector("#f-wide")
        mp.keyboard.press("Escape"); mp.focus("#map"); mp.keyboard.press("Delete"); check("delete, then undo", "Tree 1" not in mp.inner_text("#list")); mp.click("#undo"); check("undo brings it back", "Tree 1" in mp.inner_text("#list"))
        # size a tree by its handle; add, move and remove a corner
        mp.click("#list button:has-text('Tree 1')"); h = mp.locator("#map [data-r]").bounding_box(); hx, hy = h["x"] + h["width"] / 2, h["y"] + h["height"] / 2
        mp.mouse.move(hx, hy); mp.mouse.down(); mp.mouse.move(hx + 5 * ftpx, hy, steps=5); mp.mouse.up()
        check("dragging the handle sizes the tree", abs(float(mp.input_value("#f-wide")) - 30) <= 1, mp.input_value("#f-wide") + " | " + mp.inner_text("#tip"))
        mp.click("#undo"); mp.click("#list button:has-text('House')"); base = mp.locator("#map [data-v]").count()
        if shots: mp.screenshot(path=str(shots / "map-corners.png"))
        a0 = mp.inner_text("#detail dl"); m = mp.locator("#map [data-m]").first.bounding_box(); mx, my = m["x"] + m["width"] / 2, m["y"] + m["height"] / 2
        mp.mouse.move(mx, my); mp.mouse.down(); mp.mouse.move(mx + 8, my + 30, steps=5); mp.mouse.up()
        check("dragging a dot adds a corner", mp.locator("#map [data-v]").count() == base + 1 and mp.inner_text("#detail dl") != a0, a0 + " -> " + mp.inner_text("#detail dl"))
        if shots: mp.screenshot(path=str(shots / "map-corner-added.png"))
        mp.click("#f-corner"); check("remove this corner", mp.locator("#map [data-v]").count() == base and mp.inner_text("#detail dl") == a0)
        mp.click("#undo"); mp.click("#undo"); check("undo takes the new corner away whole", mp.locator("#map [data-v]").count() == base and mp.inner_text("#detail dl") == a0)
        v0 = mp.locator("#map [data-v]").first.bounding_box(); mp.mouse.click(v0["x"] + 8, v0["y"] + 8); mp.focus("#map"); mp.keyboard.press("Delete")
        check("Delete removes the chosen corner, not the house", mp.locator("#map [data-v]").count() == base - 1 and "House" in mp.inner_text("#list")); mp.click("#undo")
        # copy and paste
        rows = lambda: mp.inner_text("#list").split("\n"); mp.click("#list button:has-text('Tree 1')"); mp.focus("#map"); mp.keyboard.press("Control+c"); mp.keyboard.press("Control+v"); mp.keyboard.press("Control+v")
        check("copy once, paste twice", "Tree 2" in rows() and "Tree 3" in rows(), mp.inner_text("#tip"))
        mp.click("#undo"); mp.click("#undo"); check("undo takes pastes away", "Tree 2" not in rows() and "Tree 1" in rows())
        mp.click("#list button:has-text('Bed 1')"); a1 = mp.inner_text("#detail dd >> nth=0"); mp.click("#f-dup"); check("make a copy keeps the size", mp.input_value("#f-name") == "Bed 2" and mp.inner_text("#detail dd >> nth=0") == a1); mp.click("#undo")
        mp.click("#list button:has-text('fence')"); mp.focus("#map"); n0 = len(rows()); mp.keyboard.press("Control+c"); check("scans can't be copied", "can't be copied" in mp.inner_text("#tip") and len(rows()) == n0)
        mp.click("#list button:has-text('Tree 1')"); mp.focus("#f-name"); mp.keyboard.press("Control+v"); check("Ctrl+V in a text box doesn't add items", len(rows()) == n0)
        # turning the map
        flat = lambda: mp.evaluate("document.querySelector('#map polygon').getAttribute('points').split(' ').map(p => p.split(',').map(Number))")
        mp.click("#list button:has-text('House')"); f0 = flat(); size = mp.inner_text("#detail dl"); mp.evaluate("(() => { const t = document.getElementById('turn'); t.value = 33; t.oninput(); })()"); f1 = flat()
        ang = lambda f: __import__('math').degrees(__import__('math').atan2(f[1][1] - f[0][1], f[1][0] - f[0][0]))
        check("turning turns the drawing, sizes stay", abs((ang(f1) - ang(f0)) % 360 - 33) < .3 and mp.inner_text("#detail dl") == size, round(ang(f1) - ang(f0), 1))
        r = mp.evaluate("""(() => { const m = document.getElementById('map').getBoundingClientRect(), i = document.querySelector('#map image').getBoundingClientRect(); return [i.x + i.width / 2 - m.x, i.y + i.height / 2 - m.y]; })()"""); mid = [(f1[0][0] + f1[2][0]) / 2, (f1[0][1] + f1[2][1]) / 2]; f0m = [(f0[0][0] + f0[2][0]) / 2, (f0[0][1] + f0[2][1]) / 2]
        r0 = [mid[0] - r[0], mid[1] - r[1]]; L1 = __import__('math').hypot(*r0)
        bb = mp.locator("#map").bounding_box(); cxy = (bb["x"] + mid[0], bb["y"] + mid[1]); mp.mouse.move(*cxy); mp.mouse.down(); mp.mouse.move(cxy[0] + 40, cxy[1], steps=5); mp.mouse.up(); f2 = flat()
        check("dragging still follows the mouse when turned", abs(f2[0][0] - f1[0][0] - 40) < 1 and abs(f2[0][1] - f1[0][1]) < 1, (f1[0], f2[0])); mp.click("#undo")
        if shots: mp.screenshot(path=str(shots / "map-turned.png"))
        mp.click("#square"); check("square to the house", min(ang(flat()) % 90, 90 - ang(flat()) % 90) < .2, ang(flat())); mp.click("#turnR"); mp.wait_for_timeout(450); mp.reload(); mp.click("#list button:has-text('House')")
        check("the turn survives a reload", abs(abs(ang(flat()) - ang(f0)) % 180 - 90) < .2, ang(flat())); mp.click("#northUp"); check("north up goes back", abs(ang(flat()) - ang(f0)) < .2)
        mp.click("#air"); mp.wait_for_function("/outlined/.test(document.getElementById('airMsg').textContent)")
        check("the toolbar stays on one row", mp.locator(".app > .bar").bounding_box()["height"] < 64 and mp.is_visible("#picHide"), mp.locator(".app > .bar").bounding_box()["height"])
        # sun layer
        mp.click("#sunBtn"); done = "/Checked|estimate from/.test(document.getElementById('sunNote').textContent)"; mp.wait_for_function(done, timeout=30000)
        check("sun layer appears", mp.locator("#sunPic").count() == 1 and mp.is_visible("#sunCard"), mp.inner_text("#sunNote"))
        g1 = mp.get_attribute("#sunPic", "href"); bub = lambda: mp.text_content("#map g[data-id]:has(circle[r='19']) text >> nth=0"); b1 = bub(); mp.select_option("#sunWhen", "winter"); check("seasons differ, and the scan bubble follows", mp.get_attribute("#sunPic", "href") != g1 and bub() != b1, (b1, bub())); mp.select_option("#sunWhen", "grow")
        mp.click("#list button:has-text('Bed 1')"); check("bed shows the layer's hours", "SUN LAYER" in mp.inner_text("#detail").upper() and "about" in mp.inner_text("#detail"), mp.inner_text("#detail dl").replace("\n", " ")[:160])
        if shots: mp.screenshot(path=str(shots / "map-sun.png"))
        at_scan = mp.evaluate("(() => { const t = document.getElementById('detail').innerText.match(/about ([0-9.]+) h/); return +t[1]; })()"); check("at the scan, the layer stays between what it saw and what it might have missed", one["sun"] - .4 <= at_scan <= one["sun"] + one["out"] + .4, (one["sun"], at_scan, one["sun"] + one["out"]))
        mp.click("#fit"); m = mp.locator("#map g[data-id] rect, #map g[data-id] circle").first; bedbox = mp.evaluate("(() => { const p = [...document.querySelectorAll('#map polygon')][1].getBoundingClientRect(); return [p.x + p.width / 2, p.y + p.height + 14]; })()")
        mp.click('[data-tool="tree"]'); mp.mouse.click(*bedbox); mp.wait_for_selector("#f-high"); mp.fill("#f-high", "25"); mp.press("#f-high", "Tab"); mp.wait_for_timeout(700); mp.wait_for_function(done, timeout=30000)
        bedsun = lambda: mp.evaluate("+document.getElementById('detail').innerText.match(/about ([0-9.]+) h/)[1]")
        mp.click("#list button:has-text('Bed 1')"); kept = bedsun(); check("the scan mostly overrules a tree it can see isn't there", at_scan - kept < 1.5, (at_scan, kept)); mp.click("#list button:has-text('Tree 2')")
        mp.check("#f-plan"); mp.wait_for_timeout(700); mp.wait_for_function(done, timeout=30000)
        if shots: mp.screenshot(path=str(shots / "map-sun-tree.png"))
        mp.click("#list button:has-text('Bed 1')"); shaded = mp.evaluate("+document.getElementById('detail').innerText.match(/about ([0-9.]+) h/)[1]")
        check("a planned tree south of the bed takes away sun", shaded < at_scan - 1, (at_scan, shaded))
        mp.click("#undo"); mp.click("#undo"); mp.click("#undo")
        mp.wait_for_timeout(700); mp.wait_for_function(done, timeout=30000); mp.wait_for_timeout(400); mp.reload(); mp.wait_for_selector("#sunPic", state="attached", timeout=30000); check("layer comes back after a reload", mp.get_attribute("#sunPic", "href") == g1)
        with_scan = mp.inner_text("#sunNote"); mp.uncheck("#useScans"); mp.wait_for_function("/drawing alone/.test(document.getElementById('sunNote').textContent)", timeout=30000); check("scans can be left out, and the drawing is graded", "you scanned" in mp.inner_text("#sunNote"), mp.inner_text("#sunNote"))
        mp.click('[data-tool="tree"]'); mp.mouse.click(*bedbox); mp.wait_for_selector("#f-about"); mp.select_option("#f-about", "28"); check("picking a rough height fills in feet", mp.input_value("#f-high") == "28"); 
        mp.fill("#f-high", "33"); mp.press("#f-high", "Tab"); check("typed height shows as your own number", "My own" in mp.evaluate("document.getElementById('f-about').selectedOptions[0].textContent"))
        if shots: mp.wait_for_timeout(900); mp.wait_for_function("/drawing alone/.test(document.getElementById('sunNote').textContent)", timeout=30000); mp.screenshot(path=str(shots / "map-noscan.png"))
        mp.click("#undo"); mp.click("#undo"); mp.click("#undo"); mp.wait_for_timeout(700)
        mp.reload(); mp.wait_for_selector("#sunPic", state="attached", timeout=30000); check("the switch is remembered", not mp.is_checked("#useScans")); mp.check("#useScans"); mp.wait_for_timeout(700); mp.wait_for_function(done, timeout=30000); check("scans come back", "you scanned" not in mp.inner_text("#sunNote"), (with_scan, mp.inner_text("#sunNote")))
        mp.click("#sunBtn"); check("layer turns off", mp.locator("#sunPic").count() == 0 and not mp.is_visible("#sunCard"))
        # locking
        mp.click("#list button:has-text('House')"); mp.click("#f-lock"); poly = lambda: mp.evaluate("(() => { const i = document.querySelector('#map image'), p = document.querySelector('#map polygon').getAttribute('points').split(' ')[0].split(',').map(Number); return [p[0] - i.getAttribute('x'), p[1] - i.getAttribute('y')]; })()")
        p0 = poly(); i0 = mp.get_attribute("#map image", "x"); mp.mouse.move(*at(0, 0)); mp.mouse.down(); mp.mouse.move(X + 80, Yc + 40, steps=5); mp.mouse.up(); p1 = poly()
        check("a locked house stays put and the map moves", max(abs(p0[0] - p1[0]), abs(p0[1] - p1[1])) < .2 and mp.get_attribute("#map image", "x") != i0, (p0, p1))
        mp.click("#list button:has-text('House')"); mp.focus("#map"); mp.keyboard.press("Delete"); mp.keyboard.press("ArrowLeft")
        check("locked: no handles, Delete and arrows do nothing", mp.locator("#map [data-v]").count() == 0 and "House" in mp.inner_text("#list") and abs(poly()[0] - p1[0]) < .2 and "locked in place" in mp.inner_text("#tip"))
        if shots: mp.screenshot(path=str(shots / "map-locked.png"))
        mp.click("#lockAll"); check("lock everything", mp.locator("#list .key[aria-pressed=true]").count() == 4 and mp.inner_text("#lockAll") == "Unlock everything", mp.inner_text("#list").replace("\n", " | "))
        mp.wait_for_timeout(500); mp.reload(); check("locks survive a reload", mp.locator("#list .key[aria-pressed=true]").count() == 4); mp.click("#lockAll"); check("unlock everything", mp.locator("#list .key[aria-pressed=true]").count() == 0)
        mp.click("#list li:has-text('Tree 1') .key"); check("lock from the list row", mp.locator("#list li:has-text('Tree 1') .key[aria-pressed=true]").count() == 1); mp.click("#list li:has-text('Tree 1') .key")
        mp.click("#list button:has-text('Tree 1')"); mp.keyboard.press("Control+c"); check("copy works straight from the list", "copied" in mp.inner_text("#tip"))
        box2 = mp.locator("#inspect").bounding_box(); check("options sit to the right of the map", box2["x"] >= box["x"] + box["width"] - 2 and mp.locator("#inspect #f-wide").count() == 1, box2)
        mp.click("summary:has-text('Add a rectangle by size')"); mp.click("#rectGo"); check("rectangle by size, and totals", "32 sq ft" in mp.inner_text("#detail") and "All 2 beds" in mp.inner_text("#totals"), mp.inner_text("#totals").replace("\n", " "))
        with mp.expect_download() as d2: mp.click("#save")
        j = tmp / "my-yard.json"; d2.value.save_as(j); before = mp.inner_text("#list")
        KEPT = "() => JSON.stringify(JSON.parse(localStorage.getItem('yardMap')).objs, (k, v) => k === 'id' ? undefined : v)"; plain = lambda t: re.sub(r"(sq ft), .*", r"\1", t)  # sun estimates fill in on their own time
        def settled():  # the list once its sun numbers have stopped changing
            was = None
            for _ in range(20):
                now = mp.inner_text("#list")
                if now == was: return now
                was = now; mp.wait_for_timeout(700)
            return was
        before = settled(); held = mp.evaluate(KEPT); mp.reload(); mp.wait_for_timeout(500); check("the saved yard is the same after a reload", mp.evaluate(KEPT) == held, (held[:300], mp.evaluate(KEPT)[:300])); after = settled(); check("map survives a reload", plain(after) == plain(before), (before, after))
        if shots:
            for nm, w, h, sch in (("map-dark", 1366, 768, "dark"), ("map-phone", 390, 844, "light"), ("map-wide", 1920, 1080, "light"), ("map-1024", 1024, 768, "light")):
                mp.emulate_media(color_scheme=sch); mp.set_viewport_size({"width": w, "height": h}); mp.wait_for_timeout(200); mp.click("#fit"); mp.screenshot(path=str(shots / f"{nm}.png"), full_page=nm == "map-phone")
                check(f"{nm}: no sideways scroll", mp.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            mp.emulate_media(color_scheme="light"); mp.set_viewport_size({"width": 1366, "height": 768})
        mp.click("#fresh"); mp.click("#fresh"); check("start over empties it", "Nothing yet" in mp.text_content("#list")); mp.click("[data-goal=draw]"); mp.click("#helloBlank")
        check("outlines came from the first source only", not any("overpass" in u for u in asked) and any("arcgis.com" in u for u in asked))
        mp.unroute("**/services.arcgis.com/**"); mp.route("**/services.arcgis.com/**", lambda r: r.abort()); mp.fill("#loc", "40.0, -90.0"); mp.click("#air")
        mp.wait_for_function("/outlined|draw your house/.test(document.getElementById('airMsg').textContent)", timeout=30000)
        check("OpenStreetMap steps in when that source fails", "1 building outlined" in mp.inner_text("#airMsg") and "OpenStreetMap" in mp.inner_text("#credit"), mp.inner_text("#credit"))
        mp.set_input_files("#open", str(j)); mp.wait_for_function("/opened/.test(document.getElementById('saveMsg').textContent)"); after = settled(); mp.wait_for_timeout(400); A = json.loads(held); B = json.loads(mp.evaluate(KEPT)); D = [(x.get("name"), k, x.get(k), y.get(k)) for x, y in zip(A, B) for k in {**x, **y} if x.get(k) != y.get(k)]; check("saved file opens again", plain(after) == plain(before) and len(A) == len(B) and not D, (len(A), len(B), D, before, after))
        bad = tmp / "bad.json"; bad.write_text(json.dumps({"app": "yard-map", "bg": {"src": "https://evil.example/x.png", "x": 0, "y": 0, "w": 1, "h": 1}, "objs": [{"type": "constructor"}, {"type": "bed", "pts": [[0, 0], [1, "x"], [2, 2]]}, {"type": "tree", "x": 1, "y": 1, "name": "<img src=x onerror=boom()>"}]}))
        mp.set_input_files("#open", str(bad)); mp.wait_for_timeout(400); check("hostile file is defanged", mp.locator("#map image").count() == 0 and mp.locator("#list li").count() == 1 and mp.locator("#list img").count() == 0)
        # a picture added over an existing map must line up by two corners
        mp.set_input_files("#open", str(j)); mp.wait_for_function("/opened/.test(document.getElementById('saveMsg').textContent)")
        size0 = mp.inner_text("#list"); mp.set_input_files("#ownPic", str(root / "web" / "test-sky.png")); mp.wait_for_function("/click a corner of your house/.test(document.getElementById('tip').textContent)")
        check("new picture keeps the drawings", mp.inner_text("#list") == size0)
        if shots: mp.screenshot(path=str(shots / "map-match.png"))
        def corners(): return mp.evaluate("""() => { const b = document.getElementById('map').getBoundingClientRect(); return [...document.querySelectorAll('#map polygon')][0].getAttribute('points').split(' ').map(p => { const [x, y] = p.split(',').map(Number); return [x + b.left, y + b.top]; }); }""")
        def img(): return mp.evaluate("(() => { const i = document.querySelector('#map image'), b = document.getElementById('map').getBoundingClientRect(); return ['x','y','width','height'].map((k, n) => +i.getAttribute(k) + (n == 0 ? b.left : n == 1 ? b.top : 0)); })()")
        A, C = (.35, .4), (.6, .62)
        i = img(); c = corners(); mp.mouse.click(i[0] + A[0] * i[2], i[1] + A[1] * i[3]); mp.mouse.click(c[0][0] + 5, c[0][1] + 5)
        i = img(); mp.mouse.click(i[0] + C[0] * i[2], i[1] + C[1] * i[3]); mp.mouse.click(c[2][0], c[2][1]); mp.wait_for_function("/lined up/.test(document.getElementById('airMsg').textContent)")
        i = img(); c = corners(); a = [i[0] + A[0] * i[2], i[1] + A[1] * i[3]]; far = [i[0] + C[0] * i[2], i[1] + C[1] * i[3]]
        import math
        check("first corner lands exactly, sizes agree", math.dist(a, c[0]) < 1.5 and abs(math.dist(a, far) - math.dist(c[0], c[2])) < 2, (a, c[0], round(math.dist(a, far)), round(math.dist(c[0], c[2]))))
        mp.click('[data-tool="fence"]'); q = [(X - 200, Yc - 200), (X + 100, Yc - 200), (X + 100, Yc)]
        for z in q: mp.mouse.move(*z); mp.mouse.click(*z)
        mp.mouse.dblclick(*q[-1]); mp.wait_for_selector("#f-tall"); check("fence is an open line with a length", "Length" in mp.inner_text("#detail") and "ft long" in mp.inner_text("#list"), mp.inner_text("#detail").replace("\n", " "))
        if shots: mp.screenshot(path=str(shots / "map-fence.png"))
        mp.click('[data-tool="line"]'); q = [(X - 260, Yc - 240), (X + 180, Yc - 240), (X + 180, Yc + 230), (X - 260, Yc + 230)]
        for z in q: mp.mouse.move(*z); mp.mouse.click(*z)
        mp.mouse.click(*q[0]); check("property line closes into a lot", "Lot size" in mp.inner_text("#detail"), mp.inner_text("#detail dl").replace("\n", " "))
        mp.wait_for_timeout(450); mp.click('[data-tool="line"]'); q = [(X - 300, Yc - 100), (X - 300, Yc + 200)]
        for z in q: mp.mouse.move(*z); mp.mouse.click(*z)
        mp.mouse.dblclick(*q[-1]); check("or stays an open line", "Length" in mp.inner_text("#detail") and "Lot size" not in mp.inner_text("#detail") and "Property line 2" in mp.inner_text("#list"))
        mp.click("#picHide"); check("picture hides, drawings stay", mp.locator("#map image").count() == 0 and mp.inner_text("#picHide") == "Show picture" and "House" in mp.inner_text("#list"))
        mp.mouse.click(X + 330, Yc + 250); mp.click("#fit")
        if shots: mp.screenshot(path=str(shots / "map-plain.png"))
        mp.wait_for_timeout(500); mp.reload(); check("hidden picture and lot survive a reload", mp.locator("#map image").count() == 0 and "Property line 1" in mp.inner_text("#list")); mp.click("#picHide")
        kept = mp.inner_text("#list"); mp.wait_for_timeout(500); mp.reload(); check("fence and picture survive a reload", mp.inner_text("#list") == kept and mp.locator("#map image").count() == 1)
        mp.click("#fresh"); mp.click("#fresh"); mp.set_input_files("#ownPic", str(root / "web" / "test-sky.png")); mp.wait_for_function("/Click both ends/.test(document.getElementById('tip').textContent)")
        mp.mouse.click(X - 100, Yc); mp.mouse.click(X + 100, Yc); mp.fill("#scaleFt", "40"); mp.click("#scaleGo"); mp.click('[data-tool="measure"]')
        check("own picture gets a scale", "Scale set" in mp.inner_text("#airMsg"))
    elif shots: mp.screenshot(path=str(shots / "map-live.png"))
    print("page errors:", errors or "none"); b.close()
sys.exit(0 if ok and not errors else 1)
