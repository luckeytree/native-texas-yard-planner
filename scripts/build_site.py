"""Build the site: every page as one file, plus the 3D view. Names and web addresses come from web/brand.json."""
import hashlib, html, json, os, pathlib, re, struct, subprocess, sys, zlib
root = pathlib.Path(__file__).resolve().parent.parent
brand = json.loads((root / "web" / "brand.json").read_text(encoding="utf-8"))
words = root / "private-words.txt"  # yours alone, never shared: one pattern a line that must not reach the site (your town, your name)
private = "|".join(w for w in words.read_text(encoding="utf-8").split("\n") if w.strip()) if words.exists() else None
def guard(text, where):
    for k in ("site", "source"): text = text.replace(brand[k].strip() or "\0", "")  # the project's own public addresses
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
def icon(t):  # the last step for every page: its icon, offline copy, and the text and contrast settings
    see = lambda f: (root / "web" / f).read_text(encoding="utf-8"); t = t.replace("</style>", see("see.css") + "</style>", 1); t = re.sub(r"(?s)<style>.*?</style>", lambda m: grow(m[0]), t)
    return t.replace("<title>", ICON + "\n" + KEEP + "\n<script>\n" + see("see.js") + "</script>\n<title>", 1)
def about():  # the line every page ends with
    s = brand["source"].strip().rstrip("/"); n = html.escape(brand["project"].strip())
    return f'<strong>{n}</strong> is free, and anyone can help improve it. <a href="{s}/issues/new/choose">Suggest a plant or report a mistake</a> (you\'ll need a free GitHub account), or <a href="{s}">see the source code</a>.' if s else f"<strong>{n}</strong> is free to use."
def named(t):  # the names and addresses from brand.json
    e = lambda k: html.escape(brand[k].strip()); t = t.replace("{{map}}", e("map")).replace("{{scanner}}", e("scanner"))
    return t.replace("<!--PROJECT-->", about()).replace("{{source}}", e("source").rstrip("/"))
h = (root / "web" / "sky-reader.html").read_text(encoding="utf-8")
b = h.index("})(typeof window !== 'undefined' ? window : globalThis);"); a = h.find("  // ---------- Self-test: window.__selfTest() ----------"); a = b if a < 0 else a
h = named(h[:a] + h[b:]); guard(h, "index.html")
if "selfTest" in h: sys.exit("the self-test is still in index.html")
out = root / os.environ.get("YARD_SITE", "site"); out.mkdir(exist_ok=True)  # YARD_SITE=out/try builds a copy to test without touching the live one
(out / "index.html").write_text(icon(h), encoding="utf-8", newline="\n"); print(out / "index.html", len(h))
# the map page shares the scanner's colors
css = h[h.index(":root {"):h.index("* { box-sizing")]
m = (root / "web" / "yard-map.src.html").read_text(encoding="utf-8").replace("/*TOKENS*/", css)
F = re.findall(r"^  (?:async )?function (\w+)\(", m, re.M); twice = [n for n in set(F) if F.count(n) > 1]; assert not twice, f"two functions share a name, so the second one wins: {twice}"
i = h.index('<script id="sky-math">'); m = m.replace("<!--SUNMODEL-->", h[i:h.index("</script>", i)] + "</script>\n<script>\n" + (root / "web" / "sun-model.js").read_text(encoding="utf-8") + "</script>")
W = lambda f: (root / "web" / f).read_text(encoding="utf-8")
m = m.replace("<!--PLANTS-->", "<script>\n" + W("plant-data.js") + W("plant-ranges.js") + W("plant-ground.js") + W("pot-data.js") + W("plants.js") + W("place.js") + W("ground.js") + W("rain.js") + W("soil.js") + W("plant-wild.js") + W("gardens.js") + (W("account.js") if os.environ.get("YARD_ACCOUNTS") else "") + W("suggest.js") + W("pots.js") + W("prep.js") + W("turf.js") + W("share.js") + W("sample-yard.js") + W("lesson.js") + W("care.js") + W("grow.js") + W("paper.js") + "</script>")
# one page shows any plant (plant.html?p=milkweed), or the whole list
q = W("plant.src.html").replace("/*TOKENS*/", css).replace("<!--DATA-->", "<script>\n" + W("plant-data.js") + W("plant-ranges.js") + W("plant-ground.js") + W("plant-more.js") + W("plant-photos.js") + W("plants.js") + W("place.js") + "</script>")
(out / "plant.html").write_text(icon(named(q)), encoding="utf-8", newline="\n"); print(out / "plant.html", len(q))
(out / "plant-photos.js").write_text(W("plant-photos.js"), encoding="utf-8", newline="\n")  # the HOA request loads this when it opens
# short reads and the two quizzes, which share their looks
z = W("quiz.src.html"); quiz_css = z[z.index("* { box-sizing"):z.index("</style>")]
for name in ("learn", "quiz", "spot"):
    r = W(name + ".src.html").replace("/*TOKENS*/", css).replace("/*QUIZCSS*/", quiz_css).replace("<!--DATA-->", "<script>\n" + W("plant-data.js") + (W("plant-ground.js") + W("plant-ranges.js") + W("pot-data.js") if name == "spot" else W("plant-more.js")) + W("plant-photos.js") + W("plants.js") + (W("plant-spot.js") if name == "quiz" else "") + "</script>")
    (out / (name + ".html")).write_text(icon(named(r)), encoding="utf-8", newline="\n"); print(out / (name + ".html"), len(r))
# View mode's 3D code: three.js and ez-tree bundled into one file that loads only when View is opened
v = root / "viewer"
if not (v / "node_modules").exists(): sys.exit("run npm install in viewer/ first")
subprocess.run(["node", "build.mjs", str((out / "yard-view.js").resolve())], cwd=v, check=True)
j = (out / "yard-view.js").read_text(encoding="utf-8") + "/*! ez-tree\n" + (v / "node_modules/@dgreenheck/ez-tree/LICENSE").read_text(encoding="utf-8") + "*/\n"
(out / "yard-view.js").write_text(j, encoding="utf-8", newline="\n"); m = m.replace("/*VIEWV*/", hashlib.sha256(j.encode()).hexdigest()[:10]); print(out / "yard-view.js", len(j))
m = named(m); guard(m.replace(W("sample-yard.js"), ""), "yard-map.html")
(out / "yard-map.html").write_text(icon(m), encoding="utf-8", newline="\n"); print(out / "yard-map.html", len(m))
for n in (180, 192, 512): (out / f"icon-{n}.png").write_bytes(png(n))
(out / "app.webmanifest").write_text(json.dumps({"name": brand["map"], "short_name": brand["map"], "start_url": "yard-map.html", "scope": "./", "display": "standalone", "background_color": "#eef3e6", "theme_color": "#2f6d3a", "icons": [{"src": f"icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png"} for n in (192, 512)]}, indent=1), encoding="utf-8", newline="\n")
# the offline copy: its name changes when any page does, so browsers fetch the new ones
P = ["index.html", "learn.html", "plant.html", "quiz.html", "spot.html", "yard-map.html", "plant-photos.js", "yard-view.js", "app.webmanifest", "icon-180.png", "icon-192.png"]; stamp = hashlib.sha256(b"".join((out / f).read_bytes() for f in P)).hexdigest()[:10]
P = ["./"] + [f + "?v=" + hashlib.sha256(j.encode()).hexdigest()[:10] if f == "yard-view.js" else f for f in P]
(out / "sw.js").write_text(W("sw.js").replace("/*BUILD*/", stamp).replace("/*PAGES*/[]", json.dumps(P)), encoding="utf-8", newline="\n"); print(out / "sw.js", stamp)
