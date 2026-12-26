"""Learn page and plant quiz. python scripts/test_learn.py [--shots DIR]"""
import functools, http.server, json, pathlib, re, sys, threading
from pagewait import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; shots = pathlib.Path(sys.argv[2]) if "--shots" in sys.argv else None
if shots: shots.mkdir(parents=True, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(root / __import__("os").environ.get("YARD_SITE", "site")))); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f"http://127.0.0.1:{srv.server_port}/"
bad = 0
def check(n, ok, more=""):
    global bad; bad += not ok; print("ok  " if ok else "FAIL", n, "" if ok else more)
YARD = {"objs": [{"type": "bed", "pts": [[0, 0], [9, 0], [9, 9]], "plants": ["sage", "bluestem", "nope"]}, {"type": "bed", "pts": [], "own": [{"k": "winecup", "x": 1, "y": 1}, {"k": "winecup", "x": 2, "y": 1}], "plants": ["muhly"]}, {"type": "fence", "own": [{"k": "crossvine", "x": 0, "y": 0}]}, {"type": "tree", "name": "Live oak", "x": 0, "y": 0, "r": 9}, {"type": "tree", "kind": "crape", "name": "Tree", "x": 0, "y": 0, "r": 9}, None]}
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": 1280, "height": 860}); g = c.new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e))); missing = []; c.on("response", lambda r: missing.append(r.url) if r.status >= 400 and "favicon" not in r.url else None)
    snap = lambda n, page=None: shots and (page or g).screenshot(path=str(shots / (n + ".png")))
    st = lambda: g.evaluate("__quiz.state()")
    g.goto(U + "quiz.html"); check("no yard: natives only, with a way to add one", g.locator("[data-go]").count() == 1 and g.locator("main p a[href='yard-map.html']").count() == 1); snap("q0-start")
    n = g.evaluate("""()=>{const out={few:[],twin:[],shots:[],leak:[],nolook:0};const Q=__quiz;PlantData.forEach(p=>{for(let t=0;t<12;t++){const o=Q.others(p.key);if(new Set(o.concat(p.key)).size!==4)out.few.push(p.key);const G=o.concat(p.key).map(k=>YardPlants.any(k).sci.split(' ')[0]);if(new Set(G).size!==4)out.twin.push(p.key+':'+o)}
      out.shots.push(Q.shot(p.key,0),Q.shot(p.key,1));if(Q.shot(p.key,0)===Q.shot(p.key,1))out.few.push(p.key);const C=Q.clue(p.key).toLowerCase().split(/[^a-z]+/);if(C.length<4||p.name.toLowerCase().split(/[^a-z]+/).some(w=>w.length>2&&w!=='flower'&&w!=='and'&&C.includes(w)))out.leak.push(p.key);if(/[{}]|undefined/.test(Q.look(p.key)+Q.seen(p.key,0)+Q.seen(p.key,1)))out.leak.push(p.key)});return out}""")
    check("every plant gets four different names from four genera", not n["few"] and not n["twin"], (n["few"][:5], n["twin"][:5])); check("no clue gives the name away", not n["leak"], n["leak"])
    gone = [s for s in n["shots"] if not (root / __import__("os").environ.get("YARD_SITE", "site") / s).exists()]; check("every quiz photo exists", not gone, gone[:5])
    g.evaluate("y=>localStorage.setItem('yardMap',JSON.stringify(y))", YARD); g.goto(U + "quiz.html"); m = g.evaluate("__quiz.mine"); check("finds bed, fence and tree plants once each", sorted(m) == sorted(["sage", "bluestem", "winecup", "crossvine", "liveoak", "crape"]), m); snap("q1-start-mine")
    g.click("[data-go=mine]"); d = st()["deck"]; check("eight plants, mine first, natives fill in", len(d) == 8 and all(k in d for k in m), d); snap("q2-ask")
    check("the photo's alt text doesn't tell", g.locator(".shot img").get_attribute("alt").startswith("The plant to name")); check("focus is on the question", g.evaluate("document.activeElement.id") == "h")
    names = [];
    for i in range(8):
        k = st()["line"][st()["at"]]["k"]; name = g.evaluate("k=>YardPlants.any(k).name", k)
        if i == 0 and g.locator("[data-clue]").count(): g.click("[data-clue]"); check("a clue opens", len(g.inner_text(".clue")) > 10); snap("q3-clue")
        if i in (1, 4): g.locator(f"[data-pick]:not([data-pick={k}])").first.click(); check("a miss names it and shows both", name.lower() in g.inner_text("h2").lower() and g.locator(".pair").count() == 2 and "again at the end" in g.inner_text("main"), g.inner_text("h2")); snap(f"q4-miss{i}"); names.append(k)
        else: g.click(f"[data-pick={k}]"); check("a hit says yes", g.inner_text("h2").startswith("Yes"), g.inner_text("h2")); i == 2 and snap("q5-right")
        g.click("[data-next]")
    check("the two misses come back", "Try again, 1 of 2" in g.inner_text("main") and [q["k"] for q in st()["line"][8:]] == names); snap("q6-again"); a = g.locator(".shot img").get_attribute("src"); check("with a different photo", a == g.evaluate("k=>__quiz.shot(k,1)", names[0]))
    g.click(f"[data-pick={names[0]}]"); g.click("[data-next]"); g.locator(f"[data-pick]:not([data-pick={names[1]}])").first.click(); check("a second miss doesn't loop", "See your garden" in g.inner_text("main")); g.click("[data-next]"); t = g.inner_text("main"); check("the end is honest", "Your quiz garden" in t and " of 8" not in t and "second try" not in t and g.locator(".grid li").count() == 2, t[:200]); shots and g.screenshot(path=str(shots / "q7-end.png"), full_page=True)
    check("misses are remembered", sorted(g.evaluate("Object.keys(JSON.parse(localStorage.plantQuiz))")) == sorted(names)); g.click("[data-go=natives]"); check("play natives next", len(st()["deck"]) == 8)
    for i in range(8): g.click(f"[data-pick={st()['line'][st()['at']]['k']}]"); g.click("[data-next]")
    check("all right fills the bed", g.inner_text("h1") == "Your quiz garden" and "you named every one" in g.inner_text("main")); snap("q8-full")
    for junk in ("{", "[]", '{"objs":5}', '{"objs":[{"type":"bed","own":[null,{"k":"__proto__"}]}]}'):
        g.evaluate("j=>{localStorage.setItem('yardMap',j);localStorage.setItem('plantQuiz',j)}", junk); g.goto(U + "quiz.html?of=mine"); check("broken save " + junk[:12], g.locator("[data-go=natives]").count() == 1)
    g.route("**/plants/*.jpg", lambda r: r.abort()); g.goto(U + "quiz.html?of=natives"); g.wait_for_timeout(300); check("no photo: our drawing instead", g.locator(".shot img.drawn").count() == 1); snap("q9-nophoto"); g.unroute("**/plants/*.jpg")
    # keyboard only
    g.goto(U + "quiz.html?of=natives"); g.keyboard.press("Tab"); g.keyboard.press("Enter"); check("one Tab and Enter answers", g.locator("[data-next]").count() == 1)
    g.goto(U + "learn.html"); g.wait_for_timeout(300); t = g.inner_text("main"); check("learn page is filled in", "natives on our list feed caterpillars" in t and "See all" in t and "undefined" not in t and "{" not in t); check("eight deer pictures", g.locator("#deerPics li").count() == 8)
    dead = g.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].filter(a=>!document.getElementById(a.getAttribute('href').slice(1))).map(a=>a.href)"); check("no dead jumps", not dead, dead); used = set(map(int, re.findall(r"#s(\d+)", g.inner_html("main")))); check("every source is used", used == set(range(1, g.locator("#srcs li").count() + 1)), used)
    c.grant_permissions(["clipboard-read", "clipboard-write"]); g.click("#copy"); g.wait_for_timeout(200); check("the note copies", "202.007" in g.evaluate("navigator.clipboard.readText()") and g.inner_text("#copied") == "Copied."); shots and g.screenshot(path=str(shots / "l1.png"), full_page=True)
    for w in (320, 390):
        f = c.new_page(); f.set_viewport_size({"width": w, "height": 844}); f.goto(U + "quiz.html"); f.evaluate("y=>localStorage.setItem('yardMap',JSON.stringify(y))", YARD); f.goto(U + "quiz.html?of=mine"); f.wait_for_timeout(300); check(f"quiz fits {w} wide", f.evaluate("document.documentElement.scrollWidth") <= w); bot = f.locator(".picks li").last.bounding_box(); check(f"all four names show without scrolling at {w}", bot["y"] + bot["height"] < 844, bot); snap(f"p{w}-ask", f); f.locator("[data-pick]").first.click(); snap(f"p{w}-answer", f)
        f.goto(U + "learn.html"); f.wait_for_timeout(300); check(f"learn fits {w} wide", f.evaluate("document.documentElement.scrollWidth") <= w); w == 390 and shots and f.screenshot(path=str(shots / "l2.png"), full_page=True); f.close()
    # every plant's name fits under the garden: each piece between spaces and allowed hyphens is narrower than its column
    f = c.new_page(); f.goto(U + "quiz.html?of=natives"); f.click("[data-pick]"); f.wait_for_timeout(100)
    for big in (0, 1, 2):
      f.evaluate("b=>localStorage.setItem('yard-see-v1',JSON.stringify({big:b}))", big); f.reload(); f.click("[data-pick]"); f.wait_for_timeout(100)
      for w in (320, 360, 375, 389, 390, 480, 540, 541, 600, 760, 761, 768, 899, 939, 940, 1000, 1280):
        f.set_viewport_size({"width": w, "height": 800}); cut = f.evaluate("""()=>{const e=document.querySelector('.names span'),s=getComputedStyle(e),x=document.createElement('canvas').getContext('2d');x.font=s.fontSize+' '+s.fontFamily;const room=e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),soft=s.hyphens!=='none';
          return PlantData.flatMap(p=>(soft?__quiz.splits(p.name,'- '):p.name).split(/ |(?<=-)/)).filter(t=>x.measureText(t).width>room)}"""); check(f"names fit at {w}, text size {big}", not cut, cut)
    f.evaluate("localStorage.removeItem('yard-see-v1')")
    f.close()
    for w, h in ((390, 700), (390, 844), (320, 568), (320, 640), (640, 400), (1280, 700)):  # answers and Next in sight, small phones and 200% zoom included
        f = c.new_page(); f.set_viewport_size({"width": w, "height": h}); f.goto(U + "quiz.html?of=natives"); f.wait_for_timeout(300); x = f.locator(".picks li").last.bounding_box(); check(f"answers in sight {w}x{h}", x["y"] + x["height"] <= h, x); snap(f"s{w}x{h}-ask", f)
        k = f.evaluate("__quiz.state().deck[0]"); f.locator(f"[data-pick]:not([data-pick={k}])").first.click(); f.wait_for_timeout(700); x = f.locator("[data-next]").bounding_box(); check(f"Next in sight {w}x{h}", x["y"] + x["height"] <= h, x); check(f"no sideways {w}x{h}", f.evaluate("document.documentElement.scrollWidth") <= w); snap(f"s{w}x{h}-wrong", f); f.close()
    for u in ("yard-map.html", "plant.html", "plant.html?p=sage"): g.goto(U + u); g.wait_for_timeout(300); check("a way to Learn from " + u, g.locator("a[href='learn.html']").count() >= 1)
    check("no page errors", not errs, errs[:3]); check("nothing missing", not [m for m in missing], missing[:4]); b.close()
srv.shutdown(); print("failures:", bad); sys.exit(bool(bad))
