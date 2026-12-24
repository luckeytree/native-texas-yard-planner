"""Does the sun layer get the right answer? Builds a pretend yard whose true sun hours are known, including a tall tree next
door that is NOT drawn, takes pretend scans in December with the trees bare, and compares the layer with the truth.
Usage: python scripts/test_sun_model.py"""
import pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = r"""() => {
  const S = SunModel, K = SkyMath, lat = 40, lon = -90, out = {};
  const house = { id: 1, type: 'house', pts: [[-25, -20], [25, -20], [25, 15], [-25, 15]] };
  const oak = { id: 2, type: 'tree', x: -20, y: 45, r: 12, evergreen: true }, maple = { id: 3, type: 'tree', x: 28, y: 50, r: 10, evergreen: false };
  const fence = { id: 4, type: 'fence', tall: 6, pts: [[-45, 15], [-45, 80], [45, 80], [45, 15]] };
  const hidden = { id: 5, type: 'tree', x: 0, y: 105, r: 16, evergreen: true };
  const drawn = [house, oak, maple, fence], real = { 1: 24, 2: 34, 3: 26, 5: 55 }, truth = S.solids(drawn.concat(hidden), real);
  // one wall and one tree against hand geometry
  const wall = S.solids([{ id: 9, type: 'fence', tall: 11, pts: [[-50, 10], [50, 10]] }], {});
  out.wall = [40, 50].map(a => S.pass(wall, 0, 0, 1, S.toward(a, 180), true)); // 10 ft wall top seen from 10 ft away: 45 degrees
  out.north = S.pass(wall, 0, 0, 1, S.toward(10, 0), true);
  const eye = (x, y, name) => { const W = 360, px = new Uint8Array(W * W), cam = { heading: 0, mirror: false, lens: { type: 'fish', fov: 180, circlePct: 100 } };
    let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const s = K.pixelToSky(i + .5, j + .5, { W, H: W, ...cam }); if (s.inView) px[j * W + i] = rnd() < S.pass(truth, x, y, S.PHONE_Z, S.toward(s.altitude, s.azimuth), false) ? 255 : 0; }
    return { x, y, name, W, H: W, px, cam, leaves: false }; };
  const eyes = [eye(0, 40, 'a'), eye(-30, 30, 'b'), eye(35, 30, 'c'), eye(0, 70, 'd'), eye(-32, 65, 'e')];
  const times = S.sunTimes(lat, lon, 2026), fit = S.fitHeights(drawn, eyes); out.fit = fit;
  const list = S.solids(drawn, fit), miss = S.misses(list, eyes, times), bare = S.solids(drawn, {}), none = [];
  const seasons = { grow: [4,5,6,7,8,9], summer: [6,7,8], winter: [12,1,2] }; out.err = {}; out.noScan = {};
  const spots = []; for (let x = -40; x <= 40; x += 8) for (let y = 20; y <= 76; y += 8) spots.push([x, y]);
  for (const [k, ms] of Object.entries(seasons)) { let e = 0, b = 0, w = 0;
    for (const [x, y] of spots) { const t = S.average(S.hoursAt(x, y, 1, truth, times, none, [], -1), ms), d = Math.abs(S.average(S.hoursAt(x, y, 1, list, times, eyes, miss, -1), ms) - t); e += d; w = Math.max(w, d); b += Math.abs(S.average(S.hoursAt(x, y, 1, bare, times, none, [], -1), ms) - t); }
    out.err[k] = [e / spots.length, w]; out.noScan[k] = b / spots.length; }
  out.check = S.check(eyes, times, list, miss, false); out.alone = S.check(eyes, times, bare, null, false, true);
  const h = S.hoursAt(0, 40, 1, [], times, [], [], -1); out.open = [h[5], h[11]];
  const t0 = performance.now(); let c = 0; for (let x = -45; x < 45; x += 2) for (let y = 15; y < 80; y += 2) { S.hoursAt(x, y, 1, list, times, eyes, miss, -1); c++; } out.speed = [c, performance.now() - t0];
  return out; }"""
ok = True
def check(name, good, detail=""):
    global ok; ok = ok and bool(good); print(("PASS " if good else "FAIL ") + name + " : " + str(detail))
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((root / __import__("os").environ.get("YARD_SITE", "site") / "yard-map.html").as_uri()); r = pg.evaluate(JS)
    check("a wall blocks low sun and not high sun", r["wall"] == [0, 1] and r["north"] == 1, r["wall"])
    check("open ground gets the whole day", 14.5 < r["open"][0] < 15.2 and 8.9 < r["open"][1] < 9.6, r["open"])
    f = r["fit"]; print("     true heights house 24, oak 34, maple 26; worked out", f)
    check("heights from scans are close", abs(f.get("1", 18) - 24) <= 6 and abs(f.get("2", 28.8) - 34) <= 7, "")
    for k, (m, w) in r["err"].items(): check(f"{k}: average miss under 1 h, and better than the drawing alone", m < 1 and m <= r["noScan"][k] + .05, f"average {m:.2f} h, worst {w:.2f} h; drawing alone {r['noScan'][k]:.2f} h")
    check("self-check runs", r["check"]["mean"] < 2, [(q["name"], round(q["off"], 2)) for q in r["check"]["all"]])
    check("drawing alone does worse at the scans than with the scans", r["alone"]["mean"] > r["check"]["mean"], (round(r["alone"]["mean"], 2), round(r["check"]["mean"], 2)))
    print("     speed:", r["speed"][0], "spots in", round(r["speed"][1]), "ms"); print("page errors:", errs or "none"); b.close()
sys.exit(0 if ok and not errs else 1)
