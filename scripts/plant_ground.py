"""Write web/plant-ground.js: how each native takes water, slopes and thin soil, plus ranges for plants added after plant_ranges.py last ran.
From research/ground/tolerance.json and research/ground/new-ranges.json. Run from the project root."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent; T = json.loads((root / "research/ground/tolerance.json").read_text(encoding="utf-8")); N = json.loads((root / "research/ground/new-ranges.json").read_text(encoding="utf-8"))
NEW = {  # wet, slope and thin soil for the ten added with this file; their pages cite the sources
    "antelopehorn": ("no", "unknown", "yes"), "swampmilkweed": ("likes", "unknown", "no"), "cardinal": ("likes", "unknown", "no"), "obedient": ("takes", "unknown", "unknown"), "gamagrass": ("likes", "holds", "unknown"),
    "buttonbush": ("likes", "ok", "no"), "palmetto": ("takes", "unknown", "unknown"), "spiderlily": ("likes", "ok", "no"), "emorysedge": ("likes", "holds", "no"), "ironweed": ("takes", "unknown", "unknown")}
THIRSTY = {"swampmilkweed", "cardinal", "buttonbush", "spiderlily", "emorysedge"}  # their pages say never to let them dry out, or that they're for wet ground
T["possumhaw"]["wet"] = "takes"  # NPSOT calls a spot that collects rainwater ideal for it
N["ironweed"]["tx"] = [r for r in N["ironweed"]["tx"] if str(r) != "32"]  # NPSOT lists only the southern Blackland, and level 3 can't tell them apart
N["ironweed"]["phMax"] = 7.3; N["gamagrass"]["phMax"] = 8.0
out = {k: {"wet": v["wet"], "holds": v["slope"], "thin": v["thin"]} for k, v in T.items()}
for k, (w, s, t) in NEW.items():
    r = {q: N[k][q] for q in ("tx", "states", "zones", "ground", "phMax") if N[k].get(q)}; out[k] = {"wet": w, "holds": s, "thin": t, **({"thirsty": True} if k in THIRSTY else {}), **r}
for f in sorted((root / "research/ground").glob("batch-*.json")):  # later plants, one file per batch
    for k, r in json.loads(f.read_text(encoding="utf-8")).items():
        out[k] = {"wet": r["wet"], "holds": r["holds"], "thin": r["thin"], **({"thirsty": True} if r.get("thirsty") else {}), **{q: r[q] for q in ("tx", "states", "zones", "ground", "phMax") if r.get(q)}}
L = ",\n".join(f" {k}: {json.dumps(v)}" for k, v in out.items())
(root / "web/plant-ground.js").write_text("// Written by scripts/plant_ground.py. wet: likes, takes (a day or more), short (hours), no, unknown. holds: whether it holds a slope. thin: thin or rocky soil.\n// thirsty: only for ground that stays moist.\nwindow.PlantGround = {\n" + L + "\n};\nwindow.PlantData.forEach(function (p) { Object.assign(p, window.PlantGround[p.key]); });\n", encoding="utf-8", newline="\n"); print(len(out), "plants")
