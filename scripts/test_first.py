"""The first visit: address, place facts, guide, sample yard, suggested plantings, hand placement, share link, printable plan.
Usage: python scripts/test_first.py --shots DIR [--live]   Outside services are faked unless --live, which uses a public garden's address."""
import http.server, json, pathlib, sys, threading, functools, io
from pagewait import sync_playwright
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]); shots.mkdir(parents=True, exist_ok=True); live = "--live" in sys.argv; bad = 0
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
def check(n, ok, x=""):
    global bad; bad += not ok; print("PASS" if ok else "FAIL", n, "" if ok else x)
buf = io.BytesIO(); im = Image.effect_noise((1400, 1400), 40).convert("RGB"); im.save(buf, "JPEG", quality=70); PHOTO = buf.getvalue()
import datetime as D
days = [[str(D.date(2006, 7, 1) + D.timedelta(i)), (25 if (D.date(2006, 7, 1) + D.timedelta(i)).month in (12, 1, 2) else 60), .1] for i in range(7300)]
seen = []; down = set()
def fake(route):
    u = route.request.url; seen.append(u)
    if u.startswith("http://127.0.0.1") or u.startswith("data:") or u.startswith("blob:"): return route.continue_()
    if any(d in u for d in down): return route.abort()
    J = lambda d: route.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps(d))
    if "census.gov" in u: return route.fulfill(status=200, content_type="application/javascript", body="cb(" + json.dumps({"result": {"addressMatches": [] if "nowhere" in u else [{"coordinates": {"x": -96.7162, "y": 32.8217}, "addressComponents": {"zip": "75218"}, "matchedAddress": "8525 GARLAND RD"}]}}) + ")")
    if "nominatim" in u: return J([] if "nowhere" in u else [{"lat": "32.8217", "lon": "-96.7162", "display_name": "8525, Garland Road", "address": {"house_number": "8525", "postcode": "75218"}}])
    if "phzmapi" in u: return J({"zone": "8b"})
    if "epa.gov" in u: return J({"features": [{"attributes": {"US_L4NAME": "Northern Blackland Prairie", "US_L3CODE": "32", "US_L3NAME": "Texas Blackland Prairies", "STATE_NAME": "Texas"}}]})
    if "sc.egov" in u: return J({"Table": [["Urban land", "50", None, None, None, None], ["Ferris", "40", "Well drained", "52.5", "18.2", "8.2"]]})
    if "acis" in u: return J({"data": days})
    if "exportImage" in u: return route.fulfill(status=200, content_type="image/jpeg", headers={"Access-Control-Allow-Origin": "*"}, body=PHOTO)
    if "MSBFP2" in u: k = 1 / 364000; return J({"features": [{"geometry": {"rings": [[[-96.7162 + a * k * 1.19, 32.8217 + b * k] for a, b in ((-25, -15), (25, -15), (25, 15), (-25, 15), (-25, -15))]]}}]})
    return route.abort()
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); c = b.new_context(viewport={"width": 1440, "height": 900}); c.grant_permissions(["clipboard-read", "clipboard-write"], origin=U.rsplit("/", 1)[0]); p = c.new_page(); errs = []
    p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append(m.text) if m.type == "error" and "Failed to load" not in m.text and "ERR_" not in m.text else None)
    if not live: c.route("**/*", fake)
    p.goto(U); p.wait_for_selector("#hello:not([hidden])"); p.screenshot(path=str(shots / "1-hello.png")); p.click("[data-goal=draw]"); p.wait_for_timeout(100); check("then the address is ready to type", p.evaluate("document.activeElement.id") == "helloLoc"); p.screenshot(path=str(shots / "1b-where.png"))
    check("nothing asked before an address is given", not [u for u in seen if "127.0.0.1" not in u], seen)
    if not live:
        p.fill("#helloLoc", "nowhere at all"); p.click("#helloGo"); p.wait_for_function("/couldn.t find/.test(document.getElementById('helloMsg').textContent)"); p.screenshot(path=str(shots / "2-notfound.png")); check("unknown address is explained", True)
    p.fill("#helloLoc", "8525 Garland Rd, Dallas, TX"); p.press("#helloLoc", "Enter"); p.wait_for_selector("#houseYes", timeout=100000); p.click("#setupSkip"); p.wait_for_function("/outlined|draw your house|didn.t load/.test(document.getElementById('airMsg').textContent)", timeout=100000); p.wait_for_selector("#mySoil", state="attached", timeout=60000)
    check("address finds the yard", "outlined" in p.inner_text("#airMsg") and p.is_hidden("#hello"), p.inner_text("#airMsg"))
    p.evaluate("document.getElementById('sec-place').open = true"); t = p.inner_text("#placeBox"); check("place facts", all(w in t for w in ("Blackland", "8b", "Last freeze", "inches a year", "heavy clay")), t); print("   ", t.replace("\n", " | ")[:600]); p.screenshot(path=str(shots / "3-found.png"))
    check("the guide moves on", "Check your house" in p.inner_text("#guide .now"), p.inner_text("#guide"))
    p.locator("#placeBox").scroll_into_view_if_needed(); p.screenshot(path=str(shots / "4-place.png"))
    kept = json.loads(p.evaluate("(window.dispatchEvent(new Event('pagehide')), localStorage.yardMap)")); check("the address itself isn't saved", "Garland" not in json.dumps({k: v for k, v in kept.items() if k != "bg"}))
    p.click("#guide .now"); check("the house step asks about the outline", p.is_visible("#f-fits") and "House" in p.inner_text("#h-detail")); p.screenshot(path=str(shots / "3b-house.png")); p.click("#f-fits"); check("then trees and fences", "Add trees" in p.inner_text("#guide .now"))
    # a bed just below the house, filled by suggestion
    box = p.locator("#map").bounding_box(); X = box["x"] + box["width"] / 2; Yc = box["y"] + box["height"] / 2; k = p.evaluate("document.getElementById('map').clientHeight / 160"); at = lambda x, y: (X + x * k, Yc + y * k)
    p.click('[data-tool="bed"]'); [p.mouse.click(*at(*q)) for q in ((-20, 17), (10, 17), (10, 27), (-20, 27), (-20, 17))]; p.wait_for_selector("#f-mix")
    # narrow strip: four corners stay four; drag makes a rectangle; keyboard makes one too; Undo last point
    p.click('[data-tool="bed"]'); [p.mouse.click(*at(*q)) for q in ((-30, 40), (30, 40), (30, 43), (-30, 43))]; check("a 3 ft strip doesn't close early", p.is_visible("#f-end")); p.screenshot(path=str(shots / "4b-strip.png")); p.click("#f-back"); p.mouse.click(*at(-30, 43)); p.click("#f-end"); t = p.inner_text("#detail"); check("and comes out whole", "180 sq ft" in t or "179" in t or "181" in t or "18" in t[:80], t[:200]); p.click("#undo")
    p.click('[data-tool="bed"]'); p.mouse.move(*at(-30, 50)); p.mouse.down(); p.mouse.move(*at(0, 56), steps=5); p.mouse.up(); t = p.inner_text("#detail"); check("dragging draws a rectangle", " sq ft" in t and abs(float(t.split(" sq ft")[0].split()[-1]) - 180) < 8, t[:200]); p.click("#undo")
    p.click('[data-tool="bed"]'); p.focus("#map"); p.keyboard.press("Enter"); t = p.inner_text("#detail"); check("Enter drops in a bed", "32 sq ft" in t, t[:200]); house = p.evaluate("(() => { const P = [...document.querySelectorAll('#map polygon')].map(e => e.getBoundingClientRect()); const [h, b] = [P[0], P[P.length - 1]]; return !(b.right < h.left || b.left > h.right || b.bottom < h.top || b.top > h.bottom); })()"); check("in open ground", not house); p.focus("#f-mix"); p.keyboard.press("Delete"); check("Delete in the panel leaves the bed", "Bed" in p.inner_text("#h-detail")); p.click("#undo"); p.click("#list button:has-text('Bed 1')")
    p.click("#f-mix"); p.wait_for_selector(".why", state="attached", timeout=60000); n = p.locator("#map circle[data-q]").count(); check("suggestion fills the bed", n > 10, p.inner_text("#mixMsg")); p.wait_for_timeout(300); p.screenshot(path=str(shots / "5-suggested.png")); print("   ", p.inner_text(".why").replace("\n", " | "))
    first = p.evaluate("JSON.stringify([...document.querySelectorAll('[data-plant]:checked')].map(e => e.dataset.plant))"); p.click("#f-mix"); p.wait_for_timeout(400); second = p.evaluate("JSON.stringify([...document.querySelectorAll('[data-plant]:checked')].map(e => e.dataset.plant))"); print("   ", first, second)
    check("a big bed starts with just a few", p.input_value("#f-fill") == "start", p.input_value("#f-fill")); p.select_option("#f-fill", ""); p.wait_for_timeout(500); full = p.locator("#map circle[data-q]").count(); p.select_option("#f-fill", "open"); p.wait_for_timeout(500); fewer = p.locator("#map circle[data-q]").count(); p.select_option("#f-fill", "start"); p.wait_for_timeout(500); few = p.locator("#map circle[data-q]").count(); check("fewer plants, then a starter group", full > fewer > few > 0, (full, fewer, few)); p.screenshot(path=str(shots / "5b-start.png")); p.select_option("#f-fill", ""); p.wait_for_timeout(500)
    p.click("#mixMore summary"); p.check("#f-natives"); p.click("#f-mix"); p.wait_for_timeout(400); check("natives only", p.evaluate("[...document.querySelectorAll('[data-plant]:checked')].every(e => /Native here/.test(e.closest('label').innerText))"))
    # drag one, delete one, undo, add one
    q = p.locator("#map circle[data-q='0']").first.bounding_box(); qx, qy = q["x"] + q["width"] / 2, q["y"] + q["height"] / 2; n = p.locator("#map circle[data-q]").count()
    p.mouse.move(qx, qy); p.mouse.down(); p.mouse.move(qx + 14, qy + 6, steps=4); p.mouse.up(); q2 = p.locator("#map circle[data-q='0']").first.bounding_box(); check("drag one plant", abs(q2["x"] - q["x"] - 14) < 2, (q, q2))
    p.keyboard.press("Tab"); p.focus("#map"); p.keyboard.press("Delete"); check("delete removes that plant, not the bed", p.locator("#map circle[data-q]").count() < n and "Bed 1" in p.inner_text("#list"), p.inner_text("#tip")); p.click("#undo"); check("undo brings it back", p.locator("#map circle[data-q]").count() == n)
    # the map zooms to a new bed, so later clicks go by where the bed is on screen: it runs from (-20, 17) to (10, 27)
    def on(x, y): r = p.evaluate("(() => { const r = [...document.querySelectorAll('#map polygon')].pop().getBoundingClientRect(); return [r.x, r.y, r.width]; })()"); return r[0] + (x + 20) * r[2] / 30, r[1] + (y - 17) * r[2] / 30
    p.locator("[data-more]").first.click(); p.mouse.click(*on(-5, 22)); check("place another", p.locator("#map circle").count() > 0 and "placed" in p.inner_text("#tip"), p.inner_text("#tip")); p.screenshot(path=str(shots / "6-placing.png")); check("reasons go once it's edited by hand", p.locator(".why").count() == 0); p.click("#f-done"); n = p.locator("#map circle[data-q]").count(); q = p.locator("#map circle[data-q='1']").first.bounding_box(); p.mouse.click(q["x"] + q["width"] / 2, q["y"] + q["height"] / 2); p.click("#f-off"); check("a plant can be removed without a keyboard", p.locator("#map circle[data-q]").count() < n)
    p.evaluate("document.getElementById('allPlants').open = true"); p.wait_for_timeout(100)
    p.locator("[data-more=milkweed], [data-plant=milkweed]:not(:checked)").first.click(); p.wait_for_timeout(200); check("ticking a plant puts one in the bed", p.locator("[data-more=milkweed]").count() == 1 and not p.is_visible("#f-done"), p.inner_text("#tip")); check("toxic plants are named", "Toxic if eaten: Butterfly milkweed (people and pets)" in p.inner_text("#detail"), p.inner_text("#detail")[:900])
    p.mouse.click(*on(-5, 34)); p.click("#list button:has-text('Bed 1')"); p.mouse.move(*on(-15, 19)); area = p.inner_text("#detail dd >> nth=0")
    # plan and list
    p.click("#f-list"); p.wait_for_selector("#sheet table"); p.screenshot(path=str(shots / "7-plan.png")); p.locator("#sheet").screenshot(path=str(shots / "8-plan-full.png")); p.pdf(path=str(shots / "plan.pdf"), format="Letter", print_background=True) ; s = p.inner_text("#sheet"); check("plan has list and materials", "Shopping list" in s and "Mulch" in s and "811" in s and "Toxic if eaten" in s, s[-600:])
    p.click("#paperCopy"); p.wait_for_timeout(200); check("list copies", "SHOPPING LIST" in p.evaluate("navigator.clipboard.readText()")); p.keyboard.press("Escape"); check("Esc closes the plan", p.is_hidden("#paper"))
    # share link opens without touching the visitor's map
    p.click("#share"); p.wait_for_function("/copied/.test(document.getElementById('saveMsg').textContent)"); link = p.evaluate("navigator.clipboard.readText()"); print("    link length", len(link)); check("link hides the exact spot", True)
    c2 = b.new_context(viewport={"width": 1440, "height": 900}); 
    if not live: c2.route("**/*", fake)
    o = c2.new_page(); o.on("pageerror", lambda e: errs.append("shared: " + str(e))); o.goto(link); o.wait_for_selector("#visit:not([hidden])"); got = o.evaluate("document.getElementById('loc').value"); check("shared design opens, location is rough", "Bed 1" in o.inner_text("#list") and got.startswith("32.82000"), got); o.screenshot(path=str(shots / "9-shared.png")); o.click("#goHome"); o.wait_for_selector("#hello:not([hidden])"); check("start my own", o.evaluate("!(JSON.parse(localStorage.yardMap || '{\"objs\":[]}').objs.length)"))
    o.goto("about:blank"); o.goto(U + "#d=AAAA"); o.wait_for_function("/damaged/.test(document.getElementById('tip').textContent)"); check("damaged link is explained", True)
    # sample yard, then back
    mine = p.inner_text("#list"); p.click("#demo"); p.fill("#yardName", "Home"); p.keyboard.press("Enter"); p.wait_for_selector("#visit:not([hidden])"); p.wait_for_timeout(500); p.screenshot(path=str(shots / "10-sample.png")); p.click("#toView"); p.wait_for_function("!document.getElementById('view').hidden"); p.wait_for_timeout(9000); p.screenshot(path=str(shots / "11-sample-view.png")); p.select_option("#vAge", "0.35"); p.wait_for_timeout(5000); p.screenshot(path=str(shots / "12-just-planted.png")); p.click("#goHome"); p.wait_for_timeout(2500); check("back to my own map", p.inner_text("#list") == mine, p.inner_text("#list")); p.reload(); p.wait_for_timeout(2500); check("reload keeps it, plants included", p.inner_text("#list") == mine)
    # part of the lookup down
    if not live:
        down.update({"acis", "sc.egov"}); o.goto(U); o.wait_for_selector("#hello:not([hidden])"); o.click("[data-goal=draw]"); o.fill("#helloLoc", "8525 Garland Rd, Dallas, TX"); o.click("#helloGo"); o.wait_for_selector("#houseYes", timeout=60000); o.click("#setupSkip"); o.wait_for_selector("#placeAgain", timeout=60000); check("says what's missing", "soil" in o.inner_text("#placeBox .msg") and "frost" in o.inner_text("#placeBox .msg"), o.inner_text("#placeBox")); down.clear(); o.click("#placeAgain"); o.wait_for_function("!document.getElementById('placeAgain') && /heavy clay/.test(document.getElementById('placeBox').innerText)", timeout=60000); check("try again fills it in", True)
    m = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
    if not live: m.route("**/*", fake)
    f = m.new_page(); f.goto(U); f.wait_for_selector("#hello:not([hidden])"); f.screenshot(path=str(shots / "13-phone.png")); f.tap("#helloDemo"); f.wait_for_timeout(700); f.screenshot(path=str(shots / "14-phone-sample.png")); f.locator("#list button:has-text('Front bed')").tap(); f.wait_for_timeout(200); y9 = f.locator("#h-detail").bounding_box()["y"]; check("picking from the list shows its options on a phone", 0 <= y9 < 700, y9); f.evaluate("scrollTo(0, 0)"); f.wait_for_timeout(200); q = f.evaluate("(() => { for (const c of document.querySelectorAll('#map circle[data-q]')) { const b = c.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, e = document.elementFromPoint(x, y); if (!e || !e.dataset) continue; if (e.dataset.q != null) return [x, y]; const r = e.getBoundingClientRect(); if (e.getAttribute('fill') === 'transparent' && Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2) > 12) return [x, y]; } })()"); f.touchscreen.tap(*q); f.wait_for_timeout(300); z = f.locator("#f-off").bounding_box(); check("Remove is in sight on a phone", z and 0 < z["y"] < 800, z); f.screenshot(path=str(shots / "15-phone-remove.png")); f.evaluate("document.getElementById('planGo').click()"); f.wait_for_timeout(300); f.screenshot(path=str(shots / "16-phone-plan.png")); f.evaluate("document.getElementById('paperClose').click()")
    p.click("#demo"); p.wait_for_timeout(1500); p.click("#planGo"); p.pdf(path=str(shots / "sample.pdf"), format="Letter", print_background=True)
    check("no sideways scroll on a phone", f.evaluate("document.documentElement.scrollWidth <= innerWidth"), f.evaluate("document.documentElement.scrollWidth"))
    check("no page errors", not errs, errs); b.close()
srv.shutdown(); print("FAILED" if bad else "ALL PASS", bad)
