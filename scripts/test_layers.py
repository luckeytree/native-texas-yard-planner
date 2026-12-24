"""A selected bed under locked trees can still be reshaped and moved."""
import json, pathlib, sys, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; ok = True
def check(n, g, d=""):
    global ok; ok = ok and bool(g); print(("PASS " if g else "FAIL ") + n + " : " + str(d))
Y = {"app": "yard-map", "v": 1, "objs": [{"type": "bed", "name": "Low bed", "mulch": 3, "soil": 0, "pts": [[0, 0], [16, 0], [16, 12], [0, 12]]}] + [{"type": "tree", "name": f"Crape myrtle {i}", "x": x, "y": 6, "r": 14, "evergreen": False, "locked": True} for i, x in enumerate((3, 13))]}
f = pathlib.Path(tempfile.mkdtemp()) / "y.json"; f.write_text(json.dumps(Y))
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={"width": 1366, "height": 768}); errs = []; g.on("pageerror", lambda e: errs.append(str(e))); g.goto((root / "site/yard-map.html").as_uri()); g.set_input_files("#open", str(f)); g.wait_for_timeout(500)
    pts = lambda n="Low bed": g.evaluate("n => { dispatchEvent(new Event('pagehide')); const o = JSON.parse(localStorage.getItem('yardMap')).objs.find(o => o.name === n); return o.pts || [o.x, o.y]; }", n)
    def drag(x, y, dx, dy): g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + dx, y + dy, steps=5); g.mouse.up()
    mid = lambda s: g.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }", s)
    g.click("#list button[data-pick]:has-text('Low bed')"); a = pts(); x, y = mid("#map [data-v='0']"); drag(x, y, -30, -20); c = pts(); check("a corner under a locked tree drags", c[0] != a[0] and c[1:] == a[1:], (a[0], c[0]))
    x, y = mid("#map [data-m='1']"); drag(x, y, 30, 0); check("a dot under a locked tree adds a corner", len(pts()) == 5)
    a = pts(); x, y = mid("#map polygon"); drag(x + 25, y + 30, 40, 0); c = pts(); check("the selected bed moves through a locked tree", all(abs((q[0] - p0[0]) - (c[0][0] - a[0][0])) < .01 for p0, q in zip(a, c)) and c[0][0] > a[0][0] + 1); check("the trees stayed put", pts("Crape myrtle 0") == [3, 6])
    if len(sys.argv) > 1: g.screenshot(path=sys.argv[1])
    x, y = mid("#map polygon"); g.mouse.click(x + 25, y + 30); check("a plain click still picks the tree", "Crape myrtle" in g.inner_text("#h-detail"), g.inner_text("#h-detail"))
    a = pts(); drag(x + 25, y + 30, 40, 0); check("with the tree picked, dragging moves the map only", pts() == a); g.click("#list button[data-lock]:left-of(:text('x'))") if False else None
    print("page errors:", errs or "none"); b.close()
sys.exit(0 if ok and not errs else 1)
