"""Add photos to site/plants/ and their credits to web/plant-photos.js. Usage: python scripts/plant_photos_add.py photos.json
photos.json: {key: [{src, who, lic, lurl, page, alt, cap}, x3]}, with src a local file. The first is the main photo."""
import json, pathlib, sys
from PIL import Image, ImageOps
root = pathlib.Path(__file__).resolve().parent.parent; out = root / "site/plants"; f = root / "web/plant-photos.js"; t = f.read_text(encoding="utf-8"); i = t.index("{"); j = t.rindex("}") + 1
D = json.loads(t[i:j]); P = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
for k, L in P.items():
    D[k] = []
    for n, x in enumerate(L):
        im = ImageOps.exif_transpose(Image.open(x["src"])).convert("RGB"); W, H = im.size
        if H > W: c = int((H - W * .8) * x.get("top", .4)); im = im.crop((0, c, W, c + int(W * .8)))
        im.thumbnail((960, 720) if n == 0 else (560, 560)); im.save(out / f"{k}-{n + 1}.jpg", "JPEG", quality=80, optimize=True); D[k].append({q: x[q].rstrip(".") if q == "cap" else x[q] for q in ("alt", "cap", "who", "lic", "lurl", "page")})
f.write_text(t[:i] + json.dumps(D, ensure_ascii=False, indent=1) + t[j:], encoding="utf-8", newline="\n"); print(len(D), "plants with photos")
