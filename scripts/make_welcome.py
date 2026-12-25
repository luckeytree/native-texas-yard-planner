"""Draw web/welcome.jpg, the picture on the first screen: the sample yard in View, in summer.
Usage: YARD_SITE=out/try python scripts/make_welcome.py [out.jpg]"""
import functools, http.server, io, os, pathlib, sys, threading
from PIL import Image
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "web" / "welcome.jpg"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / os.environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); g = b.new_page(viewport={"width": 1500, "height": 1150}); g.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort())
    g.goto(f"http://127.0.0.1:{srv.server_port}/yard-map.html"); g.evaluate("document.getElementById('demo').click()"); g.wait_for_timeout(500); g.click("#toView"); g.wait_for_timeout(9000)
    g.wait_for_timeout(3000)
    im = Image.open(io.BytesIO(g.locator("#view").first.screenshot())).convert("RGB"); print(im.size, g.evaluate("[...document.querySelectorAll('.viewBar select,.viewBar input')].map(e=>e.id+'='+e.value)")); im = im.crop((14, 96, 836, 690)); im.save(out, quality=84, optimize=True, progressive=True); print(out, out.stat().st_size); b.close()
