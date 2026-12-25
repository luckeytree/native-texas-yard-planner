// Trees drawn one species at a time. A tree is a few hand-placed limbs, a crown made of leaf masses, and twigs that grow from the limbs
// toward the crown, so the same tree stands under the leaves in summer and bare in winter. Sizes are on the 64 grid; paint is kept at half steps.
(function (g) {
  var A = g.YardArt = g.YardArt || {}, S = 128;
  var BARK = ['#4a3c30', '#6f5d4c', '#96826c'], GRAY = ['#57524a', '#827b6f', '#aea698'], PALE = ['#6a645a', '#989083', '#c6beb0'], RED = ['#5e3a29', '#8a5a40', '#b5815c'];
  // Leaf shapes, one letter per half step.
  var LEAF = {
    fine: ['xx'], dot: ['xx', 'x.'], oval: ['.xx.', 'xxxx', '.xx.'], oak: ['x.x.x', 'xxxxx', '.xxx.', '..x..'], bigoak: ['.x.x.x.', 'xxxxxxx', '.xxxxx.', 'xxxxxxx', '..xxx..', '...x...'],
    long: ['x...', 'xx..', '.xx.', '.xx.', '..x.'], thin: ['x..', 'x..', '.x.', '.x.', '..x'], feather: ['x.x...', '.xxx.x', 'x.xxx.', '..x.xx', '....x.'], tooth: ['..xx.', '.xxxx', 'xxxx.', 'xx...'],
    star: ['..x..', 'x.x.x', '.xxx.', '.xxx.', 'x...x'], maple: ['x.x.x', '.xxx.', 'xxxxx', '..x..'], gloss: ['.xxxx.', 'xxxxxx', '.xxxx.'], broad: ['.xxx..', 'xxxxx.', 'xxxxxx', '.xxxx.'], three: ['.xx..xx.', 'xxx..xxx', '...xx...', '..xxxx..', '...xx...'], needle: ['x.x.x', '.xxx.', 'xxxxx', '.x.x.']
  };
  function tree(d, o) {
    var buf = new Array(S * S), R = d.R, mix = d.mix, bark = o.bark || BARK, T = { buf: buf }, tips = [], bare = d.state === 'winter' || o.naked, fall = d.state === 'fall' && d.kind.fall, all = (o.back || []).concat(o.front);
    function ramp(c) { return [mix(c, '#0c1e26', 0.6), mix(c, '#10242a', 0.4), mix(c, '#16281e', 0.18), mix(c, '#fff0a0', 0.12), mix(c, '#fff6c0', 0.36)]; }
    function dot(x, y, c) { x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < S - 1 && y < 124) buf[y * S + x] = c; }
    function has(x, y) { return buf[Math.round(y * 2) * S + Math.round(x * 2)]; }
    // a round branch from a to b, lit from the upper left
    function limb(ax, ay, aw, bx, by, bw, C, Z) {
      C = C || bark; ax *= 2; ay *= 2; bx *= 2; by *= 2; aw *= 2; bw *= 2; var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, m = Math.max(aw, bw) / 2 + 1, n, t, x, y;
      if (m < 1.8) { n = Math.max(Math.abs(dx), Math.abs(dy), 1); for (t = 0; t <= n; t++) dot(ax + dx * t / n, ay + dy * t / n, C[0]); return; }
      for (y = Math.floor(Math.min(ay, by) - m); y <= Math.max(ay, by) + m; y++) for (x = Math.floor(Math.min(ax, bx) - m); x <= Math.max(ax, bx) + m; x++) {
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); var ox = x - ax - dx * t, oy = y - ay - dy * t, w = (aw + (bw - aw) * t) / 2; var far = ox * ox + oy * oy; if (far > w * w + 0.2) continue; if (Z) { far /= w * w; if (Z[y * S + x] <= far) continue; Z[y * S + x] = far; }
        var s = (-ox * 0.8 - oy * 0.6) / w; dot(x, y, C[s > 0.35 ? 2 : s < -0.25 ? 0 : w > 2.4 && (x * 5 + (y >> 2) * 3) % 7 === 0 ? 0 : 1]);
      }
    }
    function curve(L) { var o = [L[0]]; for (var i = 0; i + 1 < L.length; i++) { var a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], e = L[Math.min(L.length - 1, i + 2)]; for (var k = 1; k < 5; k++) { var t = k / 4; o.push([0, 1, 2].map(function (n) { return n > 1 ? b[n] + (c[n] - b[n]) * t : 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t * t * t); })); } } return o; }
    // the hand-placed limbs, bent a little differently in each copy
    var j1 = R() * 2 - 1, j2 = R() * 2 - 1, limbs = (o.limbs || []).map(function (L) { return L.map(function (q) { var up = Math.max(0, 50 - q[1]) / 50; return [q[0] + (j1 * 1.6 + Math.sin(q[1] * 0.4 + j2 * 3)) * up, q[1] + j2 * up, q[2]]; }); }).map(curve);
    all = all.map(function (b) { return [b[0] + (R() - 0.5) * 1.6 + j1 * 0.8, b[1] + (R() - 0.5) * 1.6, b[2] * (0.95 + R() * 0.1), b[3] * (0.95 + R() * 0.1), R() * 6.28, R() * 6.28]; });
    var wob = o.wob === undefined ? 0.12 : o.wob, room = 1 + wob * 1.2; all.forEach(function (b) { b[0] = Math.max(b[2] * room + 1.5, Math.min(62.5 - b[2] * room, b[0])); b[1] = Math.max(b[1], b[3] * room + 2.5); }); // keep the leaves inside the picture
    var nb = (o.back || []).length, top = 64, bot = 0; all.forEach(function (b) { top = Math.min(top, b[1] - b[3]); bot = Math.max(bot, b[1] + b[3]); });
    function near(x, y, k) { return all.some(function (b) { var u = (x - b[0]) / b[2], v = (y - b[1]) / b[3]; return u * u + v * v < k; }); }
    // twigs grow toward points scattered through the crown, forking on the way
    var N = [], P = [], i, j, q, tw = (o.twigs || 90) * (bare ? 1.5 : 0.8);
    limbs.forEach(function (L) { for (i = 0; i + 1 < L.length; i++) { var a = L[i], b = L[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (j = 1; j <= n; j++) { var x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; if (y < 54 && near(x, y, 1.5)) N.push({ x: x, y: y, p: -1, c: 0, w: a[2] + (b[2] - a[2]) * j / n, u: (b[0] - a[0]) / (n * 2), v: (b[1] - a[1]) / (n * 2) }); } } });
    if (!N.length) N.push({ x: 32, y: bot, p: -1, c: 0, w: 2, u: 0, v: -1 });
    var area = all.reduce(function (s, b) { return s + b[2] * b[3]; }, 0); var gap = 1.15 * Math.sqrt(area / tw); for (i = 0; i < tw * 7 && P.length < tw; i++) { var pick = R() * area; for (j = 0; j < all.length - 1 && (pick -= all[j][2] * all[j][3]) > 0; j++); q = all[j]; var a1 = R() * 6.28, r1 = Math.sqrt(0.1 + R() * 0.85); var qx = q[0] + Math.cos(a1) * r1 * q[2], qy = q[1] + Math.sin(a1) * r1 * q[3];
      if (!P.some(function (p) { return Math.abs(p.x - qx) + Math.abs(p.y - qy) < gap; }) && !N.some(function (m) { return Math.abs(m.x - qx) + Math.abs(m.y - qy) < 1.8 + m.w * 0.6; })) P.push({ x: qx, y: qy, d: 1e9 }); }
    // each point, nearest first, is joined to the closest wood by a twig that sets off along its parent and bends to the point
    var roots = N.length, crook = o.crook || 0.5; P.forEach(function (p) { for (var k = 0; k < N.length; k++) { var ex = N[k].x - p.x, ey = N[k].y - p.y, e = ex * ex + ey * ey; if (e < p.d) p.d = e; } }); P.sort(function (a, b) { return a.d - b.d; });
    P.forEach(function (p) {
      var k, m, best = 1e9, at = 0; for (k = 0; k < N.length; k++) { m = N[k]; var ex = p.x - m.x, ey = p.y - m.y, e = ex * ex + ey * ey; if (e * 0.7 > best * best) continue; e = Math.sqrt(e); var back = e ? (ex * m.u + ey * m.v) / e : 0; e = e * (1.25 - back * 0.4) + (m.w > 3 ? 2 : 0) + (m.k || 0) * 0.9; if (e < best) { best = e; at = k; } }
      m = N[at]; m.k = (m.k || 0) + 1; var L = Math.hypot(p.x - m.x, p.y - m.y); if (L < 1.5) return; var n = Math.ceil(L / 1.6), go = L * Math.max(0.1, 0.5 * ((p.x - m.x) * m.u + (p.y - m.y) * m.v) / L), cx = m.x + m.u * go + (p.x - m.x) * 0.25 + (R() - 0.5) * crook * L * 0.4, cy = m.y + m.v * go + (p.y - m.y) * 0.25 + (R() - 0.5) * crook * L * 0.4 - (o.rise || 0) * L * 0.2, x = m.x, y = m.y, from = at;
      for (k = 1; k <= n; k++) { var t = k / n, x2 = (1 - t) * (1 - t) * m.x + 2 * t * (1 - t) * cx + t * t * p.x, y2 = (1 - t) * (1 - t) * m.y + 2 * t * (1 - t) * cy + t * t * p.y, z = Math.hypot(x2 - x, y2 - y) || 1; N.push({ x: x2, y: y2, p: from, c: 0, w: 0, u: (x2 - x) / z, v: (y2 - y) / z }); x = x2; y = y2; from = N.length - 1; }
    });
    // short side twigs, wherever there's room, so branches fork again near their ends
    if (bare) for (i = roots, j = N.length; i < j; i++) { q = N[i]; var turn = (i % 2 ? 1 : -1) * (0.6 + R() * 0.4), su = q.u * Math.cos(turn) - q.v * Math.sin(turn), sv = q.u * Math.sin(turn) + q.v * Math.cos(turn), len = 2.6 + R() * 1.6, ax = q.x + su * len, ay = q.y + sv * len; if (ax < 3 || ax > 61 || ay < 3 || N.some(function (m) { var e = m.x - ax, f = m.y - ay; return e * e + f * f < 4.4; })) continue; N.push({ x: q.x + su * len / 2, y: q.y + sv * len / 2, p: i, c: 0, w: 0, u: su, v: sv }, { x: ax, y: ay, p: N.length, c: 0, w: 0, u: su, v: sv }); }
    for (i = N.length - 1; i >= roots; i--) { N[i].kids || tips.push([N[i].x, N[i].y]); N[i].c += 1; if (N[i].p >= 0) { N[N[i].p].c += N[i].c; N[N[i].p].kids = 1; } }
    T.sprays = tips.concat(N.slice(roots).filter(function (q, i) { return i % 3 === 0; }).map(function (q) { return [q.x, q.y]; })); // blossom sits along the twigs as well as on their ends
    function twig(C) { C = C || [mix(bark[0], bark[1], 0.15), bark[1], bark[2]]; for (var i = roots; i < N.length; i++) { var a = N[i], b = N[a.p], w = Math.min(o.fat || 1.5, 0.35 + Math.pow(a.c, 0.5) * 0.17); limb(b.x, b.y, w, a.x, a.y, w, C); } }
    function wood() { limbs.forEach(function (L) { var Z = new Float32Array(S * S).fill(9); for (var i = 0; i + 1 < L.length; i++) limb(L[i][0], L[i][1], L[i][2], L[i + 1][0], L[i + 1][1], L[i + 1][2], bark, Z); }); }
    // one leaf shape, stamped with its lower right side in shade
    function stamp(L, x, y, G, l, flip) { var D = L.dots, w = L.w; if (!D) { D = L.dots = []; w = L.w = L[0].length; L.forEach(function (q, b) { for (var a = 0; a < w; a++) if (q.charAt(a) === 'x') D.push([a, b]); }); }
      var big = L.length > 3 && l, h = L.length / 2; for (var i = 0; i < D.length; i++) { var a = flip ? w - 1 - D[i][0] : D[i][0], b = D[i][1]; dot(x + a - w / 2, y + b - h, G[big && b > 1 && a > w / 2 ? l - 1 : l]); } }
    // one leaf mass: shade behind, leaves in front, brightest at the upper left
    function mass(b, G, dark, alt) {
      var shape = o.leaf ? LEAF[o.leaf] : LEAF.oval, n = b[2] * b[3] * (o.thick || 1.1) * 3.14 / (shape.length * shape[0].length * 0.11), x, y, tone = (32 - b[0]) / 90 - (b[1] - (top + bot) / 2) / (bot - top) * 0.75 - (dark ? 0.55 : 0);
      function rim(a) { return 1 + wob * (Math.sin(a * 3 + b[4]) + 0.7 * Math.sin(a * 5 + b[5])); }
      function lit(u, v) { var l = tone - v * 0.75 - u * 0.4; return l > 0.85 ? 4 : l > 0.3 ? 3 : l > -0.25 ? 2 : l > -0.75 ? 1 : 0; }
      for (y = Math.floor((b[1] - b[3]) * 2); y <= (b[1] + b[3]) * 2; y++) for (x = Math.floor((b[0] - b[2]) * 2); x <= (b[0] + b[2]) * 2; x++) { var u = (x / 2 - b[0]) / b[2], v = (y / 2 - b[1]) / b[3], r = Math.sqrt(u * u + v * v); if (r < 0.9 * rim(Math.atan2(v, u)) && (!o.airy || Math.sin(x * 0.42 + b[4] + y * 0.12) + Math.sin(y * 0.55 + b[5]) + Math.sin((x - y) * 0.3 + b[4]) * 0.8 < o.airy)) dot(x, y, G[Math.max(0, lit(u, v) - 1)]); }
      for (var i = 0; i < n; i++) { var a = R() * 6.28, r2 = Math.sqrt(R()) * rim(a), u2 = Math.cos(a) * r2, v2 = Math.sin(a) * r2, l2 = lit(u2, v2) + (R() < 0.22 ? -1 : R() > 0.86 ? 1 : 0); stamp(shape, (b[0] + u2 * b[2]) * 2, (b[1] + v2 * b[3]) * 2, alt && R() < 0.3 ? alt : G, Math.max(0, Math.min(4, l2)), o.side ? u2 > 0 : R() < 0.5); }
    }
    T.leafy = function (cols, skip) { // cols: one color, or several shared out among the leaf masses
      cols = [].concat(cols); var G = cols.map(ramp); all.forEach(function (b, i) { if (i === nb) { wood(); twig(); } if (skip && i % skip === 0) return; var g1 = (i * 7 + (i * i >> 2)) % G.length; mass(b, G[g1], i < nb, G.length > 1 && G[(g1 + 1 + i % 2) % G.length]); }); if (nb === all.length) wood();
    };
    T.wood = function () { twig(); wood(); };
    T.ball = function (x, y, r, c) { x = Math.round(x * 2); y = Math.round(y * 2); var G = [mix(c, '#1a0a10', 0.55), c, mix(c, '#ffffff', 0.6)]; for (var b = -r; b <= r; b++) for (var a = -r; a <= r; a++) if (a * a + b * b <= r * r + 0.6) dot(x + a, y + b, a + b > r * 0.7 ? G[0] : r > 1 && a === -1 && b === -1 ? G[2] : G[1]); };
    T.art = function (x, y, rows, C) { x = Math.round(x * 2); y = Math.round(y * 2); rows.forEach(function (s, b) { for (var a = 0; a < s.length; a++) if (s.charAt(a) !== '.') dot(x + a - (s.length >> 1), y + b, C[s.charAt(a)]); }); };
    // well-spaced spots in the crown: at twig ends, or anywhere in the leaves
    T.spots = function (n, gap, how) {
      var L = bare ? (how ? T.sprays : tips).slice() : [], out = [], i; if (!bare) for (i = 0; i < n * 14; i++) { var b = all[nb + Math.floor(R() * (all.length - nb))], a = R() * 6.28, r = Math.sqrt(R()) * 0.85; L.push([b[0] + Math.cos(a) * r * b[2], b[1] + Math.sin(a) * r * b[3]]); }
      for (i = L.length - 1; i > 0; i--) { var k = Math.floor(R() * (i + 1)), t = L[i]; L[i] = L[k]; L[k] = t; }
      L.forEach(function (p) { if (out.length < n && p[0] > 3 && p[0] < 61 && p[1] > 3 && (bare || !how || p[1] < how) && (bare || has(p[0], p[1])) && !out.some(function (q) { return Math.hypot(q[0] - p[0], (q[1] - p[1]) * 1.2) < gap; })) out.push(p); }); return out.sort(function (a, b) { return a[1] - b[1]; });
    };
    T.dot = function (x, y, c) { dot(x * 2, y * 2, c); }; T.limb = limb; T.twig = twig; T.all = all; T.mass = mass; T.ramp = ramp; T.tips = tips; T.bare = bare;
    T.done = function () { for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) { var c = buf[y * S + x], n = 1; if (!c) continue; while (x + n < S && buf[y * S + x + n] === c) n++; d.P(x / 2, y / 2, c, n / 2, 0.5); x += n - 1; } };
    if (o.draw) o.draw(T, d); else if (bare) T.wood(); else T.leafy(fall ? o.fall || d.kind.fall : o.green || d.kind.leaf);
    if (o.add) o.add(T, d);
    T.done(); return T;
  }

  A.loblolly = function (d) { tree(d, { bark: RED, leaf: 'needle', green: '#5d8440', twigs: 60, fat: 1, wob: 0.2, thick: 0.9,
    limbs: [[[32, 62, 4.6], [32, 56, 3.4], [32.5, 30, 2.8], [31.5, 14, 1.8], [32, 6, 1]], [[32, 34, 1.3], [24, 32, 1.1], [17, 30, 0.8]], [[32, 30, 1.3], [41, 27.5, 1.1], [48, 26, 0.8]], [[32, 24, 1.2], [23, 21, 0.9], [18, 19, 0.7]], [[32, 19, 1.1], [41, 16, 0.8], [45, 15, 0.7]], [[32, 41, 1], [37, 40, 0.6]]],
    back: [[37, 21, 5, 2.6], [27, 26, 5, 2.6]],
    front: [[32, 6, 5, 3.4], [26, 11.5, 6, 2.8], [40, 10.5, 5.5, 2.8], [18.5, 18.5, 7, 3], [32, 16.5, 5, 2.6], [45, 16.5, 6.5, 3], [16, 29, 7, 3], [30, 23.5, 4.5, 2.4], [48.5, 25.5, 7.5, 3.2], [36, 31, 5, 2.4], [25, 35, 4.5, 2.2]],
    add: function (T) { T.spots(8, 8).forEach(function (p) { T.art(p[0], p[1], ['.ab.', 'abca', 'baab', '.aa.'], { a: '#5a3520', b: '#8f5c34', c: '#c08c55' }); }); } }); };

  A.desertwillow = function (d) { tree(d, { bark: BARK, leaf: 'thin', airy: 0.2, thick: 1, side: 1, green: '#7a9e52', twigs: 95, fat: 1, rise: 0.1,
    limbs: [[[30, 62, 2.2], [27, 50, 1.8], [21, 38, 1.4], [16, 27, 0.9]], [[32, 62, 2.4], [33, 48, 2], [31, 34, 1.5], [33, 20, 1], [36, 9, 0.7]], [[34, 62, 2], [40, 49, 1.6], [47, 38, 1.2], [52, 28, 0.8]], [[31, 34, 1.2], [25, 22, 0.8], [22, 13, 0.6]], [[33, 40, 1.2], [42, 27, 0.8], [46, 16, 0.6]]],
    back: [[30, 24, 9, 7], [40, 30, 8, 6]],
    front: [[36, 8.5, 7, 4.5], [23, 13, 7, 5], [47, 16, 7, 5], [33, 19, 7, 5], [14, 25, 7, 5.5], [25, 29, 7, 5.5], [43, 27, 7, 5], [53, 28, 6, 5.5], [14, 37, 6, 6], [35, 36, 6, 4.5], [50, 39, 6.5, 5.5]],
    add: function (T) {
      if (T.bare) return T.spots(17, 6).forEach(function (p, i) { for (var y = 0; y < 5.5 + i % 3; y += 0.5) { T.dot(p[0] + (i % 2 ? 1 : -1) * y * 0.12, p[1] + y, y > 4 ? '#a98650' : '#d9b877'); } });
      T.spots(17, 7).forEach(function (p, i) { T.art(p[0], p[1], i % 3 ? ['.aa..', 'abba.', 'abccb', '.dcyd', '..dd.'] : ['..aa...', '.abbaa.', 'abcbcca', 'bcydbcd', '.dd.dyd', '....dd.'], { a: '#e8a0d0', b: '#f6c8e6', c: '#fff0fa', d: '#b04a94', y: '#f2c84a' }); });
    } }); };

  // Widest of all: a short, massive trunk, limbs nearly level, and ends that sweep down close to the ground.
  A.liveoak = function (d) { tree(d, { bark: BARK, leaf: 'dot', green: '#4f7135', twigs: 80, fat: 1.4, thick: 0.9, wob: 0.09,
    limbs: [[[32, 62, 12], [32, 57, 8.5], [32, 50, 8]], [[31, 52, 6], [22, 43, 4.4], [12, 43, 3], [3, 47, 1.6]], [[33, 52, 6], [42, 43, 4.4], [52, 42, 3], [60, 48, 1.6]], [[31, 50, 5], [26, 38, 3.4], [18, 30, 2]], [[33, 50, 5], [38, 37, 3.4], [46, 29, 2]]],
    back: [[20, 38, 11, 6], [44, 38, 11, 6], [32, 36, 12, 7]],
    front: [[32, 19, 11, 5.5], [20, 22, 9, 5.5], [44, 22, 9, 5.5], [11, 28, 8, 5.5], [53, 28, 8, 5.5], [32, 27, 9, 5], [22, 31, 8, 4.5], [43, 31, 8, 4.5], [6.5, 36.5, 6, 6], [57.5, 36.5, 6, 6], [14, 37.5, 7, 4.5], [50, 37, 7, 4.5], [7.5, 44, 6, 6], [56.5, 44, 6, 6], [5, 51, 4, 5], [59.5, 50, 3.6, 5]] }); };

  A.escarpmentoak = function (d) { tree(d, { bark: GRAY, leaf: 'fine', green: '#69804f', twigs: 80, fat: 1.3, thick: 0.8, wob: 0.14,
    limbs: [[[27, 62, 6.5], [25, 54, 4.6], [18, 44, 3.4], [11, 34, 2]], [[33, 62, 6], [33, 52, 4.4], [34, 38, 3], [31, 24, 1.8]], [[37, 62, 5.6], [42, 52, 4], [50, 43, 3], [55, 34, 1.8]]],
    back: [[22, 40, 9, 6], [42, 40, 10, 6], [32, 32, 14, 9]],
    front: [[32, 9, 9, 5.5], [21, 14, 8, 5.5], [43, 13, 8, 5.5], [32, 19, 9, 5.5], [13, 23, 8, 6], [51, 23, 8, 6], [23, 27, 8, 5], [41, 27, 8, 5], [9.5, 34, 6.5, 6], [55, 34, 6.5, 6], [32, 33, 7, 4], [19, 36, 6, 4], [46, 37, 6, 4], [8, 44, 5, 5], [56, 44, 5, 5]] }); };

  A.buroak = function (d) { tree(d, { leaf: 'bigoak', green: '#4d7a3c', fall: ['#b8923f', '#a87a34', '#c4a24a'], twigs: 85, fat: 2, crook: 1.2, thick: 1, wob: 0.1,
    limbs: [[[32, 62, 12], [32, 57, 8.4], [32, 46, 7.6]], [[32, 48, 6], [24, 40, 4.6], [14, 38, 3.2], [7, 41, 0.9]], [[32, 47, 6], [41, 38, 4.4], [51, 38, 3], [58, 41, 0.9]], [[32, 47, 6], [29, 34, 4.6], [22, 24, 3], [17, 14, 0.9]], [[32, 46, 6], [36, 32, 4.2], [43, 22, 2.8], [46, 12, 0.8]], [[30, 34, 3.4], [32, 20, 2.4], [30, 9, 0.7]], [[24, 40, 2.6], [15, 30, 2], [9, 25, 0.7]], [[41, 38, 2.6], [50, 29, 2], [56, 24, 0.7]]],
    back: [[22, 34, 9, 6], [43, 33, 9, 6], [32, 24, 12, 8]],
    front: [[32, 7.5, 9, 5.5], [21, 13, 8.5, 6], [44, 12, 8.5, 6], [33, 18, 8, 5.5], [11, 24, 8, 6], [53, 23, 8, 6], [23, 26, 8, 5], [43, 26, 8, 5], [32, 32, 7, 4], [8.5, 36, 7, 5.5], [55.5, 36, 7, 5.5], [20, 37, 6.5, 4.5], [45, 37, 6.5, 4.5]],
    add: function (T, d) { if (d.state === 'fall') T.spots(9, 9).forEach(function (p) { T.art(p[0], p[1], ['.f.f.', 'fcccf', 'ccccc', 'fcacf', '.aab.', '..b..'], { c: '#7a5a34', f: '#d8c08a', a: '#a8763a', b: '#5e3c1e' }); }); } }); };

  A.postoak = function (d) { tree(d, { bark: GRAY, leaf: 'oak', green: '#5a7e3a', fall: ['#a8692f', '#96602c', '#b87c3a'], twigs: 80, fat: 1.7, crook: 1.6, wob: 0.16,
    limbs: [[[33, 62, 7.5], [32.5, 58, 5.6], [31, 48, 5.2], [33, 40, 4.6]], [[31.5, 46, 4], [24, 40, 3.2], [19, 41, 2.6], [11, 35, 0.9]], [[33, 41, 4], [41, 34, 3.2], [45, 36, 2.6], [54, 31, 0.8]], [[33, 41, 4], [28, 31, 3.2], [30, 23, 2.6], [25, 14, 1.8], [27, 8, 0.6]], [[40, 34.5, 2.6], [40, 24, 2.2], [45, 17, 1.6], [44, 11, 0.6]], [[28, 31, 2.6], [19, 26, 2], [14, 19, 0.7]]],
    front: [[29, 7, 9.0, 5.6], [44, 10, 8.4, 6.0], [14, 17, 9.0, 6.2], [33, 17, 6.6, 4.5], [53, 20, 7.2, 5.0], [21, 26, 7.2, 4.5], [44, 24.5, 7.2, 4.5], [9.5, 32.5, 7.8, 5.8], [55, 31, 7.8, 5.8], [32, 30, 6.0, 3.8], [21, 40.5, 6.0, 3.8], [44, 38, 6.0, 3.8]] }); };

  A.cedarelm = function (d) { tree(d, { bark: GRAY, leaf: 'fine', green: '#5c863c', fall: ['#dcb43a', '#cf9f30', '#e4c24e'], twigs: 125, fat: 1.2, thick: 0.5, airy: 0.9, wob: 0.18,
    limbs: [[[32, 62, 6], [32, 57, 4.4], [32, 44, 4]], [[32, 46, 3.4], [27, 34, 2.6], [22, 22, 1.8], [20, 12, 1]], [[32, 45, 3.4], [36, 33, 2.8], [40, 21, 1.8], [42, 10, 1]], [[29, 38, 2], [30, 24, 1.6], [31, 8, 0.9]], [[31, 42, 1.8], [22, 36, 1.4], [15, 38, 0.8]], [[34, 40, 1.8], [43, 34, 1.4], [49, 37, 0.8]]],
    back: [[27, 22, 9, 9], [38, 24, 9, 9], [32, 36, 10, 6]],
    front: [[32, 6.5, 7, 4.5], [22, 12, 7, 5.5], [42, 12, 7, 5.5], [32, 16, 7, 5], [17, 22, 6.5, 5.5], [47, 22, 6.5, 5.5], [28, 26, 7, 5], [39, 28, 7, 5], [15, 33, 5.5, 5.5], [49, 33, 5.5, 5.5], [23, 36, 6, 4.5], [41, 38, 6, 4.5], [13.5, 43, 3.6, 6], [50.5, 43, 3.6, 6], [21, 45, 3, 5], [43, 46, 3, 5]] }); };

  A.pecan = function (d) { tree(d, { bark: GRAY, leaf: 'feather', side: 1, green: '#6d9443', fall: ['#cfae45', '#bd9a3a', '#c9b452'], twigs: 90, fat: 1.5, wob: 0.18, thick: 1,
    limbs: [[[32, 62, 8], [32, 57, 5.6], [32, 44, 5], [32, 36, 4.2]], [[32, 44, 3.6], [24, 33, 2.8], [16, 25, 1.9], [9, 22, 0.8]], [[32, 43, 3.6], [40, 31, 2.8], [48, 23, 1.9], [55, 21, 0.8]], [[32, 38, 3.8], [28, 24, 2.6], [23, 11, 0.8]], [[32, 37, 3.6], [36, 22, 2.4], [40, 9, 0.7]], [[25, 34, 1.6], [16, 34, 1.2], [9, 37, 0.7]], [[39, 33, 1.6], [48, 33, 1.2], [55, 36, 0.7]]],
    back: [[32, 20, 9, 6]],
    front: [[31, 7, 8, 5], [20, 10.5, 7.5, 5.4], [43, 10, 7.5, 5.4], [30, 16, 6, 4], [11.5, 19, 7, 5.6], [52.5, 18.5, 7, 5.6], [21, 21.5, 6, 4], [42, 21, 6, 4], [7.5, 28.5, 6, 5.4], [56.5, 28, 6, 5.4], [32, 27, 5, 3], [17, 30, 5, 3.4], [47.5, 29.5, 5, 3.4], [8, 38, 4.6, 5.4], [56, 37.5, 4.6, 5.4], [17, 38, 4, 3.6], [48, 38, 4, 3.6]],
    add: function (T, d) { if (d.state === 'fall') T.spots(9, 10).forEach(function (p) { T.art(p[0], p[1], ['..ab.', '.abca', 'babab', 'bca..', '.b...'], { a: '#5a5a22', b: '#8a8a36', c: '#c6c270' }); }); } }); };

  A.evesnecklace = function (d) { tree(d, { bark: PALE, leaf: 'feather', side: 1, airy: 0.5, thick: 0.62, green: '#6f9f4e', fall: ['#d6c04e', '#b8b04a', '#dcc85c'], twigs: 80, fat: 1, rise: 0.15,
    limbs: [[[30, 62, 1.9], [26, 48, 1.6], [21, 34, 1.2], [17, 22, 0.8]], [[32, 62, 2.2], [32, 46, 1.8], [30, 30, 1.3], [32, 14, 0.8]], [[34, 62, 1.9], [38, 48, 1.6], [42, 34, 1.2], [47, 21, 0.8]], [[32, 44, 1.2], [37, 26, 0.9], [40, 11, 0.6]], [[26, 48, 1], [25, 30, 0.8], [24, 12, 0.6]]],
    back: [[27, 24, 8, 7], [38, 25, 8, 7]],
    front: [[32, 8, 7, 4.5], [22, 12, 6.5, 5], [42, 12, 6.5, 5], [32, 18, 6, 4.5], [16.5, 21, 5.5, 5.5], [48, 21, 5.5, 5.5], [24, 27, 6, 4.5], [40, 28, 6, 4.5], [15.5, 33, 4.5, 5], [49, 33, 4.5, 5], [32, 34, 5, 4], [22, 38, 4, 4], [43, 39, 4, 4]],
    add: function (T, d) {
      if (d.extra === 'bloom') T.spots(15, 7.5).forEach(function (p, i) { T.art(p[0], p[1] - 1.5, ['...g...', '..gww..', '.wwaaw.', 'waawbaw', '.abwaab', '.waabw.', '..bwa..', '..wab..', '...a...'].slice(0, 8 + i % 2), { g: '#5a7a3a', w: '#fdeef0', a: '#efb4c4', b: '#c06a86' }); });
      if (d.extra === 'fruit') T.spots(T.bare ? 14 : 12, 8).forEach(function (p, i) { for (var k = 0; k < 3 + i % 2; k++) { var x = p[0] + (i % 2 ? 0.5 : 0) * (k % 2), y = p[1] + k * 2; T.dot(x + 0.5, y - 0.5, '#3a3438'); T.art(x, y, ['kk.', 'khk', 'kkk'], { k: '#17141b', h: '#7a7486' }); } });
    } }); };

  A.chinquapin = function (d) { tree(d, { bark: PALE, leaf: 'tooth', side: 1, green: '#729a45', fall: ['#d0953a', '#c27c30', '#dcaa48'], twigs: 85, fat: 1.6, wob: 0.1,
    limbs: [[[32, 62, 10], [32, 57, 7.2], [31.5, 47, 6.4]], [[31.5, 49, 5], [25, 39, 4], [18, 29, 2.8], [12, 20, 0.8]], [[32, 49, 5], [39, 39, 4], [45, 28, 2.8], [51, 18, 0.8]], [[25, 39, 3], [28, 26, 2.2], [27, 12, 0.7]], [[39, 39, 3], [37, 24, 2.2], [39, 11, 0.7]], [[25, 39, 2.4], [15, 37, 1.8], [8, 37, 1]], [[39, 39, 2.4], [50, 36, 1.8], [57, 36, 1]]],
    back: [[21, 27, 9, 7], [43, 27, 9, 7], [32, 19, 12, 8]],
    front: [[32, 7, 9, 5], [21, 11, 8, 5], [44, 11, 8, 5], [32, 15.5, 8, 4.6], [12, 19, 7.5, 5.5], [53, 19, 7.5, 5.5], [22.5, 22, 7.5, 4.6], [42.5, 22, 7.5, 4.6], [7.5, 29, 6, 5.5], [57, 29, 6, 5.5], [32, 27, 5.5, 3.4], [17, 31, 6, 4], [48, 31, 6, 4], [9, 38, 5.5, 4], [55.5, 38, 5.5, 4]],
    add: function (T, d) { if (d.state === 'fall') T.spots(13, 7.5).forEach(function (p) { T.art(p[0], p[1], ['cc..', 'cccc', 'naac', 'na.n', '...n'], { c: '#8a6a3e', a: '#5a3014', n: '#3c1e0c' }); }); } }); };

  A.soapberry = function (d) { tree(d, { bark: GRAY, leaf: 'long', side: 1, thick: 0.9, green: '#7aa04e', fall: ['#e0b93a', '#d2a430', '#e8c850'], twigs: 85, fat: 1.2, wob: 0.16,
    limbs: [[[31, 62, 4], [30, 52, 3.2], [25, 41, 2.4], [18, 30, 1.4], [15, 21, 0.8]], [[34, 62, 3.4], [35, 50, 2.8], [41, 38, 2], [48, 27, 1.2], [50, 18, 0.7]], [[30, 52, 2.4], [32, 36, 2], [30, 20, 1.2], [32, 8, 0.7]], [[35, 48, 1.8], [38, 30, 1.4], [41, 14, 0.8]]],
    back: [[32, 26, 11, 9]],
    front: [[32, 8, 7.5, 4.8], [22, 12, 6.5, 5], [43, 12, 6.5, 5], [32, 17, 6.5, 4], [15, 21, 6.5, 5], [50, 21, 6.5, 5], [24, 26, 6.5, 4], [41, 26, 6.5, 4], [13.5, 32, 5.5, 5], [51.5, 32, 5.5, 5], [32, 34, 6, 4], [21, 38, 5.5, 4.5], [43.5, 38.5, 5.5, 4.5]],
    add: function (T, d) {
      if (d.extra === 'bloom') T.spots(16, 6.5, 32).forEach(function (p) { T.art(p[0], p[1] - 2, ['...a...', '..aba..', '..cab..', '.abaca.', '.cabab.', 'abacbca', '.c.c.c.'], { a: '#fbf6d8', b: '#ebe4b0', c: '#c2c582' }); });
      if (d.extra === 'fruit') T.spots(T.bare ? 15 : 13, 7).forEach(function (p) { T.ball(p[0], p[1], 1, '#e09a30'); T.ball(p[0] + 1.5, p[1] + 0.5, 1, '#c87c1e'); T.ball(p[0] + 0.3, p[1] + 1.6, 1, '#eeb04a'); T.ball(p[0] + 2, p[1] + 2.2, 1, '#d88c28'); });
    } }); };

  A.waferash = function (d) { tree(d, { bark: BARK, leaf: 'three', thick: 0.75, airy: 0.5, green: '#689a44', fall: ['#d8c34a', '#c8b440', '#e0ce5e'], twigs: 60, fat: 1, wob: 0.2,
    limbs: [[[30, 62, 2.2], [25, 50, 1.8], [18, 38, 1.2], [13, 28, 0.8]], [[32, 62, 2.4], [32, 46, 1.9], [30, 30, 1.3], [28, 15, 0.8]], [[34, 62, 2.2], [40, 49, 1.7], [47, 38, 1.2], [51, 27, 0.8]], [[32, 44, 1.4], [39, 30, 1], [42, 16, 0.6]]],
    back: [[30, 28, 11, 8]],
    front: [[27, 11.5, 7, 4.8], [41, 13, 7, 5], [16, 20, 6.5, 5.5], [33, 21, 6.5, 4.6], [51, 23, 6, 5.5], [23.5, 30, 6.5, 4.6], [42, 31, 6.5, 4.8], [12.5, 32, 5.5, 5.5], [53, 34, 5.5, 5.5], [31, 37, 6.5, 5], [19, 39.5, 5.5, 5], [44, 39.5, 6, 5]],
    add: function (T, d) {
      if (d.extra === 'bloom') T.spots(12, 8).forEach(function (p) { T.art(p[0], p[1], ['.a.b.', 'abacb', '.babc', '..c..'], { a: '#eef0c4', b: '#d2dc98', c: '#9fb862' }); });
      if (d.extra === 'fruit') { var W = d.state === 'fall' ? { e: '#a88a54', a: '#e2cf9a', s: '#8a6a3c' } : { e: '#93ab62', a: '#dcebb4', s: '#7a9a4c' }; T.spots(11, 9).forEach(function (p) { [[0, 0], [2.6, 1], [0.6, 2.8], [3, 3.8]].forEach(function (q) { T.art(p[0] + q[0] - 1, p[1] + q[1] - 1, ['.aaa.', 'aaaae', 'aasae', 'aaaae', '.eee.'], W); }); }); }
    } }); };

  A.leadtree = function (d) { tree(d, { bark: GRAY, leaf: 'feather', side: 1, airy: 0.6, thick: 0.6, green: '#83ac58', twigs: 75, fat: 1, crook: 0.8,
    limbs: [[[30, 62, 2], [25, 49, 1.7], [22, 37, 1.3], [14, 26, 0.8]], [[32, 62, 2.2], [34, 47, 1.8], [31, 32, 1.3], [33, 14, 0.8]], [[34, 62, 1.9], [42, 47, 1.6], [45, 34, 1.2], [51, 24, 0.7]], [[22, 38, 1], [24, 24, 0.8], [21, 13, 0.6]], [[33, 42, 1.1], [41, 27, 0.8], [43, 14, 0.6]]],
    front: [[32, 10, 7, 4.6], [20, 14, 6.5, 5], [45, 14, 6.5, 5], [31, 20, 6, 3.8], [13, 25, 6, 5], [51.5, 25, 6, 5], [23, 29, 6, 4], [41, 29, 6, 4], [14, 38, 5, 5], [32, 37, 5.5, 4], [51, 38, 5, 5], [23, 43, 4.5, 4], [42, 44, 4.5, 4]],
    add: function (T, d) {
      function pod(p, i, a, b) { for (var y = 0; y < 7; y += 0.5) { var x = p[0] + Math.sin(y * 0.35) * (i % 2 ? 1 : -1); T.dot(x, p[1] + y, a); if (y > 0.5 && y < 6) T.dot(x + 0.5, p[1] + y, b); } }
      if (d.extra === 'fruit') return T.spots(11, 7.5).forEach(function (p, i) { pod(p, i, '#b08a56', '#7a5836'); });
      if (d.fall || d.state === "fall") T.spots(4, 14).forEach(function (p, i) { pod(p, i, "#c2c878", "#8c9a48"); });
      if (d.extra === 'bloom') T.spots(14, 7.2).forEach(function (p) { T.art(p[0], p[1] - 1.5, ['..a.a..', '.abbba.', 'abccbba', '.bcbbd.', 'abbbbda', '.addda.', '..a.a..'], { a: '#f6cf4a', b: '#f7bd16', c: '#ffe98a', d: '#d8920a' }); });
    } }); };

  A.bigtoothmaple = function (d) { tree(d, { bark: GRAY, leaf: 'maple', green: '#5f9345', fall: ['#e2662a', '#f0a030', '#cc3422', '#ea7c24', '#d8482a'], twigs: 85, fat: 1.2, wob: 0.14, rise: 0.25,
    limbs: [[[31, 62, 4], [29, 54, 3], [23, 42, 2.2], [17, 32, 1.3], [14, 25, 0.8]], [[33, 62, 4], [34, 50, 3], [33, 34, 2.2], [35, 18, 1.3], [34, 7, 0.7]], [[35, 60, 2.6], [41, 48, 2], [47, 38, 1.4], [50, 29, 0.8]], [[28, 51, 2], [27, 34, 1.5], [26, 18, 0.8]]],
    back: [[32, 32, 13, 10]],
    front: [[34, 6, 4.5, 4.5], [31, 13, 6, 4.6], [40, 15, 6, 4.6], [23, 19, 6.5, 5], [33, 23, 6.5, 4.6], [45, 24, 6.5, 5], [15.5, 28, 6, 5], [26, 32, 6.5, 4.6], [38, 33, 6.5, 4.6], [50, 34, 6, 5.5], [13, 38, 5.5, 5], [23, 42, 6, 4.4], [43, 42.5, 6, 4.4], [53, 44, 4, 4], [32, 41, 5.5, 4]] }); };

  A.dogwood = function (d) { tree(d, { bark: ['#4a4038', '#6c6056', '#90847a'], leaf: 'oval', twigs: 95, fat: 1, wob: 0.1, thick: 1, crook: 0.3,
    limbs: [[[32, 62, 4], [31.5, 57, 3], [32, 46, 2.6], [31, 30, 1.8], [32, 10, 0.8]], [[32, 50, 2], [22, 43, 1.4], [9, 41, 0.6]], [[32, 48, 2], [43, 40, 1.4], [56, 38, 0.6]], [[31, 38, 1.7], [22, 33, 1.2], [9, 31, 0.6]], [[31, 33, 1.7], [42, 28, 1.2], [55, 27, 0.6]], [[31, 26, 1.3], [24, 22, 0.9], [14, 20, 0.5]], [[32, 21, 1.2], [41, 17, 0.9], [49, 16, 0.5]]],
    back: [[31, 30, 8, 5]],
    front: [[31, 8, 9.5, 3.6], [21, 13, 6, 2.8], [46, 14.5, 9.5, 3.4], [32, 17, 7, 2.8], [16, 19.5, 10, 3.5], [51, 25, 9.5, 3.6], [37, 24.5, 7.5, 3], [11, 30, 9, 3.6], [24.5, 29, 7.5, 3], [54, 36.5, 8.5, 3.8], [41, 35, 7, 3], [11, 40.5, 9.5, 3.8], [25, 39.5, 7, 3], [45, 42.5, 6, 2.6]],
    draw: function (T, d) {
      if (T.bare) T.wood(); else T.leafy(d.state === 'fall' ? ['#a02f38', '#8a2438', '#b8443c'] : '#5f9648');
      if (d.extra === 'bloom') { (T.bare ? T.spots(64, 4.3, 1) : T.all.reduce(function (L, b, i) { var n = i ? Math.round(b[2] / 2.9) : 0; for (var k = 0; k < n; k++) L.push([b[0] + (k - (n - 1) / 2) * 5.4 + (d.R() - 0.5), b[1] - b[3] * 0.7 + (k + i) % 2 * 2.4]); return L; }, [])).forEach(function (p) { T.art(p[0], p[1] - 2, ['...ww....', '..wwww...', 'ww.ww.ww.', 'wwwyywwws', 'wwwygwwws', 'ss.ww.ss.', '..wwws...', '...ss....'], { w: '#fffdf4', s: '#cfcabf', y: '#e8d460', g: '#93a63c' }); }); }
      if (d.extra === 'fruit') T.spots(13, 7.5).forEach(function (p) { T.ball(p[0], p[1], 1, '#f04030'); T.ball(p[0] + 1.6, p[1] + 0.4, 1, '#e03028'); T.ball(p[0] + 0.7, p[1] + 1.6, 1, '#ff5a44'); });
    } }); };

  A.sweetgum = function (d) { tree(d, { bark: GRAY, leaf: 'star', green: '#5c9140', fall: ['#c23a30', '#e08a2c', '#8a2f4c', '#d8562a', '#e6b03a'], twigs: 85, fat: 1.1, rise: 0.4, wob: 0.14,
    limbs: [[[32, 62, 6.6], [32, 57, 4.4], [32, 40, 3.6], [32, 22, 2.2], [32, 4, 0.8]], [[32, 46, 1.8], [23, 40, 1.4], [14, 34, 0.8]], [[32, 44, 1.8], [42, 37, 1.4], [50, 32, 0.8]], [[32, 36, 1.6], [24, 28, 1.2], [18, 21, 0.7]], [[32, 34, 1.6], [40, 26, 1.2], [46, 19, 0.7]], [[32, 24, 1.3], [27, 16, 0.9], [24, 11, 0.6]], [[32, 22, 1.3], [37, 14, 0.9], [40, 9, 0.6]]],
    back: [[32, 34, 12, 8], [32, 20, 9, 7]],
    front: [[32, 6, 5, 4.6], [26, 12, 5.5, 4.6], [38, 13.5, 6, 4.8], [31, 18, 6, 4.4], [20.5, 20, 6, 5.2], [44.5, 22.5, 6, 5], [27, 26, 6.5, 4.8], [37, 27.5, 6.5, 4.8], [15.5, 29.5, 5.5, 5.6], [50, 32.5, 5, 5.6], [22, 34.5, 6.5, 4.8], [42, 36, 6.5, 4.8], [32, 36, 6.5, 4.6], [16, 40, 5, 4.6], [27, 43, 6.5, 4.6], [38, 44, 6.5, 4.4], [48.5, 42, 5, 4.4]],
    add: function (T, d) { if (T.bare) T.spots(15, 6.5).forEach(function (p) { T.dot(p[0], p[1], '#6b4a2e'); T.dot(p[0], p[1] + 0.5, '#6b4a2e'); T.art(p[0], p[1] + 1, ['.k.k.', 'kbbak', '.bab.', 'kabbk', '.k.k.'], { k: '#33200f', b: '#5c3c20', a: '#99703f' }); }); else if (d.state === 'fall') T.spots(7, 10).forEach(function (p) { T.art(p[0], p[1], ['.k.k.', 'kbbak', '.bab.', 'kabbk', '.k.k.'], { k: '#33200f', b: '#5c3c20', a: '#99703f' }); }); } }); };

  A.magnolia = function (d) { tree(d, { bark: GRAY, leaf: 'gloss', green: '#3d6a3c', twigs: 40, wob: 0.1, thick: 1,
    limbs: [[[32, 62, 6], [32, 57, 4.4], [32, 46, 4], [32, 20, 2]]],
    back: [[32, 40, 18, 12], [32, 22, 13, 12]],
    front: [[31, 7.5, 8, 5.4], [22, 12.5, 7.5, 5.8], [42, 12, 7.5, 5.8], [32, 17, 7.5, 5], [14.5, 21, 7, 6], [50, 20.5, 7, 6], [25, 25, 7.5, 5], [40, 26, 7.5, 5], [10, 31.5, 6.5, 6.4], [55, 32, 6.5, 6.4], [19, 34, 7.5, 5.4], [33, 34, 7.5, 5], [46, 36, 7.5, 5.4], [9.5, 43.5, 7, 6], [55, 44, 6.5, 6], [25, 43, 7.5, 5], [38, 44, 7.5, 5], [17, 50, 7.5, 5], [48, 51, 7.5, 5], [32, 51.5, 8, 4.6]],
    add: function (T, d) {
      T.spots(46, 3).forEach(function (p, i) { T.art(p[0], p[1], i % 3 ? ['.gg.', 'g...'] : ['.rrr.', 'rrrr.'], { g: '#a9c890', r: '#96643a' }); });
      if (d.extra === 'bloom') T.spots(9, 11.5).forEach(function (p) { T.art(p[0], p[1] - 3, ['....www....', '.wwwwwwww..', 'wwwswwwwwww', 'wwwwsyywwsw', '.wwwyygwsww', 'wwswyyywwws', 'wwwswwwswws', '.sswwwwwss.', '...sssss...'], { w: '#fffaea', s: '#d9cfae', y: '#e0b840', g: '#8fa04a' }); });
    } }); };

  A.mexicanolive = function (d) { tree(d, { bark: GRAY, leaf: 'broad', green: '#6b9156', twigs: 50, wob: 0.12, thick: 0.95,
    limbs: [[[31, 62, 3.6], [29, 52, 2.8], [23, 42, 2.2], [17, 32, 1.2]], [[34, 62, 3.4], [36, 51, 2.6], [42, 41, 2], [47, 31, 1.2]], [[30, 53, 2], [32, 38, 1.8], [32, 18, 1]]],
    back: [[32, 28, 16, 12]],
    front: [[32, 10, 8, 5], [21, 14.5, 7.5, 5.4], [43, 14.5, 7.5, 5.4], [32, 20, 7.5, 5], [13.5, 24, 6.5, 5.6], [51, 24, 6.5, 5.6], [24, 28, 7, 5], [41, 28, 7, 5], [13, 35, 6, 5.6], [51.5, 35, 6, 5.6], [32, 36, 7, 5], [21, 42, 6.5, 5], [44, 42, 6.5, 5]],
    add: function (T, d) { if (d.extra === 'bloom') T.spots(13, 8.5).forEach(function (p) { T.art(p[0], p[1] - 2, ['..ww.ww..', '.wwwwwww.', '.wwwywwws', 'wwwyoywws', 'wwwwywwws', '.wwwwwws.', '.sww.wws.'], { w: '#ffffff', s: '#c6cfc4', y: '#f4cc3c', o: '#d89a1e' }); }); } }); };

  // Fruit trees and their kin: a short trunk opening into a vase, blossom on the bare wood, then round fruit.
  var FRUITBARK = ['#48332c', '#6e5044', '#947264'];
  function vase(d, o) { var dy = o.down || 0, W = o.wide || 1, H = o.high || 1; function sh(L, limb) { return L.map(function (q) { return limb ? [32 + (q[0] - 32) * W, q[1] > 50 ? q[1] : q[1] + dy, q[2]] : [32 + (q[0] - 32) * W, q[1] + dy, q[2] * H, q[3] * H]; }); }
    tree(d, { bark: o.bark || FRUITBARK, leaf: o.leaf, side: 1, green: o.green, twigs: 85, fat: 1.2, rise: 0.4, wob: 0.14, thick: 0.85, naked: d.extra === 'bloom' && !o.leafy,
      limbs: [[[32, 62, 5], [32, 57, 3.8], [32, 51, 3.6]], [[31.5, 52, 2.8], [23, 42, 2.2], [15, 30, 1.4], [11, 21, 0.8]], [[32.5, 52, 2.8], [42, 42, 2.2], [50, 30, 1.4], [54, 21, 0.8]], [[32, 51, 2.6], [28, 36, 1.8], [23, 21, 1.1], [21, 11, 0.7]], [[32, 51, 2.6], [37, 36, 1.8], [42, 20, 1.1], [44, 10, 0.7]]].map(function (L) { return sh(L, 1); }),
      front: sh([[21, 11, 7.2, 5.4], [33, 10, 6.6, 5], [45, 11, 7.2, 5.4], [11.5, 20, 6.6, 5.9], [27, 19.5, 6.6, 4.7], [40, 19.5, 6.6, 4.7], [54, 20.5, 6.6, 5.9], [18, 28.5, 6.6, 4.7], [33, 27, 6, 4.2], [48, 29, 6.6, 4.7], [10, 33, 5, 5.4], [56, 33.5, 5, 5.4], [25, 36, 5.5, 4.2], [41, 36, 5.5, 4.2]]),
      draw: function (T) {
        if (T.bare) T.wood(); else T.leafy(d.state === 'fall' ? o.fall : o.green);
        if (d.extra === 'bloom') (T.bare ? T.sprays : T.spots(46, 4)).forEach(function (p, i) { if (d.state === 'green' && T.bare && i % 2) T.art(p[0] + 1.5, p[1] - 1, ['g.', 'gl', '.g'], { g: '#6a9a40', l: '#9cc468' }); T.art(p[0], p[1] - 1, i % 3 ? ['.sww..', 'swwyws', 'swwwws', '.ssss.'] : ['..ws..', '.wywws', 'swwwys', '.swws.', '..ss..'], o.bloom); });
        else if (o.fruit && d.state === (o.when || d.state) && !T.bare) T.spots(o.n || 13, 8.4).forEach(function (p) { T.art(p[0], p[1], ['..r..', '.oor.', 'ohrrd', 'oorrd', '.rrd.', '..d..'], o.fruit); });
      } }); }
  A.plum = function (d) { vase(d, { leaf: 'tooth', green: '#6c9a48', fall: ['#c78a3c', '#b86c34', '#d2a048'], when: 'green', bloom: { w: '#fffaf8', s: '#d9bcc2', y: '#e8b84c' }, fruit: { r: '#d8482e', o: '#f29a3e', h: '#ffd9a0', d: '#7e2230' } }); };
  A.peach = function (d) { vase(d, { leaf: 'long', green: '#6f9c48', fall: ['#d3a640', '#cf7432', '#dcae48'], down: 3, wide: 1.06, bloom: { w: '#f7a9c4', s: '#d06a92', y: '#a8305c' }, fruit: d.extra === 'fruit' && { r: '#ee8a48', o: '#f9b866', h: '#ffe2ac', d: '#c23c34' } }); };
  A.apple = function (d) { vase(d, { leaf: 'oval', leafy: 1, green: '#5f8f42', fall: ['#b8a442', '#a88e3c', '#c4ac50'], wide: 0.96, high: 1.14, down: 1.5, n: 12, bark: GRAY, bloom: { w: '#fff4f6', s: '#eaa9bc', y: '#f2d36a' }, fruit: d.extra === 'fruit' && { r: '#cf2f2a', o: '#e2553e', h: '#ffd0b8', d: '#7a1520' } }); };
  A.mexplum = function (d) { vase(d, { leaf: 'broad', green: '#6b9549', fall: ['#d08a3c', '#c07434', '#dc9f4c'], wide: 1.1, high: 1.08, n: 9, when: 'green', bark: GRAY, bloom: { w: '#ffffff', s: '#c9c0c6', y: '#ecd08a' }, fruit: { r: '#8e4a6e', o: '#b0708e', h: '#dcb4c4', d: '#4e2240' } }); };

  // Big hand-shaped leaves, painted one at a time from the back forward.
  A.fig = function (d) { var U = [['....xx.....', '.x..xxx.xx.', '.xx.xxx.xx.', '..xxxxxxx..', 'xx.xxxxx..x', '.xxxxxxxxxx', '..xxxxxxxx.', '...xxxxx...', '.....x.....'], ['...x...x...', '.x.xx.xxx..', '.xxxx.xx.xx', '..xxxxxxxx.', 'xxxxxxxxx..', '.xxxxxxxxxx', '....xxxx...', '.....x.....']];
    tree(d, { bark: PALE, leaf: 'broad', twigs: 26, fat: 1.7, wob: 0.08, rise: 0.8,
      limbs: [[[28, 62, 3], [22, 52, 2.6], [13, 40, 2.1], [9, 29, 1.6]], [[30, 62, 3.2], [28, 48, 2.7], [21, 34, 2.2], [20, 20, 1.6]], [[32, 62, 3.4], [33, 46, 2.8], [32, 30, 2.2], [33, 14, 1.6]], [[34, 62, 3.2], [38, 48, 2.6], [44, 34, 2.1], [45, 19, 1.6]], [[36, 62, 3], [44, 52, 2.5], [51, 41, 2.1], [56, 30, 1.6]]],
      front: [[32, 14, 9, 6], [20, 19, 9, 7], [45, 19, 9, 7], [32, 27, 11, 8], [11, 30, 7, 8], [54, 31, 7, 8], [22, 37, 10, 8], [43, 38, 10, 8], [12, 44, 6, 6], [53, 45, 6, 6], [32, 46, 9, 6]],
      draw: function (T, d) {
        T.wood(); if (T.bare) return; var G = T.ramp(d.state === 'fall' ? '#cdb445' : '#5d8d45'), L = [], i;
        T.all.forEach(function (b) { for (var y = b[1] - b[3]; y <= b[1] + b[3]; y += 0.5) for (var x = b[0] - b[2]; x <= b[0] + b[2]; x += 0.5) { var u = (x - b[0]) / b[2], v = (y - b[1]) / b[3]; if (u * u + v * v < 0.62 && y < 49) T.dot(x, y, G[0]); } });
        T.spots(90, 4).forEach(function (p) { L.push(p); }); T.tips.forEach(function (p) { L.push(p); }); L.sort(function (a, b) { return a[1] - b[1]; });
        L.forEach(function (p, i) { var s = U[i % 2], w = s[0].length, l = (30 - p[1]) / 22 + (32 - p[0]) / 60 + d.R() * 0.5, k = l > 0.75 ? 3 : l > -0.1 ? 2 : 1, x = Math.round(p[0] * 2), y = Math.round(p[1] * 2);
          s.forEach(function (r, b) { for (var a = 0; a < w; a++) if (r.charAt(a) === 'x') { T.dot((x + a - 3) / 2, (y + b - 2) / 2, G[0]); } }); s.forEach(function (r, b) { for (var a = 0; a < w; a++) if (r.charAt(a) === 'x') T.dot((x + a - 4) / 2, (y + b - 3) / 2, a === 5 && b > 1 || b === 3 && a % 3 === 0 ? G[Math.min(4, k + 1)] : G[a > 6 && b > 3 ? k - 1 : k]); }); });
        if (d.extra === 'fruit') T.spots(11, 8.5).forEach(function (p, i) { var c = i % 3 ? { a: '#6d3f58', h: '#b07a96', k: '#3c1c30' } : { a: '#a8b858', h: '#dbe394', k: '#5c6c28' }; T.art(p[0], p[1], ['..k..', '.aak.', '.haak', 'ahaak', 'aaaak', '.akk.'], c); });
      } }); };

  // A tall straight trunk under a high, open crown.
  A.shumard = function (d) { tree(d, { bark: GRAY, leaf: 'star', green: '#558540', fall: ['#a8301f', '#8e2620', '#bc4028'], twigs: 85, fat: 1.4, rise: 0.3, wob: 0.12,
    limbs: [[[32, 62, 7.4], [32, 57, 5], [32, 38, 4.4], [32, 24, 3], [32, 6, 1]], [[32, 40, 2.8], [23, 32, 2.2], [14, 27, 1.4], [9, 21, 0.8]], [[32, 38, 2.8], [42, 30, 2.2], [50, 25, 1.4], [55, 19, 0.8]], [[32, 29, 2.2], [25, 19, 1.6], [20, 10, 0.8]], [[32, 27, 2.2], [40, 17, 1.6], [44, 9, 0.8]]],
    front: [[32, 6.5, 7.7, 5.5], [21, 10, 7.2, 5.5], [43, 9.5, 7.2, 5.5], [32, 14.5, 6.1, 4.3], [12, 18.5, 7.2, 6.0], [24, 20, 6.6, 4.6], [41, 19.5, 6.6, 4.6], [53, 18.5, 7.2, 6.0], [33, 25, 5.5, 3.6], [10, 29, 6.6, 5.3], [21, 30.5, 6.6, 4.6], [43.5, 30, 6.6, 4.6], [55, 28.5, 6.1, 5.3], [15, 38, 5.5, 4.1], [49.5, 37, 5.5, 4.1]] }); };
  // Smaller, forked low and lopsided, in brighter reds.
  A.texasredoak = function (d) { tree(d, { bark: BARK, leaf: 'oak', green: '#67923f', fall: ['#d8452a', '#c4322a', '#e8702c', '#cf3a26'], twigs: 85, fat: 1.3, crook: 0.9, wob: 0.14,
    limbs: [[[30, 62, 5], [28, 54, 3.8], [21, 43, 2.8], [14, 32, 1.8], [11, 24, 1]], [[34, 62, 4.6], [36, 52, 3.4], [44, 42, 2.6], [51, 33, 1.6], [54, 27, 0.9]], [[29, 54, 3], [31, 39, 2.4], [28, 25, 1.6], [29, 13, 0.9]], [[36, 50, 2.4], [39, 34, 1.8], [44, 19, 1]]],
    back: [[30, 33, 14, 8]],
    front: [[28, 9, 8, 5.6], [42, 14, 7.5, 5.4], [17, 17, 7.5, 5.6], [31, 20, 7, 4.6], [52, 24, 7, 5.6], [10.5, 28, 6.5, 6], [23, 29, 7, 4.8], [40, 29, 7, 4.8], [32, 37, 6, 4], [14, 39, 7, 5], [54, 36, 6.5, 5.4], [45, 41, 6.5, 4.4], [24, 43, 5, 3.4]] }); };

  A.osageorange = function (d) { tree(d, { bark: ['#5a3f28', '#86633c', '#b08a56'], leaf: 'gloss', green: '#5c9038', fall: ['#dcc23a', '#ccae34', '#e4cc50'], twigs: 90, fat: 1.3, crook: 1.3, wob: 0.12,
    limbs: [[[31, 62, 8], [32, 57, 6], [31, 50, 5.4]], [[31, 51, 4], [23, 42, 3], [13, 38, 2], [6, 42, 0.8]], [[32, 51, 4], [42, 43, 3], [52, 38, 2], [58, 41, 0.8]], [[31, 51, 4], [27, 36, 3], [20, 24, 2], [13, 18, 0.8]], [[32, 50, 4], [36, 35, 3], [44, 24, 2], [52, 17, 0.8]], [[29, 41, 2.6], [32, 26, 1.8], [30, 11, 0.7]]],
    back: [[32, 32, 15, 9]],
    front: [[31, 8.5, 8, 5.4], [20, 13, 7.5, 5.4], [43, 13, 7.5, 5.4], [31, 18, 7.5, 5], [11.5, 21.5, 7, 6], [52.5, 21.5, 7, 6], [22, 26, 7.5, 5], [41, 26, 7.5, 5], [8.5, 32, 6, 6], [56, 32, 6, 6], [31, 34, 7, 4.6], [18, 35.5, 6.5, 5], [46, 35.5, 6.5, 5], [9, 42, 5, 4.6], [55.5, 42, 5, 4.6]],
    add: function (T) { if (d.extra === 'fruit') T.spots(9, 11).forEach(function (p) { T.art(p[0], p[1] - 1, ['..kkkk..', '.kabbak.', 'kabhbbak', 'kbhbabbk', 'kbbabbak', 'kabbbabk', '.kababk.', '..kkkk..'], { k: '#5d7a20', a: '#9fc034', b: '#c3e04c', h: '#ecf6a4' }); }); } }); };

  A.mesquite = function (d) { tree(d, { leaf: 'feather', side: 1, airy: 0.7, thick: 0.6, green: '#86a860', fall: ['#b9b45a', '#a8a450', '#c6be68'], twigs: 90, fat: 1.1, crook: 1.3, wob: 0.16,
    limbs: [[[30, 62, 4.6], [31, 55, 3.6], [26, 46, 3], [19, 38, 2.2], [13, 27, 1.4], [8, 22, 0.7]], [[31, 55, 3.4], [37, 47, 2.8], [44, 41, 2], [49, 29, 1.4], [56, 22, 0.7]], [[27, 47, 2.4], [30, 34, 1.8], [27, 21, 1.2], [29, 10, 0.6]], [[37, 47, 2], [37, 33, 1.6], [42, 20, 1], [43, 11, 0.6]]],
    back: [[32, 26, 12, 7]],
    front: [[30, 9.5, 8, 4.6], [43, 10.5, 7.5, 4.6], [18, 14, 7.5, 5], [54, 17, 6.5, 5], [31, 18, 7, 4.4], [8.5, 23, 6, 5.4], [21, 24.5, 7, 4.6], [43, 23.5, 7, 4.6], [56, 29, 5.5, 5.4], [32, 29, 6, 4], [11.5, 34, 6, 5], [48.5, 34, 6, 4.6]],
    add: function (T) {
      if (d.extra === 'bloom') T.spots(20, 6.4).forEach(function (p, i) { for (var y = 0; y < 5; y += 0.5) { T.dot(p[0], p[1] + y, '#f2edae'); T.dot(p[0] + 0.5, p[1] + y, '#d6cd78'); if (y * 2 % 2) T.dot(p[0] - 0.5, p[1] + y, '#fbf8d4'); } });
      if (d.extra === 'fruit') T.spots(12, 7.5).forEach(function (p) { for (var k = 0; k < 3; k++) for (var y = 0; y < 5.5 - k % 2; y += 0.5) T.dot(p[0] + k * 1.5 + (k - 1) * y * 0.15, p[1] + y, y % 1 ? '#c9a45a' : '#e8cd8c'); });
    } }); };

  A.redbud = function (d) { var pink = d.extra === 'bloom'; tree(d, { naked: pink, bark: ['#3e302c', '#5e4a42', '#86706a'], leaf: 'broad', green: '#76a052', fall: ['#d8bd4a', '#c8a840', '#e0ca62'], twigs: 95, fat: 1.1, wob: 0.12, thick: 0.9, crook: 0.7,
    limbs: [[[30, 62, 3], [27, 51, 2.5], [19, 40, 1.9], [11, 33, 1.2], [5, 30, 0.6]], [[32, 62, 3.2], [32, 48, 2.6], [29, 33, 1.9], [22, 20, 1.2], [18, 12, 0.6]], [[34, 62, 3], [38, 50, 2.5], [46, 39, 1.9], [54, 32, 1.2], [59, 29, 0.6]], [[33, 45, 2], [37, 30, 1.6], [42, 18, 1], [44, 11, 0.6]]],
    back: [[32, 28, 14, 8]],
    front: [[31, 10, 8, 4.8], [20, 13.5, 7.5, 5], [43.5, 13, 7.5, 5], [31, 19, 7.5, 4.6], [11.5, 21.5, 7, 5.4], [53, 21, 7, 5.4], [21.5, 26, 7.5, 4.8], [42, 26, 7.5, 4.8], [7, 31.5, 5.5, 5.4], [57.5, 31, 5.5, 5.4], [32, 33, 6.5, 4.4], [15, 36, 6, 4.6], [49, 36, 6, 4.6]],
    add: function (T) { if (!pink) return; var C = { a: '#a8347e', b: '#d255a8', c: '#f29ad0' }; T.sprays.forEach(function (p, i) { T.art(p[0], p[1] - 1, i % 2 ? ['.bc.', 'abcb', 'babb', '.ab.'] : ['bc..', 'abb.', '.bcb', '.aba'], C); if (d.state === 'green' && i % 4 === 0) T.art(p[0] + 1.5, p[1], ['gl', '.g'], { g: '#6a9a40', l: '#9cc468' }); }); } }); };

  A.pistache = function (d) { tree(d, { bark: GRAY, leaf: 'feather', side: 1, green: '#5f8a42', fall: ['#d8481f', '#c83420', '#e8762a', '#d23c22'], twigs: 90, fat: 1.2, wob: 0.09, thick: 0.95,
    limbs: [[[32, 62, 6], [32, 57, 4.6], [32, 47, 4.2]], [[32, 48, 3], [24, 37, 2.3], [15, 29, 1.5], [9, 23, 0.7]], [[32, 48, 3], [41, 37, 2.3], [49, 29, 1.5], [55, 23, 0.7]], [[32, 47, 3], [29, 31, 2.1], [23, 18, 1.3], [20, 10, 0.6]], [[32, 47, 3], [36, 30, 2.1], [42, 17, 1.3], [45, 10, 0.6]]],
    back: [[32, 26, 16, 11]],
    front: [[32, 8, 8.5, 5.4], [21, 11.5, 7.5, 5.4], [43.5, 11.5, 7.5, 5.4], [32, 17, 8, 5], [12.5, 19, 7, 6], [52, 19, 7, 6], [22, 23, 7.5, 5], [42.5, 23, 7.5, 5], [8.5, 28.5, 6, 6], [56, 28.5, 6, 6], [32, 28.5, 7.5, 5], [16.5, 32.5, 7, 5.4], [48, 32.5, 7, 5.4], [25, 38, 6.5, 4.6], [40, 38, 6.5, 4.6], [13.5, 40, 5, 4.4], [51.5, 40, 5, 4.4]] }); };
})(typeof window !== 'undefined' ? window : globalThis);
