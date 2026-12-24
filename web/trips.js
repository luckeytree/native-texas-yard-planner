// Splits a plan into trips someone can pay for: which plants to buy and put in each time. Pure rules, no page access.
// Starting prices are from one Texas sale, UTEP's Chihuahuan Desert Gardens, April 2026: most 4 to 5 inch pots $8, most one-gallon pots $13.
(function (g) {
  'use strict';
  var Y = g.YardMath, PL = g.YardPlants, START = { spend: 150, small: 8, big: 13, first: 'part' }, MOST = 24;
  var SRC = ['UTEP Chihuahuan Desert Gardens, plant sale prices, April 2026', 'https://www.utep.edu/centennial-museum/chihuahuan-desert-gardens/florafest_folder/Florafest2026-1_PlantList_Prices_2026-04-07.pdf'];
  function num(n, lo, hi, or) { n = Math.round(+n * 100) / 100; return isFinite(n) && n >= lo && n <= hi ? n : or; }
  function clean(t) { if (!t || typeof t !== 'object') return null; return { spend: num(t.spend, 10, 100000, START.spend), small: num(t.small, 0.5, 1000, START.small), big: num(t.big, 0.5, 5000, START.big), first: t.first === 'big' ? 'big' : 'part' }; }
  function big(p) { return p.kind === 'shrub' || !!p.vine || !!p.tree; }
  // Plants in the order you'd meet them walking the length of the bed, starting from the end by the house
  function walk(pts, L, house) {
    var c = Y.mid(pts), xx = 0, xy = 0, yy = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; for (var t = 0; t < 1; t += 0.1) { var x = a[0] + (b[0] - a[0]) * t - c[0], y = a[1] + (b[1] - a[1]) * t - c[1], w = Y.dist(a, b); xx += w * x * x; xy += w * x * y; yy += w * y * y; } }
    var turn = Math.atan2(2 * xy, xx - yy) / 2, u = [Math.cos(turn), Math.sin(turn)]; if (house && (house[0] - c[0]) * u[0] + (house[1] - c[1]) * u[1] > 0) u = [-u[0], -u[1]];
    return L.map(function (q, i) { return { i: i, k: q.k, d: q.x * u[0] + q.y * u[1] }; }).sort(function (a, b) { return a.d - b.d; });
  }
  // places: [{ name, pts, L: plants as { k, x, y } }], best place to start first. Returns { trips: [{ n, cost, count, kinds, at }], total, count, most } with at[place] = plant numbers
  function split(places, o, house) {
    var Q = []; places.forEach(function (b, j) { walk(b.pts, b.L, house).forEach(function (q) { var p = PL.get(q.k); if (p) Q.push({ b: j, i: q.i, k: q.k, big: big(p), cost: big(p) ? o.big : o.small }); }); });
    if (o.first === 'big') Q = Q.filter(function (q) { return q.big; }).concat(Q.filter(function (q) { return !q.big; }));
    var total = Q.reduce(function (n, q) { return n + q.cost; }, 0), dear = Q.reduce(function (n, q) { return Math.max(n, q.cost); }, 0), out = null;
    for (var n = Math.max(1, Math.min(Q.length, Math.ceil(total / o.spend - 1e-9))); n <= Q.length; n++) { // even trips, so the last one isn't two lonely pots
      var T = [], left = total, cur = null; Q.forEach(function (q) { if (!cur || T.length < n && cur.cost > 0 && (cur.cost + q.cost / 2 > cur.aim || cur.cost + q.cost > o.spend)) { cur = { cost: 0, count: 0, kinds: {}, at: {}, aim: left / (n - T.length) }; T.push(cur); } cur.cost += q.cost; left -= q.cost; cur.count++; cur.kinds[q.k] = (cur.kinds[q.k] || 0) + 1; (cur.at[q.b] = cur.at[q.b] || []).push(q.i); });
      out = T; if (T.every(function (t) { return t.cost <= Math.max(o.spend, dear) + 0.005; })) break;
    }
    return { trips: out || [], total: total, count: Q.length, dear: dear };
  }
  g.YardTrips = { START: START, SRC: SRC, MOST: MOST, clean: clean, split: split, big: big };
})(typeof window !== 'undefined' ? window : globalThis);
