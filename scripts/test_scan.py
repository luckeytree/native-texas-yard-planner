"""End-to-end test of the guided scan with a pretend phone: a made-up skyline, a camera of known width, and motion
readings whose zero is 37 degrees off north with a noisy compass. Compares sun hours with the exact answer.
Usage: python scripts/test_scan.py [--shots DIR]"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
url = (root / (sys.argv[sys.argv.index("--page") + 1] if "--page" in sys.argv else "web/sky-reader.html")).as_uri()
shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)

PHONE = r"""(fov) => {
  const M = SkyMath, W = 240, H = 320, D = Math.PI / 180;
  // skyline height (degrees) by compass direction: house to the west, trees to the south-east, open north
  const line = az => 12 + (az > 230 && az < 310 ? 28 : 0) + (az > 95 && az < 170 ? 30 + 10 * Math.sin(az * 0.5) : 0) + 4 * Math.sin(az * D * 9);
  window.skyAt = (alt, az) => alt > line((az + 360) % 360);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
  let truth = M.orientationMatrix(0, 90, 0);
  const paint = () => {
    const im = cx.createImageData(W, H), f = H / 2 / Math.tan(fov / 2 * D), R = truth;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + .5 - W / 2) / f, v = -(y + .5 - H / 2) / f;
      const d = [R[0]*u+R[1]*v-R[2], R[3]*u+R[4]*v-R[5], R[6]*u+R[7]*v-R[8]], n = Math.hypot(...d);
      const alt = Math.asin(d[2] / n) / D, az = (Math.atan2(d[0], d[1]) / D + 360) % 360, j = (y * W + x) * 4;
      const g = 40 + 25 * Math.sin(az * .7) * Math.cos(alt * .9), c = skyAt(alt, az) ? [120, 170, 235] : [g, g + 12, g * .6];
      im.data[j] = c[0]; im.data[j+1] = c[1]; im.data[j+2] = c[2]; im.data[j+3] = 255;
    }
    cx.putImageData(im, 0, 0);
  };
  paint(); DeviceOrientationEvent.requestPermission = async () => 'granted';
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => cv.captureStream(30) }, configurable: true });
  let a = 0, b = 90, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  window.aim = (alt, az) => { a = -az; b = 90 + alt; truth = M.orientationMatrix(a, b, 0); paint(); };
  setInterval(() => {
    dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a + 37 + rnd(), beta: b + rnd(), gamma: rnd() }));
    dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: a + rnd() * 16, beta: b, gamma: 0, absolute: true }));
  }, 30);
}"""
ok = True
def check(name, good, detail):
    global ok; ok = ok and bool(good); print(("PASS " if good else "FAIL ") + name + " : " + str(detail))

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    def page():
        g = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        g.on("pageerror", lambda e: errors.append(str(e))); g.goto(url); return g
    for fov in (58, 72, 84):
        pg = page(); pg.evaluate(PHONE, fov)
        pg.fill("#latlon", "40.0, -90.0"); pg.dispatch_event("#latlon", "change")
        pg.click("#scanBtn"); pg.evaluate("aim(5, 140)"); pg.wait_for_timeout(700)
        if shots and fov == 72: pg.screenshot(path=str(shots / "scan-start.png"))
        dots = [(20, 140 + 36 * i) for i in range(10)] + [(60, 140 + 60 * i) for i in range(6)] + [(88, 140)]
        for n, (alt, az) in enumerate(dots):
            pg.evaluate(f"aim({alt}, {az % 360})")
            pg.wait_for_function(f"document.getElementById('scan').hidden || parseInt(document.getElementById('scanCount').textContent) >= {n + 1}", timeout=8000)
            if shots and fov == 72 and n == 4: pg.wait_for_timeout(150); pg.evaluate("aim(28, 330)"); pg.wait_for_timeout(150); pg.screenshot(path=str(shots / "scan-mid.png"))
        try: pg.wait_for_selector("#results .chart", timeout=20000)
        except Exception: print(errors, pg.evaluate("[document.getElementById('scan').hidden, document.getElementById('scanCount').textContent, document.getElementById('scanHint').textContent, document.getElementById('scanMsg').textContent, document.getElementById('results').innerText.slice(0,200)]")); raise
        pg.wait_for_timeout(500)
        got = pg.evaluate("[...document.querySelectorAll('#results tbody tr')].map(r => [...r.querySelectorAll('td')].slice(0, 2).map(c => +c.textContent))")
        want = pg.evaluate("""Array.from({length: 12}, (_, m) => { let s = 0; for (let t = 2.5; t < 1440; t += 5) {
            const q = SkyMath.solarPosition(SkyMath.dateFromSolarTime(new Date().getFullYear(), m + 1, 15, t / 60, -90), 40, -90);
            if (q.altitude > 0 && skyAt(q.altitude, q.azimuth)) s += 5; } return s / 60; })""")
        err = max(abs(g[0] - w) for g, w in zip(got, want))
        check(f"camera {fov} deg: width found", abs(int(pg.input_value('#scanFov')) - fov) <= 3, pg.input_value('#scanFov'))
        h = int(pg.input_value('#heading')); check("north found", min(abs(h - 323), abs(h - 37)) <= 4, h)
        check("sun hours within 0.5 h every month", err <= 0.5, f"worst {err:.2f}; got {[g[0] for g in got]}; exact {[round(w, 1) for w in want]}")
        check("nothing out of view", max(g[1] for g in got) <= 0.1, max(g[1] for g in got))
        if shots and fov == 72:
            pg.screenshot(path=str(shots / "after.png"), full_page=True)
        if fov == 72: # a later single photo must leave scan mode
            pg.evaluate("document.getElementById('onePhoto').open = true"); pg.set_input_files("#file", str(root / "web" / "test-sky.png")); pg.wait_for_timeout(800)
            check("photo after scan resets the lens panel", pg.evaluate("document.getElementById('scanOpts').hidden && !document.getElementById('photoOpts').hidden"), "")
        pg.close()
    pg = page(); pg.evaluate(PHONE, 70); pg.click("#scanBtn"); pg.evaluate("aim(20, 0)")
    pg.wait_for_function("parseInt(document.getElementById('scanCount').textContent) >= 1")
    for i in (1, 2): pg.evaluate(f"aim(20, {36*i})"); pg.wait_for_function(f"parseInt(document.getElementById('scanCount').textContent) >= {i+1}")
    pg.click("#scanDone"); pg.wait_for_timeout(2500)
    check("early finish warns", "skipped" in pg.inner_text("#scanMsg"), pg.inner_text("#scanMsg")); pg.close()
    for allow in (True, False):
        cx = b.new_context(viewport={"width": 390, "height": 844}, geolocation={"latitude": 40.0, "longitude": -90.0}, permissions=["geolocation"] if allow else [])
        pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e))); pg.goto(url); pg.evaluate(PHONE, 70)
        if not allow: pg.evaluate("void (navigator.geolocation.getCurrentPosition = (a, e) => setTimeout(() => e({ code: 1 }), 50))")
        if not allow: pg.evaluate("void (navigator.geolocation.watchPosition = (a, e) => setTimeout(() => e({ code: 1 }), 50))")
        pg.click("#scanBtn"); pg.evaluate("aim(20, 0)"); pg.wait_for_timeout(1200)
        check("location fills in from the scan" if allow else "location refused: scan carries on", (pg.input_value("#latlon") == "40.000000, -90.000000") if allow else (not pg.evaluate("document.getElementById('scan').hidden") and "Type it in" in pg.text_content("#locMsg")), pg.input_value("#latlon") + " | " + pg.text_content("#locMsg"))
        if allow: # the second spot must get its own location, and a typed one must win
            for move, typed, want in ((40.0002, None, "40.000200, -90.000000"), (40.0004, "41.5, -91.5", "41.5, -91.5")):
                pg.click("#scanCancel"); cx.set_geolocation({"latitude": move, "longitude": -90.0})
                if typed: pg.fill("#latlon", typed); pg.dispatch_event("#latlon", "change")
                pg.wait_for_timeout(300); pg.click("#scanBtn"); pg.wait_for_timeout(1500)
                check("typed location is kept" if typed else "next spot gets its own location", pg.input_value("#latlon") == want, pg.input_value("#latlon"))
        cx.close()
    pg = page(); pg.click("#scanBtn"); pg.wait_for_timeout(1500)
    check("no camera: clear message", pg.evaluate("document.getElementById('scan').hidden") and "photo below" in pg.inner_text("#scanMsg"), pg.inner_text("#scanMsg"))
    if shots: pg.screenshot(path=str(shots / "nocam.png"), full_page=True)
    print("page errors:", errors or "none"); b.close()
sys.exit(0 if ok and not errors else 1)
