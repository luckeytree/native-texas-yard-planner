"""Published sun positions from the US Naval Observatory, to check our sun math against. Public places only. Writes research/facts/sun-usno.json."""
import json, pathlib, subprocess, time
root = pathlib.Path(__file__).resolve().parent.parent; out = []
P = {"Dallas City Hall": (32.776, -96.797), "Texas Capitol": (30.275, -97.740), "El Paso airport": (31.807, -106.378), "Brownsville airport": (25.907, -97.426), "Amarillo airport": (35.219, -101.706)}
def get(u):
    for n in range(4):
        r = subprocess.run(["curl", "-s", "-m", "40", "-A", "yard-planner-research", u], capture_output=True).stdout
        try: return json.loads(r)["properties"]["data"]
        except Exception: time.sleep(4 * (n + 1))
    return None
for name, (la, lo) in P.items():
    for d in ("2026-01-15", "2026-03-20", "2026-05-15", "2026-06-21", "2026-08-15", "2026-10-15", "2026-12-21"):
        for h in (14, 16, 18, 20, 22):
            L = get(f"https://aa.usno.navy.mil/api/celnav?date={d}&time={h}:00:00&coords={la},{lo}"); s = next((q["almanac_data"] for q in L or [] if q["object"] == "Sun"), None)
            if s: out.append([name, la, lo, f"{d}T{h}:00:00Z", s["hc"], s["zn"]])
            time.sleep(0.4)
(root / "research/facts/sun-usno.json").write_text(json.dumps({"source": "US Naval Observatory, Astronomical Applications, celestial navigation data", "url": "https://aa.usno.navy.mil/data/celnav", "read": "2026-12-24", "rows": out}, indent=0), encoding="utf-8"); print(len(out))
