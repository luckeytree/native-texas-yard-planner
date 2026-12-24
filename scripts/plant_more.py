"""Combine research/plants/more-*.json into web/plant-more.js, checking every source number and the house style.
Usage: python scripts/plant_more.py"""
import json, re, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent; keys = re.findall(r"\{ key: '(\w+)'", (root / "web/plant-data.js").read_text(encoding="utf-8"))
WHO = {"birds", "hummingbirds", "bees", "butterflies", "moths", "caterpillars"}; out, bad = {}, []
DROP = {"milkweed": ["Pleurisy root"], "lyreleaf": ["Cancer weed"], "fournerve": ["Bitterweed"], "susan": ["Gloriosa daisy"], "turkscap": ["Mexican apple", "Manzanita"], "sideoats": ["Navajita"], "redbud": ["Pata de vaca"], "primrose": ["Buttercups"], "partridgepea": ["Sensitive plant"], "asperula": ["Spider milkweed", "Green-flowered milkweed"],
  "goldenrod": ["Canada goldenrod"], "elderberry": ["Mexican elderberry"], "scarletsage": ["Texas sage"], "redcedar": ["Eastern red cedar"], "canadarye": ["Canada wild rye"], "squarebud": ["Squarebud primrose"]}  # medicinal, or shared with a different plant
fix = json.loads((root / "research/plants/more-edits.json").read_text(encoding="utf-8")) if (root / "research/plants/more-edits.json").exists() else {}
for f in sorted((root / "research/plants").glob("more-*.json")):
    if f.name == "more-edits.json": continue
    for k, m in json.loads(f.read_text(encoding="utf-8")).items():
        if k not in keys: bad.append((k, "not in plant-data.js")); continue
        m.update(fix.get(k, {})); m["also"] = [a for a in m.get("also") or [] if a not in DROP.get(k, [])][:4]
        T = [m.get(x) for x in ("habitat", "scent", "fruit", "look")] + [(m.get("deer") or {}).get("text")] + (m.get("grow") or []); T = [t for t in T if t]
        used = {int(n) for t in T for c in re.findall(r"\{([\d,]+)\}", t) for n in c.split(",")} | {int(n) for c in (m.get("wildlife") or {}).values() for n in c.split(",")}
        n = len(m["src"])
        if any(i < 1 or i > n for i in used): bad.append((k, "cites a missing source", used, n))
        m["src"] = [s for s in m["src"]]; gone = [i for i in range(1, n + 1) if i not in used]
        if gone: # an edit can orphan a source: drop it and renumber
            to = {}; keep = []
            for i in range(1, n + 1):
                if i in used: keep.append(m["src"][i - 1]); to[i] = len(keep)
            ren = lambda t: t and re.sub(r"\{([\d,]+)\}", lambda c: "{" + ",".join(str(to[int(q)]) for q in c.group(1).split(",")) + "}", t)
            for x in ("habitat", "scent", "fruit", "look"): m[x] = ren(m.get(x))
            if m.get("deer"): m["deer"]["text"] = ren(m["deer"]["text"])
            m["grow"] = [ren(t) for t in m.get("grow") or []]; m["wildlife"] = {w: ",".join(str(to[int(q)]) for q in c.split(",")) for w, c in m["wildlife"].items()}; m["src"] = keep
        for t in T:
            if re.search("[\u2013\u2014]| not (?!\\w)", t): bad.append((k, "dash", t))
            if not re.search(r"\{[\d,]+\}", t): bad.append((k, "no source", t))
            if re.search(r"medicin|remed|tea\b|edible|delicious|\bcure", t, re.I): bad.append((k, "check wording", t))
        if set(m.get("wildlife") or {}) - WHO: bad.append((k, "unknown wildlife"))
        if any(re.search(r"[/.]wildflower\.org", s[1]) for s in m["src"]): bad.append((k, "wildflower.org"))
        out[k] = {x: m[x] for x in ("also", "habitat", "wildlife", "deer", "scent", "fruit", "grow", "look", "src") if m.get(x)}
head = "// Written by scripts/plant_more.py from research/plants/more-*.json. Fuller facts for each plant: other names, habitat, wildlife, deer, scent, fruit, growing more, and one thing to look for.\n// {n} points at that entry's own src list.\n"
(root / "web/plant-more.js").write_text(head + "window.PlantMore = {\n" + ",\n".join(" " + k + ": " + json.dumps(v, ensure_ascii=False) for k, v in out.items()) + "\n};\n", encoding="utf-8", newline="\n")
print(len(out), "plants"); [print("CHECK", *b) for b in bad]; sys.exit(1 if bad else 0)
