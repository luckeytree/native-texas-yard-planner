"""Draw site/lesson-yard.jpg: Pearl's made-up yard from straight above, 120 by 84 ft, for the lesson on tracing a picture. Sizes match PEARL in web/lesson.js."""
import functools, http.server, json, pathlib, tempfile, threading
from playwright.sync_api import sync_playwright
from PIL import Image
root = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root / "site"))); threading.Thread(target=srv.serve_forever, daemon=True).start()
box = lambda a, b, c, d: [[a, b], [c, b], [c, d], [a, d]]
yard = {"app": "yard-map", "v": 1, "origin": {"lat": 32.82, "lon": -96.72}, "lawn": "bermuda", "noGuide": True, "objs": [
    {"id": 1, "type": "house", "name": "House", "tall": 14, "pts": box(-20.8, -12.8, 20.8, 14.8), "roofColor": "#7d6a5c"}, {"id": 2, "type": "patio", "name": "Drive", "surface": "stone", "pts": box(27, -1, 38, 39)}, {"id": 3, "type": "patio", "name": "Patio", "surface": "stone", "pts": box(-10, -26, 10, -14)},
    {"id": 4, "type": "patio", "name": "Walk", "surface": "stone", "pts": box(-2, 16, 2, 39)}, {"id": 5, "type": "fence", "name": "Fence", "tall": 6, "pts": [[-54, 0], [-54, -38], [54, -38], [54, 0]]}, {"id": 6, "type": "tree", "name": "Elm", "kind": "elm", "x": -34, "y": 14, "r": 15, "tall": 34},
    {"id": 7, "type": "line", "name": "Lot", "loop": True, "pts": box(-68, -50, 68, 50)}]}
f = pathlib.Path(tempfile.mkdtemp()) / "y.json"; f.write_text(json.dumps(yard), encoding="utf-8")
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]); g = b.new_context(viewport={"width": 1700, "height": 1100}).new_page(); g.goto(f"http://127.0.0.1:{srv.server_port}/yard-map.html"); g.wait_for_timeout(500)
    g.set_input_files("#open", str(f)); g.wait_for_timeout(600); g.click("#toView"); g.wait_for_selector("#view:not([hidden])", timeout=60000); g.wait_for_timeout(3000)
    g.evaluate("(() => { const s = __yardView.state; s.yaw = s.want = 0; s.tilt = 89.9; s.x = 0; s.z = 0; s.span = 120; __yardView.time(5, 11); __yardView.ask(); })()"); g.wait_for_timeout(1500)
    c = g.locator("#view").bounding_box(); t = root / "out" / "tmp" / "top.png"; t.parent.mkdir(parents=True, exist_ok=True); g.evaluate("document.getElementById('viewBar').style.visibility = 'hidden'"); g.screenshot(path=str(t), clip={"x": c["x"], "y": c["y"], "width": c["width"], "height": c["height"]}); b.close()
srv.shutdown(); im = Image.open(t).convert("RGB"); k = im.height / 120; w, h = 120 * k, 84 * k; x, y = im.width / 2, im.height / 2; print(im.size, w, h)
im.crop((round(x - w / 2), round(y - h / 2), round(x + w / 2), round(y + h / 2))).resize((1200, 840), Image.NEAREST).save(root / "site" / "lesson-yard.jpg", quality=88)
