// node scripts/sim_yards.js [yards] [first] [out.json]: plans made-up yards of every kind and lists bad picks, crashes and odd layouts.
// A model of yards, not evidence about real ones: shapes, trees and soils are drawn from ranges we chose. It finds broken rules, not how often they'd happen.
const fs = require('fs'), path = require('path'), assert = require('assert'), W = f => fs.readFileSync(path.join(__dirname, '../web', f), 'utf8'); globalThis.window = globalThis;
const h = W('yard-map.src.html'), i0 = h.indexOf('<script id="yard-math">'); eval(h.slice(i0 + 23, h.indexOf('</script>', i0)));
const k = W('sky-reader.html'), k0 = k.indexOf('<script id="sky-math">'); eval(k.slice(k.indexOf('>', k0) + 1, k.indexOf('</script>', k0)));
['plant-data.js', 'plant-ranges.js', 'plant-ground.js', 'pot-data.js', 'place.js', 'ground.js', 'pots.js', 'suggest.js', 'sun-model.js'].forEach(f => eval(W(f)));
const L = PlantData.filter(p => !p.tree), get = key => L.find(p => p.key === key), Y = YardMath, S = YardSuggest, M = SunModel;
const REG = { 24: ['8a', 31.8, -106.4], 25: ['7a', 34.2, -101.8], 26: ['7b', 33.5, -100.4], 27: ['8a', 32.4, -98.5], 29: ['8a', 33.0, -97.6], 30: ['8b', 30.3, -98.6], 31: ['9b', 27.8, -98.4], 32: ['8b', 32.78, -96.8], 33: ['8b', 31.6, -95.6], 34: ['9b', 29.4, -95.2], 35: ['8b', 32.3, -94.6] }; // level 3 ecoregion: a typical zone and spot
const dice = n => { n = (n * 48271 + 11) % 2147483647 || 7; return () => (n = n * 16807 % 2147483647) / 2147483647; };
const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
const SHAPES = { box: (x, y, w, d) => rect(x, y, w, d), ell: (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d * 0.4], [x + w * 0.4, y + d * 0.4], [x + w * 0.4, y + d], [x, y + d]], wedge: (x, y, w, d) => [[x, y], [x + w, y], [x, y + d]], round: (x, y, w, d) => Array.from({ length: 14 }, (_, n) => [x + w / 2 + Math.cos(n / 14 * 6.283) * w / 2, y + d / 2 + Math.sin(n / 14 * 6.283) * d / 2]), bean: (x, y, w, d) => Array.from({ length: 18 }, (_, n) => { const t = n / 18 * 6.283, r = 1 - 0.35 * Math.max(0, Math.sin(t)); return [x + w / 2 + Math.cos(t) * w / 2, y + d / 2 + Math.sin(t) * d / 2 * r]; }) };
const memo = {}; function times(l3) { return memo[l3] = memo[l3] || M.sunTimes(REG[l3][1], REG[l3][2], 2026).filter((t, n) => t.m >= 3 && t.m <= 8 && n % 2 === 0); }
function hours(solids, l3) { const c = {}; return (x, y) => { const a = Math.round(x / 2), b = Math.round(y / 2), id = a + ',' + b; if (!(id in c)) c[id] = M.average(M.hoursAt(a * 2, b * 2, M.PLANT_Z, solids, times(l3), [], []), M.growing(false)) * 2; return c[id]; }; } // every other quarter hour, so doubled

function yard(n) {
  const R = dice(n + 1), one = A => A[Math.floor(R() * A.length)], between = (a, b) => a + R() * (b - a), l3 = one(Object.keys(REG)), objs = []; let id = 1;
  const hw = between(24, 70), hd = between(24, 45), house = { id: id++, type: 'house', tall: one([12, 18, 18, 28]), pts: rect(-hw / 2, -hd / 2, hw, hd) }; objs.push(house);
  if (R() < 0.75) objs.push({ id: id++, type: 'fence', tall: one([4, 6, 8]), pts: [[-hw / 2 - 12, 0], [-hw / 2 - 12, hd / 2 + 45], [hw / 2 + 12, hd / 2 + 45], [hw / 2 + 12, 0]] });
  for (let t = Math.floor(R() * 7); t > 0; t--) { const r = between(4, 24), o = { id: id++, type: 'tree', r, x: between(-hw / 2 - 30, hw / 2 + 30), y: one([-1, 1]) * between(hd / 2 + 6, hd / 2 + 50), evergreen: R() < 0.35, tall: between(1.2, 2.6) * r }; objs.push(o); }
  const shape = one(Object.keys(SHAPES)), w = one([1.5, 3, 4, 6, 8, 12, 20, 30, 45]), d = one([1.5, 2, 3, 4, 6, 8, 12, 20]), side = one(['front', 'back', 'left', 'right', 'open']), kind = one(['', '', '', '', 'raised', 'pot']);
  const at = { front: [between(-hw / 2, hw / 2 - w), hd / 2 + 0.5], back: [between(-hw / 2, hw / 2 - w), -hd / 2 - d - 0.5], left: [-hw / 2 - w - 0.5, between(-hd / 2, hd / 2 - d)], right: [hw / 2 + 0.5, between(-hd / 2, hd / 2 - d)], open: [between(-hw / 2 - 10, hw / 2), hd / 2 + between(8, 40)] }[side];
  const pw = kind === 'pot' ? one([1, 1.5, 2, 3]) : w, pd = kind === 'pot' ? pw : d, pts = SHAPES[kind === 'pot' ? 'round' : shape](at[0], at[1], pw, pd), sol = M.solids(objs, {}), sunAt = hours(sol, l3), spots = [];
  const V = S.survey(pts, []).P, st = Math.max(1, Math.floor(V.length / 60)); for (let j = 0; j < V.length; j += st) spots.push(sunAt(V[j].p[0], V[j].p[1])); if (!spots.length) spots.push(sunAt(...Y.mid(pts)));
  const soil = one(['clay', 'clay', 'loam', 'loam', 'sand']), looked = R() < 0.85, wet = R() < 0.12 ? one(['hours', 'days']) : '', slope = R() < 0.12 ? one(['gentle', 'steep']) : '', rock = R() < 0.12 ? one([6, 12, 20]) : null;
  const o = { pts, list: L, spots, sunAt, sun: spots.reduce((a, b) => a + b, 0) / spots.length, place: looked ? { zone: REG[l3][0], region: { state: 'TX', l3 }, soil: { kind: soil } } : null, texas: ['29', '32'].includes(l3), inGround: !kind, ground: kind || !(wet || slope) ? null : { wet, slope }, rock: kind ? null : rock, natives: looked && R() < 0.3, safe: R() < 0.2, tallest: R() < 0.2 ? one([1, 2, 3]) : 0, fill: one(['', '', 'open', 'start']), pot: kind === 'pot' ? YardPots.inches(pts) : 0, skip: [], backs: objs.filter(q => q.type !== 'tree').map(q => q.type === 'house' ? q.pts.concat([q.pts[0]]) : q.pts), roll: Math.floor(R() * 5) };
  return { n, l3, side, kind, shape: kind === 'pot' ? 'round' : shape, w: pw, d: pd, soil, looked, objs, o };
}
const offBy = (p, x) => x < p.sun[0] ? p.sun[0] - x : x >= p.sun[1] ? x - p.sun[1] : 0;
function judge(y) {
  const o = y.o, area = Y.area(o.pts), bad = [], say = (what, more) => bad.push([what, more]); let r;
  try { r = S.suggest(o); } catch (e) { say('crash', e.message); return { bad, r: null }; }
  const could = L.filter(p => !p.vine && !p.adapted && !p.byHand && (!o.pot || YardPots.suits(p)) && !S.fits(p, o).length);
  if (!r.own.length) { say(could.length ? 'empty, though ' + (could.length > 9 ? 'many' : 'a few') + ' plants fit' : 'nothing fits', `${could.length} fit`); return { bad, r }; }
  const V = S.survey(o.pts, o.backs), deep = q => { let b = null, d = Infinity; V.P.forEach(c => { const e = Y.dist(c.p, [q.x, q.y]); if (e < d) { d = e; b = c; } }); return b ? b.deep : 0.5; };
  r.own.forEach((q, a) => { const p = get(q.k); if (!Y.inside([q.x, q.y], o.pts)) say('outside the bed', q.k); const x = offBy(p, o.sunAt(q.x, q.y)); if (x > 1.5) say('wrong light where it stands', `${q.k} ${o.sunAt(q.x, q.y).toFixed(1)} h, wants ${p.sun}`);
    for (let b = a + 1; b < r.own.length; b++) { const z = r.own[b]; if (Y.dist([q.x, q.y], [z.x, z.y]) < (p.gap + get(z.k).gap) * 0.3) { say('too close', q.k + ' ' + z.k); break; } } });
  const used = r.plants.map(get), cover = r.own.reduce((n, q) => n + get(q.k).gap ** 2 * 0.87, 0) / area; if (!o.fill && area >= 12 && cover < 0.45) say('thin planting', `${Math.round(cover * 100)}% of ${Math.round(area)} sq ft`);
  if (area >= 45 && used.length < 3 && could.length >= 6) say('too few kinds', `${used.length} kinds, ${could.length} fit`); if (r.own.length > 350) say('hundreds of plants', r.own.length + ' in ' + Math.round(area) + ' sq ft');
  if (r.back && used.length > 2) { const A = used.map(p => { const Q = r.own.filter(q => q.k === p.key); return [p.tall, Q.reduce((n, q) => n + deep(q), 0) / Q.length, p.key]; }).sort((a, b) => b[0] - a[0]), t = A[0], s = A[A.length - 1]; if (t[0] - s[0] >= 1.5 && t[1] < s[1] - 0.15) say('tall in front of short', t[2] + ' before ' + s[2]); }
  used.forEach(p => { if (p.gap > V.wide * 1.3 && area > 6) say('wider than the bed', p.key); if (p.tall > 5 && area < 30) say('giant in a small bed', `${p.key} ${p.tall} ft in ${Math.round(area)} sq ft`); if (y.looked && YardPlace.native(p, o.place).is === 'near') say('native elsewhere in Texas', p.key + ' in ' + y.l3); });
  const gap = [4, 5, 6, 7, 8, 9, 10].filter(m => !r.bloom[m - 1].length); if (used.length >= 4 && gap.length >= 2) say('two or more months with no flowers', gap.join(' ')); if (used.length >= 3 && used.every(p => p.grass)) say('all grass', '');
  return { bad, r };
}
// Known answers first. A worse position that scores better means the model is wrong, and nothing below would count.
(function known() {
  const t = times('32'), at = objs => M.average(M.hoursAt(0, 0, 1, M.solids(objs, {}), t, [], []), M.growing(false)) * 2, tree = (y, r) => ({ id: 1, type: 'tree', x: 0, y, r, tall: 40 }), wall = tall => ({ id: 2, type: 'house', tall, pts: rect(-20, 6, 40, 20) });
  const open = at([]), small = at([tree(12, 8)]), big = at([tree(12, 16)]); assert(open > small && small > big, `bigger tree, less sun: ${open} ${small} ${big}`); assert(at([wall(10)]) > at([wall(30)]), 'taller wall, less sun'); assert(open > 11 && open < 13.5, 'open ground sees most of a summer day: ' + open);
  assert(at([tree(12, 12)]) < at([tree(-12, 12)]), 'a tree to the south shades more than one to the north');
  const base = { pts: rect(0, 0, 12, 8), list: L, sun: 7, place: { zone: '8b', region: { state: 'TX', l3: '32' }, soil: { kind: 'clay' } }, inGround: true }, pool = q => L.filter(p => !S.fits(p, { ...base, ...q }).length).length, all = pool({}); [{ natives: true }, { safe: true }, { tallest: 2 }, { ground: { wet: 'days' } }, { rock: 6 }].forEach(q => assert(pool(q) <= all, 'a stricter ask fits more plants: ' + JSON.stringify(q)));
  console.log(`known answers hold (open ground ${open.toFixed(1)} h, ${all} plants fit a sunny Dallas bed)`);
})();
const N = +process.argv[2] || 200, from = +process.argv[3] || 0, sums = {}, ex = {}, picks = {}, clean = []; let made = 0;
for (let n = from; n < from + N; n++) { const y = yard(n), j = judge(y); if (j.r) { made++; j.r.plants.forEach(p => picks[p] = (picks[p] || 0) + 1); } const seen = new Set(j.bad.map(b => b[0])); if (!seen.size) clean.push(n); seen.forEach(b => { sums[b] = (sums[b] || 0) + 1; (ex[b] = ex[b] || []).length < 12 && ex[b].push([n, `${y.side} ${y.kind || 'bed'} ${y.shape} ${y.w}x${y.d} ${y.l3} ${y.looked ? y.soil : 'not looked up'} sun ${y.o.sun.toFixed(1)}${y.o.ground ? ' ' + JSON.stringify(y.o.ground) : ''}${y.o.rock ? ' rock ' + y.o.rock : ''}${y.o.tallest ? ' max ' + y.o.tallest : ''}${y.o.natives ? ' natives' : ''}${y.o.safe ? ' safe' : ''}${y.o.fill ? ' ' + y.o.fill : ''}`, j.bad.find(q => q[0] === b)[1]]); }); }
const to = process.argv[4] || path.join(__dirname, '../out/sim/part.json'); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, JSON.stringify({ N, clean: clean.length, sums, ex, picks }));
console.log(N + ' yards', clean.length + ' with nothing to flag', sums);
