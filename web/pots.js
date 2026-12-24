// Pots for a balcony, porch or patio: sets them out, then fills each one with natives that suit pots, its light and its size.
// Pure rules, no page access. Same input and roll, same answer.
(function (g) {
  'use strict';
  var Y = g.YardMath, SG = g.YardSuggest;
  var SIZES = { small: ['Small, 12 inches wide', 12, 12], medium: ['Medium, 18 inches wide', 18, 16], large: ['Large, 24 inches wide', 24, 20] };
  function ring(c, r) { var L = []; for (var i = 0; i < 16; i++) L.push([c[0] + Math.cos(i * Math.PI / 8) * r, c[1] + Math.sin(i * Math.PI / 8) * r]); return L; }
  function inches(pts) { return Math.round(Y.dist(Y.mid(pts), pts[0]) * 24); }
  // The narrowest pot a plant is happy in: what a source says, or else our estimate from how far apart it's planted.
  function needs(p) { return p.pot && p.pot.w || Math.max(8, Math.round(p.gap * 8)); }
  function thirst(p) { return /^(very )?low(?! to)/i.test(p.water) ? 1 : /^(very )?low/i.test(p.water) ? 1.5 : /^medium(?! to)/i.test(p.water) ? 2 : 3; }
  function suits(p) { return !!p.pot && (p.pot.fit === 'yes' || p.pot.fit === 'maybe'); }
  function doubts(p, wide) { var L = []; if (p.pot && p.pot.fit === 'no') L.push('probably won\'t do well in a pot'); else if (needs(p) > wide + 1) L.push((p.pot && p.pot.w ? 'needs' : 'probably needs') + ' a pot at least ' + needs(p) + ' inches wide'); return L; }
  // The floor and the pots on it, tallest row to the back
  function setUp(n, size, light, floor) {
    var S = SIZES[size] || SIZES.medium, r = S[1] / 24, step = Math.max(2.6, r * 2 + 0.9), rows = n > 3 ? 2 : 1, front = rows === 2 ? Math.ceil(n / 2) : n, w = Math.max(7, front * step + 1.4), d = rows * step + 1.8, out = [];
    out.push({ type: 'patio', name: floor === 'deck' ? 'Balcony' : 'Patio', surface: floor === 'deck' ? 'deck' : 'stone', pts: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] });
    for (var i = 0; i < n; i++) { var back = rows === 2 && i >= front, k = back ? n - front : front, j = back ? i - front : i, x = (j - (k - 1) / 2) * step, y = rows === 2 ? (back ? -step / 2 : step / 2) : 0; out.push({ type: 'bed', kind: 'pot', name: 'Pot ' + (i + 1), high: S[2], soil: S[2] - 2, mulch: 0, light: light, pts: ring([x, y], r), plants: [] }); }
    return out;
  }
  function dice(n) { n = (n * 7919 + 13) % 2147483647 || 7; return function () { return (n = (n * 16807) % 2147483647) / 2147483647; }; }
  // o: what YardSuggest.fits wants, plus used {key: how many pots already hold it}
  function fill(o) {
    var wide = inches(o.pts), R = dice((o.roll || 0) * 131 + (o.seat || 0) * 17 + 5), used = o.used || {}, many = wide < 15 ? 1 : wide < 21 ? 2 : 3, got = [], months = {};
    Object.keys(used).forEach(function (k) { var p = o.list.find(function (q) { return q.key === k; }); if (p) for (var m = p.bloom[0]; m <= p.bloom[1]; m++) months[m] = 1; });
    var pool = o.list.filter(function (p) { return suits(p) && !p.vine && !p.adapted && !p.byHand && !p.runs && !p.thirsty && thirst(p) < 3 && !doubts(p, wide).length && !SG.fits(p, o).length; }).map(function (p) { return { p: p, luck: R() * (o.roll ? 2.2 : 0.6) }; });
    ['tall', 'fill', 'low'].slice(0, many).forEach(function (part) {
      if (!pool.length) return; var top = got[0];
      pool.forEach(function (c) {
        var p = c.p, f = SG.form(p), n = g.YardPlace.native(p, o.place).is, fresh = 0; if (f !== 'grass') for (var m = p.bloom[0]; m <= p.bloom[1]; m++) if (!months[m]) fresh++;
        c.score = c.luck + (p.pot.fit === 'yes' ? 2.5 : 0) + (n === 'yes' || n === 'unknown' && p.ntx === 'yes' ? 1.5 : 0) + Math.min(4, fresh) * 0.4 - (used[p.key] || 0) * 3 - (p.annual ? 1 : 0);
        var ideal = part === 'tall' ? Math.min(3, wide / 9) : part === 'fill' ? (top ? top.tall * 0.6 : 1) : 0.6; c.score -= Math.abs(p.tall - ideal) * (part === 'low' ? 2.5 : 1.2);
        if (part !== 'tall') { if (f === 'shrub') c.score -= 4; if (p.tall > top.tall) c.score -= 3; if (p.gap > wide / 12 * 1.1) c.score -= 2; c.score -= Math.abs(thirst(p) - thirst(top)) * 2; // one pot gets one watering
          }
        if (part === 'low' && (p.cover || p.pot.role === 'trailing')) c.score += 2;
      });
      pool.sort(function (a, b) { return b.score - a.score || (a.p.key < b.p.key ? -1 : 1); }); var w = pool.shift().p; got.push(w); if (SG.form(w) !== 'grass') for (var m = w.bloom[0]; m <= w.bloom[1]; m++) months[m] = 1;
    });
    var c = Y.mid(o.pts), r = wide / 24, own = [], put = function (p, x, y) { own.push({ k: p.key, x: Math.round((c[0] + x) * 100) / 100, y: Math.round((c[1] + y) * 100) / 100 }); };
    if (got.length === 1) put(got[0], 0, 0);
    else if (got.length === 2) { put(got[0], 0, -r * 0.35); put(got[1], -r * 0.45, r * 0.4); put(got[1], r * 0.45, r * 0.4); }
    else if (got.length === 3) { put(got[0], 0, -r * 0.4); put(got[1], -r * 0.6, 0); put(got[1], r * 0.6, 0); put(got[2], -r * 0.25, r * 0.65); put(got[2], r * 0.25, r * 0.65); }
    return { own: own, kinds: got };
  }
  function mix(o) { return Y.area(o.pts) * (o.soil || Math.max(1, o.high - 2)) / 12 * 0.76; } // cubic feet of potting mix, since most pots narrow toward the bottom
  g.YardPots = { mix: mix, SIZES: SIZES, setUp: setUp, fill: fill, needs: needs, suits: suits, doubts: doubts, inches: inches };
})(typeof window !== 'undefined' ? window : globalThis);
