// Budget trips: every plant is bought once, no trip goes over, trips are even, and each part of a bed holds together. Usage: node scripts/test_trips.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'web'); global.window = globalThis;
const h = fs.readFileSync(path.join(root, 'yard-map.src.html'), 'utf8'), m = h.indexOf('<script id="yard-math">'); (0, eval)(h.slice(m + 23, h.indexOf('</script>', m)));
for (const f of ['plant-data.js', 'plant-ranges.js', 'plant-ground.js', 'pot-data.js', 'plants.js', 'trips.js']) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const T = globalThis.YardTrips; let ok = true; const check = (n, g, m) => { ok = ok && !!g; console.log(g ? 'PASS' : 'FAIL', n, g ? '' : JSON.stringify(m)); };
const bed = (x, y, w, h, keys, step) => { const L = []; for (let j = 0; j * step < h - 0.5; j++) for (let i = 0; i * step < w - 0.5; i++) L.push({ k: keys[(i + j) % keys.length], x: x + 0.5 + i * step, y: y + 0.5 + j * step }); return { name: 'B', pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], L }; };
let worst = 1, over = 0, lost = 0, runs = 0; const r = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(77);
for (let t = 0; t < 1500; t++) {
  const P = Array.from({ length: 1 + Math.floor(r() * 4) }, () => bed(r() * 50, r() * 50, 3 + r() * 30, 3 + r() * 10, ['susan', 'yaupon', 'coneflower'].slice(0, 1 + Math.floor(r() * 3)), 1 + r() * 2)), o = T.clean({ spend: 10 + r() * 400, small: 1 + r() * 20, big: 5 + r() * 60, first: r() < 0.5 ? 'big' : 'part' }), S = T.split(P, o, r() < 0.5 ? [0, 0] : null), all = P.reduce((n, b) => n + b.L.length, 0); runs++;
  const seen = new Set(); S.trips.forEach(q => Object.entries(q.at).forEach(([b, L]) => L.forEach(i => seen.add(b + ':' + i)))); if (seen.size !== all || S.trips.reduce((n, q) => n + q.count, 0) !== all) lost++;
  if (S.trips.some(q => q.cost > Math.max(o.spend, S.dear) + 0.01)) over++; const need = Math.ceil(S.total / o.spend - 1e-9); if (S.trips.length > need * 2 + 1 && S.dear < o.spend / 2) worst++;
}
check(`${runs} made-up plans: every plant is bought once`, !lost, lost); check('no trip goes over the budget, unless one plant does', !over, over); check('no plan takes far more trips than it needs', worst === 1, worst);
const A = bed(0, 0, 30, 6, ['susan'], 1.5), S = T.split([A], T.clean({ spend: 150, small: 8 }), [40, 3]); const c = S.trips.map(t => t.cost);
check('trips are close to even', Math.max(...c) - Math.min(...c) <= 24, c); check('it starts at the end by the house', S.trips[0].at[0].every(i => A.L[i].x > 14), S.trips[0].at[0].map(i => A.L[i].x));
const x = S.trips.map(t => t.at[0].map(i => A.L[i].x)); check('each part of the bed is one stretch', x.every((L, i) => !i || Math.max(...L) <= Math.min(...x[i - 1]) + 0.01), x);
check('odd prices fall back to the usual ones', JSON.stringify(T.clean({ spend: 'NaN', small: -4, big: 1e9, first: '<b>' })) === JSON.stringify({ spend: 150, small: 8, big: 13, first: 'part' }) && T.clean('x') === null, T.clean({ spend: 'NaN', small: -4, big: 1e9 }));
process.exit(ok ? 0 : 1);
