// Shrubs drawn one species at a time. A shrub is a frame of stems that rise from one foot and fork twice; leaves grow on the frame in summer,
// and the same frame stands bare in winter. Sizes are on the 64 grid; paint is kept at half steps.
(function (g) {
  var A = g.YardArt = g.YardArt || {}, S = 128, buf, R, D, mix, nodes, high, bare; // high: the row the plant reaches. bare: winter
  var BROWN = ['#4a3527', '#76563c', '#a07c58'], GRAY = ['#55504a', '#857e73', '#b5ad9f'], REDDISH = ['#54301f', '#85503a', '#b27a58'], PALE = ['#77695a', '#a89a86', '#d6cab4'];
  // Leaf shapes, one letter per half step.
  var LEAF = {
    fine: ['xx'], bit: ['x.', 'xx'], small: ['.xx', 'xx.'], oval: ['.xx.', 'xxxx', '.xx.'], gloss: ['..xxx.', 'xxxxxx', '.xxx..'], broad: ['..xxx.', '.xxxxx', 'xxxxx.', '.xx...'],
    up: ['.x', 'xx', 'xx', 'x.'], lobed: ['...xxx...', '..xxxxx..', '..xxxxx..', 'xx.xxx.xx', 'xxx.x.xxx', '.xxx.xxx.', '....x....'], arrow: ['x...x', 'xxxxx', '.xxx.', '.xxx.', '..x..', '..x..'], feather: ['x.x.x.', '.xxxxx', 'x.x.x.'], tooth: ['...xx.', '.xxxxx', 'xxxxx.', '.x.x..'], point: ['..xxxx', 'xxxxx.', '.xx...'], pair: ['x...x', '.xxx.', '..x..']
  };
  function def(k, fn, winterOnly) { A[k] = function (d) { if (winterOnly && d.state !== 'winter') return false; buf = new Array(S * S); R = d.R; D = d; mix = d.mix; nodes = []; high = 5; bare = d.state === 'winter'; fn(d); shade();
    for (var y = 0; y < S; y++) for (var x = 0, n; x < S; x += n) { var c = buf[y * S + x]; n = 1; if (!c) continue; while (x + n < S && buf[y * S + x + n] === c) n++; d.P(x / 2, y / 2, c, n / 2, 0.5); } }; }
  // plants.js darkens every closed-in gap below row 38 and none above it. This eases that in from row 26, a whole gap at a time, so no seam shows.
  function shade() {
    var out = new Uint8Array(S * S), fit = new Uint8Array(S * S), Q = [], i, a, b, x, y; function touch(q) { if (q >= 0 && q < S * S && fit[q] === 1) { fit[q] = 2; Q.push(q); } }
    for (i = 0; i < S * S; i++) fit[i] = 1; for (y = 1; y < S - 1; y++) for (x = 1; x < S - 1; x++) if (buf[y * S + x]) { i = y * S + x; fit[i - S - 1] = fit[i - S] = fit[i - S + 1] = fit[i - 1] = fit[i] = fit[i + 1] = fit[i + S - 1] = fit[i + S] = fit[i + S + 1] = 0; }
    for (i = 0; i < S; i++) { touch(i); touch(i * S); touch(i * S + S - 1); }
    while (Q.length) { i = Q.pop(); if (i > S) out[i - S - 1] = out[i - S] = out[i - S + 1] = 1; out[i - 1] = out[i] = out[i + 1] = out[i + S - 1] = out[i + S] = out[i + S + 1] = 1; touch(i - 1); touch(i + 1); touch(i - S); touch(i + S); }
    for (i = 0; i < S * 77; i++) { if (buf[i] || out[i]) continue; var L = [i], sum = 0; out[i] = 1; for (a = 0; a < L.length; a++) { sum += Math.floor(L[a] / S); [1, -1, S, -S].forEach(function (s) { var q = L[a] + s; if (q > 0 && q < S * S && !buf[q] && !out[q]) { out[q] = 1; L.push(q); } }); }
      if (L.length > (bare ? 0 : 8) && L[L.length - 1] < S * 76 && (bare || sum / L.length < 52 + R() * 24)) continue; L.map(function (q) { return buf[q - 1] || buf[q + 1] || buf[q - S] || buf[q + S]; }).forEach(function (c, k) { if (c) buf[L[k]] = mix(c, '#000000', 0.6); }); }
  }
  function rnd(a, b) { return a + R() * (b - a); }
  function ramp(c) { return [mix(c, '#0c1e26', 0.6), mix(c, '#10242a', 0.4), mix(c, '#16281e', 0.18), mix(c, '#fff0a0', 0.14), mix(c, '#fff6c0', 0.4)]; }
  function dot(x, y, c) { x = Math.round(x * 2); y = Math.round(y * 2); if (x > 0 && y > 0 && x < S - 1 && y < 124) buf[y * S + x] = c; }
  function has(x, y) { return buf[Math.round(y * 2) * S + Math.round(x * 2)]; }
  function line(ax, ay, bx, by, c) { var n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2) || 1; for (var i = 0; i <= n; i++) dot(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, c); }
  // A small picture typed as rows of letters. rim first draws a dark edge, only over what is already painted.
  function sp(x, y, rows, C, flip, rim) { var L = rows.split('/'), w = L[0].length, x0 = Math.round(x * 2) - (w >> 1), y0 = Math.round(y * 2) - (L.length >> 1);
    for (var pass = rim ? 0 : 1; pass < 2; pass++) L.forEach(function (s, b) { for (var a = 0; a < w; a++) { var c = s.charAt(flip ? w - 1 - a : a); if (c === '.' || !c) continue; if (pass) dot((x0 + a) / 2, (y0 + b) / 2, C[c]); else for (var q = 0; q < 9; q++) { var X = (x0 + a + q % 3 - 1) / 2, Y = (y0 + b + Math.floor(q / 3) - 1) / 2; if (has(X, Y)) dot(X, Y, rim); } } }); }
  function stamp(L, x, y, G, l, flip) { l = Math.max(0, Math.min(4, l)); var w = L[0].length, h = L.length; x = Math.round(x * 2) - (w >> 1); y = Math.round(y * 2) - (h >> 1);
    for (var b = 0; b < h; b++) for (var a = 0; a < w; a++) if (L[b].charAt(flip ? w - 1 - a : a) === 'x') dot((x + a) / 2, (y + b) / 2, G[h > 2 && b >= h / 2 && l ? l - 1 : l]); }
  // ---- the frame ----
  function wood(b, C) { var n = b.p.length; b.p.forEach(function (q, i) { var w = b.w + (b.e - b.w) * i / n, r = b.p[i + 1]; m = r ? Math.ceil(Math.max(Math.abs(r[0] - q[0]), Math.abs(r[1] - q[1])) * 2) : 1; for (var j = 0; j < m; j++) across(q[0] + (r ? (r[0] - q[0]) * j / m : 0), q[1] + (r ? (r[1] - q[1]) * j / m : 0), w); }); function across(x, y, w) { if (w < 0.8) { dot(x, y, C[1]); return; } for (var a = -w / 2; a < w / 2; a += 0.5) dot(x + a, y, C[a < -w / 4 + 0.01 ? 2 : a > w / 4 - 0.26 ? 0 : 1]); } }
  // A branch from one point to another, bending toward (cx, cy); o is 0 for a main stem, 1 for a side branch, 2 for a twig
  function branch(x0, y0, cx, cy, x1, y1, w, e, o) { var n = Math.ceil((Math.abs(x1 - x0) + Math.abs(y1 - y0)) * 2.3) + 1, p = []; for (var i = 0; i <= n; i++) { var t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1; p.push([x, y]); if (i % 3 === 0 || i === n) nodes.push([x, y]); } return { p: p, w: w, e: e, o: o, x: x1, y: y1, t: R() * 0.9 - 0.45 }; }
  // o: n stems, foot and rx half widths, ry height, open how far the outer stems lean (1.57 lies flat), out/up where they bend, w thickness, subs [per stem, length, room] for side branches and twigs
  function frame(o) {
    var F = [], i, last, all; for (i = 0; i < o.n; i++) { var u = o.n > 1 ? i / (o.n - 1) * 2 - 1 : 0, a = u * o.open + rnd(-0.06, 0.06), r = (i % 2 ? 0.86 : 1) * rnd(0.93, 1.02), fx = 32 + u * o.foot + rnd(-1.3, 1.3), tx = Math.max(2.5, Math.min(61.5, 32 + Math.sin(a) * o.rx * r)), ty = Math.min(o.low || 58, 62 - Math.cos(a) * o.ry * r);
      F.push(branch(fx, 62, fx + (tx - fx) * (o.out === undefined ? 0.35 : o.out), 62 - (62 - ty) * (o.up || 0.65), tx, ty, (o.w || 1.5) * rnd(0.75, 1.2), 0.5, 0)); }
    last = all = F; (o.subs || [[5, 11, 3], [3, 5, 2]]).forEach(function (s, lv) { var next = []; last.forEach(function (b) { for (var j = 0; j < s[0]; j++) { var t = (s[3] || 0.3) + (0.95 - (s[3] || 0.3)) * (j + rnd(0.2, 0.8)) / s[0], k = Math.floor(t * (b.p.length - 2)), p = b.p[k], q = b.p[k + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]) + (j % 2 ? 1 : -1) * (rnd(0.5, 0.95) + (o.square || 0)), l = s[1] * rnd(0.75, 1.15), x = p[0] + Math.cos(a) * l, y = p[1] + Math.sin(a) * l - l * (o.lift === undefined ? 0.2 : o.lift);
      if (x < 2 || x > 62 || y < high - 1 || y > 59) continue; var mx = p[0] + (x - p[0]) * 0.65, my = p[1] + (y - p[1]) * 0.65; if (nodes.some(function (m) { var e = m[0] - x, f = m[1] - y, c = m[0] - mx, h = m[1] - my; return e * e + f * f < s[2] * s[2] || c * c + h * h < s[2] * s[2] * 0.3; })) continue;
      next.push(branch(p[0], p[1], p[0] + Math.cos(a) * l * 0.6, p[1] + Math.sin(a) * l * 0.6, x, y, lv ? 0.5 : (o.w2 || 0.9), 0.5, lv + 1)); } }); all = all.concat(next); last = next; });
    F.all = all; F.draw = function (C, upto) { for (var i = all.length - 1; i >= 0; i--) if (all[i].o <= (upto === undefined ? 9 : upto)) wood(all[i], C); }; return F;
  }
  // Points chosen from a list, at least gap apart
  function mixup(L) { for (var i = L.length - 1; i > 0; i--) { var k = Math.floor(R() * (i + 1)), t = L[i]; L[i] = L[k]; L[k] = t; } return L; }
  function pick(L, n, gap, ok) { var out = []; mixup(L = L.slice()).forEach(function (p) { if (out.length < n && (!ok || ok(p)) && !out.some(function (q) { return Math.hypot(q[0] - p[0], (q[1] - p[1]) * 1.15) < gap; })) out.push(p); }); return out.sort(function (a, b) { return a[1] - b[1]; }); }
  function ends(F, o) { return F.all.filter(function (b) { return b.o >= (o || 0); }).map(function (b) { var q = b.p[Math.max(0, b.p.length - 5)]; return [b.x, b.y, Math.atan2(q[1] - b.y, b.x - q[0])]; }); } // [x, y, direction, 0 to the right, counterclockwise]
  function tone(x, y) { return (32 - x) / 80 + ((high + 62) / 2 - y) / (62 - high); }
  function level(l) { return l > 0.85 ? 4 : l > 0.3 ? 3 : l > -0.25 ? 2 : l > -0.75 ? 1 : 0; }
  // Leaves in pairs along the branches: step between them, off how far from the wood, from which order of branch
  function leaves(F, L, G, o) { L = LEAF[L]; for (var pass = 0; pass < 2; pass++) F.all.forEach(function (b) { if (b.o < (o.from || 0)) return; var s = 0, bt = b.t || 0; for (var i = b.o ? 2 : Math.floor(b.p.length * (o.bare || 0.35) * (0.8 + b.t)); i < b.p.length; i += o.step * 2) { s++; var p = b.p[Math.floor(i)], e = (s % 2 ? 1 : -1), x = p[0] + e * o.off * rnd(0.6, 1.2), y = p[1] + rnd(-0.6, 0.9) + (o.hang || 0), Q = o.alt && R() < (o.many || 0.2) ? o.alt : G;
    stamp(L, x + (pass ? 0 : 0.5), y + (pass ? 0 : 1), Q, pass ? level(tone(x, y) + bt + rnd(-0.3, 0.4)) : level(tone(x, y) + bt - 0.8), e < 0); if (o.two && pass) stamp(L, p[0] - e * o.off, y - 0.8, Q, level(tone(x, y) + bt + rnd(-0.2, 0.5)), e > 0); } }); }
  // One leafy clump, dark behind and lit from the upper left. o: thick, airy (lower is more holes), alt a second ramp, many its share
  function clump(x, y, rx, ry, L, G, o) {
    o = o || {}; L = LEAF[L]; var a0 = R() * 6.28, a1 = R() * 6.28, t0 = tone(x, y) * 0.8, X, Y, n = rx * ry * 3.14 * (o.thick || 1.1) / (L.length * L[0].length * 0.11);
    function rim(a) { return 1 + 0.12 * (Math.sin(a * 3 + a0) + 0.7 * Math.sin(a * 5 + a1)); } function lit(u, v) { return level(t0 - v * 0.8 - u * 0.4); }
    for (Y = y - ry * 1.1; Y <= y + ry * 1.1; Y += 0.5) for (X = x - rx * 1.1; X <= x + rx * 1.1; X += 0.5) { var u = (X - x) / rx, v = (Y - y) / ry, e = u * u + v * v; if (e < 1.17 && (e < 0.49 || Math.sqrt(e) < 0.88 * rim(Math.atan2(v, u))) && (!o.airy || Math.sin(X * 0.9 + a0) + Math.sin(Y * 1.1 + a1) + Math.sin((X - Y) * 0.6 + a0) * 0.8 < o.airy)) dot(X, Y, G[Math.max(0, lit(u, v) - 1)]); }
    for (var i = 0; i < n; i++) { var a = R() * 6.28, r = Math.sqrt(R()) * rim(a), u2 = Math.cos(a) * r, v2 = Math.sin(a) * r; var Q = o.alt && R() < (o.many || 0.3) ? o.alt : G, l = lit(u2, v2) + (R() < 0.2 ? -1 : R() > 0.86 ? 1 : 0), fl = o.side ? u2 < 0 : R() < 0.5; if (o.cut) stamp(L, x + u2 * rx + 0.5, y + v2 * ry + 0.5, Q, l - o.cut, fl); stamp(L, x + u2 * rx, y + v2 * ry, Q, l, fl); }
  }
  // Places for clumps: the branch ends first, then anywhere along the wood that still has room
  function fill(F, n, gap, skirt) { var C = pick(ends(F, 0), n, gap * 1.1), L = []; F.all.forEach(function (b) { b.p.forEach(function (p, i) { if (i % 5 === 0 && p[1] < skirt) L.push(p); }); }); mixup(L).forEach(function (p) { if (C.length < n && !C.some(function (q) { return Math.hypot(q[0] - p[0], (q[1] - p[1]) * 1.15) < gap; })) C.push(p); }); return C.sort(function (a, b) { return a[1] - b[1]; }); }
  // Clumps sit on the frame, upper ones behind
  function clumps(F, n, gap, rx, ry, L, G, o) { var C = fill(F, n, gap, o && o.skirt || 52); C.forEach(function (c, i) { var k = rnd(0.85, 1.12), Q = Array.isArray(G[0]) ? G[i % G.length] : G, x = Math.max(rx * k + 1.5, Math.min(62.5 - rx * k, c[0])), y = Math.min(61 - ry * k, Math.max(high + ry * k, c[1] + 1)); clump(x, y, rx * k, ry * k, L, Q, o); }); return C; }
  // Well spaced spots on what is already painted, no lower than row low
  function spots(n, gap, low, top) { var L = []; for (var i = 0; i < n * 40; i++) { var x = rnd(4, 60), y = rnd(top || high, low || 54); if (has(x, y) && has(x - 1.5, y) && has(x + 1.5, y)) L.push([x, y]); } return pick(L, n, gap); }
  // A last few whole leaves, each with a shadow, so the leaf's own shape shows on the crown and along its edge
  function accents(L, n, gap, G, low) { L = LEAF[L]; spots(n, gap, low || 54).forEach(function (p, i) { var Q = Array.isArray(G[0]) ? G[i % G.length] : G, l = level(tone(p[0], p[1]) + rnd(0.1, 0.6)), f = R() < 0.5; [[0.5, 0.5], [-0.5, 0.5], [0, 1], [0.5, 0]].forEach(function (q) { if (has(p[0] + q[0] * 4, p[1] + q[1] * 4)) stamp(L, p[0] + q[0], p[1] + q[1], Q, l - 3, f); }); stamp(L, p[0], p[1], [0, 1, 2, 3, 4].map(function (j) { return Q[Math.max(j, l)]; }), l, f); }); }
  function disc(x, y, r, c, t) { r *= 2; x = Math.round(x * 2); y = Math.round(y * 2); for (var b = -Math.ceil(r); b <= r; b++) for (var a = -Math.ceil(r); a <= r; a++) if (a * a + b * b <= r * r + 0.5) dot((x + a) / 2, (y + b) / 2, a + b > r * 0.75 ? c[0] : a + b < -r * 0.5 ? c[2] : c[1]); if (t) t(x / 2, y / 2); }
  function bunch(x, y, L, c, r) { L.forEach(function (q) { disc(x + q[0], y + q[1], r || 0.5, c); }); }

  def('sumac', function (d) {
    var F = frame({ n: 7, foot: 9, rx: 28, ry: 55, open: 1.25, w: 1.1, subs: [[6, 12, 4], [4, 6, 2.6]] }), up = d.state === 'bloom';
    F.draw(REDDISH); if (bare) return;
    if (up) { leaves(F, 'oval', ramp('#7fae50'), { step: 3.4, off: 1.2, from: 0, bare: 0.4 }); pick(ends(F), 30, 4).forEach(function (p) { sp(p[0], p[1] - 0.5, '.yy.y/yYYyy/yyYY./.yy..', { y: '#d2b32a', Y: '#fbf07c' }, R() < 0.5, '#4a4a22'); }); return; }
    var G = d.fall ? [ramp('#c9502a'), ramp('#dd7a2e'), ramp('#a8352a')] : [ramp('#4b8a3f'), ramp('#58963f')];
    clumps(F, 30, 7.6, 6.6, 5.2, 'lobed', G, { thick: 0.75, cut: 2, alt: d.fall ? ramp('#e2a03c') : ramp('#7aac48'), many: 0.2 }); accents('lobed', 46, 5, G);
    if (!d.fall) spots(9, 11, 50, 11).forEach(function (p) { sp(p[0], p[1], '...rR.r../.rRrrRr../rRrrrrrRr/rrrRrrrrd/.rRrrRrd./..rrrrd../...rdr...', { r: '#c8301e', R: '#f0683c', d: '#8a1c18' }, 0, '#23401f'); });
  });

  def('autumnsage', function (d) {
    high = 13; var F = frame({ n: 9, foot: 7, rx: 27, ry: 47, open: 1.32, w: 1, w2: 0.5, subs: [[6, 10, 2.8], [4, 5, 2]] }), G = ramp(bare ? '#6b7d52' : '#558a48');
    F.draw(BROWN); if (!bare) clumps(F, 34, 6, 5, 3.8, 'small', G, { airy: 0.5, thick: 0.7, skirt: 56 }); leaves(F, 'small', G, { step: bare ? 3.6 : 1.7, off: 1.1, two: !bare, alt: ramp(bare ? '#8a6a50' : '#84ad58'), bare: 0.25 }); if (bare) return;
    pick(ends(F).concat(spots(40, 5, 50, 18)), 24, 7.5).forEach(function (p, i) { var s = p[0] < 32 ? -1 : 1, lean = (p[0] - 32) / 60, h = 7 + i % 3; p[1] = Math.max(high + 1, p[1]); line(p[0], p[1] + 1, p[0] + lean * h, p[1] - h, '#8a3440');
      for (var j = 0; j < 4; j++) { var y = p[1] - h * (j + 0.6) / 4, x = p[0] + lean * h * (j + 0.6) / 4; if (j === 3) { dot(x, y, '#8c2038'); dot(x, y - 0.5, '#c02c48'); continue; } sp(x + (j % 2 ? 1.2 : -1.2), y + 0.5, 'rR../RRRr/.dRR/..R.', { r: '#ff8088', R: '#f0284a', d: '#b81838' }, j % 2 ? 0 : 1); } });
  });

  def('buttonbush', function (d) {
    var F = frame({ n: 6, foot: 7, rx: 28, ry: 53, open: 1.2, w: 1.2, subs: [[6, 13, 4.2], [4, 6, 2.8]] }); F.draw(d.fall || !bare ? BROWN : GRAY);
    if (bare) { pick(ends(F), 17, 6).forEach(function (p) { var s = R() < 0.5 ? -1 : 1; line(p[0], p[1], p[0] + s, p[1] + 1.5, '#6e5a48'); disc(p[0] + s, p[1] + 2.6, 1.2, ['#2c1c16', '#533626', '#94705a']); }); return; }
    clumps(F, 26, 8.2, 7, 5.2, 'gloss', d.fall ? [ramp('#7d9440'), ramp('#a39a42')] : [ramp('#4b8f45'), ramp('#5a9c4a')], { thick: 0.9, cut: 2 });
    var open = d.state === 'bloom'; if (!open && !d.fall) return;
    spots(open && !d.fall ? 13 : 16, open && !d.fall ? 10.5 : 8.5, 52, 8).forEach(function (p, i) {
      if (d.fall) { disc(p[0], p[1], 2, ['#4a2015', '#7a3420', '#7a3420']); disc(p[0], p[1], 1.5, ['#7a3420', '#a8502e', '#d98a5c']); return; }
      if (i % 4 === 3) { disc(p[0], p[1], 1.6, ['#6f9440', '#a3c05a', '#dcea98']); return; }
      sp(p[0], p[1], '....w.w.w..../..w..w.w..w../...wwwwwww.../.w.wwcwcww.w./...wwwwwcww../ww.wcwgwcwwww/...wwgggwcw../ww.wcwgwcwwww/...wwwcwcww../.w.cwwcwwcc.w/...ccwwwcc.../..w..c.c..w../....w.w.w....', { w: '#fffdf2', c: '#d9d3a8', g: '#b9b878' }, 0, '#33592f'); });
  });

  def('waxmyrtle', function (d) {
    var F = frame({ n: 5, foot: 6, rx: 19, ry: 55, open: 1, w: 1.5, up: 0.55, out: 0.5, subs: [[7, 11, 3.6], [3, 5, 2.4]] }), berries = bare || d.state === 'bloom', G = bare ? '#5c7a40' : '#6a8f42';
    F.draw(GRAY, 0); clumps(F, 34, 6.8, 6, 5.2, 'up', [ramp(G), ramp(mix(G, '#3a6a3a', 0.35))], { thick: 1.1, airy: 1.9, skirt: 46 });
    if (berries) spots(16, 9, 48).forEach(function (p) { var s = R() < 0.5 ? -1 : 1; line(p[0] - s * 2, p[1] + 2.2, p[0] + s * 2.5, p[1] - 2.2, '#5a4636'); for (var j = 0; j < 6; j++) { var t = j / 5 - 0.5; sp(p[0] + s * t * 5 + (j % 2 ? 0.75 : -0.75) * s, p[1] - t * 5 + (j % 2 ? 0.75 : -0.75), 'lm/md', { l: '#f0f6fd', m: '#b3c6df', d: '#7389aa' }, 0, '#2c3f2a'); } });
  });

  def('greggdalea', function (d) {
    high = 49; var G = ramp('#adc2ad'), i; [[8, 1, 60.5], [56, 63, 60], [14, 5, 61], [49, 58, 61]].forEach(function (q) { line(q[0], 58, q[1], q[2], '#8f7a68'); });
    for (i = 0; i < 250; i++) { var v = i / 250, x = 3 + (i * 0.618 % 1) * 58, e = Math.min(1, Math.min(x, 64 - x) / 10), h = 12 * (0.45 + 0.55 * e) * (0.82 + 0.18 * Math.sin(x * 0.55 + d.v)), y = 61 - h * (1 - v); stamp(LEAF[i % 3 ? 'pair' : 'small'], x, y, G, level(1 - v * 1.5 + rnd(-0.6, 0.5)), R() < 0.5); if (i % 9 === 0) line(x, y + 0.5, x + rnd(-3, 3), y + 1.5, '#8f7a68'); }
    if (d.state === 'bloom') for (i = 0; i < 14; i++) { var X = 5 + i * 4.15 + rnd(-0.8, 0.8), Y = 49.5 + (i * 5 % 7) * 1.35 + (i < 2 || i > 11 ? 3 : 0); sp(X, Y, i % 3 ? '.pP.p./pPvPp./vPwPPv/.vPvv./..gg..' : '.pP./pPvP/vwPv/.gg.', { p: '#dc8ae4', P: '#b04fc8', v: '#7a2f9a', w: '#f6d2a0', g: '#6f8a6a' }, i % 2, '#4d5f58'); }
  });

  def('desertgoldeneye', function (d) {
    high = 12; var F = frame({ n: 9, foot: 9, rx: 28, ry: 46, open: 1.36, w: 0.9, w2: 0.5, subs: [[7, 11, 2.8], [4, 5, 2]] }), open = d.state === 'bloom', G = ramp('#5f9048'); F.draw(bare ? GRAY : ['#4a4a2c', '#6d6a40', '#94905c']);
    if (bare) { pick(ends(F), 20, 5.5).forEach(function (p) { disc(p[0], p[1], 1, ['#6d4a28', '#a5763f', '#e0b878']); }); return; }
    F.all.forEach(function (b) { for (var i = b.o ? 1 : Math.floor(b.p.length * 0.08); i < b.p.length; i += 1.2) { var p = b.p[Math.floor(i)], s = R() < 0.5 ? -1 : 1, l = rnd(1.6, 3); line(p[0], p[1], p[0] + s * l * 0.7, p[1] - l, G[Math.max(0, level(tone(p[0], p[1]) + rnd(-0.7, 0.5)))]); } });
    if (open) pick(ends(F).concat(spots(30, 6, 54, 20)), 22, 8).forEach(function (p, i) { var x = Math.max(4, Math.min(60, p[0] + (p[0] - 32) * 0.05)), y = p[1] - (p[1] < 34 ? 4.5 : 2) - i % 2; line(p[0], p[1], x, y, '#7c8a4c'); sp(x, y, '..Y.Y../YyYyYyY/.YYbYY./YybBbyY/.YYbYY./YyYyYyY/..Y.Y..', { y: '#f7c820', Y: '#ffe44e', b: '#c07a14', B: '#8f5210' }, i % 2, '#2f4a26'); });
  });

  // slim spikes that taper to a point, set along the direction the branch grows
  function plume(x, y, a, len, w, C) { for (var s = 0; s <= len; s += 0.5) { var t = s / len, h = w * (1 - t * 0.85), X = x + Math.cos(a) * s, Y = y - Math.sin(a) * s; dot(X, Y, C[0]); for (var k = 0; k < 2; k++) { var o = (k ? h : -h) * (Math.round(s * 2) % 3 ? 1 : 0.4); dot(X + Math.sin(a) * o, Y + Math.cos(a) * o, k ? C[1] : C[2]); if (h > 0.9) dot(X + Math.sin(a) * o * 0.5, Y + Math.cos(a) * o * 0.5, k ? C[2] : C[1]); } } }
  def('kidneywood', function (d) {
    high = 12; var F = frame({ n: 5, foot: 6, rx: 25, ry: 47, open: 1.05, w: 1.3, subs: [[6, 12, 3.8], [4, 6, 2.6]] }); F.draw(GRAY); if (bare) return;
    leaves(F, 'feather', ramp('#66984e'), { step: 2.7, off: 1.5, bare: 0.45, two: 1, alt: ramp('#86b25e') });
    if (d.state === 'bloom') pick(ends(F).concat(spots(20, 6, 46, 20)), 15, 8.5, function (p) { return p[1] < 47 && p[0] > 9 && p[0] < 55; }).forEach(function (p) { var a = 1.57 - (p[0] - 32) / 34 + rnd(-0.15, 0.15); plume(p[0], p[1] + 1, a, rnd(8, 11), 1.9, ['#c9cf92', '#e2dfc8', '#ffffff']); });
  });

  def('esperanza', function (d) {
    var F = frame({ n: 5, foot: 6, rx: 20, ry: 53, open: 1.05, w: 1.3, subs: [[6, 12, 3.8], [3, 6, 2.6]] }); F.draw(bare ? PALE : BROWN);
    if (bare) { pick(ends(F), 7, 11, function (p) { return p[1] < 40; }).forEach(function (p) { pods(p, ['#7a5a38', '#b08a58']); }); return; }
    function pods(p, C) { for (var j = -1; j < 2; j++) { line(p[0], p[1], p[0] + j * 1.5, p[1] + 9 - Math.abs(j) * 1.5, C[j ? 0 : 1]); } }
    clumps(F, 40, 7.2, 6.4, 5, 'tooth', [ramp('#4f8f44'), ramp('#5f9f48')], { thick: 0.8, cut: 2, airy: 1.6, skirt: 54 });
    if (d.fall) spots(5, 13, 44, 18).forEach(function (p) { pods(p, ['#8fb548', '#cfe28c']); });
    if (d.state === 'bloom') pick(ends(F).concat(spots(20, 8, 48, 14)), 12, 12).forEach(function (p, i) { var x = Math.max(7, Math.min(57, p[0])), y = Math.max(9, p[1]), C = { y: '#f7c41c', Y: '#ffe558', o: '#c98508' }, T = '.....Y./.yyyYYo/oyyyyYY/.oyyYYo/.....Y.'; sp(x - 2.4, y + 0.4, T, C, 1, '#35602c'); sp(x + 2.4, y + 0.1, T, C, 0, '#35602c'); sp(x + 0.2, y + 1.9, '.yYy./YYoYY/yoooy/.YYY.', C, 0, '#35602c'); sp(x, y - 1.6, '..Y.Y./.YYYYY/YYooYY/.YooYY/.YYYY.', C, 0, '#35602c'); });
  });

  def('coralbean', function (d) {
    var up = d.state === 'bloom'; high = up ? 16 : 7; var F = frame({ n: 5, foot: 7, rx: 26, ry: up ? 43 : 53, open: 1.0, w: 1.5, subs: [[5, 13, 5], [3, 6, 3.6]] }); F.draw(PALE); if (bare) return;
    leaves(F, 'arrow', ramp('#5a9a4c'), { step: up ? 6 : 3, off: 2, bare: up ? 0.5 : 0.35, two: !up, alt: ramp('#79b257') });
    if (up) pick(ends(F), 9, 9, function (p) { return p[1] < 42; }).forEach(function (p, i) { var h = 11 - i % 3, l = (p[0] - 32) / 70, y0 = p[1] + 1; line(p[0], y0, p[0] + l * h, y0 - h, '#7a1c28'); for (var y = 1; y < h; y += 1.5) { var t = y / h, len = 3.6 * (1 - t * 0.75), x = p[0] + l * y; for (var s = -1; s < 2; s += 2) for (var e = 0.5; e <= len; e += 0.5) { var Y = y0 - y - e * (0.25 + t); dot(x + s * e, Y, e > len - 0.6 ? '#ff8f98' : '#e8263e'); dot(x + s * e, Y + 0.5, '#b8142e'); } } });
    if (d.fall) pick(ends(F), 11, 8, function (p) { return p[1] < 50; }).forEach(function (p, i) { sp(p[0], p[1] + 1.5, '..d..../.dbd.../.drRd../..drRd./...dbd./..drRd./.drRd../..dd...', { d: '#241518', b: '#4c3230', r: '#d81c20', R: '#ff6a54' }, i % 2, '#2c4a28'); });
  });

  def('apacheplume', function (d) {
    high = 9; var F = frame({ n: 8, foot: 8, rx: 27, ry: 48, open: 1.25, w: 1, w2: 0.5, subs: [[7, 11, 3], [4, 5, 2]] }), G = ramp('#7f9a68'), pink = d.state === 'bloom'; F.draw(PALE);
    leaves(F, 'fine', G, { step: bare ? 4.5 : 1.3, off: 0.9, two: !bare, bare: 0.35 }); if (!pink && !d.fall) return;
    pick(ends(F).concat(d.fall ? spots(60, 3, 46) : []), d.fall ? 60 : 16, d.fall ? 4.6 : 8).forEach(function (p, i) { var a = 1.57 - (p[0] - 32) / 30; wisp(p[0], p[1], a, d.fall ? 4.6 : 3.8); });
    if (pink) spots(d.fall ? 5 : 12, 9, 52).forEach(function (p) { sp(p[0], p[1], '.ww.ww./wwwwwww/.wwywww/wwyYyww/.wwywg./.www.g.', { w: '#ffffff', g: '#d5d3d8', y: '#e8c84a', Y: '#b98a20' }, R() < 0.5, '#4d6248'); });
    function wisp(x, y, a, l) { for (var j = 0; j < 9; j++) { var b = a + (j - 4) * 0.27, m = l * rnd(0.75, 1.1); line(x, y, x + Math.cos(b) * m, y - Math.sin(b) * m, ['#d98fa4', '#f6cfd8', '#ebb0be'][j % 3]); dot(x + Math.cos(b) * m, y - Math.sin(b) * m, '#fff0f2'); } dot(x, y, '#a8566c'); dot(x + 0.5, y, '#a8566c'); }
  });

  def('whiteplumbago', function (d) {
    high = 10; var F = frame({ n: 8, foot: 7, rx: 29, ry: 48, open: 1.42, w: 1, up: 0.9, subs: [[5, 10, 3.6], [2, 5, 2.6]] }); F.draw(bare ? BROWN : ['#3f5a30', '#5f7f40', '#86a45a']); if (bare) return;
    leaves(F, 'broad', ramp('#569a4a'), { step: 2.6, off: 1.8, two: 1, bare: 0.3, alt: ramp('#74ae52') });
    if (d.state === 'bloom') pick(ends(F).concat(spots(30, 7, 50, 16)), 18, 8.5, function (p) { return p[0] > 8 && p[0] < 56; }).forEach(function (p, i) { var s = p[0] < 32 ? -1 : 1, x = p[0] + s, y = Math.max(8, p[1] - 3); line(p[0], p[1], x, y - 2, '#7ea04c'); [[-2.2, 1, 1], [2.2, 0, 0], [0, -2.6, 1]].slice(i % 3 ? 0 : 1).forEach(function (q) { sp(x + q[0], Math.max(4, y + q[1]), '...w.../...w.../wwwyww./.wwww../.w.gw../w....g.', { w: '#ffffff', g: '#d9dfe4', y: '#dfe08a' }, q[2], '#3a6436'); }); });
    else if (d.fall) pick(ends(F), 14, 7).forEach(function (p) { plume(p[0], p[1] + 1, 1.57 - (p[0] - 32) / 40, 5, 1, ['#7a5a34', '#a98a4c', '#c9b46c']); });
  });

  // Long canes that arch over and come back down; at(t) runs from the ground to the tip
  function cane(x0, x1, top, y1, w, C) { var p = [], n = 90; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t, c1 = x0 + (x1 - x0) * 0.15, c2 = x0 + (x1 - x0) * 0.75, h = top - (y1 - top) * 0.12, h1 = 62 - (62 - top) * 1.15; p.push([u * u * u * x0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * x1, u * u * u * 62 + 3 * u * u * t * h1 + 3 * u * t * t * h + t * t * t * y1]); } var b = { p: p, w: w, e: 0.5, o: 0, x: x1, y: y1 }; if (C) wood(b, C); return b; }
  function bramble(L, G, o) { for (var pass = 0; pass < 2; pass++) L.forEach(function (b, bi) { for (var i = o.from, s = bi; i < b.p.length; i += o.step, s++) { var p = b.p[i], e = s % 2 ? 1 : -1, x = p[0] + e * o.off, y = p[1] + rnd(-0.8, 1.2), l = tone(x, y) + rnd(-0.3, 0.5); line(p[0], p[1], x, y, G[1]); [[e * 1.6, 0.4], [e * 0.2, -1.3], [e * 0.2, 1.5]].forEach(function (q, j) { stamp(LEAF.tooth, x + q[0], y + q[1] + (pass ? 0 : 1), G, level(pass ? l + (j === 1 ? 0.4 : 0) : l - 0.9), e < 0); }); } }); }
  function drupes(x, y, L) { L.forEach(function (q) { var c = q[2] === 2 ? ['#4f0e1a', '#c02834', '#ff8478'] : q[2] ? ['#0f0a18', '#2c1c3a', '#8f7bb0'] : ['#7a8a40', '#a9bb5c', '#dfe8a0']; sp(x + q[0], y + q[1], '.lm./mmlm/lmmd/.md.', { l: c[2], m: c[1], d: c[0] }, 0, '#20351e'); }); }
  function white5(x, y, thin) { sp(x, y, thin ? '...ww..../w..ww..ww/wwwwwwww./..wyYww../..wwyw.../.ww.www../.w...wg..' : '..www.../.wwwwgww/wwwyYwww/wwyYywwg/.wwyww../.wgwwwg./..w.ww..', { w: '#ffffff', g: '#d9d9e2', y: '#d9c050', Y: '#a88a2a' }, R() < 0.5, '#2c4a28'); }
  def('blackberry', function (d) {
    var C = bare ? ['#5e3430', '#8c5448', '#b98472'] : ['#4a5a2c', '#7a8244', '#a9aa66'], L = [[25, 48, 4, 30], [40, 16, 2, 32], [30, 5, 10, 42], [35, 60, 9, 40], [14, 37, 19, 40], [50, 27, 21, 44], [19, 3, 28, 56], [45, 61, 28, 57]].map(function (q) { return cane(q[0] + rnd(-1.5, 1.5), q[1] + rnd(-1, 1), q[2] + rnd(-1, 1), q[3], 0.9, C); });
    if (bare) { L.forEach(function (b, i) { for (var j = 42; j < 86; j += 14) { var p = b.p[j], s = (i + j / 14) % 2 ? 1 : -1; line(p[0], p[1], p[0] + s * 2.4, p[1] - 2.6, C[1]); } }); return; }
    bramble(L, ramp(d.fall ? '#6f8f3e' : '#5b9447'), { from: 9, step: 8, off: 1.9 });
    var P = []; L.forEach(function (b) { for (var j = 34; j < 90; j += 9) P.push(b.p[j]); });
    if (d.state === 'bloom') pick(P, 12, 9.5).forEach(function (p, i) { drupes(Math.max(5, Math.min(58, p[0])), Math.max(6, p[1] + 1.5), [[0, -2, i % 3 ? 1 : 2], [-1.8, 0, 1], [1.8, 0.2, i % 2 ? 2 : 1], [0, 2, 1]]); });
    else if (!d.fall) pick(P, 13, 9).forEach(function (p) { white5(p[0], Math.max(5, p[1]), 0); });
  });
  def('dewberry', function (d) {
    high = 39; var C = bare ? ['#4a2626', '#7d3f38', '#a9665a'] : ['#5a2a26', '#964a40', '#bd7a68'], L = [[23, 1, 50, 61], [41, 63, 49, 61], [27, 7, 44, 59], [38, 57, 43, 59], [30, 15, 40, 57], [35, 49, 39, 57], [38, 24, 41, 56], [26, 39, 42, 57], [18, 5, 54, 61], [46, 59, 54, 61]].map(function (q) { return cane(q[0], q[1], q[2] + rnd(-1, 1), q[3], 0.8, C); });
    var G = ramp(bare ? '#8a5444' : d.fall ? '#6f8a44' : '#4f8a45'); bramble(L, G, { from: bare ? 22 : 8, step: bare ? 19 : 11, off: 1.5 }); L.slice(0, 4).forEach(function (b) { wood({ p: b.p.slice(50), w: 0.8, e: 0.5, o: 0 }, C); });
    if (bare || d.fall) return; var P = []; L.forEach(function (b) { for (var j = 26; j < 88; j += 7) P.push(b.p[j]); }); var open = d.state === 'bloom', Q = pick(P, open ? 15 : 13, open ? 6.8 : 7.5);
    Q.forEach(function (p, i) { if (open && i % 4 !== 3) white5(p[0], p[1], 1); else drupes(p[0], p[1], [[0, 0, i % 3 ? 1 : 2], [1.8, 1.2, i % 2 ? 2 : 1]]); });
  });

  def('rose', function (d) {
    var F = frame({ n: 9, foot: 6, rx: 27, ry: 53, open: 1.2, w: 1.3, subs: [[5, 11, 3.8], [3, 5, 2.6]] }); F.draw(bare ? ['#4d4a2c', '#7a7044', '#a99a68'] : ['#3f3a24', '#5f5a38', '#85804f']);
    if (bare) { leaves(F, 'bit', ramp('#8a4a3c'), { step: 9, off: 0.8, from: 1 }); pick(ends(F), 15, 7).forEach(function (p) { sp(p[0], p[1], '.l./lrr/rrd/.d.', { l: '#ff9a5c', r: '#e2562a', d: '#a02c1a' }); }); return; }
    clumps(F, 40, 7.6, 6.6, 5.4, 'oval', [ramp('#3f7a40'), ramp('#488446')], { thick: 0.9, cut: 2, skirt: 55 }); pick(ends(F), 14, 7).forEach(function (p) { for (var j = 0; j < 4; j++) stamp(LEAF.small, p[0] + rnd(-1.5, 1.5), Math.max(4, p[1] + rnd(-1.5, 1)), ramp('#9a4038'), 2 + j % 2, j % 2); });
    if (d.state === 'bloom') spots(13, 10.5, 53, 9).forEach(function (p, i) { (i % 3 === 0 ? [[-3, 0.8], [2.6, -1.2], [1.2, 3.6]] : i % 3 === 1 ? [[-2.4, -0.8], [2.8, 1.2]] : [[0, 0]]).forEach(function (q) { sp(p[0] + q[0], p[1] + q[1], '..llLl.../.lRRrLll./lRRRrRRRl/lRrryyrRl/RRRyYyrRR/.RrryrRRd/.dRRRrRd./..dRdRd..', { l: '#ff8fae', L: '#ffc2d6', R: '#ec3570', r: '#c41c50', d: '#981040', y: '#f6c640', Y: '#fff0a0' }, i % 2, '#21401f'); }); });
  });

  def('nandina', function (d) {
    var F = frame({ n: 7, foot: 9, rx: 22, ry: 54, open: 0.8, w: 0.9, out: 0.15, up: 0.8, subs: [[9, 9, 3, 0.12], [2, 5, 2.4]], lift: 0.1 }), hot = bare || d.fall, G = bare ? [ramp('#a83e30'), ramp('#b8542f')] : d.fall ? [ramp('#7f8a3e'), ramp('#b0503a')] : [ramp('#55904a'), ramp('#649c4c')];
    F.draw(BROWN); var tiers = fill(F, 52, 5.4, 55); tiers.forEach(function (p, i) { var Q = G[(i * 7 >> 1) % 2]; spray(Math.max(7, Math.min(57, p[0])), Math.max(7, p[1]), Q, i); });
    function spray(x, y, Q, i) { for (var s = -1; s < 2; s += 2) for (var e = 0; e < 6; e += 1.6) { var X = x + s * e, Y = y + e * e * 0.09, l = tone(X, Y); line(x, y, X, Y, Q[0]); stamp(LEAF.point, X + s, Y + 1.6, Q, level(l - 0.5), s < 0); stamp(LEAF.point, X + s, Y - 0.8, hot && R() < 0.25 ? ramp(bare ? '#6f7a3c' : '#d0703a') : Q, level(l + rnd(0, 0.6)), s < 0); } }
    var T = pick(ends(F), hot ? 6 : 6, 11, function (p) { return p[1] < 34 && p[0] > 10 && p[0] < 54; });
    if (hot) T.forEach(function (p, i) { var x = p[0], y = Math.max(9, p[1] + 1); line(x, y - 4, x, y + 4, '#6a2420'); [[0, -3], [-2, -1.6], [2, -1.8], [0, -0.6], [-3, 0.4], [3, 0.6], [-1.2, 1.2], [1.4, 1.6], [-2.6, 2.8], [0.2, 3.4], [2.8, 3.2], [-0.8, 5], [1.2, 5.2], [-1.4, -0.4], [1.2, 0.2], [0.2, 2.2]].forEach(function (q) { sp(x + q[0], y + q[1], 'lr./rrd/.d.', { l: '#ff9a88', r: '#de2428', d: '#8c1018' }, 0, '#4a1a16'); }); });
    else if (d.state === 'bloom') T.forEach(function (p) { var x = p[0], y = Math.max(13, p[1]); for (var j = 0; j < 64; j++) { var t = j / 64, w = 0.5 + t * 3; dot(x + rnd(-w, w) * 0.7, y - 7.6 + t * 9, '#efe6cd'); dot(x + rnd(-w, w), y - 8 + t * 9, ['#ffffff', '#f4efdc', '#d9cfb0', '#f0b8b0'][j % 4]); dot(x + rnd(-w, w) * 0.8, y - 7.5 + t * 9, '#ffffff'); } });
  });

  def('abelia', function (d) {
    high = 11; var F = frame({ n: 11, foot: 5, rx: 26, ry: 46, open: 1.25, w: 1, subs: [[5, 9, 3.2], [3, 5, 2.2]] }), G = bare ? [ramp('#456a40'), ramp('#53703f'), ramp('#7a4c40')] : [ramp('#4a8546'), ramp('#558f48')], bz = ramp(bare ? '#a0503c' : '#b5683f'), L = [];
    [[24, 8, 7, 22], [38, 57, 6, 20], [30, 24, 4.5, 14], [22, 2.5, 22, 42], [42, 61.5, 21, 41], [34, 44, 6, 15]].forEach(function (q) { L.push(cane(q[0], q[1], q[2] + rnd(-0.7, 0.7), q[3], 0.8, REDDISH)); }); F.draw(REDDISH);
    clumps(F, 40, 6.6, 6, 4.8, 'oval', G, { thick: 1, airy: 1.6, alt: bz, many: bare ? 0.35 : 0.1, skirt: 53 });
    L.forEach(function (b) { for (var i = 48; i < 91; i += 4) { var p = b.p[i], s = i % 8 ? 1 : -1; dot(p[0], p[1], REDDISH[1]); stamp(LEAF.small, p[0] + s * 0.8, p[1] + s * 0.8, i > 74 ? bz : G[0], level(tone(p[0], p[1]) + 0.3), s < 0); } });
    if (d.state === 'bloom') pick(ends(F).concat(L.map(function (b) { return b.p[80]; })), 17, 7.5).forEach(function (p, i) { var x = Math.max(5, Math.min(59, p[0])), y = Math.max(6, p[1]); [[-1.5, 0.5], [1.5, -0.5], [0, 1.8]].forEach(function (q) { stamp(LEAF.pair, x + q[0], y + q[1], ramp('#c87a62'), 3, 0); }); [[-2.2, 1.4, 1], [2, 1, 0], [0, -1.4, 0]].slice(i % 3 ? 0 : 1).forEach(function (q) { sp(x + q[0], y + q[1], '..w../wwwww/.wpw./wwcww/w...w', { w: '#ffffff', p: '#f3c9d2', c: '#b8604e' }, q[2] ? 0 : 1, '#3d5230'); }); });
  });

  // Winter only, for shrubs whose summer drawing in plants.js is already good: the same frame, bare, in each one's own shape
  // [stems, foot, half width, height, lean, thickness, wood, side branches, twigs, what hangs on]
  var WINTER = {
    acanthus: [7, 6, 24, 50, 0.85, 1.1, PALE, [6, 10, 3.4], [3, 5, 2.4]], elbowbush: [6, 6, 27, 50, 1.25, 1.1, GRAY, [7, 13, 3.4], [4, 6, 2.2]], elderberry: [6, 7, 27, 55, 1.1, 1.7, PALE, [4, 15, 5], [3, 7, 3.4]],
    chilepequin: [7, 6, 26, 48, 1.15, 0.8, ['#4f5030', '#7c7d4c', '#a9a974'], [5, 10, 3.2], [3, 5, 2.4]], boneset: [9, 6, 26, 50, 1.05, 0.9, BROWN, [4, 9, 3.4], [3, 5, 2.4], 'fluff'], blackdalea: [6, 5, 27, 46, 1.25, 0.9, GRAY, [8, 11, 2.7], [4, 5, 1.9]],
    whitebrush: [6, 5, 25, 52, 1.0, 1, PALE, [6, 13, 3.2, 0.2], [4, 7, 2.2]], fragrantmimosa: [5, 5, 27, 47, 1.25, 1.2, REDDISH, [6, 12, 3.6], [4, 6, 2.4]], spicebush: [5, 6, 26, 54, 0.95, 1.2, GRAY, [6, 13, 3.8], [3, 6, 2.8], 'buds'],
    rockrose: [9, 6, 24, 47, 1.0, 0.8, BROWN, [5, 9, 3], [3, 5, 2.2], 'cups'], texaslantana: [7, 5, 27, 44, 1.3, 0.9, PALE, [6, 10, 3], [3, 5, 2.2]], turkscap: [8, 7, 24, 46, 0.8, 1, BROWN, [3, 10, 4.2, 0.45], [2, 5, 3]],
    hydrangea: [8, 7, 25, 47, 1.05, 1.2, REDDISH, [2, 8, 5, 0.5], [1, 4, 4], 'mops'], lantana: [9, 5, 27, 36, 1.35, 0.8, BROWN, [5, 8, 2.6], [3, 4, 2]]
  };
  Object.keys(WINTER).forEach(function (k) { def(k, function () {
    var w = WINTER[k], F = frame({ n: w[0], foot: w[1], rx: w[2], ry: w[3], open: w[4], w: w[5], subs: [w[7], w[8]] }), T = ends(F), h = w[9]; F.draw(w[6]);
    if (h === 'fluff') pick(T, 22, 5).forEach(function (p) { sp(p[0], p[1], '.a.b./abAba/.bab./..a..', { a: '#c9b490', b: '#a88c64', A: '#e6d8bc' }, R() < 0.5); });
    if (h === 'buds') T.forEach(function (p) { dot(p[0], p[1], '#b9b45a'); dot(p[0], p[1] - 0.5, '#d6d07a'); });
    if (h === 'cups') pick(T, 22, 4.5).forEach(function (p) { sp(p[0], p[1], 'a.a/bab/.b.', { a: '#c79c66', b: '#7a5234' }); });
    if (h === 'mops') pick(ends({ all: F }), 8, 9).forEach(function (p) { disc(p[0], p[1], 3.4, ['#8a6a48', '#b8966a', '#dcc298'], function (x, y) { for (var j = 0; j < 12; j++) dot(x + rnd(-2.4, 2.4), y + rnd(-2.2, 2.4), j % 2 ? '#8f6f4c' : '#ecd9b4'); }); });
  }, true); });
  // These two arch over, with their berries strung along the canes
  [['beautyberry', PALE, 9, 0], ['coralberry', REDDISH, 14, 1]].forEach(function (q) { def(q[0], function () {
    var L = [[27, 3, 0, 34], [37, 61, 1, 33], [31, 15, -4, 22], [34, 50, -3, 21], [22, 5, 18, 50], [42, 59, 19, 50], [25, 42, -2, 24], [39, 24, 6, 30]].map(function (c) { return cane(c[0] + rnd(-1, 1), c[1] + rnd(-1.5, 1.5), c[2] + q[2] + rnd(-1.5, 1.5), Math.min(58, c[3] + q[2]), 0.9, q[1]); });
    L.forEach(function (b, i) { for (var j = 34; j < 84; j += 12) { var p = b.p[j], s = (i + j / 2) % 2 ? 1 : -1; line(p[0], p[1], p[0] + s * 2.2, p[1] - 2.4, q[1][1]); } if (q[3]) for (j = 54; j < 90; j += 9) { p = b.p[j]; if (R() < 0.8) bunch(p[0], p[1] + 0.8, [[0, 0], [1, 0.6], [-0.9, 0.5], [0.2, 1.2]], ['#6d1230', '#b8264e', '#ee7f98'], 0.5); } }); }, true); });

  // ---- Spring to fall for ten of the shrubs above; winter stays the bare frame ----
  LEAF.lance = ['....xx', '.xxxx.', 'xxx...']; LEAF.heart = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '.xxxxx.', '..xxx..', '...x...']; LEAF.egg = ['..x.x....', '.xxxxxx..', 'xxxxxxx..', 'xxxxxxxxx', '.xxxxxxx.', '..xx.x...']; LEAF.fern = ['.x.x.x..', '..xxxxxx', '.x.x.x..'];
  function grow(k, fn) { var w = A[k]; def(k, fn); var s = A[k]; A[k] = function (d) { return d.state === 'winter' ? w(d) : s(d); }; }
  // Whole leaves, each with its own dark edge where it lies over something, set on the wood at least gap apart, upper ones behind
  function sprigs(F, L, n, gap, off, G, o) {
    o = o || {}; L = LEAF[L]; var P = [], T = [], h = L.length, w = L[0].length; F.all.forEach(function (b) { for (var i = Math.floor(b.p.length * (b.o ? 0.15 : o.bare || 0.3)); i < b.p.length; i += 3) for (var e = -1; e < 2; e += 2) P.push([b.p[i][0] + e * off, b.p[i][1] + rnd(-0.8, 0.8), e, b.p[i]]); });
    pick(P, n, gap).forEach(function (p) { var Q = o.alt && R() < (o.many || 0.25) ? o.alt : G, l = Math.max(1, level(tone(p[0], p[1]) + rnd(-0.35, 0.5))), x0 = Math.round(p[0] * 2) - (w >> 1), y0 = Math.round(p[1] * 2) - (h >> 1), a, b, z; if (p[0] < 2.5 || p[0] > 61.5 || p[1] < 4) return; line(p[3][0], p[3][1], p[0], p[1], Q[1]);
      for (var pass = 0; pass < 2; pass++) for (b = 0; b < h; b++) for (a = 0; a < w; a++) { if (L[b].charAt(p[2] < 0 ? w - 1 - a : a) !== 'x') continue; if (pass) dot((x0 + a) / 2, (y0 + b) / 2, Q[b === (h >> 1) && h > 3 ? Math.min(4, l + 1) : b > h / 2 ? l - 1 : l]); else for (z = 0; z < 4; z++) { var X = (x0 + a + [1, -1, 0, 0][z]) / 2, Y = (y0 + b + [0, 0, 1, -1][z]) / 2; if (has(X, Y)) dot(X, Y, Q[o.soft ? 1 : 0]); } } T.push(p); }); return T;
  }
  function tips(F, n, gap, more, low) { return pick(ends(F).concat(more ? spots(more, gap * 0.8, low || 50) : []), n, gap, function (p) { return p[0] > 5 && p[0] < 59 && p[1] < (low || 54); }); }
  // A round puff of fine threads: C dark, main, light. r its reach
  function puff(x, y, r, C, dark) { for (var pass = 0; pass < 2; pass++) for (var i = 0; i < 22; i++) { var a = i * 0.2856, m = r * (i % 2 ? 1 : 0.72) + (pass ? 0 : 0.5), X = x + Math.cos(a) * m, Y = y - Math.sin(a) * m; if (pass) line(x, y, X, Y, C[i % 2 ? (Math.sin(a) < -0.2 ? 0 : 2) : 1]); else if (has(X, Y)) dot(X, Y, dark); } }

  grow('acanthus', function (d) {
    var F = frame({ n: 8, foot: 6, rx: 24, ry: 52, open: 0.95, w: 1, w2: 0.5, subs: [[7, 11, 3], [3, 6, 2.4]] }), G = ramp('#649a48'); F.draw(PALE);
    sprigs(F, 'lance', 190, 2.3, 1.4, G, { alt: ramp('#84b45a'), bare: 0.25 }); if (d.state !== 'bloom') return;
    var C = { r: '#ff7a3c', R: '#ee3a18', d: '#b01e10', y: '#ffd890' }; tips(F, 17, 8.6, 40).forEach(function (p, i) { var s = p[0] < 32 ? -1 : 1, x = p[0] + s, y = Math.max(7, p[1] - 1); if (i % 4 === 1) s = -s;
      sp(x, y, i % 3 ? '....rr.....r/.....RR...rr/......RRrRr./rr....RRRr../.RRRRRRRd.yy/..dRRRRRRy../....RRd.RRr./...RRd...RRr/..RR....../.RRd....../dRd......./dd........' : '...r...r..../...RrrRr..../r...RRR.rr../rRRRRRRRRr../..ddRRRd..../....RRR.y.../....RRd.y.../...RRR....../...RRd....../..RRd......./..RRd......./..dd........', C, s < 0, '#3a4a24'); });
  });
  grow('rockrose', function (d) {
    var F = frame({ n: 9, foot: 6, rx: 25, ry: 51, open: 1.1, w: 0.9, w2: 0.5, subs: [[5, 10, 3.4], [3, 5, 2.6]] }); F.draw(BROWN); sprigs(F, 'heart', 130, 3.7, 2, ramp('#5f8f50'), { alt: ramp('#7aa85e') }); if (d.state !== 'bloom') return;
    tips(F, 12, 11, 30, 52).forEach(function (p, i) { sp(p[0], Math.max(6, p[1]), i % 3 === 2 ? '..pp...pp../.pPPp.pPPp./.pPPPdPPPp./.dPPPdPPPd./..dPPyPPd../.pPPdydPPp./pPPPdPdPPPp/pPPd.P.dPPp/.dd..P..dd.' : '....ppp..../...pPPPp.../.pp.PPP.pp./pPPPdPdPPPp/PPPPPdPPPPP/.dPPdydPPd./...PPYPP.../..PPPdPPP../.pPPd.dPPp./.PPd...dPP./..d.....d..', { p: '#ffa8d0', P: '#ec64a8', d: '#a82e74', y: '#ffe25a', Y: '#e8a828' }, i % 2, '#2c4426'); });
  });
  grow('lantana', function (d) {
    high = 11; var F = frame({ n: 9, foot: 6, rx: 28, ry: 46, open: 1.35, w: 1, subs: [[6, 11, 3.4], [3, 6, 2.8]] }); F.draw(BROWN); sprigs(F, 'egg', 135, 3.9, 2, ramp('#3f7d42'), { alt: ramp('#5a9a4c'), bare: 0.2 }); if (d.state !== 'bloom') return;
    tips(F, 15, 9.5, 40, 53).forEach(function (p, i) { sp(p[0], Math.max(6, p[1] - 1), i % 4 === 3 ? '...o.o.../.oroOro../oOrOrOrOo/.rOoyoOr./oOryYyrOo/.rOoyoOr./oOrOrOrOo/..oOrOo../...o.o...' : '...p.p.../.pPppPpp./pPpPyPpPp/.pyYyYyp./pPyyoyyPp/.pyYyYyp./pPpPyPpPp/.ppPpPpp./...p.p...', { p: '#ff9ccc', P: '#e85a9e', y: '#ffc62e', Y: '#fff08a', o: i % 4 === 3 ? '#ffa040' : '#f08a24', O: '#f4602c', r: '#d83c28' }, i % 2, '#24401f'); });
  });
  grow('boneset', function (d) {
    var F = frame({ n: 9, foot: 6, rx: 27, ry: 51, open: 1.2, w: 0.9, subs: [[5, 10, 3.4], [3, 5, 2.6]] }), open = d.state === 'bloom'; F.draw(BROWN); sprigs(F, 'heart', 135, 3.7, 1.9, ramp('#4c8044'), { alt: ramp('#649a50') }); if (!open) return;
    tips(F, 26, 7.4, 60, 49).forEach(function (p, i) { [[-2.3, 0.6], [2.2, 0.9], [0, -1.3], [0.4, 2.2]].forEach(function (q, j) { if (j === 3 && i % 2) return; var x = Math.max(3, Math.min(61, p[0] + q[0])), y = Math.max(5, p[1] + q[1]); puff(x, y, 1.9, ['#dccfd6', '#f4eef0', '#ffffff'], j ? '#a89aa4' : '#56624e'); dot(x, y, '#e2a8b2'); }); });
  });
  grow('coralberry', function (d) {
    var hot = d.fall, C = REDDISH, L = [[27, 3, 14, 40], [37, 61, 15, 39], [31, 15, 10, 28], [34, 50, 11, 27], [22, 5, 30, 55], [42, 59, 31, 55], [25, 42, 12, 32], [39, 24, 18, 36], [30, 34, 8, 20]].map(function (c) { return cane(c[0] + rnd(-1, 1), c[1] + rnd(-1.5, 1.5), c[2] + rnd(-1.5, 1.5) - 3, c[3], 0.9, C); }), G = hot ? ramp('#c0b050') : ramp('#5c8c56'), F = { all: L };
    L.slice().forEach(function (b, i) { for (var j = 30; j < 80; j += 16) { var p = b.p[j], s = (i + j / 16) % 2 ? 1 : -1, t = branch(p[0], p[1], p[0] + s * 3, p[1] - 3, p[0] + s * 6, p[1] + 0.5, 0.5, 0.5, 1); L.push(t); wood(t, C); } });
    sprigs(F, 'oval', hot ? 85 : 190, hot ? 3.4 : 2.4, 1.6, G, { alt: ramp(hot ? '#7f9448' : '#7aa866'), many: 0.4, bare: 0.2 });
    if (hot) L.forEach(function (b, i) { for (var j = Math.floor(b.p.length * 0.5) + i % 3 * 3; j < b.p.length; j += b.o ? 9 : 14) { var p = b.p[j]; [[-1.4, 0.4], [1.4, 0.2], [0, 1.7], [0, -0.8]].forEach(function (q, k) { sp(p[0] + q[0], p[1] + q[1], '.pp./plpp/pppd/.pd.', { l: '#ffd0d4', p: k % 2 ? '#e84a72' : '#f4668a', d: '#b02850' }, 0, '#7c1c3c'); }); } });
    else if (d.state === 'bloom') L.forEach(function (b, i) { for (var j = Math.floor(b.p.length * 0.5); j < b.p.length; j += 9) { var p = b.p[j]; sp(p[0], p[1] + 1, '.w.w./wgwgw/.pwp.', { w: '#fbfdee', g: '#cfdca8', p: '#e8b8b4' }, 0, '#33522f'); } });
  });
  grow('elderberry', function (d) {
    var F = frame({ n: 6, foot: 7, rx: 27, ry: 55, open: 1.15, w: 1.5, subs: [[5, 14, 4.6], [3, 7, 3.4]] }); F.draw(BROWN); LEAF.elder = ['.....xx..', '..xxxxxxx', 'xxxxxxx..', '.xxxx....']; sprigs(F, 'elder', 210, 2.8, 2.4, ramp(d.fall ? '#5f8c40' : '#4a8840'), { alt: ramp(d.fall ? '#94a048' : '#69a450'), bare: 0.3 });
    var T = tips(F, d.fall ? 9 : 10, 14, 40, 44); if (d.state === 'bloom') T.forEach(function (p) { var x = Math.max(8, Math.min(56, p[0])), y = Math.max(8, p[1]), i, a, r, X, Y; for (i = -5; i < 6; i += 2) line(x, y + 4, x + i, y, '#8fa860');
      for (i = 0; i < 60; i++) { a = i * 2.4; r = Math.sqrt((59 - i) / 59) * (i < 14 ? 1.1 : 0.9); X = x + Math.cos(a) * r * 7; Y = y - 0.5 - Math.sin(a) * r * 2.6 + Math.pow(Math.cos(a) * r, 2) * 1.6; sp(X, Y, i % 3 ? '.w./www/.w.' : 'ww./www/.ww', { w: i % 5 === 2 ? '#e9e4c8' : i % 2 ? '#fdfbee' : '#ffffff' }, 0, i < 22 ? '#48602f' : ''); if (i % 3 === 1) dot(X + 0.5, Y + 0.5, '#bdb684'); } });
    else if (d.fall) T.forEach(function (p) { var x = Math.max(8, Math.min(56, p[0])), y = Math.max(8, p[1] - 1); [-5, -2.6, 0, 2.6, 5].forEach(function (u) { line(x, y - 2.5, x + u, y + 3 - Math.abs(u) * 0.2, '#c83e64'); }); line(x - 0.5, y - 5, x, y - 2, '#a82e50');
      for (var i = 0; i < 19; i++) { var u = (i * 0.618 % 1) * 2 - 1; sp(x + u * 6.6, y + 0.5 + (i % 4) * 1.7 - Math.abs(u) * 1.6, '.kk./klkk/kkkk/.kk.', { l: '#e4dcf8', k: i % 2 ? '#2c1c3c' : '#1a1024' }, 0, i % 3 ? '#8a3458' : '#c4506e'); } });
  });
  grow('elbowbush', function (d) {
    var F = frame({ n: 8, foot: 7, rx: 27, ry: 55, open: 1.2, w: 1.1, square: 0.4, lift: 0.1, subs: [[8, 11, 3], [4, 6, 2.2]] }); F.draw(GRAY);
    if (d.state === 'bloom') { var P = []; F.all.forEach(function (b) { for (var i = b.o ? 2 : 20; i < b.p.length; i += 4) P.push(b.p[i]); }); pick(P, 80, 3.6).forEach(function (p, i) { sp(p[0] + (i % 2 ? 0.6 : -0.6), p[1], i % 2 ? '.Y.y.Y/y.YyY./.YoYyY/yYyo.y/..Y.Y.' : 'Y.y.Y./.YyYy./yYoYoY/.y.Y.y', { y: '#cfa92c', Y: '#f6e45c', o: '#8f7a24' }, i % 4 > 1, '#6a5c34'); if (i % 7 === 0) stamp(LEAF.up, p[0] + 1.6, p[1] - 1.2, ramp('#7fae48'), 3, 0); }); return; }
    var G = d.fall ? ramp('#a4a044') : ramp('#6f9f58'), T = sprigs(F, 'oval', 270, 2.1, 1.7, G, { alt: ramp(d.fall ? '#c4b048' : '#94bf70'), many: 0.4, bare: 0.25 }); if (d.fall) return;
    pick(T, 17, 9, function (p) { return p[0] > 5 && p[0] < 59; }).forEach(function (p, i) { [[-1.5, 0], [0.2, 0.9], [1.6, -0.3], [0, -1.4], [-0.8, 2.3]].slice(0, 3 + i % 3).forEach(function (q) { sp(p[0] + q[0], p[1] + q[1], '.lb/lbd/bbd/.d.', { l: '#a8bce0', b: '#3f5284', d: '#1e2648' }, 0, '#26402a'); }); });
  });
  grow('whitebrush', function (d) {
    high = 9; var F = frame({ n: 9, foot: 6, rx: 25, ry: 49, open: 1.1, w: 0.9, w2: 0.5, subs: [[7, 12, 2.8, 0.25], [3, 7, 2.2]] }); F.draw(PALE); sprigs(F, 'bit', 260, 1.9, 1, ramp('#6f9464'), { alt: ramp('#90b07c'), many: 0.35, bare: 0.2 }); if (d.state !== 'bloom') return;
    pick(ends(F), 30, 6, function (p) { return p[1] < 52; }).forEach(function (p, i) { var a = 1.57 - (p[0] - 32) / 24 + (i % 2 ? 0.2 : -0.2), l = 6 + i % 3 * 1.6, x = Math.max(5, Math.min(59, p[0])) - Math.cos(a) * 2, y = p[1] + 1.5; for (var pass = 0; pass < 2; pass++) for (var s = pass ? 0 : 1; s < l; s += 0.5) { var h = 1.4 * (1 - s / l) + 0.3 + (pass ? 0 : 0.5); for (var k = -h; k <= h; k += 0.5) { var u = x + Math.cos(a) * s + Math.sin(a) * k, v = y - Math.sin(a) * s + Math.cos(a) * k, e = Math.abs(k) > h - 0.5; if (!pass) { if (has(u, v)) dot(u, v, '#4c6048'); } else if (!e || Math.round(s * 2) % 3) dot(u, v, (s * 2 + (k > 0 ? 3 : 0)) % 6 ? '#ffffff' : '#d6d3bc'); } } });
  });
  grow('blackdalea', function (d) {
    high = 11; var F = frame({ n: 8, foot: 5, rx: 28, ry: 47, open: 1.3, w: 0.8, w2: 0.5, subs: [[8, 11, 2.8], [4, 5, 2]] }); F.draw(['#5a4038', '#8c6a5c', '#b8968a']); sprigs(F, 'fern', 215, 2.5, 1.7, ramp('#86a684'), { alt: ramp('#a4c298'), bare: 0.15, soft: 1 }); if (d.state !== 'bloom') return;
    tips(F, 32, 6.4, 40, 55).forEach(function (p, i) { sp(p[0], Math.max(5, p[1] - 0.5), i % 2 ? '....p..../.p..P..p./..PPyPP../...yPy.../pPPyPyPPp/...mPm.../..Pm.mP../.P.....P.' : '..p...p../...P.P.../pP.yPy.Pp/..PPyPP../...PyP.../.pPm.mPp./.........', { p: '#d870ec', P: '#a42cc4', m: '#64187e', y: '#f6d060' }, i % 4 > 1, '#3c2a48'); });
  });
  grow('fragrantmimosa', function (d) {
    high = 10; var F = frame({ n: 7, foot: 5, rx: 28, ry: 49, open: 1.3, w: 1, w2: 0.5, square: 0.3, subs: [[7, 12, 3.2], [4, 6, 2.4]] }); F.draw(['#6e5a4c', '#a08c7c', '#cfc0b0']); sprigs(F, 'fern', 200, 2.7, 1.6, ramp('#66a052'), { alt: ramp('#8cc066'), bare: 0.25, soft: 1 });
    if (d.state === 'bloom') tips(F, 26, 6.6, 40, 54).forEach(function (p, i) { var y = Math.max(6, p[1] - 1); puff(p[0], y, 2.6, i % 3 ? ['#d870a8', '#f49cc8', '#ffd8ea'] : ['#e8b0c0', '#fbe0e4', '#ffffff'], '#6a3a50'); dot(p[0], y, '#c04c88'); dot(p[0] + 0.5, y, '#c04c88'); });
    else pick(ends(F), 9, 10, function (p) { return p[0] > 6 && p[0] < 58; }).forEach(function (p, i) { sp(p[0], p[1] + 2, d.fall ? 'b...../bob.../.bobb./..bbob/....bb' : 'g...../gyg.../.gygg./..ggyg/....gg', { b: '#a06038', o: '#e09a64', g: '#94ac4c', y: '#d8dc8c' }, i % 2, '#3a4a2c'); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
