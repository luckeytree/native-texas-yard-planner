// Each look against its own promise, over beds of many sizes, lights and shuffles. Usage: node scripts/test_looks.js [--table]
const fs = require('fs'), path = require('path'), W = f => fs.readFileSync(path.join(__dirname, '../web', f), 'utf8'); globalThis.window = globalThis;
const page = W('yard-map.src.html'), at = page.indexOf('<script id="yard-math">'); (0, eval)(page.slice(at + 23, page.indexOf('</script>', at)));
['plant-data.js', 'plant-ranges.js', 'plant-ground.js', 'plant-wild.js', 'place.js', 'ground.js', 'gardens.js', 'styles.js', 'suggest.js'].forEach(f => { if (fs.existsSync(path.join(__dirname, '../web', f))) (0, eval)(W(f)); });
const LIST = PlantData.filter(p => !p.tree), PL = { LIST, get: k => LIST.find(p => p.key === k) }, TX = { zone: '8b', region: { state: 'TX', l3: '32' }, soil: { kind: 'clay' } }, S = YardSuggest, STY = YardStyles, area = p => Math.PI * p.gap * p.gap / 4, box = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]], out = {};
for (const k of Object.keys(STY.LOOKS)) { const L = STY.get(k), r = out[k] = { beds: 0, empty: 0, grass: [], shrub: [], kinds: [], grassN: [] };
  for (const [w, h] of [[14, 7], [20, 8], [30, 10], [12, 12]]) for (const sun of [7.5, 5, 3.5, 2]) for (let roll = 0; roll < 3; roll++) {
    if (sun < L.sun[0] || sun > L.sun[1] || w * h < L.min) continue;
    const m = S.suggest({ list: PL.LIST, pts: box(w, h), sun, place: TX, inGround: true, roll, backs: [[[0, 0], [w, 0]]], style: k, natives: true }), own = (m && m.own) || []; r.beds++; if (own.length < 4) { r.empty++; continue; }
    const P = own.map(q => PL.get(q.k)), A = P.reduce((n, p) => n + area(p), 0), of = f => P.filter(f).reduce((n, p) => n + area(p), 0) / A; r.grass.push(of(p => p.grass)); r.grassN.push(P.filter(p => p.grass).length / P.length); r.shrub.push(of(p => p.kind === 'shrub')); r.kinds.push(new Set(own.map(q => q.k)).size); } }
const mid = L => L.slice().sort((a, b) => a - b)[L.length >> 1], low = L => Math.min(...L), f2 = x => x == null ? '-' : x.toFixed(2);
for (const k in out) { const r = out[k]; console.log(k.padEnd(8), 'beds', r.beds, 'thin', r.empty, '| grass by area mid', f2(mid(r.grass)), 'low', f2(low(r.grass)), 'by count mid', f2(mid(r.grassN)), '| shrubs mid', f2(mid(r.shrub)), '| kinds', low(r.kinds), 'to', Math.max(...r.kinds)); }
let bad = 0; const ok = (t, g) => { if (!g) bad++; console.log((g ? 'PASS ' : 'FAIL ') + t); };
// first, a check on this measuring: a look asked for less grass has to come out with less
ok('the measure follows the plan: a meadow has more grass than a thicket', mid(out.meadow.grass) > mid(out.thicket.grass) + 0.15);
for (const k in out) { ok(k + ': every bed gets planted', out[k].beds > 8 && !out[k].empty); ok(k + ': never more kinds than the look allows', Math.max(...out[k].kinds) <= STY.get(k).kinds[2]); }
ok('meadow: grass leads, and runs through every bed', mid(out.meadow.grass) >= 0.4 && low(out.meadow.grass) >= 0.25); ok('meadow: no shrubs', Math.max(...out.meadow.shrub) === 0);
ok('thicket: shrubs lead', mid(out.thicket.shrub) >= 0.3); ok('calm: the fewest kinds', mid(out.calm.kinds) <= Math.min(mid(out.meadow.kinds), mid(out.woods.kinds)));
console.log('problems:', bad); process.exit(bad ? 1 : 0);
