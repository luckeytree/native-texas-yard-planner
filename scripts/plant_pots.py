"""Write web/pot-data.js: which natives grow in pots, and how to look after pots. From research/pots/. Run from the project root."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent; P = json.loads((root / "research/pots/pots.json").read_text(encoding="utf-8"))
for f in sorted((root / "research/pots").glob("batch-*.json")):  # later plants, one file per batch
    for k, r in json.loads(f.read_text(encoding="utf-8")).items(): P[k] = {"pot": r["fit"], "width": r.get("w"), "src": r.get("src")}
out = {k: {"fit": v["pot"], **({"w": v["width"]} if v.get("width") else {}), **({"src": v["src"]} if v.get("src") else {})} for k, v in P.items() if v["pot"] != "unknown"}
B = "// Looking after pots. [what to do, [source name, link]]\nwindow.PotCare = [\n" + ",\n".join(" " + json.dumps(r, ensure_ascii=False) for r in json.loads((root / "research/pots/care.json").read_text(encoding="utf-8"))) + "\n];\n"
(root / "web/pot-data.js").write_text("// Written by scripts/plant_pots.py. fit: yes (a guide says so), maybe (our estimate), no. w: narrowest pot in inches, when a guide gives one.\nwindow.PotData = {\n" + ",\n".join(f" {k}: {json.dumps(v, ensure_ascii=False)}" for k, v in out.items()) + "\n};\nwindow.PlantData.forEach(function (p) { p.pot = window.PotData[p.key]; });\n" + B, encoding="utf-8", newline="\n"); print(len(out))
