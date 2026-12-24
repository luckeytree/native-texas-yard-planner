"""After it's planted: dates, how plants are doing, notes, the calendar file, and nothing private in a shared link. python scripts/test_grow.py [--shots DIR]"""
import datetime, functools, http.server, json, os, pathlib, re, sys, tempfile, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None; ok = True
if shots: shots.mkdir(parents=True, exist_ok=True)
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d)[:300])
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{srv.server_port}/yard-map.html"
bed = {"id": 2, "type": "bed", "name": "Back; bed, one", "mulch": 3, "soil": 0, "light": "shade", "pts": [[10, 45], [30, 45], [30, 53], [10, 53]], "own": [{"k": "coneflower", "x": 13, "y": 49}, {"k": "coneflower", "x": 16, "y": 49}, {"k": "sage", "x": 22, "y": 49}, {"k": "bluebonnet", "x": 27, "y": 49}, {"k": "turkscap", "x": 19, "y": 47}]}
evil = {"at": "2026-10", "how": {"coneflower": "good", "nope": "good", "sage": "<img>"}, "notes": [{"d": "2026-10-04", "t": "<img src=x onerror=window.bad=1>hi"}, {"d": "yesterday", "t": "no"}, {"d": "2026-10-05"}]}
yard = lambda **k: {"app": "yard-map", "v": 1, "origin": {"lat": 32.78, "lon": -96.8}, "noGuide": True, "objs": [{"id": 1, "type": "house", "name": "House", "tall": 18, "pts": [[0, 0], [50, 0], [50, 30], [0, 30]]}, dict(bed, **k)]}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium"); errs = []; tmp = pathlib.Path(tempfile.mkdtemp())
    def start(d, w=1366, h=768, at="2026-12-24T12:00:00", **k):
        c = b.new_context(viewport={"width": w, "height": h}, accept_downloads=True, **k); c.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g = c.new_page(); g.clock.install(time=at); g.on("pageerror", lambda e: errs.append(str(e))); g.goto(url); f = tmp / "y.json"; f.write_text(json.dumps(d), encoding="utf-8"); g.set_input_files("#open", str(f)); g.clock.run_for(900); g.click('#list [data-pick="2"]'); g.clock.run_for(500); return g
    saved = lambda g: g.evaluate("(() => { for (const k of Object.keys(localStorage)) { try { const d = JSON.parse(localStorage[k]); if (d && d.objs) return (d.objs.find(o => o.id === 2 || o.type === 'bed') || {}).grow || null; } catch (e) {} } return 'none'; })()")
    for w, h, k in ((1366, 768, {}), (375, 667, {"has_touch": True, "is_mobile": True}), (320, 568, {"has_touch": True, "is_mobile": True})):
        t = f"{w}: "; g = start(yard(), w, h, **k); check(t + "closed until it's wanted", not g.evaluate("document.getElementById('growMore').open")); g.click("#growMore > summary"); g.fill("#f-planted", "2026-10"); g.dispatch_event("#f-planted", "change"); g.clock.run_for(900)
        check(t + "the date shows", "Planted in October 2026" in g.inner_text("#growMore summary"), g.inner_text("#growMore summary")); g.select_option("#hw-coneflower", "slow"); g.clock.run_for(200); r = g.inner_text("#growMore .grow li:has(#hw-coneflower)"); check(t + "struggling says what to check", "more sun" in r and "first year" in r, r)
        g.select_option("#hw-sage", "died"); g.clock.run_for(200); check(t + "a winter-brown plant may only be resting", "resting" in g.inner_text("#growMore .grow li:has(#hw-sage)"), g.inner_text("#growMore .grow li:has(#hw-sage)")); g.fill("#f-note", "Rabbits ate the <b>tops</b>"); g.click("#f-noteGo"); g.clock.run_for(900)
        check(t + "a note is kept as plain text", "December 24, 2026 Rabbits ate the <b>tops</b>" in g.inner_text("#growMore .notes"), g.inner_text("#growMore .notes")); s = saved(g); check(t + "saved with the map", s and s["at"] == "2026-10" and s["how"] == {"coneflower": "slow", "sage": "died"} and len(s["notes"]) == 1, s); check(t + "nothing runs off the side", g.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        if shots: g.locator("#growMore").screenshot(path=str(shots / f"grow-{w}.png"))
        g.click('[data-replace="sage"]'); g.clock.run_for(900); s = saved(g); check(t + "something else takes its place, with a note", "sage" not in s["how"] and "died" in s["notes"][0]["t"] and not g.locator("#hw-sage").count(), s["notes"][0]); g.click("#undo"); g.clock.run_for(900); s = saved(g); check(t + "one undo brings it back", s["how"].get("sage") == "died" and len(s["notes"]) == 1, s)
    link = g.evaluate("(async () => { const k = Object.keys(localStorage).find(k => { try { return JSON.parse(localStorage[k]).objs; } catch (e) { return 0; } }); return JSON.stringify(YardShare.slim(JSON.parse(localStorage[k]))); })()"); check("a shared link leaves notes and dates behind", "Rabbits" not in link and "2026-10" not in link and "coneflower" in link)
    g = start(yard(grow=evil)); g.click("#growMore > summary"); x = g.inner_text("#growMore"); check("a hostile file is cleaned", not g.evaluate("window.bad") and "hi" in x and "yesterday" not in x and g.input_value("#hw-sage") == "" and g.input_value("#hw-coneflower") == "good", x[:80])
    g.click('[data-note="0"]'); g.clock.run_for(300); check("a note can be deleted", not g.locator("[data-note]").count()); g.click("#careGo"); g.clock.run_for(400)
    with g.expect_download() as d: g.click("#paperCal")
    d.value.save_as(str(tmp / "c.ics")); raw = (tmp / "c.ics").read_bytes(); txt = raw.decode("utf-8"); L = txt.split("\r\n"); flat = txt.replace("\r\n ", ""); ev = flat.split("BEGIN:VEVENT")[1:]
    check("calendar file has the right shape", txt.startswith("BEGIN:VCALENDAR\r\nVERSION:2.0") and txt.endswith("END:VCALENDAR\r\n") and all(len(q.encode()) <= 75 for q in L) and b"\n" not in raw.replace(b"\r\n", b""), max(len(q.encode()) for q in L)); days = [re.search(r"DTSTART;VALUE=DATE:(\d{8})", e)[1] for e in ev]; check("every reminder is still ahead", all(q > "20261224" for q in days) and len(set(re.findall(r"UID:(.*)", flat))) == len(ev), days)
    wet = [e for e in ev if "water new plants" in e]; check("watering reminders stop after the first year", [re.search(r"DATE:(\d{6})", e)[1] for e in wet] == ["202704", "202705", "202706", "202707", "202708", "202709", "202710"] and not any("RRULE" in e for e in wet) and "Back\\; bed\\, one" in wet[0], [re.search(r"DATE:(\d{6})", e)[1] for e in wet]); check("the yearly ones repeat", all("RRULE:FREQ=YEARLY" in e for e in ev if "Yard job" in e)); check("it says what happened", "yard-care.ics" in g.inner_text("#paperMsg"), g.inner_text("#paperMsg"))
    if shots: g.screenshot(path=str(shots / "care.png")); (shots / "c.ics").write_bytes(raw)
    g.click('[data-page="plan"]'); check("only on the care page", g.is_hidden("#paperCal"))
    g = start(yard(plants=[], own=[])); check("an empty bed has nothing to track", not g.locator("#growMore").count()); check("no page errors", not errs, errs[:3]); b.close()
sys.exit(0 if ok else 1)
