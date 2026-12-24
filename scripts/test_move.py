"""Bringing saved yards to a new web address, and saving or opening several at once. Builds an old copy and a new copy on two ports. python scripts/test_move.py"""
import functools, http.server, json, os, pathlib, re, shutil, subprocess, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; bad = 0
def check(n, ok, why=""):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + n, "" if ok else why)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = []
for d in ("out/mv/old", "out/mv/new", "out/mv/bad"):
    (root / d).mkdir(parents=True, exist_ok=True); s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(root / d))); threading.Thread(target=s.serve_forever, daemon=True).start(); S.append(f"http://127.0.0.1:{s.server_port}/")
OLD, NEW, BAD = S; mk = lambda d, **e: subprocess.Popen([sys.executable, "scripts/build_site.py"], cwd=root, env={**os.environ, "YARD_SITE": d, **e}, stdout=subprocess.DEVNULL)
for p in (mk("out/mv/old", YARD_MOVE_TO=NEW, YARD_MOVED_FROM=""), mk("out/mv/new", YARD_MOVED_FROM=OLD, YARD_MOVE_TO="")): assert p.wait() == 0
yard = lambda n, k: {"v": 1, "name": n, "origin": {"lat": 32.8, "lon": -96.7}, "objs": [{"id": 1, "type": "bed", "name": "B", "pts": [[0, 0], [10 + k, 0], [10 + k, 6], [0, 6]], "mulch": 3}]}
with sync_playwright() as pw:
    br = pw.chromium.launch(); c = br.new_context(accept_downloads=True); c.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); errs = []; c.on("page", lambda g: g.on("pageerror", lambda e: errs.append(str(e))))
    g = c.new_page(); g.goto(OLD + "sw.js"); g.evaluate("([a,b])=>{localStorage.setItem('yardMap',JSON.stringify(a));localStorage.setItem('yardShelf',JSON.stringify([{id:'y1',when:1,doc:b}]));localStorage.setItem('skySpots',JSON.stringify([{t:1}]))}", [yard("Front", 0), yard("Mom", 5)])
    g.goto(OLD + "yard-map.html"); g.wait_for_url("**/move.html"); check("the old map stops to offer the move", "2 yards" in g.inner_text("#p"), g.inner_text("#p"))
    with c.expect_page() as n: g.click(".btn.primary")
    w = n.value; w.wait_for_selector("text=2 yards came over"); g.wait_for_selector("text=Done."); check("both sides say it's done", True)
    w.click(".btn.primary"); w.wait_for_selector("#homeBox[open]"); t = w.inner_text("#homeBox"); check("both yards are on the new site", "2 yards are here" in t and "Front" in t and "Mom" in t, t); w.wait_for_timeout(500)
    G = lambda p, k: p.evaluate("k=>JSON.parse(localStorage.getItem(k))", k); check("one is open, the other is listed, and scans came too", G(w, "yardMap")["name"] == "Front" and [y["doc"]["name"] for y in G(w, "yardShelf")] == ["Mom"] and len(G(w, "skySpots")) == 1 and G(w, "yardIncoming") is None, (G(w, "yardMap"), G(w, "yardShelf")))
    check("nothing was taken from the old site", len(G(g, "yardShelf")) == 1 and G(g, "yardMap")["name"] == "Front")
    # doing it again adds nothing
    g.goto(OLD + "move.html"); w.close()
    with c.expect_page() as n: g.click(".btn.primary")
    w = n.value; w.wait_for_selector("text=came over"); w.click(".btn.primary"); w.wait_for_selector("#homeBox[open]"); w.wait_for_timeout(400); check("moving twice doesn't double them", "already here" in w.inner_text("#homeBox") and len(G(w, "yardShelf")) == 1, w.inner_text("#homeBox"))
    # a stranger's page can't send yards in, or get them out
    (root / "out/mv/bad/x.html").write_text(f"<button onclick=\"w=window.open('{NEW}move.html');v=window.open('{OLD}move.html');got=[];onmessage=e=>got.push(e.data);setInterval(()=>{{w.postMessage({{yard:'here',yardMap:{json.dumps(yard('Evil', 9)).replace(chr(34), chr(39))}}},'*');v.postMessage({{yard:'ready'}},'*')}},200)\">x</button>", encoding="utf-8")
    b = c.new_page(); b.goto(BAD + "x.html"); b.click("button"); b.wait_for_timeout(1800); check("another site can't push yards in or pull them out", G(w, "yardIncoming") is None and b.evaluate("got.length") == 0, b.evaluate("got"))
    # links to other pages go straight across
    g.goto(OLD + "plant.html?p=susan"); g.wait_for_url(NEW + "plant.html?p=susan"); check("a plant link goes straight to the new site", True); g.goto(OLD + "yard-map.html#d=abc"); g.wait_for_url(NEW + "yard-map.html**"); check("a shared design link does too", True)
    g.goto(OLD + "move.html"); g.click("text=Open my yards here"); g.wait_for_selector("#toHome"); check("they can stay on the old one", g.url.endswith("yard-map.html"))
    # save all, open all
    w.reload(); w.click("#toHome")
    with w.expect_download() as d: w.click("[data-to=all]")
    f = root / "out/mv/all.json"; d.value.save_as(str(f)); check("the file holds both yards", len(json.loads(f.read_text(encoding="utf-8"))["yards"]) == 2)
    c2 = br.new_context(); c2.route(lambda u: "127.0.0.1" not in u, lambda r: r.abort()); h = c2.new_page(); h.on("pageerror", lambda e: errs.append(str(e))); h.goto(NEW + "learn.html"); h.evaluate("a=>localStorage.setItem('yardMap',JSON.stringify(a))", yard("Mine", 20)); h.goto(NEW + "yard-map.html"); h.set_input_files("#open", str(f)); h.wait_for_timeout(700)
    check("opening it adds both and keeps the yard that was there", G(h, "yardMap")["name"] == "Front" and sorted(y["doc"]["name"] for y in G(h, "yardShelf")) == ["Mine", "Mom"] and "2 yards added" in h.inner_text("#saveMsg"), (G(h, "yardMap").get("name"), [y["doc"]["name"] for y in G(h, "yardShelf")], h.inner_text("#saveMsg")))
    h.set_input_files("#open", str(f)); h.wait_for_timeout(500); check("opening it again adds nothing", len(G(h, "yardShelf")) == 2 and "already" in h.inner_text("#saveMsg"), h.inner_text("#saveMsg"))
    solo = root / "out/mv/solo.json"; put = lambda y: (solo.write_text(json.dumps({**y, "app": "yard-map"}), encoding="utf-8"), h.set_input_files("#open", str(solo)), h.wait_for_timeout(500)); shelf = lambda: next(y["doc"] for y in G(h, "yardShelf") if y["doc"]["name"] == "Mom"); mom = shelf(); put(mom)
    check("opening a yard you already have opens it", G(h, "yardMap")["name"] == "Mom" and len(G(h, "yardShelf")) == 2 and "Yard opened" in h.inner_text("#saveMsg"), h.inner_text("#saveMsg")); put(mom); check("opening the one on screen says so", "already have that yard open" in h.inner_text("#saveMsg"), h.inner_text("#saveMsg"))
    front = next(y["doc"] for y in G(h, "yardShelf") if y["doc"]["name"] == "Front"); put(front); newer = json.loads(json.dumps(mom)); newer["objs"][0]["name"] = "Renamed since"; put(newer); check("a newer copy comes in beside the old one", len(G(h, "yardShelf")) == 3 and G(h, "yardMap")["objs"][0]["name"] == "Renamed since", len(G(h, "yardShelf"))); put(front)
    h.evaluate("()=>{let s='x'.repeat(1<<20),i=0;try{for(;;)localStorage.setItem('f'+i++,s)}catch(e){}s='x'.repeat(1<<10);try{for(;;)localStorage.setItem('g'+i++,s)}catch(e){}}"); one = root / "out/mv/one.json"; big = {**yard("Big", 33), "app": "yard-map"}; big["objs"] += [{**big["objs"][0], "id": i, "name": "b" * 30} for i in range(2, 60)]; one.write_text(json.dumps(big), encoding="utf-8"); was = G(h, "yardShelf"); h.set_input_files("#open", str(one)); h.wait_for_timeout(500)
    check("a full browser says so and loses nothing", "out of room" in h.inner_text("#saveMsg") and G(h, "yardShelf") == was and G(h, "yardMap")["name"] == "Front", h.inner_text("#saveMsg"))
    check("no page errors", not errs, errs[:3]); br.close()
sys.exit(1 if bad else 0)
