"""Run every test, several at once, and say which failed.
  python scripts/run_tests.py                 all of them
  python scripts/run_tests.py map keep        only these
  python scripts/run_tests.py --part 2/4      a quarter of them, for running on four computers
Build the site first: python scripts/build_site.py"""
import argparse, concurrent.futures, os, pathlib, re, subprocess, sys, time
here = pathlib.Path(__file__).resolve().parent; root = here.parent
a = argparse.ArgumentParser(); a.add_argument("names", nargs="*"); a.add_argument("--part", default="1/1"); a.add_argument("--jobs", type=int, default=max(1, min(4, (os.cpu_count() or 2) // 2))); a.add_argument("--logs", default="out/tests"); a = a.parse_args()
logs = root / a.logs; logs.mkdir(parents=True, exist_ok=True); py = [sys.executable]
SPLIT = {"test_gardens.py": [["--only", o] for o in ("1366", "375", "320", "rest")], "test_lesson_fit.py": [[*"dlt"], [*"pwz"]]}  # long ones, in pieces
ARGS = {"test_view.py": ["scripts/test-yard.json"], "test_first.py": ["--shots", str(logs / "first")], "test_spot.py": ["--shots", str(logs / "spot")]}
SLOW = {"test_gardens.py": 60, "test_lesson_fit.py": 80, "test_touch.py": 60, "test_first.py": 60, "test_map.py": 45, "test_oops.py": 45, "test_plants.py": 40, "test_view.py": 40, "test_keep.py": 35, "test_safe.py": 30}  # rough seconds, only to share the work out evenly
OWN = {"test_sky.py", "test_account.py", "test_tell.py"}  # need things that aren't in the public copy
runs = []
for f in sorted([*here.glob("test_*.py"), *here.glob("test_*.js"), *here.glob("test_*.mjs")]):
    if f.name in OWN and not a.names or a.names and re.sub(r"^test_|\.\w+$", "", f.name) not in a.names: continue
    for i, extra in enumerate(SPLIT.get(f.name, [ARGS.get(f.name, [])])): runs.append((SLOW.get(f.name, 15), f.name + (f" ({i + 1})" if f.name in SPLIT else ""), (py if f.suffix == ".py" else ["node"]) + [f"scripts/{f.name}", *extra]))
runs.sort(key=lambda r: (-r[0], r[1])); part, parts = map(int, a.part.split("/")); load = [[0, []] for _ in range(parts)]
for r in runs: s = min(load, key=lambda x: x[0]); s[0] += r[0]; s[1].append(r)
mine = load[part - 1][1]
if not mine: sys.exit("No tests match that.")
def go(r):
    t = time.time(); log = logs / (re.sub(r"\W+", "_", r[1]) + ".txt")
    with open(log, "w", encoding="utf-8") as o:
        try: code = subprocess.run(r[2], cwd=root, stdout=o, stderr=subprocess.STDOUT, timeout=400, env={**os.environ, "PYTHONUTF8": "1", "PYTHONUNBUFFERED": "1"}).returncode
        except subprocess.TimeoutExpired: code = "took too long"
    print(f"{'ok  ' if code == 0 else 'FAIL'} {r[1]} {time.time() - t:.0f}s", flush=True); return r[1], code, log
with concurrent.futures.ThreadPoolExecutor(a.jobs) as pool: done = list(pool.map(go, mine))
bad = [d for d in done if d[1] != 0]
for n, code, log in bad:
    T = log.read_text(encoding="utf-8", errors="replace").split("\n"); show = [x for x in T if re.match(r"\s*FAIL|\S*Error\b", x) and "Connection" not in x]
    print(f"\n== {n} ({code})"); print("\n".join(x[:500] for x in (show or T[-15:])[:12]))
print(f"\n{len(done) - len(bad)} of {len(done)} passed. Full output is in {a.logs}."); sys.exit(1 if bad else 0)
