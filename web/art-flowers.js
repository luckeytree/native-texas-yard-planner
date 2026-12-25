// Our own drawings for the flowers that the shared recipes in plants.js couldn't tell apart, plus a winter look for the rest.
(function (g) {
  var A = g.YardArt = g.YardArt || {}, P, R, D, open; // open: in flower
  var seen; // which half-unit dots are painted already, so a rim only goes where one thing overlaps another
  var X0, Y0, X1, Y1; function box(a, b, w, h) { X0 = Math.max(0, Math.round(a * 2)); Y0 = Math.max(0, Math.round(b * 2)); X1 = Math.min(128, X0 + Math.max(1, Math.round(w * 2))); Y1 = Math.min(128, Y0 + Math.max(1, Math.round(h * 2))); }
  function def(k, fn) { A[k] = function (d) { seen = new Uint8Array(16384); R = d.R; D = d; open = d.state === 'bloom';
    P = function (a, b, c, w, h) { d.P(a, b, c, w, h); box(a, b, w || 1, h || 1); for (var y = Y0; y < Y1; y++) for (var x = X0; x < X1; x++) seen[y * 128 + x] = 1; };
    return fn(d); }; }
  function edge(a, b, c, w, h) { box(a, b, w, h); for (var y = Y0; y < Y1; y++) for (var x = X0, n; x < X1; x += n + 1) { n = 0; while (x + n < X1 && seen[y * 128 + x + n]) n++; if (n) D.P(x / 2, y / 2, c, n / 2, 0.5); } }
  function rnd(a, b) { return a + R() * (b - a); }

  function duo(G, i) { return i % 2 ? [G[0], G[1]] : [G[1], G[2]]; } // every other stem darker

  // ---- shared helpers. Sizes are in grid units, angles run counterclockwise with 0 to the right ----
  // A stem from (x0, ground) to (x1, top). c above 1 bends out late, below 1 bends out early. Gives back a function: how far up it (0 to 1) to [x, y].
  function st(x0, x1, top, L, w, c, y0) {
    y0 = y0 || 61.5; c = c || 1.4; w = w || 1;
    function at(t) { return [x0 + (x1 - x0) * Math.pow(t, c), y0 + (top - y0) * t]; }
    var n = Math.ceil(Math.max(Math.abs(y0 - top), Math.abs(x1 - x0) * 1.5) * 2.2) + 1;
    for (var i = 0; i <= n; i++) { var t = i / n, q = at(t); P(q[0] - w / 2, q[1], L[Math.min(L.length - 1, Math.floor(t * L.length))], t > 0.6 ? Math.max(0.5, w * 0.6) : w, 0.5); }
    return at;
  }
  function line(x0, y0, x1, y1, c, w) { var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) + 1; for (var i = 0; i <= n; i++) P(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, w || 0.5, w || 0.5); }
  // A leaf or petal: pointed at both ends, light on its upper half. sag pulls the tip down.
  function lf(x, y, a, len, w, G, sag, vein) {
    var ca = Math.cos(a), sa = Math.sin(a), flat = Math.abs(ca) > 0.6;
    for (var s = 0; s <= len; s += 0.5) { var t = s / len, h = Math.max(0.5, w * Math.sin(3.14 * Math.pow(t, 0.8))), px = x + ca * s, py = y - sa * s + (sag || 0) * t * t;
      if (flat) { P(px, py - h / 2, G[1], 0.5, h / 2 + 0.25); P(px, py, G[0], 0.5, h / 2); } else { P(px - h / 2, py, G[1], h / 2 + 0.25, 0.5); P(px, py, G[0], h / 2, 0.5); }
      if (vein && t < 0.85) P(px, py, vein, 0.5, 0.5); }
  }
  // A round leaf, lit from the upper left, with a dark lower edge.
  function rl(x, y, r, G, sq, rim) { sq = sq || 0.8; if (rim) for (var e = -r - 0.5; e <= r + 0.5; e += 0.5) { var k = Math.sqrt(Math.max(0, (r + 0.6) * (r + 0.6) - e * e)); edge(x - k, y + e * sq, rim, k * 2, 0.5); } for (var b = -r; b <= r; b += 0.5) { var h = Math.sqrt(Math.max(0, r * r - b * b)); if (h < 0.4) continue; P(x - h, y + b * sq, G[b > r * 0.45 ? 0 : 1], h * 2, 0.5); if (b < r * 0.1) P(x - h * 0.7, y + b * sq, G[2], h * 0.9, 0.5); } }
  // An open flower. o: n petals, r long, w wide, c [shade, main, light], m middle color, mr its size, rot, sq squash, rim edge color, pk below 1 puts the widest part of a petal nearer the center
  function fl(x, y, o) {
    var sq = o.sq || 1, n = o.n, pk = o.pk || 1;
    for (var pass = o.rim ? 0 : 1; pass < 2; pass++) for (var i = 0; i < n; i++) {
      var a = (o.rot || 0) + i * 6.283 / n, ca = Math.cos(a), sa = Math.sin(a), r = o.r + (pass ? 0 : 0.5), col = pass ? (sa > 0.45 ? o.c[2] : sa < -0.45 || i % 2 && n > 6 ? o.c[0] : o.c[1]) : o.rim;
      for (var s = 0; s <= r; s += 0.5) { var t = s / r, h = Math.max(0.5, (o.w + (pass ? 0 : 1)) * Math.sin(3.0 * Math.pow(t, pk) + 0.14)); (pass ? P : edge)(x + ca * s - (Math.abs(ca) > 0.7 ? 0.25 : h / 2), y - sa * s * sq - (Math.abs(ca) > 0.7 ? h / 2 * sq : 0.25), col, Math.abs(ca) > 0.7 ? 0.5 : h, Math.abs(ca) > 0.7 ? h * sq : 0.5); }
    }
    if (o.m) { var q = o.mr || 0.5; P(x - q, y - q * sq, o.m, q * 2, q * 2 * sq); if (o.m2) P(x - q, y - q * sq, o.m2, q, Math.max(0.5, q * sq)); }
  }
  // An open flower with n round, overlapping petals: r is a petal's own radius, off how far its middle sits from the center
  function rd(x, y, o) {
    var i, a, L = [], q = o.mr || 0.5; for (i = 0; i < o.n; i++) { a = (o.rot || 0) + i * 6.283 / o.n; L.push([Math.cos(a) * o.off, -Math.sin(a) * o.off, a]); } L.sort(function (p, q) { return p[1] - q[1]; });
    function disc(px, py, r, c, f) { for (var b = -r; b <= r; b += 0.5) { var h = Math.sqrt(Math.max(0, r * r - b * b)); if (h > 0.3) f(px - h, py + b - 0.25, c, h * 2, 0.5); } }
    L.forEach(function (p) { disc(x + p[0], y + p[1], o.r + 0.5, o.rim, edge); });
    L.forEach(function (p, i) { var r = o.small && Math.abs(p[1]) > 0.5 ? o.r * 0.7 : o.r; if (i) disc(x + p[0], y + p[1], r + 0.5, o.c[0], function (a, b, c, w, h) { if (Math.abs(a + w / 2 - x) < o.off + r) edge(a, b, c, w, h); }); disc(x + p[0], y + p[1], r, p[1] > 0.3 ? o.c[1] : o.c[2], P); if (o.n > 3) line(x, y, x + p[0], y + p[1], o.c[0]); });
    if (o.m) P(x - q, y - q, o.m, q * 2, q * 2); if (o.m2) P(x - q, y - q, o.m2, q, q);
  }
  // A small picture typed as rows of letters, each letter half a unit. dir -1 mirrors it. rim draws a dark edge first.
  function sp(x, y, rows, pal, dir, rim) {
    var q = rows.split('/'), w = q[0].length, h = q.length; x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    for (var pass = rim ? 0 : 1; pass < 2; pass++) for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var c = q[j][i]; if (c === '.' || !c) continue; var a = x + (dir < 0 ? w - 1 - i : i) / 2 - w / 4, b = y + j / 2 - h / 4; if (pass) P(a, b, pal[c], 0.5, 0.5); else edge(a - 0.5, b - 0.5, rim, 1.5, 1.5); }
  }
  // A spread of stems, outer ones first. n how many, f half width at the foot, w half width at the top, t top row, d how much lower the outer ones are, j jitter, c bend, k thickness, G colors
  function fan(o) {
    var L = [], out = []; for (var i = 0; i < o.n; i++) { var u = o.n > 1 ? i / (o.n - 1) * 2 - 1 : 0; L.push([u, 32 + u * o.f, 32 + u * o.w + rnd(-1, 1) * (o.x === undefined ? 1.2 : o.x), o.t + Math.pow(Math.abs(u), 1.4) * (o.d || 0) + (i % 2 ? (o.j || 0) : 0) + R() * (o.j || 0) * 0.5]); }
    L.sort(function (a, b) { return Math.abs(b[0]) - Math.abs(a[0]); });
    L.forEach(function (q) { var at = st(q[1], q[2], q[3], o.G, o.k || 1, o.c, o.y); out.push({ u: q[0], at: at, x: q[2], y: q[3], s: q[0] < 0 ? -1 : 1 }); }); return out;
  }
  // Something at even steps along a stem: fn(x, y, side, t)
  function along(at, t0, t1, n, fn) { for (var i = 0; i < n; i++) { var t = t0 + (t1 - t0) * (n > 1 ? i / (n - 1) : 0), q = at(t); fn(q[0], q[1], i % 2 ? 1 : -1, t); } }
  function pairs(at, t0, t1, n, len, w, G, up, sag) { along(at, t0, t1, n, function (x, y, s, t) { var l = len * (1.15 - t * 0.5); lf(x, y, up, l, w, G, sag); lf(x, y, 3.1416 - up, l, w, G, sag); }); }
  function alt(at, t0, t1, n, len, w, G, up, sag) { along(at, t0, t1, n, function (x, y, s, t) { lf(x, y, s > 0 ? up : 3.1416 - up, len * (1.2 - t * 0.5), w, G, sag); }); }
  // Leaves lying in a ring on the ground, seen from a little above
  function ros(y, n, len, w, G, vein, sq) { sq = sq || 0.32; var L = []; for (var i = 0; i < n; i++) L.push(i * 6.283 / n + 0.35 + rnd(-0.12, 0.12)); L.sort(function (a, b) { return Math.sin(b) - Math.sin(a); });
    L.forEach(function (a) { var dx = Math.cos(a), dy = Math.sin(a) * sq, m = Math.sqrt(dx * dx + dy * dy), l = len * m * rnd(0.88, 1.05), up = dy < 0 ? 0 : 1; lf(32, y, Math.atan2(dy, dx), l, w * (0.75 + 0.25 * Math.abs(dx)), up ? [G[0], G[1]] : [G[1], G[2]], 1, vein); }); }
  // Loose grassy blades
  function blades(n, f, w, t, d, G, k, c) { for (var i = 0; i < n; i++) { var u = (i * 0.618 + 0.2) % 1 * 2 - 1, L = i % 3 ? [G[0], G[1]] : [G[1], G[2]]; st(32 + u * f, 32 + u * w + rnd(-2, 2), t + Math.abs(u) * d + rnd(-3, 3), L, k || 1, c || 1.8); } }
  // A blade that arches over and droops at the tip
  function arch(x0, reach, h, w, G) { var n = Math.ceil((Math.abs(reach) + h) * 1.7); for (var i = 0; i <= n; i++) { var t = i / n, x = x0 + reach * Math.pow(t, 1.3), y = 61.5 - h * Math.sin(t * 2.15) / 1, k = Math.max(0.5, w * (t < 0.15 ? 0.6 + t * 2.6 : 1.05 - Math.pow(t, 2.4))); P(x - k / 2, y, G[1], k, 0.8); P(x - k / 2, y, G[2], Math.max(0.5, k * 0.35), 0.5); if (k > 1.2) P(x + k / 2 - 0.5, y, G[0], 0.5, 0.8); } }
  // Fills a low carpet from the back row to the front: fn(x, y, depth 0 to 1)
  function mat(h, n, fn) { for (var i = 0; i < n; i++) { var v = i / n, x = 4 + ((i * 0.618) % 1) * 56, e = Math.min(1, Math.min(x, 64 - x) / 9), top = h * (0.55 + 0.45 * e) * (0.88 + 0.12 * Math.sin(x * 0.9 + D.v)); fn(x, 61 - top * (1 - v), v); } }

  // ---- low carpets ----
  def('frogfruit', function (d) {
    if (d.state === 'winter') { var B = ['#7a6040', '#9c7f56', '#bda277']; for (var r = 0; r < 7; r++) { var x0 = 4 + r * 8; line(x0, 60 - r % 2, x0 + 11, 58.5 + r % 3, B[r % 2]); } mat(4.5, 46, function (x, y, v) { lf(x, y, R() < 0.5 ? 0.3 : 2.8, 2.6, 1.3, R() < 0.16 ? ['#5f7044', '#7f9058'] : v < 0.5 ? [B[0], B[1]] : [B[1], B[2]], 0.5); }); return; }
    var G = ['#3c6638', '#568a48', '#80b065']; line(1, 60, 9, 58, '#8a6a4a', 0.5); line(55, 58, 63, 60.5, '#8a6a4a', 0.5);
    mat(8.5, 120, function (x, y, v) { lf(x, y, R() < 0.5 ? rnd(0.1, 0.9) : rnd(2.2, 3), 3.4, 1.9, v < 0.35 ? [G[0], G[1]] : R() < 0.5 ? [G[0], G[2]] : [G[1], G[2]], 0.4); });
    if (open) for (var i = 0; i < 11; i++) { var x = 5 + i * 5.4 + rnd(-1, 1), y = 48.5 + (i * 3 % 5) * 1.5; line(x, y, x, y + 5, '#4d7a40', 0.5); sp(x, y, '..w.w.w../.wwpwpww./wwpPPPpww/wwPPQPPww/.wwPPPww./..w.w.w..', { w: '#fffaff', p: '#e6b8da', P: '#8a4a86', Q: '#5f2c5e' }, 1, '#3a4a38'); }
  });
  def('ponyfoot', function (d) {
    var G = ['#4f7560', '#82a88c', '#bcd4b8']; [[10, 1, 3], [54, 63, -2]].forEach(function (q) { line(q[0], 58, q[1], 61, '#a99bb0', 0.5); });
    mat(8.5, 92, function (x, y, v) { rl(x, y, rnd(1.5, 2.2), v < 0.3 ? ['#40624f', '#6a9076', '#98b89c'] : G); P(x, y + 0.8, G[0], 0.5, 1); });
    if (open) for (var i = 0; i < 8; i++) { var x = 7 + i * 7, y = 53.5 + (i * 3 % 4) * 1.6; P(x - 0.5, y, '#fdf6b8', 1.5, 0.5); P(x, y - 0.5, '#fdf6b8', 0.5, 1.5); }
  });
  def('asianjasmine', function (d) {
    var w = d.state === 'winter', G = w ? ['#2c3f2c', '#4c5f3a', '#7f7a4a', '#a06a48'] : ['#1f4f2b', '#33773a', '#6bab52', '#a5cf6a'];
    [[8, 0.5], [56, 63]].forEach(function (q) { line(q[0], 57, q[1], 60.5, '#7a4a38', 0.5); lf(q[1], 60, q[1] < 9 ? 2.4 : 0.7, 2.5, 1.4, [G[1], G[2]]); });
    mat(13, 150, function (x, y, v) { lf(x, y + 1, R() < 0.5 ? rnd(0.35, 1) : rnd(2.1, 2.8), rnd(3.4, 4.6), 2.2, v < 0.15 ? [G[1], G[2]] : v < 0.6 && R() < 0.5 ? [G[0], G[1]] : R() < 0.22 ? [G[1], G[3]] : [G[1], G[2]], 0.6); });
    if (open) for (var i = 0; i < 13; i++) fl(5 + i * 4.5 + rnd(-1, 1), 50 + (i * 4 % 7) * 1.3, { n: 5, r: 1.9, w: 0.9, c: ['#efe3b0', '#fdf7dc', '#ffffff'], m: '#e0a030', mr: 0.25, rot: 1.57 + i, rim: '#24482a' });
  });
  def('scarletpea', function (d) {
    var w = d.state === 'winter', B = ['#7a5738', '#a07a50'], T = [[-30, 3], [-23, 9], [-13, 12], [-5, 14], [6, 13], [14, 11], [23, 9], [30, 3]];
    T.forEach(function (q, i) { var x1 = 32 + q[0] + rnd(-1, 1), h = w ? 1 + q[1] * 0.18 : q[1] + rnd(-1, 1), at = st(32 + q[0] * 0.08, x1, 61 - h, w ? B : ['#8a4a3a', '#6d7a40'], 0.5, 0.8);
      if (w) { along(at, 0.3, 1, 4, function (x, y, s) { P(x, y - 0.5, B[1], 1.5, 0.5); }); return; }
      along(at, 0.25, 1, 6, function (x, y, s, t) { var a = s > 0 ? 0.55 : 2.6; for (var e = 0; e < 3; e++) { var lx = x + Math.cos(a) * (e * 1.4 + 0.8), ly = y - Math.sin(a) * (e * 1.4 + 0.8); lf(lx, ly, a + 0.9, 1.7, 0.9, ['#35603c', '#5c8c52']); lf(lx, ly, a - 0.9, 1.7, 0.9, ['#35603c', '#7fab6a']); } });
      if (open) { var e2 = at(0.72); if (i % 2 === 0 || i === 3) pea(e2[0], e2[1] - 3); var e1 = at(1); pea(e1[0] - (q[0] > 0 ? 1 : -1), e1[1] - 2); } });
    function pea(x, y) { line(x, y + 1, x, y + 4, '#6d7a40', 0.5); sp(x, y, '..lll../.lsssl./.lsrsl./..srs../.ss.ss./.sd.ds./..d.d..', { l: '#ffc4ac', s: '#f58d74', d: '#d65f4e', r: '#c23f3a' }, x > 32 ? 1 : -1, '#4a2c26'); }
  });

  // ---- spikes ----
  def('obedient', function (d) {
    if (d.state === 'winter') { fan({ n: 6, f: 9, w: 23, t: 14, d: 8, j: 7, c: 1.2, k: 0.8, G: ['#6b4c2f', '#94714a', '#b8966a'] }).forEach(function (s) { along(s.at, 0.55, 1, 8, function (x, y, q) { P(x + (q > 0 ? 0.5 : -1), y, '#8a6642', 1, 1); P(x + (q > 0 ? 1 : -1), y - 0.5, '#c4a476', 0.5, 0.5); }); }); return; }
    var G = ['#33632f', '#4f8a42', '#83b868'], b = open;
    fan({ n: b ? 6 : 7, f: 10, w: 26, t: b ? 4 : 20, d: b ? 7 : 9, j: b ? 7 : 5, c: 1.15, G: [G[0], G[1], G[1]] }).forEach(function (s) {
      pairs(s.at, 0.14, b ? 0.52 : 0.96, b ? 5 : 9, 6.4, 1.5, R() < 0.5 ? [G[0], G[1]] : [G[1], G[2]], 0.62, 1.2); if (!b) return;
      along(s.at, 0.56, 0.98, 9, function (x, y, q, t) { if (t > 0.9) { P(x - 0.5, y, '#8dbb70', 1.5, 1); return; } sp(x + 1.9, y, 'ppp./pPPw/.dPw', { p: '#dba0d4', P: '#c67cc0', d: '#9c5599', w: '#fbe6f6' }, 1, '#7a4678'); sp(x - 1.7, y + 1, 'ppp./pPPw/.dPw', { p: '#eec0e8', P: '#d594ce', d: '#9c5599', w: '#fff2fc' }, -1, '#7a4678'); });
    });
  });
  // pairs of long tubes in rings up a bare stem, with gaps between the rings
  var TUBE = { lyre: ['cc...../cPPl.../.PPPl../..PPPl./..PPPPl/...PPll/....l.l', { c: '#6e4a5c', P: '#a9a4e0', l: '#dfe0fb' }], red: ['cc....../cRRr..../.RRRRrr./..RRRRRr/....RR.r/.....r..', { c: '#5e2a2c', R: '#d81e2c', r: '#ff6a58' }], pen: ['cPP..l../cPPPPll./.PPPPlll/..PPPwwl/....Pll./.....l..', { c: '#4d5a34', P: '#a865c8', l: '#dcb2f0', w: '#ffffff' }], rock: ['cRR...r/.RRRRr./..RRRRr/...RRrr/.....r.', { c: '#6a3a34', R: '#cf2148', r: '#ff7a90' }] };
  function whorls(at, t0, t1, n, kind, rim, off) { along(at, t0, t1, n, function (x, y) { var T = TUBE[kind]; sp(x + (off || 2), y + 0.5, T[0], T[1], 1, rim); sp(x - (off || 2), y + 0.5, T[0], T[1], -1, rim); P(x - 0.5, y - 0.5, T[1].c, 1, 1.5); }); }
  def('lyreleaf', function (d) {
    var G = ['#3b6337', '#5c8c49', '#8cb765']; ros(54, 9, 21, 7, G, '#7a3f5a', 0.36);
    if (open) fan({ y: 55, n: 4, f: 3, w: 18, t: 4, d: 5, j: 6, c: 1.3, k: 0.8, G: ['#5e4a4c', '#6c5a4c', '#7a5a5e'] }).forEach(function (s) { whorls(s.at, 0.46, 0.94, 4, 'lyre', '#4f4a78', 2.4); P(s.x - 0.5, s.y - 1, '#7a5068', 1, 2); });
  });
  def('cedarsage', function (d) {
    var G = ['#3a6644', '#5d9060', '#92bd8a'], w = d.state === 'winter', b = open, q = [], i;
    var S = b ? fan({ y: 56, n: 5, f: 5, w: 23, t: 4, d: 9, j: 8, c: 1.25, k: 0.8, G: ['#4f5a34', '#6a3a38', '#7a3036'] }) : [];
    for (i = 0; i < (w ? 12 : 24); i++) { var a = (i * 0.618 % 1) * 3.14, r = Math.sqrt((i + 0.6) / (w ? 12 : 24)); q.push([32 + Math.cos(a) * r * (w ? 17 : 21), 58 - Math.sin(a) * r * (w ? 5 : 17)]); }
    q.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p, i) { scal(p[0], p[1], rnd(3.4, 4.4), i % 3 ? G : [G[0], G[0], G[1]], p[0] < 32 ? -1 : 1); });
    S.forEach(function (s) { whorls(s.at, 0.5, 0.95, 4, 'red', '#5a1a1c', 2.6); });
  });
  // a flat, round leaf with a scalloped edge and a few veins
  function scal(x, y, r, G, s) { var n, a; for (var z = 0; z < 2; z++) for (n = 0; n < 9; n++) { a = n * 0.698 + 0.3; var o = z ? 0.75 : 1.25; (z ? P : edge)(x + Math.cos(a) * r * 0.85 - o, y + Math.sin(a) * r * 0.62 - o, z ? G[1] : '#24452f', o * 2, o * 2); }
    for (var b = -r; b <= r; b += 0.5) { var h = Math.sqrt(r * r - b * b) * 0.95; P(x - h, y + b * 0.75, G[1], h * 2, 0.5); } line(x - s * r, y + r * 0.5, x + s * r * 0.8, y - r * 0.45, G[0]); line(x, y, x + s * r * 0.5, y + r * 0.4, G[0]); line(x - s * r * 0.4, y + 0.5, x - s * r * 0.1, y - r * 0.6, G[0]); for (n = 0; n < 4; n++) { a = 3.5 + n * 0.5; P(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.68, G[2], 1, 0.5); } }
  def('scarletsage', function (d) {
    if (d.state === 'winter') { fan({ n: 5, f: 6, w: 20, t: 18, d: 10, j: 7, c: 1.4, k: 0.8, G: ['#5a4230', '#7d6046', '#5e4038'] }).forEach(function (s) { along(s.at, 0.55, 0.98, 6, function (x, y) { P(x - 1.5, y, '#8a5a4c', 1, 1); P(x + 0.5, y, '#6b443a', 1, 1); }); along(s.at, 0.2, 0.45, 2, function (x, y, q) { lf(x, y, q > 0 ? -0.7 : 3.9, 4, 1.7, ['#7a6042', '#a08558'], 1); }); }); return; }
    var G = ['#2d5f32', '#4a8848', '#80b566'], b = open;
    fan({ n: 6, f: 6, w: 24, t: b ? 4 : 24, d: b ? 9 : 14, j: b ? 8 : 6, c: 1.3, k: 0.8, G: b ? [G[0], G[0], '#4a2a2c', '#3f2028'] : [G[0], G[1]] }).forEach(function (s, i) {
      along(s.at, 0.14, b ? 0.5 : 0.98, b ? 4 : 6, function (x, y, q, t) { var L = R() < 0.5 ? [G[0], G[1]] : [G[1], G[2]]; lf(x, y, 0.25, 6.4 - t * 2, 4 - t, L, 1.4); lf(x, y, 2.9, 6.4 - t * 2, 4 - t, L, 1.4); });
      if (b) { whorls(s.at, 0.58, 0.92, 3, 'red', '#5a1a1c', 2.6); P(s.x - 0.5, s.y, '#3f2028', 1, 3); } });
  });
  def('penstemon', function (d) {
    var G = ['#2c5c36', '#457f49', '#7bb06a'], b = open; if (d.state === 'winter') { ros(57, 9, 13, 3.6, G, null, 0.4); return; }
    fan({ n: 4, f: 5, w: 20, t: b ? 4 : 22, d: b ? 6 : 10, j: b ? 6 : 5, c: 1.2, k: 0.8, G: [G[0], G[1], '#6b6a48'] }).forEach(function (s, i) {
      pairs(s.at, 0.1, b ? 0.5 : 0.95, b ? 5 : 7, 8.5, 2.2, duo(G, i), 0.5, 3); if (!b) return;
      along(s.at, 0.6, 1, 3, function (x, y, q, t) { var o = 5.2 - t * 2.6; [-1, 1].forEach(function (z) { var yy = y - 1 + (z > 0 ? 1.5 : 0); line(x, y + 1, x + z * o * 0.6, yy, '#5d7446', 0.5); sp(x + z * (o + 0.6), yy + 0.5, TUBE.pen[0], TUBE.pen[1], z, '#43285a'); }); });
    });
    ros(58, 7, 11, 3, G, null, 0.35);
  });
  def('cobaea', function (d) {
    var G = ['#33633c', '#4f8650', '#85b574']; ros(55, 9, 17, 5, G, null, 0.4);
    if (open) fan({ y: 55, n: 4, f: 4, w: 21, t: 5, d: 6, j: 5, c: 1.15, k: 1.2, G: [G[0], G[1], G[1]] }).forEach(function (s) {
      pairs(s.at, 0.16, 0.34, 2, 6, 2.6, [G[1], G[2]], 0.6, 1);
      along(s.at, 0.44, 0.96, 6, function (x, y, q, t) { sp(x + q * 2.6, y + 0.5, '.gP....../gPPPP..../.PPPPPP../.PPPPwwwl/..PPwdwdw/..PPPwwww/....wl.wl', { g: '#5d8a4c', P: '#cf9fd6', w: '#fff6ff', l: '#ecd0ee', d: '#a566b4' }, q, '#5a3a60'); }); P(s.x - 0.5, s.y - 1, '#a9c988', 1.5, 2); });
  });
  def('rockpenstemon', function (d) {
    var G = ['#3c6343', '#5c8a58', '#97bd88'], b = open, i, q = [];
    if (b) fan({ y: 56, n: 6, f: 8, w: 25, t: 5, d: 10, j: 8, c: 1.2, k: 0.6, G: ['#6f7a4a', '#7d6a4a', '#8a4a44'] }).forEach(function (s) { along(s.at, 0.6, 0.97, 4, function (x, y, z) { sp(x + z * 1.9, y + 0.5, TUBE.rock[0], TUBE.rock[1], z, '#551426'); }); });
    for (i = 0; i < 70; i++) { var a = (i * 0.618 % 1) * 3.14, r = Math.sqrt((i + 0.5) / 70); q.push([32 + Math.cos(a) * r * 24, 60 - Math.sin(a) * r * (b ? 18 : 22)]); }
    q.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p, i) { rl(p[0], p[1], rnd(1.5, 2), i % 4 ? G : [G[0], G[0], G[1]], 0.9); });
  });

  // ---- milkweeds ----
  function pod(x, y, s, L) { for (var t = 0; t <= 1; t += 0.05) { var w = Math.max(0.5, 3.4 * Math.sin(Math.min(1, t * 0.95 + 0.14) * 2.95)); P(x + s * (4.5 * Math.sin(t * 2)) - w / 2, y - t * 7.5, L[1], w, 0.8); P(x + s * (4.5 * Math.sin(t * 2)) - w / 2, y - t * 7.5, L[2], Math.max(0.5, w * 0.35), 0.8); P(x + s * (4.5 * Math.sin(t * 2)) + w / 2 - 0.5, y - t * 7.5, L[0], 0.5, 0.8); } }
  // a round head built of small star flowers, so its edge is bumpy. C: shade, main, light, middle
  function ball(x, y, r, C, rim) { rl(x, y, r + 0.3, [C[0], C[0], C[0]], 0.92, rim); var n = Math.round(r * r * 0.8); for (var i = n - 1; i >= 0; i--) { var a = i * 2.4, q = Math.sqrt((i + 0.4) / n) * r, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q * 0.92, L = Math.sin(a) * q > r * 0.4 ? C[1] : C[2]; P(u - 1, v - 0.5, L, 2, 1); P(u - 0.5, v - 1, L, 1, 2); P(u - 0.25, v - 0.25, C[3], C[4] || 0.5, C[4] || 0.5); } }
  function fluff(x, y, s) { sp(x + s * 0.5, y - 2, '......w..w./..t..w.ww.w/.tT.wwWw.w./.tTwwwwwW.w/.tTTwWwwww./.tTTTwwWww./..tTTTww.../...tTTT..../....tt.....', { t: '#8a6a44', T: '#c8a676', w: '#fffdf4', W: '#dcd6c2' }, s, '#5a4530'); }
  def('asperula', function (d) {
    var b = open, w = d.state === 'winter', G = w ? ['#7d6444', '#a3865c', '#c9ae80'] : ['#40683e', '#618d50', '#95bd74'];
    fan({ n: w ? 7 : 8, f: 4, w: w ? 27 : 27, t: w ? 40 : b ? 13 : 20, d: w ? 13 : b ? 22 : 24, j: 8, c: 0.8, k: 0.8, G: w ? G : ['#7a5a4a', '#73804c', G[1]] }).forEach(function (s, i) {
      if (w) { along(s.at, 0.5, 0.9, 2, function (x, y, q) { lf(x, y, q > 0 ? -0.5 : 3.6, 5, 0.9, [G[0], G[2]], 1.5); }); if (i === 1 || i === 4) fluff(s.x, s.y, s.s); return; }
      alt(s.at, 0.2, 0.96, 9, 9, 1.2, duo(G, i), 0.65, 2.2);
      if (b) { if (i === 0) pod(s.x, s.y, s.s, ['#5d7a40', '#8fae5c', '#c6d890']); else ball(s.x, s.y - 1, 4.2, ['#7f9446', '#b4c766', '#d3e285', '#8a2f50', 1], '#4a3a34'); } });
  });
  def('antelopehorn', function (d) {
    var b = open, w = d.state === 'winter', G = w ? ['#6b4c2f', '#8f6d48', '#b8966a'] : ['#35632f', '#528741', '#8cba62'];
    fan({ n: 5, f: 4, w: 25, t: w ? 30 : b ? 9 : 14, d: w ? 13 : b ? 21 : 20, j: b ? 6 : 5, c: 0.95, k: 1, G: [G[0], G[1], G[1]] }).forEach(function (s, i) {
      if (w) { if (i !== 2) fluff(s.x + s.s, s.y - 1, s.s); else lf(s.x, s.y, 1.2, 5, 2.4, [G[1], G[2]]); return; }
      alt(s.at, 0.16, 0.92, 7, 10.5, 3.6, duo(G, i), 0.5, 1.5);
      if (b) dome(s.x, s.y); else if (i !== 3) { pod(s.x, s.y + 1, s.s, ['#6a8748', '#9dbb68', '#d0e29c']); if (i % 2) pod(s.x, s.y + 2, -s.s, ['#6a8748', '#9dbb68', '#d0e29c']); } });
  });

  // ---- daisies and stars ----
  def('sunflower', function (d) {
    var w = d.state === 'winter', b = open, G = w ? ['#7a5c38', '#a58456', '#cfb283'] : ['#3b6a30', '#578a42', '#8ab864'];
    fan({ n: w ? 5 : 6, f: 9, w: w ? 20 : 24, t: w ? 8 : b ? 7 : 12, d: 6, j: 6, c: 1.1, k: 1, G: [G[0], G[1]] }).forEach(function (s, i) {
      if (w) { along(s.at, 0.3, 0.7, 4, function (x, y, q) { lf(x, y, q > 0 ? -1 : 4.14, 7, 1, [G[0], G[2]], 1); }); along(s.at, 0.74, 1, 3, function (x, y, q, t) { var z = t > 0.98 ? 0 : q * 2.4; line(x, y + 1.5, x + z, y, G[1]); P(x + z - 1, y - 1, '#4a3322', 2, 1.5); P(x + z - 1, y - 1.5, '#7d5c3c', 1.5, 0.5); }); return; }
      alt(s.at, 0.1, b ? 0.72 : 0.98, b ? 9 : 13, 9.5, 1.5, duo(G, i), 0.35, 5); if (!b) return;
      along(s.at, 0.56, 1, 4, function (x, y, q, t) { var z = t > 0.98 ? 0 : q * 3.4; line(x, y + 2, x + z, y, G[1]); fl(x + z, y, { n: 9, r: 3.6, w: 1.2, c: ['#e8a812', '#fbcb24', '#ffe562'], m: '#6b4416', mr: 1, m2: '#a8742a', rim: '#4a4a1c', rot: 0.2 + i }); }); });
  });
  def('texasaster', function (d) {
    var w = d.state === 'winter', b = open, G = w ? ['#6b5038', '#8d6f50', '#b09471'] : ['#376238', '#54864e', '#89b572'];
    fan({ n: 5, f: 6, w: 22, t: w ? 14 : b ? 9 : 20, d: 9, j: 7, c: 1.25, k: 0.8, G: [G[0], G[1]] }).forEach(function (s, i) {
      if (!w) along(s.at, 0.1, b ? 0.66 : 0.98, b ? 7 : 9, function (x, y, q, t) { var a = q > 0 ? 0.15 : 2.99, l = 9 - t * 5.5, L = duo(G, i); line(x, y, x + q * 1.5, y - 0.5, G[0]); lf(x + q * 1.2, y - 0.3, a, l, l * 0.52, L, 1.6); });
      if (w || b) along(s.at, 0.66, 1, 5, function (x, y, q, t) { var z = t > 0.98 ? 0 : q * (6.4 - (t - 0.66) * 10); line(x, y + 2.5, x + z, y, G[1]); if (w) { P(x + z - 1, y - 1.5, '#e6dac0', 2, 2); P(x + z - 0.5, y, '#8d6f50', 1, 1); P(x + z, y - 2, '#fffaf0', 0.5, 0.5); } else fl(x + z, y - 0.5, { n: 8, r: 2.6, w: 0.8, c: ['#9d8cd8', '#c3b6f0', '#e6defc'], m: q > 0 && i % 2 ? '#b04a7c' : '#f2c93c', mr: 0.6, rim: '#42406a', rot: 0.39 * (i % 2) }); }); });
  });
  def('fleabane', function (d) {
    var b = open, G = ['#4a6b44', '#6f945c', '#a3c284'], i; blades(b ? 34 : 44, 5, 27, b ? 38 : 40, b ? 12 : 13, G, 0.8, 1.2);
    for (i = 0; i < 16; i++) lf(32 + rnd(-16, 16), 58 - rnd(0, 8), i % 2 ? 0.7 : 2.4, 5, 1, [G[1], G[2]]);
    if (b) fan({ n: 11, f: 5, w: 27, t: 7, d: 19, j: 13, c: 1.05, k: 0.6, G: [G[0], G[1], G[1]] }).forEach(function (s, i) { if (i === 3 || i === 6) { P(s.x - 1.5, s.y - 1, '#c04a86', 3, 2.5); P(s.x - 1, s.y - 2, '#e88ab8', 2, 1.5); P(s.x - 1, s.y + 1.5, G[0], 2, 1); } else fl(s.x, s.y, { n: 12, r: 3.4, w: 0.8, c: ['#e4dcf0', '#ffffff', '#ffffff'], m: '#f2bd22', mr: 1.25, m2: '#ffe066', rim: '#5a5f62' }); });
  });
  def('yellowstar', function (d) {
    var G = ['#3d6b35', '#5a8f47', '#92c06c']; if (d.state !== 'bloom') { ros(57, 8, 11, 3.2, G, null, 0.42); ros(56, 5, 6, 2.4, [G[1], G[2], '#b6d98c'], null, 0.6); return; }
    fan({ n: 4, f: 3, w: 19, t: 8, d: 10, j: 8, c: 1.15, k: 0.8, G: [G[0], G[1]] }).forEach(function (s, i) {
      alt(s.at, 0.08, 0.86, 8, 7, 2, duo(G, i), 0.6, 0.5); var q = s.at(0.62), z = s.s * 6.5; line(q[0], q[1], q[0] + z, q[1] - 5, G[1], 0.8); star(q[0] + z, q[1] - 6); star(s.x, s.y); if (i === 1) { q = s.at(0.45); line(q[0], q[1], q[0] - z, q[1] - 5, G[1]); star(q[0] - z, q[1] - 6); } });
    function star(x, y) { lf(x, y + 1, 0.2, 4, 1.4, [G[1], G[2]], 1); lf(x, y + 1, 2.94, 4, 1.4, [G[1], G[2]], 1); fl(x, y, { n: 5, r: 4.6, w: 2.4, pk: 0.8, c: ['#e9b414', '#ffd52a', '#ffec70'], m: '#c07c12', mr: 0.75, rot: 1.57, rim: '#55511c' }); }
  });

  // ---- rain lilies ----
  function lily(x, y, r, w, C, rim) { fl(x, y, { n: 6, r: r, w: w, c: C, m: '#f0b52c', mr: 0.75, m2: '#ffdc60', rot: 0.52, sq: 0.92, rim: rim }); }
  def('rainlily', function (d) {
    var G = ['#3f7a34', '#5c9c44', '#94c866'], b = open; [-23, -15, -9, -4, 3, 8, 14, 22].forEach(function (u, i) { st(32 + u * 0.14, 32 + u + rnd(-1, 1), (b ? 30 : 26) + Math.abs(u) * 0.9 + (i % 2) * 6, duo(G, i), 0.8, 2); });
    if (b) { [[-14, 15], [1, 9], [16, 20]].forEach(function (q) { st(32 + q[0] * 0.1, 32 + q[0], q[1], ['#6f8a48', '#8a7a58'], 0.8, 1.3); lily(32 + q[0], q[1], 6, 2, ['#e6e2ee', '#ffffff', '#ffffff'], '#4e5560'); }); st(33, 40, 34, ['#6f8a48', '#8a5a50'], 0.6, 1.5); lf(40, 35, 1.5, 5, 2, ['#c98a8c', '#f2d6d6']); }
  });
  def('giantrainlily', function (d) {
    var G = ['#3d6b5c', '#5f9080', '#9cc0ac'], b = open; [-20, -12, -5, 4, 11, 21].forEach(function (u, i) { arch(32 + u * 0.18, u * 1.2, (b ? 24 : 28) - Math.abs(u) * 0.25, 1.7, G); });
    if (b) [[-13, 13, 0], [13, 9, 0], [1, 26, 1]].forEach(function (q) { var x = 32 + q[0], y = q[1]; st(32 + q[0] * 0.15, x, y + 13, ['#5f8a68', '#8fae80'], 1.1, 1.3); for (var e = 0; e < 13; e++) P(x - (e < 6 ? 1.2 - e * 0.08 : 0.6), y + e, e < 7 ? '#f0f2dc' : '#bccf9c', e < 6 ? 2.4 - e * 0.16 : 1.2, 1);
      if (q[2]) { lf(x, y + 3, 1.57, 9, 4, ['#d982a0', '#f6bccc']); return; } lf(x, y + 2, 0.5, 8.5, 3, ['#dcd8e4', '#f4f2f8']); lf(x, y + 2, 2.64, 8.5, 3, ['#dcd8e4', '#f4f2f8']); lf(x, y + 2, 1.9, 9, 3.2, ['#e6e2ec', '#ffffff']); lf(x, y + 2, 1.24, 9, 3.2, ['#e6e2ec', '#ffffff']); lf(x, y + 2, 0.02, 7.5, 2.8, ['#e0d6e2', '#ffffff'], 1); lf(x, y + 2, 3.12, 7.5, 2.8, ['#e0d6e2', '#ffffff'], 1); P(x - 1, y - 1, '#f0b52c', 0.5, 2); P(x + 0.5, y - 1.5, '#f0b52c', 0.5, 2.5); P(x - 1, y + 1, '#c9d88a', 2, 1); });
  });

  // ---- spiderworts ----
  function buds(x, y, C, n) { for (var i = 0; i < n; i++) { var u = (i / (n - 1) - 0.5) * 2; line(x, y, x + u * 3, y + 1.5 + (1 - Math.abs(u)) * 1.5, C[0]); lf(x + u * 2.6, y + 1 + (1 - Math.abs(u)), u < 0 ? 4.2 : 5.2, 3.2, 1.6, C); } }
  def('spiderwort', function (d) {
    if (d.state === 'winter') { var B = ['#8f7a50', '#b8a06c', '#dcc894'], i; for (i = 0; i < 11; i++) { var u = (i * 0.618 % 1) * 2 - 1; arch(32 + u * 5, u * 24, 7 + (i % 3) * 2, 1.2, B); } [-6, -2, 1, 5].forEach(function (x, i) { st(32 + x, 32 + x * 1.5, 53 - i % 2 * 3, ['#4c7a4a', '#7fae68'], 1, 1.2); }); return; }
    var G = ['#3f7054', '#5c9470', '#97c49a'], b = open; [-27, 25, -19, 20, -11, 12, -5, 6].forEach(function (u, i) { arch(32 + u * 0.2, u, (b ? 28 : 34) + (i % 3) * 3 - Math.abs(u) * 0.2, 1.5, G); });
    if (b) fan({ n: 6, f: 5, w: 23, t: 6, d: 8, j: 9, c: 1.1, k: 0.8, G: [G[0], G[1]] }).forEach(function (s, i) { var q = s.at(0.55); lf(q[0], q[1], s.s > 0 ? 0.5 : 2.6, 10, 1.4, [G[1], G[2]], 5); lf(s.x, s.y + 3, s.s > 0 ? 2.7 : 0.4, 5, 1, [G[1], G[2]], 2); buds(s.x, s.y + 2, ['#4f7a50', '#8ab878'], 4); rd(s.x, s.y, { n: 3, r: 2, off: 1.9, c: ['#4a50b8', '#6a74e0', '#8f9cf8'], m: '#ffe05a', mr: 0.75, rot: 1.57 + (i % 3 - 1) * 0.25, rim: '#2c2f70' }); });
  });
  def('giantspiderwort', function (d) {
    var G = ['#33643c', '#4f8a50', '#8cbf78'], b = open; [-26, 26, -20, 19, -11, 12, -3].forEach(function (u, i) { arch(32 + u * 0.22, u, (b ? 26 : 33) + (i % 3) * 3 - Math.abs(u) * 0.25, 3, G); });
    if (b) spiderheads(G);
  });

  // ---- leafy plants with open flowers ----
  def('globemallow', function (d) {
    var w = d.state === 'winter', b = open, G = w ? ['#77705c', '#9a917a', '#bdb59c'] : ['#5c7a62', '#83a082', '#b9ceb0'];
    fan({ n: 7, f: 7, w: 25, t: w ? 22 : b ? 4 : 20, d: w ? 12 : 11, j: 8, c: 1.2, k: 0.8, G: [G[0], G[1]] }).forEach(function (s, i) {
      if (w) { along(s.at, 0.5, 0.95, 5, function (x, y, q) { P(x + (q > 0 ? 0.5 : -1.5), y, '#8a7a5c', 1, 1); }); alt(s.at, 0.1, 0.3, 3, 4, 1.8, ['#6d8468', '#9cb294'], 0.4, 0); return; }
      alt(s.at, 0.1, 0.98, 12, 5.6, 1.9, duo(G, i), 0.7, 1); if (!b) return;
      along(s.at, 0.42, 1, 6, function (x, y, q, t) { if (t > 0.98) { P(x - 0.5, y - 1, '#e2663a', 1.5, 1.5); return; } if (R() < 0.12) return; rd(x + q * 1.8, y, { n: 5, r: 0.95, off: 1.35, c: ['#d9592a', '#ee7c3e', '#ffa66c'], m: '#ffe27a', mr: 0.5, rot: 1.57, rim: '#6a3420' }); }); });
  });
  def('squarebud', function (d) {
    var b = open, G = ['#3f6d40', '#5e8f54', '#96bd7c'], i; if (d.state === 'winter') { G = ['#6f5236', '#957350', '#bd9b70']; blades(20, 6, 23, 48, 7, G, 0.8, 1.2); for (i = 0; i < 9; i++) lf(32 + rnd(-14, 14), 59 - rnd(0, 3), i % 2 ? 0.5 : 2.6, 4, 1, i % 3 ? [G[1], G[2]] : ['#5f7548', '#86a066']); return; }
    var S = fan({ n: 9, f: 6, w: 27, t: b ? 14 : 18, d: 24, j: 8, c: 1, k: 0.8, G: ['#7a5a44', G[1]] }); S.forEach(function (s, i) { alt(s.at, 0.15, 1, 10, 6.6, 1.1, duo(G, i), 0.75, 0.8); });
    if (b) { S.forEach(function (s, i) { if (i !== 4) bl(s.x, s.y - 1.5); }); [[0, 0.6], [2, 0.55], [5, 0.62], [8, 0.5]].forEach(function (q) { var p = S[q[0]].at(q[1]); bl(p[0], p[1]); }); }
    function bl(x, y) { rd(x, y, { n: 4, r: 1.9, off: 2, c: ['#d9a90c', '#fbd822', '#ffee66'], m: '#4a3414', mr: 0.75, rot: 0.785, rim: '#585a1c' }); }
  });
  function trumpet(x, y, r, s) { if (s) { sp(x, y, '.......ll/.....PPl./ddPPPPll./ddPPPPlw./.....PPl./.......ll', { d: '#7a62b0', P: '#a48ad8', l: '#d6c6f6', w: '#f6f0ff' }, s, '#41325f'); return; } rd(x, y, { n: 5, r: r * 0.4, off: r * 0.62, c: ['#8468c4', '#ab94e0', '#cdbcf6'], m: '#53348a', mr: 0.75, rot: 1.57, rim: '#41325f' }); }
  def('wildpetunia', function (d) {
    var b = open, w = d.state === 'winter', G = w ? ['#6e5238', '#917152', '#b59670'] : ['#38683a', '#558b4c', '#8dbb6c'];
    fan({ n: 5, f: 4, w: w ? 17 : 23, t: w ? 42 : 8, d: w ? 6 : 15, j: w ? 4 : 11, c: 1.1, k: 0.8, G: [G[0], G[1]] }).forEach(function (s, i) {
      if (w) { P(s.x - 1, s.y - 2.5, G[1], 0.5, 3); P(s.x + 0.5, s.y - 2.5, G[2], 0.5, 3); P(s.x - 0.5, s.y - 1, G[0], 1.5, 1); return; }
      pairs(s.at, 0.16, 0.8, 4, 7.4, 3, duo(G, i), 0.55, 1.6); if (!b) return; if (i === 1) trumpet(s.x + s.s * 3, s.y, 4, s.s); else trumpet(s.x, s.y, 4.6); });
    if (w) ros(58, 8, 12, 3.4, ['#4a6b40', '#6b8b54', '#93ae72'], null, 0.35);
  });
  def('snakeherb', function (d) {
    var b = open, G = ['#3c6a38', '#578c48', '#91be6e'], i; if (d.state === 'winter') { G = ['#6b5440', '#8f7558', '#b39a78']; fan({ n: 9, f: 13, w: 25, t: 47, d: 6, j: 4, c: 1, k: 0.6, G: [G[0], G[1]] }).forEach(function (s, i) { along(s.at, 0.4, 1, 2, function (x, y, q) { lf(x, y, q > 0 ? 0.1 : 3.04, 2.6, 0.9, i % 4 ? [G[1], G[2]] : ['#667a4c', '#8ba068'], 1); }); }); return; }
    var S = fan({ n: 10, f: 13, w: 27, t: 9, d: 18, j: 10, c: 1, k: 0.6, G: [G[0], G[1]] }); S.forEach(function (s, i) { pairs(s.at, 0.12, 0.98, 6, 5.6, 1.3, duo(G, i), 0.75, 0); });
    if (b) S.forEach(function (s, i) { var p = s.at([0.5, 0.8, 0.35, 0.95, 0.62, 0.9, 0.45, 0.75, 0.3, 0.97][i]); bl(p[0] + s.s * 1.5, p[1] - 1); if (i % 3 === 0) { p = s.at(0.92); bl(p[0], p[1]); } });
    function bl(x, y) { fl(x, y, { n: 5, r: 3, w: 1.7, pk: 0.75, c: ['#8a62c8', '#ac8ae2', '#d2bcf6'], m: '#f4ecff', mr: 0.5, rot: 4.71, rim: '#40305c' }); }
  });
  function ragged(x, y, a, len, G) { var ca = Math.cos(a), sa = Math.sin(a); line(x, y, x + ca * len, y - sa * len, G[0], 0.8); for (var i = 1; i < len / 2.8; i++) { var t = i * 2.8 - 1, l = 4 * Math.sin(3 * (t / len) * 0.8 + 0.5); [-1, 1].forEach(function (s) { lf(x + ca * t, y - sa * t, a + s * 0.95, Math.max(1.2, l), 1.4, s > 0 ? [G[0], G[1]] : [G[1], G[2]]); }); } lf(x + ca * len, y - sa * len, a, 2.5, 2, [G[1], G[2]]); }
  def('bluecurls', function (d) {
    var G = ['#3c6b36', '#58904a', '#92c06e'], i; if (d.state !== 'bloom') { [0.05, 3.09, 0.4, 2.74, 0.8, 2.34, 1.25, 1.9].forEach(function (a, i) { ragged(32, 59, a, 21 - i * 1.4, G); }); return; }
    fan({ n: 5, f: 5, w: 20, t: 9, d: 9, j: 7, c: 1.2, k: 0.9, G: [G[0], G[1]] }).forEach(function (s, i) {
      along(s.at, 0.12, 0.56, 3, function (x, y, q) { ragged(x, y, q * s.s > 0 ? 0.35 : 2.8, 9, G); }); curl(s.x, s.y, s.s); var p = s.at(0.66); if (i !== 4) { line(p[0], p[1], p[0] + s.s * 5, p[1] - 4, G[1]); curl(p[0] + s.s * 5, p[1] - 5, s.s); } });
    function curl(x, y, s) { for (var pass = 0; pass < 2; pass++) for (var i = 0; i < 14; i++) { var a = 3.6 - i * 0.42, r = 4.4 - i * 0.24, u = x + s * (1 + Math.cos(a) * r), v = y - 1.5 - Math.sin(a) * r; if (!pass) { edge(u - 2, v - 2, '#4a4478', i > 9 ? 3 : 4, i > 9 ? 3 : 4); continue; } if (i > 9) { P(u - 0.5, v - 0.5, i % 2 ? '#86ab66' : '#b3d08c', 1.5, 1.5); continue; } P(u - 1.5, v - 0.5, '#7d72d6', 3, 1.5); P(u - 1, v - 1.5, '#9d94ee', 2, 3); P(u - 1, v - 1, '#b9b2f8', 1.5, 1.5); if (i % 2) { P(u - 0.5, v - 0.5, '#f6f4ff', 0.5, 0.5); P(u, v - 2.5, '#d6d0fb', 0.5, 1); } } }
  });
  def('gaura', function (d) {
    var b = open, G = ['#46703f', '#65924f', '#9cc078'], i; if (!b) { ros(56, 11, 16, 2.6, ['#5a6440', '#6d8f50', '#9cbc72'], '#a0505a', 0.42); return; }
    var S = fan({ n: 7, f: 5, w: 26, t: 4, d: 9, j: 9, c: 1.25, k: 0.5, G: [G[0], G[1], '#7d7450', '#96505a'] });
    for (i = 0; i < 30; i++) lf(32 + rnd(-13, 13), 60 - rnd(0, 13), i % 2 ? rnd(0.3, 1.1) : rnd(2, 2.8), 6, 1.3, i % 3 ? [G[0], G[1]] : [G[1], G[2]]);
    S.forEach(function (s, i) { alt(s.at, 0.25, 0.42, 2, 4, 1, [G[1], G[2]], 0.9, 0); along(s.at, 0.46, 0.9, 4, function (x, y, q) { sp(x + q * 1.9 * s.s, y, '.ww...ww./wwww.wwww/.wwwwwww./...wpw.../..wwpww../.ww.y.ww./....y.y../...y...y.', { w: '#ffffff', p: '#f08cac', y: '#e6b0a0' }, q, '#6a5560'); }); along(s.at, 0.93, 1, 2, function (x, y) { P(x - 0.5, y - 1, '#d0607e', 1, 1.5); }); });
  });
  def('saltmarshmallow', function (d) {
    var b = open, w = d.state === 'winter', G = w ? ['#69503a', '#8c6f52', '#b0926e'] : ['#456c48', '#658f5c', '#9cc088'], F = [];
    fan({ n: 4, f: 5, w: 16, t: w ? 9 : b ? 8 : 16, d: 6, j: 7, c: 1.2, k: 1.1, G: [G[0], G[1]] }).forEach(function (s, i) {
      [[0.42, 9], [0.62, 8], [0.8, 5]].forEach(function (q, j) { var p = s.at(q[0]), z = ((i + j) % 2 ? 1 : -1) * q[1], x = Math.max(4, Math.min(60, p[0] + z)); line(p[0], p[1], x, p[1] - 7, G[1], 0.6); if (!w) { hal(p[0] + (x - p[0]) * 0.5, p[1] - 3, z > 0 ? 0.1 : 3.04, 6, i); hal(x, p[1] - 6.5, z > 0 ? 0.5 : 2.6, 4, i); } F.push([x, p[1] - 7, i + j]); });
      if (!w) along(s.at, 0.1, 0.9, 7, function (x, y, q, t) { hal(x, y, q > 0 ? 0.2 : 2.94, 9 - t * 4, i); }); F.push([s.x, s.y, i]); });
    F.forEach(function (f, i) { if (w) { P(f[0] - 1.5, f[1] - 1, '#5a4230', 3, 1.5); P(f[0] - 0.5, f[1] - 2, '#a88860', 1.5, 3); P(f[0] - 1.5, f[1] + 0.5, '#8a6a4a', 1, 1); P(f[0] + 1, f[1] + 0.5, '#8a6a4a', 1, 1); } else if (b && (i * 7 % 16) < 9) rd(f[0], f[1], { n: 5, r: 1.7, off: 2.4, c: ['#d0609a', '#f08cb8', '#fbb8d4'], m: '#ffdf4a', mr: 0.75, rot: 1.57, rim: '#6e2f50' }); });
    function hal(x, y, a, l, i) { var L = duo(G, i), s = Math.cos(a) > 0 ? 1 : -1; lf(x + s, y, a, l, l * 0.42, L, 1.5); lf(x + s * 1.5, y + 0.3, a + 1.3 * s, l * 0.35, 1.2, L); lf(x + s * 1.5, y + 0.3, a - 1.3 * s, l * 0.35, 1.2, L); }
  });
  def('begonia', function (d) {
    var q = [], i, G = [['#33632f', '#4f8a3e', '#74ab55'], ['#4f2a28', '#7a4036', '#9c5a48']], b = open;
    for (i = 0; i < 70; i++) { var a = (i * 0.618 % 1) * 3.14, r = Math.sqrt((i + 0.5) / 70); var ca = Math.cos(a); q.push([32 + (ca < 0 ? -1 : 1) * Math.pow(Math.abs(ca), 0.8) * r * 27, 59.5 - Math.pow(Math.sin(a), 0.85) * r * 47, i]); }
    q.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p) { scal(p[0], p[1], rnd(3.4, 4.4), G[p[2] % 2], p[0] < 32 ? -1 : 1); });
    if (b) q.forEach(function (p, j) { if (j % 10 > 2) return; rd(p[0], p[1] - 1.5, { n: 4, r: 1.7, off: 1.6, small: 1, c: ['#d0486c', '#f27a98', '#ffa6ba'], m: '#ffe04a', mr: 0.75, rim: '#5c1f34' }); });
  });

  // ---- finer helpers: rim() draws anything twice, first as a dark edge over what is behind it, then for real, so neighbors stay apart ----
  function rim(c, fn) { var p = P; P = function (a, b, q, w, h) { edge(a - 0.5, b - 0.5, c, (w || 1) + 1, (h || 1) + 1); }; fn(); P = p; fn(); }
  // A broad leaf with a pointed tip and a light midrib. kind: heart, tri (widest near the stalk, toothed) or oval. G: edge, shade, main, light
  function broad(x, y, a, len, w, G, kind) {
    var ca = Math.cos(a), sa = Math.sin(a), z = len + 1, h = kind === 'heart', peak = h ? 0.2 : kind === 'tri' ? 0.16 : 0.4;
    for (var pass = 0; pass < 2; pass++) for (var Y = -z; Y <= z; Y += 0.5) for (var X = -z, from = 0, last = ''; X <= z + 0.5; X += 0.5) {
      var u = (X * ca - Y * sa) / len, v = X * sa + Y * ca, k = u < peak ? Math.sqrt(Math.max(0, 1 - Math.pow((peak - u) / (peak + (h ? 0.18 : 0)), 2))) : 1 - Math.pow((u - peak) / (1 - peak), h ? 1.5 : 1.7), m = Math.abs(v), c = '';
      if (kind === 'tri') k *= Math.round(u * len) % 2 ? 0.8 : 1.1; if (m < w / 2 * k + (pass ? 0 : 0.6) && u < 1 && !(h && u < 0 && m < 0.5)) c = !pass ? G[0] : m < 0.3 && u > 0.05 && u < 0.85 ? G[3] : v * (ca < 0 ? -1 : 1) < 0 ? G[2] : G[1];
      if (c !== last) { if (last) (pass ? P : edge)(x + from, y + Y, last, X - from, 0.5); from = X; last = c; } }
  }
  // A leafy mound: a dark low heart, small pointed leaves over it, then n stems with leaves in pairs. o goes to fan(), len and w size the leaves. Gives back spots for flowers.
  function mound(G, o, h, len, w) {
    var i, x, b, r, F = []; function top(u) { return 1 - Math.pow(Math.abs(u), 2.4); }
    for (x = -23; x < 23; x += 0.5) { b = Math.max(0, Math.abs(x) - 17) * 0.9; r = top(x / 26) * h - 4; if (r > b) P(32 + x, 61.5 - r, G[0], 0.5, r - b); }
    for (i = 0; i < 90; i++) { x = (i * 0.618 % 1) * 2 - 1; r = 1 - (i + 0.5) / 90; lf(32 + x * 25, 60.5 - Math.max(r * top(x) * h, (Math.abs(x) - 0.7) * 25), 1.57 - x * 0.8 + (i % 2 ? 0.55 : -0.55), len, w, r > 0.4 ? [G[1], G[2]] : [G[0], G[1]]); }
    fan(o).forEach(function (s, i) { along(s.at, 0.3, 1, o.m, function (x, y, q, t) { [0.7, 2.44].forEach(function (a) { lf(x, y, a, len, w, i % 2 ? [G[1], G[2]] : [G[2], G[3]]); }); }); [0.97, 0.84, 0.7, 0.57, 0.44, 0.32].forEach(function (t, j) { var p = s.at(t); F.push([p[0] + (j ? s.s * (j % 2 ? 1.5 : -1.5) : 0), p[1] - 1]); }); }); return F;
  }
  // Paints flowers on the spots that are at least gap apart, back ones first
  function dotted(F, gap, fn) { var L = []; F.forEach(function (p) { if (p[0] > 3 && p[0] < 61 && !L.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < gap; })) L.push(p); }); L.sort(function (a, b) { return a[1] - b[1]; }).forEach(fn); }
  function prairiegold(d) {
    var G = ['#47684a', '#6a8c5c', '#a0bd86'], Y = ['#d99a10', '#f7c81e', '#ffe763']; ros(58, 11, 19, 3.6, G, null, 0.42);
    fan({ n: open ? 6 : 9, f: 9, w: 22, t: open ? 12 : 34, d: open ? 10 : 9, j: open ? 12 : 7, c: 1.2, k: 0.8, G: [G[0], G[1]] }).forEach(function (s, i) {
      alt(s.at, 0.08, open ? 0.62 : 1, open ? 6 : 6, 6.5, 1.7, duo(G, i), 0.75, 0.6); if (!open) return;
      for (var j = 0; j < 13; j++) { var t = j / 12, x, y, l = 0.8 + 3.1 * Math.sin(3 * Math.pow(1 - t, 0.7)) * (1 - t * 0.3), e = Math.max(0, t - 0.6) / 0.4, q = s.at(0.64 + Math.min(t, 0.6) * 0.6); x = q[0] + s.s * 5 * e; y = q[1] - 3.4 * Math.sin(e * 2.3); // the tip nods over
        [-1, 1].forEach(function (z) { for (var pass = 0; pass < 2; pass++) for (var k = 0; k <= l; k += 0.5) { var X = x + z * k * 0.8, V = y - k * 0.55 + k * k * 0.12; if (pass) { P(X - 0.5, V, k > l - 1 ? Y[2] : (j + k * 2) % 3 ? Y[1] : Y[0], 1, 1); if (k > 0.5) P(X, V, Y[2], 0.5, 0.5); } else edge(X - 1, V - 0.5, '#6e5510', 2, 2); } }); } });
  }
  function lizard(d) {
    var G = ['#1f4a26', '#3f7e3a', '#5fa24c', '#a9d684'];
    fan({ n: 5, f: 15, w: 23, t: open ? 21 : 13, d: 6, j: 8, c: 1.1, k: 1, G: ['#4c6a34', '#7a9a50'] }).forEach(function (s, i) {
      if (open) rim('#59633f', function () { for (var j = 0; j < 46; j++) { var z = i % 2 ? 1 : -1, t = j / 45, h = Math.max(0, (t - 0.32) * 4.6), x = s.x + z * 3.6 * (1 - Math.cos(Math.min(3.1, h))), y = s.y - Math.min(t, 0.32) * 26 - 3.6 * Math.sin(Math.min(3.14, h)), w = 1.9 - t * 1.3; P(x - w, y, j % 4 > 1 ? '#fbfaf0' : '#dcdcc0', w * 2, 1); if (j % 4 === 0) P(x + w * (j % 8 ? 1 : -1.3), y, '#ffffff', 0.5, 0.5); } }); // the tail crooks over like a shepherd's staff
      along(s.at, 0.26, 1, 5, function (x, y, q, t) { var a = t > 0.98 ? 0.9 * q + (q < 0 ? 3.14 : 0) : q > 0 ? 0.35 : 2.79, l = 11 - t * 3; line(x, y, x + q * 2, y - 1.5, '#6f9048'); broad(x + q * 2, y - 1.5, a - q * 0.75, l, l * 0.74, G, 'heart'); }); });
  }
  function mint(d) {
    var G = ['#3f6648', '#5d8a64', '#93b896'], W = ['#b9ccc2', '#f0f6f2', '#ffffff'], T = [];
    fan({ n: 6, f: 7, w: open ? 21 : 22, t: open ? 9 : 14, d: 10, j: 8, c: 1.15, k: 0.8, G: ['#5d7258', '#8ba284'] }).forEach(function (s, i) {
      pairs(s.at, 0.14, 0.95, 7, 6.4, 1.6, duo(G, i), 0.5, 1); if (!open) { lf(s.x, s.y + 1, 1.2, 3.5, 1.4, [G[1], '#d4e2d2']); lf(s.x, s.y + 1, 1.94, 3.5, 1.4, [G[2], '#e6efe4']); return; }
      [[0.7, i % 2 ? 7 : -7], [1, 0]].forEach(function (q) { var p = s.at(q[0]), x = p[0] + q[1]; if (q[1]) line(p[0], p[1] + 3, x, p[1], G[1], 0.8); T.push([Math.max(6, Math.min(58, x)), p[1]]); }); });
    T.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (t, i) { rim('#3f5c4a', function () { [0.12, 3.02, 0.75, 2.39, 5.6, 3.83, 4.71].forEach(function (a, j) { lf(t[0], t[1], a, j < 2 ? 6 : 4.8, 2.4, j > 3 ? [W[0], W[1]] : [W[1], W[2]], j < 2 ? 1 : 0); }); });
      rl(t[0], t[1] - 0.8, 1.7, ['#7fa06c', '#a9c688', '#dcebc0'], 0.8, '#5d7a56'); P(t[0] - 1, t[1] - 1.5, '#ffffff', 0.5, 0.5); P(t[0] + 0.5, t[1] - 0.5, '#ffffff', 0.5, 0.5); P(t[0] + (i % 2 ? 1 : -0.5), t[1] - 2, '#b088cc', 0.5, 0.5); });
  }
  function spiderheads(G) { [[-18, 19], [18, 23], [1, 8]].forEach(function (q, i) { var x = 32 + q[0], y = q[1]; st(32 + q[0] * 0.2, x, y, [G[0], G[1]], 1.6, 1.2);
    lf(x, y + 6, 0.2, 11, 2.4, [G[1], G[2]], 4); lf(x, y + 6, 2.94, 11, 2.4, [G[0], G[1]], 4); rim('#33383a', function () { buds(x, y + 3.5, ['#7a7488', '#b4b8a8'], 5); });
    (i < 2 ? [[-5, 1.5], [4.6, -3]] : [[-7.2, 2.5], [7.2, 1], [0, -2.6]]).forEach(function (f) { var X = x + f[0], Y = y + f[1]; sp(X, Y, '.......lll......./......lPPPl....../.....lPPPPPl...../....lPPPPPPPl..../....lPPPPPPPl..../....dPPPPPPPd..../.....dPPPPPd...../......yPvPy....../..lll..dvd..lll../.lPPPPvvvvvPPPPl./lPPPPPPyvyPPPPPPl/lPPPPPPdydPPPPPPl/dPPPPPd...dPPPPPd/.dPPPd.....dPPPd./..ddd.......ddd..', { l: '#b692f6', P: '#8658dc', d: '#5a30a8', v: '#3f1c84', y: '#ffe04a' }, 1, '#2a184e'); }); }); }
  function cardinals(d) {
    var G = ['#28572e', '#41803e', '#7ab25c'];
    fan({ n: open ? 5 : 6, f: 9, w: 23, t: open ? 4 : 26, d: open ? 8 : 10, j: open ? 9 : 7, c: 1.05, k: 1, G: open ? [G[0], G[1], '#5a3a34', '#6a2a2c'] : [G[0], G[1]] }).forEach(function (s, i) {
      alt(s.at, 0.06, open ? 0.5 : 1, open ? 8 : 9, 8.5, 2.2, duo(G, i), 0.55, 1.6); if (!open) return;
      along(s.at, 0.9, 1, 4, function (x, y, q) { P(x - (q > 0 ? 0 : 1), y - 0.5, '#d0182a', 1, 1.5); });
      along(s.at, 0.87, 0.52, 9, function (x, y, q, t) { sp(x + q * (t > 0.8 ? 1.6 : 2.3), y, t > 0.8 ? '.rr./rRR./.RrR/.R.r' : '..rrr../.RRrrw./rRrr.../RRrRRr./.R.rRRr/.r.R.Rr/...r..r', { r: '#ff4a48', R: '#d4101e', w: '#fff0e0' }, q, '#5a0f16'); }); });
  }
  function bluemist(d) {
    var G = ['#274f28', '#4a8038', '#6da44c', '#b4d888'], T = [], i, C = ['#6a62c0', '#8f88e0', '#beb8fa'];
    fan({ n: 6, f: 9, w: 22, t: 12, d: 10, j: 8, c: 1.1, k: 0.8, G: ['#6a5a40', '#6f8c48'] }).forEach(function (s) {
      along(s.at, 0.13 + (Math.round(s.u * 5) + 5) % 3 * 0.05, open ? 0.78 : 0.97, 4, function (x, y, q, t) { [1, -1].forEach(function (z) { line(x, y, x + z * 1.5, y - 1, G[1]); broad(x + z * 1.4, y - 0.8, z > 0 ? -0.15 : 3.29, 7.4 - t * 3, 5.4 - t * 2, G, 'tri'); }); });
      if (!open) return; var p = s.at(0.74); T.push([s.x, s.y], [p[0] + s.s * (s.u > -0.3 && s.u < 0.3 ? -7 : 6), p[1]]); line(p[0], p[1] + 3, T[T.length - 1][0], p[1] + 1, G[1], 0.8); });
    T.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (t) { var x = Math.max(6, Math.min(58, t[0])); [-3.4, 3.4, -1.2, 1.4].forEach(function (u, j) { var X = x + u, Y = t[1] + (j < 2 ? 0.6 : -0.6); line(x, t[1] + 4, X, Y + 1, G[2]); rl(X, Y, 1.3, C, 0.8, '#37346e'); for (i = 0; i < 7; i++) { var a = i * 0.52; P(X + Math.cos(a) * 2 - 0.25, Y - Math.sin(a) * 2, i % 2 ? C[2] : C[1], 0.5, 0.5); } P(X - 0.5, Y - 0.5, '#e6e2ff', 0.5, 0.5); }); });
  }
  function skullcap(d) {
    var F = mound(['#33492f', '#56744c', '#84a470', '#bed3a2'], { n: 19, f: 15, w: 27, t: open ? 17 : 24, d: 22, j: 9, c: 1, k: 0.6, m: 8, G: ['#5b5a3c', '#7c8a56'] }, 24, 2.2, 1.1);
    if (open) dotted(F, 6, function (p) { sp(p[0], p[1], '...pp.../..pPPp../..PPPP../...ww.../.pPwwPp./pPPPPPPp/.PP..PP.', { p: '#a88cf4', P: '#7046c8', w: '#ffffff' }, 1, '#2c2258'); });
  }
  function dome(x, y) { var C = ['#8ba354', '#c2d27e', '#dbe6a0'], i, k; rim('#46542c', function () { for (i = 0; i < 4; i += 0.5) { k = 5.6 * Math.sqrt(1 - Math.pow((3.6 - i) / 4.4, 2)); P(x - k, y - 3 + i, C[i < 1.5 ? 2 : i < 3 ? 1 : 0], k * 2, 0.5); } });
    [[-4, -0.8], [-2.2, -2.2], [0, -1], [1.8, -2.6], [3.8, -1], [-3, 0.2], [2.2, 0], [-0.4, -3]].forEach(function (q, n) { sp(x + q[0], y + q[1], '.l.l./lwpwl/.lpl.', { l: C[1], w: '#f1f7c4', p: '#7d3f7e' }, 1, '#7c9448'); }); }
  function goldeneyes(d) {
    var G = ['#2c5228', '#4c7e36', '#6fa04a', '#abd07e'], T = [];
    fan({ n: 7, f: 7, w: 23, t: open ? 14 : 10, d: 14, j: 9, c: 1.15, k: 0.8, G: ['#5c6a38', '#7c9048'] }).forEach(function (s, i) {
      along(s.at, 0.14 + i % 3 * 0.05, 0.97, 5, function (x, y, q, t) { [1, -1].forEach(function (z) { var a = (0.1 + (i * 3 % 4) * 0.16) * z; line(x, y, x + z * 1.6, y - 1, G[1]); broad(x + z * 1.4, y - 0.8, z > 0 ? a : 3.14 + a, 7.4 - t * 2.8, 4.2 - t * 1.2, G, 'oval'); }); });
      if (!open) return; T.push([s.x, s.y - 5]); line(s.x, s.y, s.x, s.y - 5, '#8a9a50'); var p = s.at(0.72), x = p[0] + (i % 2 ? 5.5 : -5.5); line(p[0], p[1], x, p[1] - 5, '#8a9a50'); T.push([x, p[1] - 5]); });
    T.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (t, i) { fl(Math.max(5, Math.min(59, t[0])), Math.max(6, t[1]), { n: 9, r: 3.6, w: 1.2, c: ['#e2a40e', '#ffcc22', '#ffe664'], m: '#a8581a', mr: 0.75, m2: '#d8892c', rim: '#4c4a18', rot: i * 0.3 }); });
  }
  function asters(d) {
    var F = mound(['#2f5034', '#4b7649', '#6f9c5e', '#a6c88a'], { n: 19, f: 14, w: 28, t: open ? 7 : 16, d: open ? 26 : 22, j: 7, c: 0.95, k: 0.6, m: 11, G: ['#4f5a38', '#6f8450'] }, 38, 3, 0.9);
    if (open) dotted(F, 5.6, function (p, i) { fl(p[0], p[1], { n: 11, r: 2.8, w: 0.5, c: ['#9a86dc', '#bcacf2', '#e4dcff'], m: '#f4c22c', mr: 0.75, m2: '#ffe676', rim: '#3c3868', rot: i * 0.4 }); });
  }


  // ---- winter only: what each of these really leaves standing. The other seasons stay with plants.js. ----
  function tuft(x, y, r, C) { for (var i = 0; i < 9; i++) { var a = i * 0.7; line(x, y, x + Math.cos(a) * r, y - Math.sin(a) * r * 0.9, C[i % 3]); } P(x - 1, y - 0.5, C[0], 2, 1.5); }
  function branchy(s, t0, n, w, fn) { along(s.at, t0, 1, n, function (x, y, q, t) { var z = t > 0.98 ? 0 : q * w * (1.3 - t * 0.7); line(x, y + 3, x + z, y, '#8a6a4a', 0.7); fn(x + z, y, q); }); }
  var TAN = ['#a58a62', '#cbb48a', '#ede0c0'], HEAD = {
    fluff: function (s, i, o) { branchy(s, o.b || 0.8, o.m || 3, o.z || 3.4, function (x, y) { tuft(x, y - 0.5, o.r || 1.7, o.C || TAN); }); },
    plume: function (s, i, o) { var r = o.r, j, t, x, y, w, q; for (j = 0; j < 34; j++) { t = j / 33; if (t < 0.45) { q = s.at(1 - (0.45 - t) * o.b * 2.2); x = q[0]; y = q[1]; w = 1 + t * 5; } else { t = (t - 0.45) / 0.55; x = s.x + s.s * r * t; y = s.y - r * 0.45 * Math.sin(t * 2.6) + r * 0.55 * t * t; w = 3.4 - t * 2.4; } P(x - w / 2, y - 0.5, TAN[j % 3 ? 1 : 2], w, 1.5); P(x - w / 2 - 0.5, y - 1, TAN[2], 1, 0.5); P(x + w / 2 - 0.5, y + 0.5, TAN[0], 1, 0.5); } },
    brush: function (s, i, o) { along(s.at, 0.52, 1, 17, function (x, y, q, t) { var w = t > 0.95 ? 1 : 1.8; P(x - w, y, TAN[Math.round(t * 17) % 2], w * 2, 1); P(x + q * w, y - 0.5, TAN[2], 1, 0.5); P(x - q * w - 0.5, y + 0.5, TAN[0], 1, 0.5); }); },
    cup: function (s, i, o) { branchy(s, o.b || 0.72, o.m || 3, o.z || 4, function (x, y) { P(x - 1.5, y - 1.5, '#5c4129', 3.5, 2); P(x - 2, y - 2.5, '#a07c52', 0.5, 2); P(x + 2, y - 2.5, '#a07c52', 0.5, 2); P(x, y - 2.5, '#c4a072', 0.5, 2); }); },
    bead: function (s, i, o) { along(s.at, 0.5, 1, 9, function (x, y, q) { P(x + (q > 0 ? 0 : -1.5), y, '#a07c52', 1.5, 1.5); }); },
    dot: function (s, i, o) { branchy(s, 0.5, 6, 4.5, function (x, y) { P(x - 1, y - 1.5, '#4a3322', 2, 1.5); P(x - 1, y - 0.5, '#9a7a52', 2, 0.5); }); },
    button: function (s, i, o) { branchy(s, 0.72, 4, 4.6, function (x, y) { rl(x, y - 1, 1.7, ['#77746a', '#a5a294', '#d6d3c4'], 0.8, '#4c483e'); }); },
    paper: function (s, i, o) { branchy(s, 0.62, 4, 3.6, function (x, y, q) { fl(x, y - 0.5, { n: 4, r: 2.3, w: 2.2, pk: 0.7, c: ['#cdb888', '#ecdcb4', '#fbf3da'], m: '#a98a58', mr: 0.5, rot: 0.785, rim: '#5e5138' }); }); },
    split: function (s, i, o) { if (i % 2 || i === 0) { fluff(s.x + s.s, s.y - 1, s.s); lf(s.x, s.y + 1, s.s > 0 ? 2 : 1.1, 7, 2, ['#7d5c3a', '#b8925e']); } else { lf(s.x, s.y + 1, 1.3, 8, 2, ['#7d5c3a', '#b8925e']); lf(s.x, s.y + 1, 2, 7, 1.8, ['#6b4c2f', '#a07c50']); } },
    ice: function (s, i, o) { along(s.at, 0.45, 0.85, 3, function (x, y, q) { lf(x, y, q > 0 ? -0.9 : 4.04, 6.5, 2.6, ['#6b5236', '#9a7a52'], 1); }); if (i % 2 === 0) branchy(s, 0.88, 3, 3, function (x, y) { P(x - 1, y - 1, '#b59a72', 2, 1.5); });
      var x = 32 + s.u * o.f; for (var e = 0; e < 4; e++) { var h = 11 - e * 2.6, z = e % 2 ? 1 : -1; for (var t = 0; t < 1; t += 0.06) { var a = t * 4.4, px = x + z * (1 + e * 0.5 + 2.6 * Math.sin(a * 0.8)), py = 61 - h * (1 - t * 0.55) + 1.6 * Math.cos(a); P(px - 0.5, py, e % 2 ? '#dbe8f2' : '#ffffff', 1.5, 1.5); P(px, py + 1.5, '#a9c4da', 1, 0.5); } } },
    tail: function (s, i, o) { var j; for (j = 0; j < 12; j++) { var t = j / 11, x = s.x + s.s * 4.5 * Math.sin(t * 2.6), y = s.y - 1 - 5 * t + 8 * t * t; P(x - 0.5, y, j % 2 ? '#7d5c40' : '#a98560', 1.5, 1.5); } along(s.at, 0.35, 0.7, 2, function (x, y, q) { lf(x, y, q > 0 ? -1.1 : 4.24, 7, 3, ['#6e4c34', '#9c7450'], 1); }); },
    winged: function (s, i, o) { along(s.at, 0.5, 1, 2, function (x, y, q) { lf(x, y + 0.5, 1.57 - s.s * 0.4, 5, 3.4, ['#8d7446', '#c6ab74'], 0, '#6b5230'); }); },
    twig: function (s, i, o) { branchy(s, 0.4, 5, 3, function (x, y, q) { if (q > 0) P(x - 0.5, y - 1, '#b89a78', 1.5, 1); else lf(x, y, q > 0 ? 0.6 : 2.5, 2.2, 1.1, ['#5f7050', '#8fa078']); }); }
  };
  var DRY = ['#6b4c2f', '#8f6d48', '#b0905f'], GRAY = ['#6e6a5a', '#8f8a76', '#b3ad95'], RED = ['#6a3f30', '#8d5a42', '#ac7a58'];
  function winter(k, h, o, fn) { def(k, function (d) { if (d.state !== 'winter') return fn ? fn(d) : false; if (o.ros) ros(57, o.ros[0], o.ros[1], o.ros[2], ['#2f6335', '#4a8648', '#7db566'], null, 0.4); if (o.tuft) blades(o.tuft, 7, 20, 47, 8, DRY, 1, 1.4); o.k = o.k || 0.8; fan(o).forEach(function (s, i) { HEAD[h](s, i, o); if (o.dead) along(s.at, 0.18, 0.6, o.dead, function (x, y, q) { lf(x, y, q > 0 ? -0.9 : 4.04, 5, 1.4, [o.G[0], o.G[2]], 1); }); }); }); }
  // how many stems, half width at the foot, half width at the top, top row, drop to the outer ones, jitter
  function f(n, a, w, t, d, j, G, more) { var o = { n: n, f: a, w: w, t: t, d: d, j: j, G: G, c: 1.2 }, m; for (m in more) o[m] = more[m]; return o; }
  winter('mistflower', 'fluff', f(6, 8, 23, 24, 10, 7, RED, { C: ['#8f8578', '#b8ae9e', '#ddd6c8'], r: 1.8, m: 3, z: 3 }));
  winter('bluemistflower', 'fluff', f(5, 6, 21, 18, 12, 6, DRY, { C: ['#94805f', '#bba67e', '#e0d2ae'], m: 5, b: 0.74, z: 4, dead: 3 }), bluemist);
  winter('ironweed', 'fluff', f(4, 5, 19, 8, 9, 6, RED, { C: ['#a8743e', '#d09f60', '#f0d09a'], r: 2.4, m: 5, b: 0.78, z: 5.4, k: 1.1 }));
  winter('aster', 'fluff', f(11, 6, 27, 28, 17, 7, DRY, { r: 1.1, m: 4, b: 0.6, z: 2.6, k: 0.5 }), asters);
  winter('goldenrod', 'plume', f(6, 10, 24, 9, 6, 7, DRY, { r: 7, b: 0.3, dead: 4 }));
  winter('prairiegoldenrod', 'plume', f(7, 8, 24, 26, 10, 8, GRAY, { r: 4, b: 0.35, ros: [9, 13, 2.6] }), prairiegold);
  winter('gayfeather', 'brush', f(7, 5, 24, 16, 14, 8, DRY, { c: 1.1, tuft: 14 }));
  winter('prairieblazingstar', 'brush', f(4, 6, 15, 5, 7, 8, RED, { k: 1.2, dead: 3 }));
  winter('frostweed', 'ice', f(4, 17, 21, 14, 6, 9, DRY, { k: 1.2 }));
  winter('hibiscus', 'cup', f(5, 6, 22, 7, 8, 8, RED, { k: 1.2 }));
  winter('goldeneye', 'dot', f(6, 7, 23, 16, 12, 7, GRAY), goldeneyes);
  winter('mountainmint', 'button', f(5, 7, 21, 18, 7, 7, GRAY), mint);
  winter('paperflower', 'paper', f(9, 8, 26, 26, 19, 7, GRAY, { k: 0.6 }));
  winter('cardinal', 'bead', f(2, 3, 9, 18, 0, 10, DRY, { ros: [10, 19, 5] }), cardinals);
  winter('swampmilkweed', 'split', f(5, 5, 19, 14, 9, 6, DRY, { k: 1 }));
  winter('milkweed', 'split', f(3, 3, 17, 38, 6, 3, DRY, { tuft: 9 }));
  winter('lizardtail', 'tail', f(5, 12, 23, 32, 8, 8, RED, { k: 1 }), lizard);
  winter('mozprimrose', 'winged', f(6, 3, 28, 51, 6, 3, ['#7a4a3a', '#a06a52'], { c: 0.8 }));
  winter('bushyskullcap', 'twig', f(9, 7, 25, 40, 11, 5, DRY, { k: 0.6 }), skullcap);
  def('blueflag', function (d) { if (d.state !== 'winter') return false; [-26, 24, -17, 18, -9, 11].forEach(function (u, i) { arch(32 + u * 0.25, u, 13 + i % 3 * 3, 2.4, ['#6e5232', '#a58250', '#d2b27c']); }); [-7, 6, -2, 2].forEach(function (u, i) { lf(32 + u, 61, 1.57 - u * 0.03, 17 + i % 2 * 5, 2.4, i % 2 ? ['#3f7a5a', '#6fae80'] : ['#7d6a3c', '#8fae6c']); }); });
})(typeof window !== 'undefined' ? window : globalThis);
