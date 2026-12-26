"""Build the site: every page as one file, plus the 3D view. Names and web addresses come from web/brand.json."""
import base64, hashlib, html, json, os, pathlib, re, struct, subprocess, sys, zlib
root = pathlib.Path(__file__).resolve().parent.parent
brand = json.loads((root / "web" / "brand.json").read_text(encoding="utf-8"))
for k, v in (("moveTo", "YARD_MOVE_TO"), ("movedFrom", "YARD_MOVED_FROM")): brand[k] = os.environ.get(v, brand.get(k, "")).strip()  # tests set these
words = root / "private-words.txt"  # yours alone, never shared: one pattern a line that must not reach the site (your town, your name)
private = "|".join(w for w in words.read_text(encoding="utf-8").split("\n") if w.strip()) if words.exists() else None
def guard(text, where):
    for k in ("site", "source", "moveTo", "movedFrom"): text = text.replace(brand[k].strip() or "\0", "")  # the project's own public addresses
    bad = private and re.findall(private, text, re.I)
    if bad: sys.exit(f"private text left in {where}: {sorted(set(bad))[:5]}")
ART = ["..........", "...gg.....", "..gGGg.gg.", "..gGGggGGg", "...gGggGGg", "....gg.gg.", "....dg....", "....d.....", ".bbbbbbbb.", ".bBbbBbbb."]  # the site icon: a sprout, one letter a pixel
INK = {"g": "#2f6d3a", "G": "#7fb75a", "d": "#2f6d3a", "b": "#5c3f2a", "B": "#8a6445"}
ICON = '<link rel="icon" href="data:image/svg+xml,' + ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10' shape-rendering='crispEdges'>" + "".join(f"<rect x='{x}' y='{y}' width='1' height='1' fill='{INK[c]}'/>" for y, r in enumerate(ART) for x, c in enumerate(r) if c != ".") + "</svg>").replace("#", "%23").replace("<", "%3C").replace(">", "%3E") + '">'
def png(n):  # the same sprout as a picture, for a phone's home screen
    k = n * 3 // 4 // 10; off = (n - 10 * k) // 2; bg = (238, 243, 230); C = {c: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for c, v in INK.items()}
    rows = b"".join(b"\0" + b"".join(bytes(C.get(ART[(y - off) // k][(x - off) // k], bg) if 0 <= x - off < 10 * k and 0 <= y - off < 10 * k else bg) for x in range(n)) for y in range(n))
    part = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d)); return b"\x89PNG\r\n\x1a\n" + part(b"IHDR", struct.pack(">IIBBBBB", n, n, 8, 2, 0, 0, 0)) + part(b"IDAT", zlib.compress(rows, 9)) + part(b"IEND", b"")
KEEP = """<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon-180.png">
<script>if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]offline\\b/.test(location.search))) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* it only means no signal, no page */ }); });</script>"""  # web/sw.js keeps the pages for when there's no signal
def grow(css): return re.sub(r"(?<![\w-])font: ([^;}]*?)([\d.]+px)", r"font: \1calc(\2 * var(--big))", re.sub(r"font-size: ?([\d.]+px)", r"font-size: calc(\1 * var(--big))", css))  # every text size follows the Text size setting
GONE = """<script>(function () { // this address has been replaced: send people on, stopping first where they may have yards to bring
  var to = %s, page = location.pathname.split('/').pop(), stay = false, has = false; try { stay = !!sessionStorage.getItem('stayHere'); has = !!(localStorage.getItem('yardMap') || localStorage.getItem('yardShelf') || localStorage.getItem('skySpots')); } catch (e) { /* no storage, nothing to bring */ }
  if (stay) return; if (has && !/^#[ds]=/.test(location.hash) && /^(yard-map\\.html|index\\.html|)$/.test(page)) location.replace('move.html'); else location.replace(to + page + location.search + location.hash); })();</script>""" % json.dumps(brand["moveTo"]) if brand["moveTo"] else ""
TELL = bool(os.environ.get("YARD_TELL"))  # counts and problem reports, for a copy that has server/ behind it
COUNTS = '<section><h2>What we count</h2><div><p>We count how many people reach each step on the map, and how often a page breaks, so we know what to fix.</p><ul><li>A count holds the step, like "drew a bed", and the day. It leaves out your yard, your address and anything that says who you are.</li><li>To stop floods, we keep a scrambled form of your internet address for about a day.</li><li>If something breaks and you press <strong>Send this report</strong>, we get what the report shows and what you typed. We keep it for up to 90 days.</li></ul><p><label><input type="checkbox" id="counted"> Count my steps</label></p><p id="countSay" role="status"></p></div></section>'
ASKS = "nominatim.openstreetmap.org feature.geographic.texas.gov imagery.nationalmap.gov imagery.geographic.texas.gov elevation.nationalmap.gov services.arcgis.com overpass-api.de geodata.epa.gov data.rcc-acis.org sdmdataaccess.sc.egov.usda.gov phzmapi.org api.inaturalist.org".split()  # every outside service the map asks; the browser refuses any other
def safe(t):  # tells the browser to run only our own scripts, so a doctored link or file can't bring one in
    t = t.replace("\r\n", "\n"); sha = lambda s: "'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"; mine = [b for a, b in re.findall(r"(?s)<script([^>]*)>(.*?)</script>", t) if " src=" not in a]; m = 'id="yard-math"' in t
    census = ["'unsafe-hashes'", sha('function cb(d){parent.postMessage(JSON.stringify(d),"*")}'), sha("parent.postMessage('null','*')"), "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress"] if m else []  # the Census only answers as a script, so it runs in a sealed frame
    P = ["default-src 'none'", "script-src 'self' " + " ".join([sha(b) for b in mine] + census), "style-src 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "connect-src 'self'" + "".join(" https://" + h for h in ASKS if m), "worker-src 'self' blob:", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'", "object-src 'none'"] + (["frame-src 'self'"] if m else [])
    assert t.count('<meta charset="utf-8">') == 1; return t.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + "; ".join(P) + '">')
def icon(t):  # the last step for every page: its icon, offline copy, and the text and contrast settings
    see = lambda f: (root / "web" / f).read_text(encoding="utf-8"); t = t.replace("</style>", see("see.css") + "</style>", 1); t = re.sub(r"(?s)<style>.*?</style>", lambda m: grow(m[0]), t)
    return safe(t.replace("<title>", ("" if "Bring your yards along" in t else GONE) + ICON + "\n" + KEEP + "\n<script>\n" + see("oops.js").replace("/*SOURCE*/", brand["source"].strip().rstrip("/")).replace("/*STAMP*/", hashlib.sha256(t.encode()).hexdigest()[:8]) + "</script>\n" + ("<script>\n" + see("tell.js") + "</script>\n" if TELL else "") + "<script>\n" + see("see.js") + "</script>\n<title>", 1))
def about():  # the line every page ends with
    s = brand["source"].strip().rstrip("/"); n = html.escape(brand["project"].strip())
    return f'<strong>{n}</strong> is free, and anyone can help improve it. <a href="{s}/issues/new/choose">Suggest a plant or report a mistake</a> (you\'ll need a free GitHub account), or <a href="{s}">see the source code</a>. <a href="privacy.html">Your privacy</a>.' if s else f"<strong>{n}</strong> is free to use. <a href=\"privacy.html\">Your privacy</a>."
def nav(here):  # the same row, in the same order, at the top of every page
    at = lambda k: ' aria-current="page"' if here == k else ''
    return f'<nav class="nav" aria-label="Site"><a href="yard-map.html">Yard map</a><a href="plant.html"{at("plants")}>Plant list</a><a href="learn.html"{at("learn")}>Learn</a><button type="button" class="seeGo" data-see>Text size and contrast</button></nav>'
def named(t):  # the names and addresses from brand.json
    e = lambda k: html.escape(brand[k].strip()); t = t.replace("{{map}}", e("map")).replace("{{scanner}}", e("scanner"))
    t = re.sub(r"<!--NAV:?(\w*)-->", lambda m: nav(m[1]), t)
    return t.replace("<!--PROJECT-->", about()).replace("{{source}}", e("source").rstrip("/"))
h = (root / "web" / "sky-reader.html").read_text(encoding="utf-8")
b = h.index("})(typeof window !== 'undefined' ? window : globalThis);"); a = h.find("  // ---------- Self-test: window.__selfTest() ----------"); a = b if a < 0 else a
h = named(h[:a] + h[b:]); guard(h, "sun-scan.html")
if "selfTest" in h: sys.exit("the self-test is still in sun-scan.html")
out = root / os.environ.get("YARD_SITE", "site"); out.mkdir(exist_ok=True)  # YARD_SITE=out/try builds a copy to test without touching the live one
(out / "sun-scan.html").write_text(icon(h), encoding="utf-8", newline="\n"); print(out / "sun-scan.html", len(h))
# the map page shares the scanner's colors
css = h[h.index(":root {"):h.index("* { box-sizing")]
m = (root / "web" / "yard-map.src.html").read_text(encoding="utf-8").replace("/*TOKENS*/", css)
F = re.findall(r"^  (?:async )?function (\w+)\(", m, re.M); twice = [n for n in set(F) if F.count(n) > 1]; assert not twice, f"two functions share a name, so the second one wins: {twice}"
V = {n for l in re.findall(r"^  var ([^\n]+)", m, re.M) for n in re.findall(r"(?:^|, )(\w+)(?= = |,|;|$)", l)}; twice = sorted(V & set(F)); assert not twice, f"a variable took a function's name: {twice}"
i = h.index('<script id="sky-math">'); m = m.replace("<!--SUNMODEL-->", h[i:h.index("</script>", i)] + "</script>\n<script>\n" + (root / "web" / "sun-model.js").read_text(encoding="utf-8") + "</script>")
def W(f):
    t = (root / "web" / f).read_text(encoding="utf-8")
    return t + "".join((root / "web" / a.name).read_text(encoding="utf-8") for a in sorted((root / "web").glob("art-*.js"))) if f == "plants.js" else t  # the drawings, one file per family of plants
m = m.replace("<!--PLANTS-->", "<script>\n" + W("plant-data.js") + W("standins.js") + W("plant-ranges.js") + W("plant-ground.js") + W("pot-data.js") + W("plants.js") + W("place.js") + W("ground.js") + W("rain.js") + W("soil.js") + W("plant-wild.js") + W("gardens.js") + W("styles.js") + W("trips.js") + W("keep.js") + W("stuck.js") + (W("account.js") if os.environ.get("YARD_ACCOUNTS") else "") + W("suggest.js") + W("pots.js") + W("prep.js") + W("turf.js") + W("share.js") + W("sample-yard.js") + W("lesson.js") + W("care.js") + W("go-see.js") + W("grow.js") + W("paper.js") + "</script>")
# the site's bare address opens the planner, and a wrong address gets a page of our own
def plain(title, body, script=""): return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n<style>\n' + css + W("plain.css") + '</style>' + script + '</head><body><main>' + body + '</main></body></html>\n'
home = plain("{{map}}", '<h1>{{map}}</h1><p><a href="yard-map.html">Open the yard map</a></p>', "<script>location.replace('yard-map.html' + location.search + location.hash);</script>").replace("<title>", '<noscript><meta http-equiv="refresh" content="0; url=yard-map.html"></noscript>\n<title>', 1)
(out / "index.html").write_text(icon(named(home)), encoding="utf-8", newline="\n")
base = re.sub(r"^https?://[^/]+", "", brand["site"].strip()) or "/"
lost = icon(named(plain("Page not found", '<!--NAV--><h1>That page isn\'t here</h1><p>The address may have a typo, or the page may have moved. A wrong address doesn\'t erase your yard. Open the yard map to find it.</p><p><a class="btn" href="yard-map.html">Open the yard map</a></p>')))
(out / "404.html").write_text(re.sub(r'(href=")(?!https?:|data:|#|/)', lambda m: m[1] + base, lost), encoding="utf-8", newline="\n"); print(out / "404.html")
# one page shows any plant (plant.html?p=milkweed), or the whole list
q = W("plant.src.html").replace("/*TOKENS*/", css).replace("<!--DATA-->", "<script>\n" + W("plant-data.js") + W("plant-ranges.js") + W("plant-ground.js") + W("plant-more.js") + W("plant-photos.js") + W("plants.js") + W("place.js") + "</script>")
(out / "plant.html").write_text(icon(named(q)), encoding="utf-8", newline="\n"); print(out / "plant.html", len(q))
(out / "plant-photos.js").write_text(W("plant-photos.js"), encoding="utf-8", newline="\n")  # the HOA request loads this when it opens
# short reads and the two quizzes, which share their looks
z = W("quiz.src.html"); quiz_css = z[z.index("* { box-sizing"):z.index("</style>")]
tell = m[m.index("<ul>", m.index('id="h-tell"')):]; r = W("privacy.src.html").replace("/*TOKENS*/", css).replace("/*QUIZCSS*/", quiz_css).replace("<!--TELL-->", tell[:tell.index("</ul>") + 5]).replace("<!--KEEP-->", "<script>\n" + W("keep.js") + "</script>").replace("<!--COUNTS-->\n", COUNTS + "\n" if TELL else ""); (out / "privacy.html").write_text(icon(named(r)), encoding="utf-8", newline="\n"); print(out / "privacy.html", len(r))  # the services come from the map's own list
r = W("growing.src.html").replace("/*TOKENS*/", css).replace("/*QUIZCSS*/", quiz_css).replace("<!--DATA-->", "<script>\n" + W("plant-data.js") + W("weeds.js") + "</script>"); (out / "growing.html").write_text(icon(named(r)), encoding="utf-8", newline="\n"); print(out / "growing.html", len(r))
(out / "weeds").mkdir(exist_ok=True); [(out / "weeds" / f.name).write_bytes(f.read_bytes()) for f in (root / "web" / "weeds").glob("*.jpg")]
for name in ("learn", "quiz", "spot"):
    r = W(name + ".src.html").replace("/*TOKENS*/", css).replace("/*QUIZCSS*/", quiz_css).replace("<!--DATA-->", "<script>\n" + W("plant-data.js") + (W("plant-ground.js") + W("plant-ranges.js") + W("pot-data.js") if name == "spot" else W("plant-more.js")) + W("plant-photos.js") + W("plants.js") + (W("plant-spot.js") if name == "quiz" else "") + "</script>")
    (out / (name + ".html")).write_text(icon(named(r)), encoding="utf-8", newline="\n"); print(out / (name + ".html"), len(r))
if brand["moveTo"] or brand["movedFrom"]:
    r = W("move.src.html").replace("/*TOKENS*/", css).replace("/*QUIZCSS*/", quiz_css).replace("/*MOVETO*/", brand["moveTo"]).replace("/*MOVEDFROM*/", brand["movedFrom"]); (out / "move.html").write_text(icon(named(r)), encoding="utf-8", newline="\n"); print(out / "move.html", len(r))
# View mode's 3D code: three.js and ez-tree bundled into one file that loads only when View is opened
v = root / "viewer"
if not (v / "node_modules").exists(): sys.exit("run npm install in viewer/ first")
subprocess.run(["node", "build.mjs", str((out / "yard-view.js").resolve())], cwd=v, check=True)
j = (out / "yard-view.js").read_text(encoding="utf-8") + "/*! ez-tree\n" + (v / "node_modules/@dgreenheck/ez-tree/LICENSE").read_text(encoding="utf-8") + "*/\n"
(out / "yard-view.js").write_text(j, encoding="utf-8", newline="\n"); m = m.replace("/*VIEWV*/", hashlib.sha256(j.encode()).hexdigest()[:10]); print(out / "yard-view.js", len(j))
m = named(m); guard(m.replace(W("sample-yard.js"), ""), "yard-map.html")
(out / "yard-map.html").write_text(icon(m), encoding="utf-8", newline="\n"); print(out / "yard-map.html", len(m))
(out / "laz").mkdir(exist_ok=True); [(out / "laz" / f.name).write_bytes(f.read_bytes()) for f in (root / "web" / "laz").iterdir()]  # reads laser surveys, for Find my trees
(out / "trees-worker.js").write_text(W("trees.js") + W("trees-worker.js"), encoding="utf-8", newline="\n")
(out / "looks").mkdir(exist_ok=True); [(out / "looks" / f.name).write_bytes(f.read_bytes()) for f in (root / "web" / "looks").glob("*.jpg")]  # scripts/make_looks.py draws these
(out / "welcome.jpg").write_bytes((root / "web" / "welcome.jpg").read_bytes())  # scripts/make_welcome.py draws it
for n in (180, 192, 512): (out / f"icon-{n}.png").write_bytes(png(n))
(out / "app.webmanifest").write_text(json.dumps({"name": brand["map"], "short_name": brand["map"], "start_url": "yard-map.html", "scope": "./", "display": "standalone", "background_color": "#eef3e6", "theme_color": "#2f6d3a", "icons": [{"src": f"icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png"} for n in (192, 512)]}, indent=1), encoding="utf-8", newline="\n")
# the offline copy: its name changes when any page does, so browsers fetch the new ones
P = ["index.html", "sun-scan.html", "learn.html", "privacy.html", "growing.html", "plant.html", "quiz.html", "spot.html", "yard-map.html", "plant-photos.js", "yard-view.js", "app.webmanifest", "icon-180.png", "icon-192.png", "welcome.jpg"]; stamp = hashlib.sha256(b"".join((out / f).read_bytes() for f in P)).hexdigest()[:10]
P = ["./"] + [f + "?v=" + hashlib.sha256(j.encode()).hexdigest()[:10] if f == "yard-view.js" else f for f in P]
(out / "sw.js").write_text(W("sw.js").replace("/*BUILD*/", stamp).replace("/*PAGES*/[]", json.dumps(P)), encoding="utf-8", newline="\n"); print(out / "sw.js", stamp)
