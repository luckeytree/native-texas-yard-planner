"""Draw the picture for each garden look in View, from a real suggested bed. python scripts/make_looks.py [look ...] writes web/looks/*.jpg. Needs a built copy (YARD_SITE)."""
import functools, http.server, io, json, os, pathlib, sys, threading
from PIL import Image
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; to = root / "web" / "looks"; to.mkdir(exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"
W, D = 22, 9; P = [[0, 0], [W, 0], [W, D], [0, D]]; CURVE = [[0, 1], [6, 0], [14, 0], [22, 1.5], [22, 8], [16, 10], [9, 8.5], [3, 10], [0, 8.5]]
ROLL = json.loads(os.environ.get("ROLLS", "{}"))
SET = {"meadow": dict(sun=8, month="10", pts=P, roll=2), "ribbons": dict(sun=8, month="7", pts=CURVE, roll=1), "calm": dict(sun=6, month="4", pts=P, roll=0, cover="gravel"), "woods": dict(sun=3.5, month="4", pts=CURVE, roll=1), "neat": dict(sun=8, month="7", pts=P, roll=2), "thicket": dict(sun=6.5, month="7", pts=CURVE, roll=1)}
MAKE = """([k, s]) => { const back = [[[-6, -2], [28, -2]]], r = YardSuggest.suggest({ pts: s.pts, list: YardPlants.LIST, sun: s.sun, spots: null, place: { zone: '8b', region: { state: 'TX', l3: '32' }, soil: { kind: 'clay' } }, inGround: true, natives: true, style: k, roll: s.roll, skip: [], backs: back });
  const objs = [{ id: 1, type: 'bed', name: 'Bed', pts: s.pts, mulch: 3, soil: 0, cover: s.cover || 'mulch', own: r.own, plants: r.plants }, { id: 2, type: 'fence', name: 'Fence', tall: 6, pts: [[-8, -2.5], [30, -2.5]] }];
  if (k === 'woods') objs.push({ id: 3, type: 'tree', name: 'Oak', x: -7, y: -9, r: 11, tall: 30, kind: 'liveoak' }, { id: 4, type: 'tree', name: 'Oak', x: 27, y: -10, r: 11, tall: 30, kind: 'liveoak' });
  localStorage.setItem('yardMap', JSON.stringify({ v: 1, blank: true, noGuide: true, objs })); return r.plants.join(' ') + ' : ' + r.own.length; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    for k in sys.argv[1:] or SET:
        s = {**SET[k], **({"roll": ROLL[k]} if k in ROLL else {})}; g = b.new_page(viewport={"width": 1500, "height": 900}); g.set_default_timeout(6000); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g.goto(U + "yard-map.html"); g.wait_for_timeout(300)
        print(k, g.evaluate(MAKE, [k, s])); saved = g.evaluate("localStorage.getItem('yardMap')"); g.close(); c0 = b.new_context(viewport={"width": 1500, "height": 900}); c0.add_init_script("localStorage.setItem('yardMap', " + json.dumps(saved) + ")"); g = c0.new_page(); g.set_default_timeout(9000); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); g.goto(U + "yard-map.html"); g.wait_for_timeout(500); g.click("#toView"); g.wait_for_function("window.__yardView && __yardView.count() > 0", timeout=60000)
        g.select_option("#vWhen", s["month"]); g.evaluate("(() => { const s = __yardView.state; s.span = 26; s.yaw = s.want = 0; s.tilt = 30; s.x = 11; s.z = 3.4; __yardView.ask(); })()"); g.wait_for_timeout(1500)
        im = Image.open(io.BytesIO(g.locator("#view").screenshot())).convert("RGB"); w, h = im.size; im.save(root / f"out/tmp/look-{k}.png"); c = int(min(w, h * 1.6) * 0.75); d = int(c / 1.6); y = int(h * 0.42); im = im.crop(((w - c) // 2, y - d // 2, (w + c) // 2, y - d // 2 + d)).resize((480, 300), Image.LANCZOS); im.save(pathlib.Path(os.environ.get("LOOKS_TO", to)) / f"{k}.jpg", quality=82, optimize=True); g.close()
    b.close()
