// Grasses, sedges, ferns, yuccas and cacti, drawn blade by blade. plants.js calls YardArt[key](d) and adds the dark edge.
(function (g) {
  var A = g.YardArt = g.YardArt || {}, own = {}, GROUND = 61.5, PI = Math.PI;

  // ---- shared helpers ----
  // A curved line from (x0,y0) to (x2,y2), pulled toward (x1,y1), thick at the foot. L runs from foot to tip. Gives back its points.
  function line(d, x0, y0, x1, y1, x2, y2, L, w, tip, shade) { // shade: a dark edge under this one line, so it stands clear of its neighbors
    var n = Math.ceil((Math.abs(x2 - x0) + Math.abs(y2 - y0) + Math.abs(x1 - (x0 + x2) / 2) + Math.abs(y1 - (y0 + y2) / 2)) * 2), out = []; w = w || 1; tip = tip === undefined ? 0.5 : tip; if (shade) line(d, x0, y0, x1, y1, x2, y2, [shade], w + 1, 0);
    for (var i = 0; i <= n; i++) {
      var t = i / n, s = 1 - t, x = s * s * x0 + 2 * s * t * x1 + t * t * x2, y = s * s * y0 + 2 * s * t * y1 + t * t * y2;
      if (y > GROUND) { if (t > 0.4) break; y = GROUND; }
      if (x < 0.5 || x > 63) continue;
      if (!tip && t > 0.6) break; // a shade stops short, so tips stay fine
      var z = tip ? w + (tip - w) * t : w; var up = z > 1 ? 0.5 : 0; d.P(x - z / 2, y - up, L[Math.min(L.length - 1, Math.floor(t * L.length))], z, 0.5 + up);
      out.push([x, y, t]);
    }
    return out;
  }
  // Everything is painted into a small grid first (one number per dot), then sent to the canvas in runs of one color. Much faster than a rectangle per dot.
  function gridded(paint) {
    return function (d) {
      var M = d.N * 2, B = d.seen = new Uint8Array(M * M), names = [''], ids = {}, real = d.P, runs = [], x, y;
      d.P = function (a, b, col, w, h) {
        var c = ids[col] || (ids[col] = names.push(col) - 1), X = Math.round(a * 2), Y = Math.round(b * 2), X2 = Math.min(M, X + Math.max(1, Math.round((w || 1) * 2))), Y2 = Math.min(M, Y + Math.max(1, Math.round((h || 1) * 2)));
        for (var j = Math.max(0, Y); j < Y2; j++) for (var i = Math.max(0, X); i < X2; i++) B[j * M + i] = c;
      };
      d.cold = d.state === 'winter'; d.bloom = d.state === 'bloom'; d.dry = d.state === 'dry'; d.green = d.state === 'green'; // dry is fall
      paint(d); d.P = real;
      var open = {}; for (y = 0; y < M; y++) for (x = 0; x < M; x++) { // a run that repeats on the next row grows into one taller rectangle
        var c = B[y * M + x], from = x; if (!c) continue; while (x + 1 < M && B[y * M + x + 1] === c) x++;
        var key = (c * M + from) * M + x, o = open[key]; if (o && o[1] + o[3] === y) o[3]++; else (runs[c] = runs[c] || []).push(open[key] = [from, y, x - from + 1, 1]);
      }
      runs.forEach(function (L, c) { L.forEach(function (q) { real(q[0] / 2, q[1] / 2, names[c], q[2] / 2, q[3] / 2); }); });
    };
  }
  // Paint, then fill slits under three dots wide with shade. Left clear, they would show the page behind as pale stripes.
  function dense(d, shade, paint) {
    var M = d.N * 2, B = d.seen, x, y; paint();
    var fits = new Uint8Array(M * M), out = new Uint8Array(M * M), S = [0], q, a, b; // walk in from the corner through every space at least three dots wide
    for (y = 1; y < M - 1; y++) for (x = 1; x < M - 1; x++) { q = y * M + x; fits[q] = B[q - M - 1] || B[q - M] || B[q - M + 1] || B[q - 1] || B[q] || B[q + 1] || B[q + M - 1] || B[q + M] || B[q + M + 1] ? 0 : 1; }
    for (x = 0; x < M; x++) { if (!B[x]) fits[x] = 1; if (!B[x * M] && x < M * 0.9) { fits[x * M] = 1; S.push(x * M); } if (!B[x * M + M - 1] && x < M * 0.9) { fits[x * M + M - 1] = 1; S.push(x * M + M - 1); } }
    while (S.length) { q = S.pop(); if (fits[q] !== 1) continue; fits[q] = 2; x = q % M; y = (q - x) / M; if (x) S.push(q - 1); if (x < M - 1) S.push(q + 1); if (y) S.push(q - M); if (y < M - 1) S.push(q + M); for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) if (x + a >= 0 && x + a < M && y + b >= 0 && y + b < M) out[q + b * M + a] = 1; }
    for (y = 0; y < M * 0.93; y++) for (x = 0; x < M; x++) if (!B[y * M + x] && !out[y * M + x]) d.P(x / 2, y / 2, shade, 0.5, 0.5);
  }
  // A clump of arching blades. low is the flattest angle, droop how far tips fall, G four colors dark to light.
  function tuft(d, o) { dense(d, dark(d, o.G[0], 0.45), function () { blades(d, o); }); }
  function blades(d, o) {
    var R = d.R, cx = o.x || 32, G = o.G, low = o.low === undefined ? 0.35 : o.low, w = o.w || 0.5;
    var S = dark(d, G[0], 0.35), i, a, c, s; // shade between the blades, so the clump has depth and no pale stripes
    for (i = 0; i < 16; i++) { a = low + i / 15 * (PI - 2 * low); c = Math.cos(a); s = Math.sin(a); var sl = o.len * (o.shade || 0.4) * (0.7 + R() * 0.5) * (1 - (o.flat || 0) * s), sd = (o.droop || 0) * (0.35 + Math.abs(c)) * 0.35; line(d, cx + c * (o.foot || 4), GROUND, cx + c * ((o.foot || 4) + sl * 0.5), GROUND - s * sl * 0.5 - sd, cx + c * ((o.foot || 4) + sl), GROUND - s * sl, [S], 2, 2); }
    for (i = 0; i < o.n; i++) {
      var f = i / o.n; a = low + ((i * 0.618 + d.v * 0.17) % 1) * (PI - 2 * low) + (R() - 0.5) * 0.12; c = Math.cos(a); s = Math.sin(a);
      var len = o.len * (o.even ? 0.86 + R() * 0.14 : 0.62 + R() * 0.38) * (1 - (o.flat || 0) * s), x0 = cx + c * (o.foot || 4) + (R() - 0.5) * 2, dr = (o.droop || 0) * (0.35 + Math.abs(c)) * (0.7 + R() * 0.6);
      var e = 2 + R() * 6, dx = Math.max(e - x0, Math.min(64 - e - x0, c * len + (o.sway || 0))), x2 = x0 + dx, y2 = GROUND - s * len + dr, L = f < 0.34 ? [S, G[0], G[1]] : f < 0.72 ? [i % 2 ? G[0] : G[1], G[1], G[2], G[2]] : i % 3 ? [G[1], G[1], G[2], G[3]] : [G[1], G[2], G[2], G[3]];
      if (o.tips && f > 0.3) L = L.slice(0, -1).concat(o.tips[Math.floor(R() * o.tips.length)]);
      if (o.odd && R() < o.oddShare) L = o.odd;
      line(d, x0, GROUND, x0 + dx * 0.5, GROUND - s * len * 0.5 - dr * 0.7, x2, y2, L, w * (1 + (f > 0.34 ? 0.5 : 0)), 0.5, S);
    }
  }
  // Seed stalks: calls fn(points, i, side) for each. drop is how much lower the outer ones are, nod bends the tip over.
  function stalks(d, o, fn) {
    for (var j = 0; j < o.n; j++) {
      var i = (j % 2 ? o.n - 1 - (j >> 1) : j >> 1), u = o.n < 2 ? 0 : i / (o.n - 1) * 2 - 1, side = u < 0 ? -1 : 1; // outer ones first, so the middle sits in front
      if (Math.abs(u) < 0.05) side = d.v % 2 ? 1 : -1;
      var x0 = 32 + u * (o.foot || 3), x2 = 32 + u * o.spread + (d.R() - 0.5) * (o.shake === undefined ? 3 : o.shake), y2 = o.top + Math.abs(u) * (o.drop || 0) + (i % 2 ? (o.step || 0) : 0) + (o.each ? o.each[i] : 0) + d.R() * 3, nod = o.nod || 0;
      var p = line(d, x0, GROUND, x0 + (x2 - x0) * (nod ? 0.3 : 0.35), y2 - nod + (nod ? 0 : (GROUND - y2) * 0.35), x2 + side * nod * 0.5, y2 + nod * 0.35, o.L, o.w || 1, o.tip || 0.5, dark(d, o.L[0], 0.5));
      fn(p, i, side);
    }
  }
  function at(p, f) { return p[Math.max(0, Math.min(p.length - 1, Math.round(f * (p.length - 1))))]; }
  function dark(d, c, t) { return d.mix(c, '#142018', t); }
  function four(d, L) { return L.length > 3 ? L : [dark(d, L[0], 0.25)].concat(L); }
  // Colors by state. green is the summer leaf, dry is fall, winter is winter.
  function pick(d, o) { return four(d, d.cold ? o.winter || o.dry : d.dry ? o.dry : o.green); }

  // ---- sedges ----
  own.sedge = function (d) { // cedar sedge: a low dark mop, wider than tall
    var G = d.cold ? ['#2f4a26', '#4a6632', '#6d8544', '#a09a5c'] : ['#28502a', '#3d7034', '#5c9242', '#8fbc5c'];
    tuft(d, { n: 54, len: 49, low: 0.12, droop: 11, foot: 4, G: G, flat: 0.16, even: 1 });
    if (d.bloom) stalks(d, { n: 7, spread: 23, top: 14, drop: 17, foot: 3, L: [G[1], G[2]], w: 0.5 }, function (p) { var q = p[p.length - 1]; d.P(q[0] - 0.5, q[1] - 1, '#8a6a34', 1.5, 3.5); d.P(q[0], q[1] - 1, '#e0c47c', 1, 2.5); q = at(p, 0.86); d.P(q[0] + 0.5, q[1], '#c9a85c', 1, 2); });
  };
  own.emorysedge = function (d) { // a tall soft stand that spills over at the sides, with slim brown spikes
    var G = d.cold ? ['#4a5a34', '#6c7a44', '#94985a', '#c4b87c'] : d.dry ? ['#3c5c34', '#5a7c40', '#839c52', '#c0b468'] : ['#2f5a34', '#4a7c40', '#70a050', '#a6ca70'];
    tuft(d, { n: 26, len: 46, low: 0.5, droop: 24, foot: 8, G: G });
    tuft(d, { n: 42, len: 60, low: 0.98, droop: 15, foot: 9, G: G, even: 1 });
    if (d.bloom) stalks(d, { n: 5, spread: 19, top: 9, drop: 7, step: 5, foot: 6, nod: 7, L: [G[1], G[2]], w: 0.5 }, function (p, i, side) {
      [0.97, 0.88, 0.79].forEach(function (f, j) { var q = at(p, f); for (var y = 0; y < 8 - j; y++) { d.P(q[0] + side * (j + y * 0.45), q[1] + y, y % 2 ? '#6b4a2a' : '#8a6438', 1, 1); if (y % 3 === 1) d.P(q[0] + side * (j + y * 0.45), q[1] + y, '#d6bc84', 0.5, 0.5); } });
    });
  };
  own.creeksedge = function (d) { // broader soft blades with a pale shine, arching to the ground
    var G = d.cold ? ['#3f5a30', '#5c7a3e', '#86a058', '#b8c48c'] : ['#34662c', '#55903a', '#86b952', '#cfe49c'];
    tuft(d, { n: 18, len: 46, low: 0.2, droop: 24, foot: 5, G: G, w: 0.7 });
    tuft(d, { n: 19, len: 54, low: 0.45, droop: 26, foot: 4, G: G, w: 1.1 });
    if (d.bloom) stalks(d, { n: 6, spread: 20, top: 12, drop: 14, step: 6, foot: 3, L: [G[1], G[2]], w: 0.5 }, function (p) { for (var j = 0; j < 4; j++) { var q = at(p, 1 - j * 0.045); d.P(q[0] - 1 + (j % 2) * 1.5, q[1] - 1, '#5e8a3a', 1.5, 2); d.P(q[0] - 1 + (j % 2) * 1.5, q[1] - 1, '#d6e890', 1, 1); } });
  };
  own.texassedge = function (d) { // a small hair-fine tuft with starry green burrs strung along thin stems
    var G = d.cold ? ['#4c5c2c', '#6c7c3a', '#94a04e', '#bcb868'] : d.dry ? ['#46662e', '#668a3a', '#90ac4e', '#c0cc74'] : ['#3a6a26', '#5c9434', '#8cbc48', '#c4e47c'];
    tuft(d, { n: 60, len: 48, low: 0.45, droop: 9, foot: 1.5, G: G, w: 0.4 });
    if (d.bloom) stalks(d, { n: 8, spread: 25, top: 7, drop: 22, step: 5, foot: 1.5, L: [G[1], G[2]], w: 0.5 }, function (p) { [1, 0.9, 0.79].forEach(function (f) { var q = at(p, f); d.P(q[0] - 1, q[1], '#e6ee9c', 2.5, 0.5); d.P(q[0], q[1] - 1, '#cfe06a', 0.5, 2.5); d.P(q[0] - 0.5, q[1] - 0.5, '#7c9c34', 1, 1); }); });
  };
  own.whitetopsedge = function (d) { // a loose stand of thin stems, each topped by a drooping white star
    var R = d.R, cold = d.cold, dry = d.dry, G = cold ? ['#7a6238', '#a08450', '#c4a86e', '#e0c890'] : dry ? ['#5c6e34', '#82924a', '#aab264', '#ccc888'] : ['#33682e', '#4e8c3c', '#76b04e', '#a8d470'];
    for (var i = 0; i < 40; i++) { var x = 7 + (i * 0.618 % 1) * 50 + R() * 2, h = (12 + R() * 20) * (1 - Math.abs(x - 32) / 80), b = (R() - 0.5) * 9; line(d, x, GROUND, x + b * 0.2, GROUND - h * 0.6, x + b, GROUND - h, [G[0], G[i % 3], G[1 + i % 3]], 0.7); }
    var S = [[8, 30], [55, 27], [16, 18], [47, 15], [24, 31], [39, 29], [31, 20], [23, 7], [38, 6], [55, 41], [10, 43], [46, 40], [31, 38]];
    S.forEach(function (s, j) {
      if ((cold || dry) && j % 3 === 2) return;
      var x = s[0] + (R() - 0.5) * 3, y = s[1] + (R() - 0.5) * 3, x0 = 32 + (x - 32) * 0.86; if (cold) y += 6; line(d, x0, GROUND, x0, (GROUND + y) / 2, x, y, [G[0], G[1], G[2]], 1, 1);
      if (d.green) { d.P(x - 0.5, y - 1, '#a8d470', 1.5, 1.5); return; }
      if (cold || dry) { d.P(x - 1, y - 1, G[1], 2.5, 1.5); d.P(x - 2.5, y + 0.5, G[2], 2, 0.5); d.P(x + 1.5, y + 0.5, G[2], 2, 0.5); d.P(x - 3, y + 1, G[2], 0.5, 2); d.P(x + 3, y + 1, G[2], 0.5, 1.5); return; }
      [[-1, 5, 2.6], [1, 4.4, 1.6], [-1, 2.4, 5.4], [1, 2.8, 4.6]].forEach(function (q) { for (var t = 0; t <= 1; t += 0.1) { var w = t < 0.5 ? 1.5 : t < 0.8 ? 1 : 0.5; d.P(x + q[0] * q[1] * t - w / 2, y - 0.5 + q[2] * t * t, t > 0.85 ? '#8cbc5c' : t > 0.5 ? '#dfe8d2' : '#ffffff', w, 1); } });
      d.P(x - 1, y - 2, '#ffffff', 2, 2); d.P(x - 0.5, y - 1.5, '#e4d28c', 1, 1);
    });
  };

  // ---- grasses with spikes ----
  function wheat(d, x, y, lean, len, C) { // a straight bristly head, tip at (x,y)
    for (var j = 0; j < len; j += 0.5) { var a = x - lean * j, w = j < 1.5 ? 1 : j > len - 1.5 ? 1 : 2; d.P(a - w / 2, y + j, C[(j * 2 | 0) % 3 === 0 ? 0 : 1], w, 0.5); if ((j * 2 | 0) % 3 === 1) d.P(a - 0.5, y + j, C[2], 0.5, 0.5); }
    for (j = 1; j < len - 1; j += 1.5) { a = x - lean * j; d.P(a - 1.5, y + j - 1, C[2], 0.5, 1.5); d.P(a + 1, y + j - 1, C[2], 0.5, 1.5); }
    [-1, 0, 1].forEach(function (k) { for (j = 0; j < 4; j += 0.5) d.P(x + lean * j + k * (0.3 + j * 0.4) - 0.25, y - j, C[k ? 2 : 1], 0.5, 0.5); });
  }
  own.wildrye = function (d) { // upright wheat-like heads: green in spring, tan by summer. Fresh green leaves again in the cool months
    var cool = d.dry || d.cold, G = cool ? ['#2f5c34', '#4a8044', '#74a85a', '#a8cc80'] : d.bloom ? ['#30623a', '#4c8648', '#78ac5e', '#aed286'] : ['#47683a', '#6a8a48', '#98a85c', '#c4c47c'];
    tuft(d, { n: 24, len: cool ? 25 : 37, low: 0.3, droop: 17, foot: 4, G: G, w: 1 });
    var C = d.bloom ? ['#6c9a48', '#9cc268', '#d8ec9c'] : d.green ? ['#a87c3a', '#d2a856', '#f4dc98'] : ['#9a8460', '#c0a87c', '#e2d0a8'], L = d.bloom ? [G[1], G[2]] : cool ? ['#8a7650', '#b89e6c'] : [G[1], '#b89a50'];
    stalks(d, { n: d.cold ? 3 : cool ? 4 : 7, spread: cool ? 13 : 23, top: d.cold ? 24 : cool ? 14 : 7, drop: 7, step: 11, foot: 3, L: L, w: 1, tip: 1 }, function (p, i) { var q = p[p.length - 1], b = at(p, 0.8); wheat(d, q[0], q[1], (q[0] - b[0]) / (b[1] - q[1] + 0.1), d.cold ? 9 : 14, C); });
  };
  own.canadarye = function (d) { // each stem bows over under one long bristly head
    var cool = d.dry || d.cold, G = cool ? ['#3c6250', '#588468', '#84a884', '#b4cca4'] : d.bloom ? ['#38665a', '#558a74', '#82b092', '#b6d6b0'] : ['#4c6c54', '#728e68', '#9cac7c', '#c8c894'];
    tuft(d, { n: 26, len: cool ? 24 : 36, low: 0.3, droop: 16, foot: 4, G: G, w: 0.9 });
    var C = d.bloom ? ['#7ea25c', '#aecb80', '#e2efb8'] : ['#a88a50', '#d0b478', '#f2e0b0'], L = d.bloom ? [G[1], G[2]] : ['#8a8450', '#b8a268'];
    stalks(d, { n: d.cold ? 3 : cool ? 4 : 6, spread: 19, top: d.cold ? 26 : cool ? 18 : 9, drop: 12, step: cool ? 6 : 0, each: cool ? 0 : [1, -5, 17, -2, 6, 8], foot: 3, nod: 13, L: L, w: 1, tip: 1 }, function (p, i, side) {
      for (var j = Math.floor(p.length * 0.66); j < p.length; j++) { var q = p[j], z = j > p.length - 5 ? 1 : 2; d.P(q[0] - z / 2, q[1] - z / 2, C[j % 3 ? 1 : 0], z, z); if (j % 4 === 0) { d.P(q[0] - 0.5, q[1] - 0.5, C[2], 0.5, 0.5); for (var b = 1; b < 4; b++) { d.P(q[0] + side * b * 0.9, q[1] + b * 0.7 - 1, C[2], 0.5, 0.5); d.P(q[0] + side * b * 0.3, q[1] + 0.8 + b * 0.8, C[b < 2 ? 1 : 2], 0.5, 0.5); } } }
    });
  };
  own.gamagrass = function (d) { // a big fountain of broad blades, with long thin fingers hung with orange
    var G = d.cold ? ['#7c6440', '#a48a5a', '#c8ae7c', '#e2cea0'] : d.dry ? ['#5a6a3c', '#84884c', '#b4a05c', '#dcc484'] : ['#30624c', '#4c8464', '#74a880', '#b4d4b0'];
    tuft(d, { n: 22, len: d.cold ? 38 : 46, low: 0.15, droop: 15, foot: 6, G: G, w: 0.9 });
    tuft(d, { n: 22, len: d.cold ? 40 : 50, low: 0.4, droop: 17, foot: 5, G: G, w: 1.3 });
    if (d.cold) return;
    var hot = d.bloom, C = hot ? ['#6c8c3c', '#a4b85c'] : ['#a07c44', '#d0aa6c'];
    stalks(d, { n: hot ? 5 : 4, spread: 20, top: 4, drop: 7, step: 5, foot: 3, L: [G[1], G[1], C[1]], w: 1, tip: 1 }, function (p, i, side) {
      for (var k = 0; k < 2; k++) for (var j = 0; j < 14 - k * 2; j += 0.5) { var q = at(p, 1 - j / 60), x = q[0] + (k ? side * (5.5 - j * 0.45) : 0), y = q[1] + (k ? 3 : 0); d.P(x - 0.5, y, C[(j | 0) % 2], 1, 1); if (hot && j % 2 === 0 && j < 11) d.P(x + (side < 0 ? -1 : 0.5), y + 0.5, j % 4 ? '#f08a2c' : '#d8641c', 0.5, 1.5); }
    });
  };
  own.gulfcordgrass = function (d) { // a round pincushion of stiff, fine blades
    var G = d.cold ? ['#6c6c48', '#949060', '#beb47c', '#e0d4a0'] : d.dry ? ['#4e6c4c', '#749060', '#a4b07c', '#d6cc94'] : ['#386450', '#588a6c', '#8ab690', '#c6dfb8'];
    tuft(d, { n: 74, len: 38, low: 0.02, droop: 1, foot: 3, G: G, even: 1, w: 0.5, flat: -0.12 });
    var C = d.bloom ? ['#a88c40', '#d8c070', '#f4e6a8'] : ['#94784c', '#c0a470', '#e2cc9c'];
    if (!d.green) stalks(d, { n: d.cold ? 3 : 5, spread: 16, top: 4, drop: 7, step: 3, foot: 1, L: [G[1], C[1]], w: 0.8, tip: 1 }, function (p) { for (var j = 0; j < 12; j += 0.5) { var q = at(p, 1 - j / 56); d.P(q[0] - 0.5, q[1], C[(j * 2 | 0) % 3], j < 2 ? 0.5 : 1.5, 0.5); } });
  };

  // ---- gramas ----
  own.sideoats = function (d) { // seeds hang from one side of each arching stem
    var G = pick(d, { green: ['#4a7a3c', '#74a64c', '#b0d070'], dry: ['#8a7440', '#b49a58', '#dcc488'], winter: ['#9c8252', '#c2a874', '#e0cc9c'] }), bloom = d.bloom;
    tuft(d, { n: 44, len: 36, low: 0.3, droop: 12, foot: 4, G: G, w: 0.6 });
    if (d.green) return;
    var S = bloom ? ['#8c4c54', '#c08078', '#f07c2c'] : ['#a07038', '#d2a45c', '#f2d898'];
    stalks(d, { n: d.cold ? 4 : 5, spread: 25, top: 4, drop: 9, step: 7, foot: 2, L: bloom ? [G[1], '#7c8a4c', '#9a7a5c'] : [G[1], G[2]], w: 1, tip: 0.5 }, function (p, i, side) {
      for (var j = 0; j < 8; j++) { if (d.cold && (j + i) % 3 === 0) continue; var q = at(p, 0.99 - j * 0.082), x = q[0] + side * 0.5, y = q[1]; d.P(x + (side < 0 ? -0.5 : 0), y, S[0], 1, 0.5); d.P(x + side - 0.5, y + 0.5, S[0], 1.5, 1); d.P(x + side * 1.5 - 0.5, y + 1.5, S[1], 1.5, 1); d.P(x + side * 2, y + 2.5, S[2], 0.5, 0.5); }
    });
  };
  function comb(d, x, y, side, len, C, curl, point) { // an eyelash: a thin ridge with bristles below
    for (var j = 0; j <= len; j += 0.5) { var t = j / len, yy = y - Math.sin(t * PI * 0.5) * curl * 0.4 + t * t * curl, xx = x + side * j, b = Math.sin(Math.min(1, t * 1.15 + 0.12) * PI) * 2.2; d.P(xx, yy, C[0], 0.5, 0.5); d.P(xx, yy + 0.5, C[1], 0.5, Math.max(0.5, b * 0.6)); if ((j * 2 | 0) % 2) d.P(xx, yy + 0.5 + b * 0.6, C[2], 0.5, Math.max(0.5, b * 0.6)); }
    if (point) { d.P(x + side * (len + 0.5), yy - 0.5, C[0], 1, 0.5); d.P(x + side * (len + 1.5), yy - 1, C[0], 1, 0.5); }
  }
  own.bluegrama = function (d) { // a full fine clump under curled eyelashes
    var G = pick(d, { green: ['#467a4c', '#6ca464', '#a6cc8c'], dry: ['#8c7a48', '#b8a264', '#dcc890'], winter: ['#a08a5c', '#c6b07c', '#e4d2a6'] });
    tuft(d, { n: 66, len: 35, low: 0.4, droop: 7, foot: 5, G: G, w: 0.5 });
    if (d.green) return;
    var C = d.bloom ? ['#6c3a40', '#a8585c', '#e4b490'] : ['#a08048', '#d8bc80', '#fbedc4'];
    stalks(d, { n: d.cold ? 5 : 8, spread: 24, top: 7, drop: 13, step: 8, foot: 4, L: [G[1], G[2]], w: 0.8 }, function (p, i, side) { var q = p[p.length - 1]; comb(d, q[0], q[1], side, 6, C, 3.5); });
  };
  own.hairygrama = function (d) { // a thin wiry tuft, its small straight combs ending in a point, two to a stem
    var G = pick(d, { green: ['#66803e', '#90a654', '#c4cc80'], dry: ['#94783c', '#bc9e58', '#e0c684'], winter: ['#9e8a64', '#c0ac84', '#ddceaa'] });
    tuft(d, { n: 36, len: 27, low: 0.25, droop: 6, foot: 3, G: G, w: 0.5 });
    if (d.green) return;
    var C = d.bloom ? ['#4c2c40', '#94607c', '#dcb8b8'] : ['#7a5c38', '#b09060', '#e4d0a4'];
    stalks(d, { n: d.cold ? 4 : 7, spread: 19, top: 5, drop: 14, step: 9, foot: 2, L: [G[1], G[2]], w: 0.6 }, function (p, i, side) { var q = p[p.length - 1]; comb(d, q[0], q[1], side, 6.5, C, 0.6, 1); q = at(p, 0.82); if (i % 2) comb(d, q[0], q[1], -side, 5, C, 0.4, 1); });
  };
  own.blackgrama = function (d) { // wiry gray stems sprawling low, with narrow dark spikes held close
    var G = pick(d, { green: ['#66785a', '#8c9c78', '#b8c4a0'], dry: ['#84785c', '#aa9c7c', '#d2c6a4'], winter: ['#7c766c', '#a49c90', '#ccc6b8'] });
    tuft(d, { n: 56, len: 36, low: 0.08, droop: 10, foot: 6, G: G, w: 0.5 });
    if (d.green) return;
    var C = d.bloom ? ['#5c3444', '#94606c', '#c89c94'] : ['#8c7c64', '#b8a88c', '#e0d4bc'];
    stalks(d, { n: d.cold ? 5 : 7, spread: 25, top: 8, drop: 22, step: 6, foot: 5, L: [G[1], G[2]], w: 0.8 }, function (p, i, side) {
      [[1, 1], [0.84, -1], [0.7, 1]].forEach(function (f) { var q = at(p, f[0]), s = f[1] * side; for (var j = 0; j < 7; j += 0.5) d.P(q[0] + s * (0.5 + j * 0.42), q[1] - j * 0.9, C[j < 1 ? 0 : (j * 2 | 0) % 3], j > 1 && j < 5 ? 1 : 0.5, 1); });
    });
  };
  own.texasgrama = function (d) { // a sparse small tuft, its stems hung with bristly bells
    var G = pick(d, { green: ['#5c8044', '#88a65c', '#bccc88'], dry: ['#8c7c4a', '#b4a468', '#d8ca94'], winter: ['#9a8866', '#bcaa84', '#dcceac'] });
    tuft(d, { n: 30, len: 26, low: 0.25, droop: 8, foot: 3, G: G, w: 0.5 });
    if (d.green) return;
    var C = d.bloom ? ['#a87c5c', '#dcb890', '#fdf0d8'] : ['#947850', '#c4a878', '#ecdcb8'];
    stalks(d, { n: d.cold ? 4 : 6, spread: 25, top: 4, drop: 11, step: 7, foot: 2, L: [G[1], C[0]], w: 0.8 }, function (p, i, side) {
      for (var j = 0; j < 5; j++) { if (!d.bloom && (i + j) % 3 === 0) continue; var q = at(p, 1 - j * 0.13), x = q[0] + (j % 2 ? 1.5 : -1), y = q[1]; d.P(x - 0.5, y, C[0], 1, 1); d.P(x - 1, y + 1, C[1], 2, 1); d.P(x - 1.5, y + 2, C[2], 0.5, 1.5); d.P(x - 0.5, y + 2, C[2], 0.5, 2); d.P(x + 0.5, y + 2, C[2], 0.5, 2); d.P(x + 1.5, y + 2, C[2], 0.5, 1.5); d.P(x, y + 1.5, C[1], 0.5, 1.5); }
    });
  };

  // ---- tall prairie grasses ----
  own.bluestem = function (d) { // little bluestem: fine, upright, blue-green, then copper with white tufts down each stem
    var G = d.cold ? ['#7c4428', '#aa683c', '#cc9462', '#e6bc90'] : d.dry ? ['#6c3430', '#a0503a', '#cc7848', '#e8a878'] : ['#386468', '#588c86', '#88b8a6', '#c0dcc4'];
    var up = d.green ? 8 : 0;
    tuft(d, { n: 30, len: 30, low: 0.35, droop: 6, foot: 5, G: G, w: 0.5 });
    tuft(d, { n: 46, len: 57 - up, low: 1.08, droop: 1, foot: 5, G: G, w: 0.6, odd: d.bloom ? [G[1], '#7c6c84', '#b08090'] : 0, oddShare: 0.3 });
    if (!d.green) stalks(d, { n: 9, spread: 19, top: 4, drop: 13, step: 5, foot: 5, L: d.bloom ? [G[1], '#7c6c84', '#a87888'] : [G[1], G[2]], w: 0.8 }, function (p, i, side) { for (var j = 0; j < 5; j++) { var q = at(p, 1 - j * 0.09), s = j % 2 ? 1 : -1; d.P(q[0] + (s > 0 ? 0.5 : -1), q[1], '#f6ecdc', 1, 1); d.P(q[0] + (s > 0 ? 1.5 : -1.5), q[1] - 0.5, '#fffaf0', 0.5, 0.5); } });
  };
  own.bigbluestem = function (d) { // tall separate stems, each ending in a three-toed turkey foot
    var G = d.cold ? ['#80603c', '#a88658', '#ccac7c', '#e4cca4'] : d.dry ? ['#7c4430', '#aa6840', '#d0945c', '#ecc08c'] : ['#38644c', '#548a5c', '#80ae74', '#b8d49c'], seed = !d.green;
    tuft(d, { n: 44, len: seed ? 33 : 44, low: 0.35, droop: 13, foot: 4, G: G, w: 0.7 });
    if (!seed) { stalks(d, { n: 5, spread: 11, top: 9, drop: 8, step: 5, foot: 3, L: [G[1], G[2], '#9a7484'], w: 1 }, function (p) { var q = at(p, 0.75); d.P(q[0], q[1] - 1, G[2], 2, 0.5); }); return; }
    var C = d.cold ? ['#7c5c40', '#a88864'] : d.dry ? ['#5c2c38', '#8c4c4c'] : ['#5c3048', '#94586c'];
    stalks(d, { n: d.cold ? 5 : 7, spread: 22, top: 13, drop: 8, step: 8, foot: 3, shake: 1, L: d.cold ? [G[1], G[2]] : [G[1], '#a0584c', '#8c4c54'], w: 1, tip: 1 }, function (p) {
      var q = p[p.length - 1]; [[-0.42, 8], [0, 10], [0.42, 8]].forEach(function (f, m) { for (var j = 0; j < f[1]; j += 0.5) d.P(q[0] - 0.5 + f[0] * j + (f[0] ? (f[0] < 0 ? -1 : 1) * Math.min(1, j * 0.4) : 0), q[1] - j, C[(j | 0) % 2], j > f[1] - 2 ? 0.5 : 1, 0.5); });
    });
  };
  own.bushybluestem = function (d) { // ragged copper brooms down the top half of each stem
    var G = d.cold ? ['#7c4424', '#a8683a', '#cc9058', '#e4b888'] : d.dry ? ['#74502c', '#a4743c', '#cc9c58', '#e8c488'] : ['#3c6c48', '#5c9258', '#8cb670', '#bcd898'], R = d.R;
    tuft(d, { n: 40, len: d.green ? 46 : 32, low: d.green ? 0.75 : 0.5, droop: 10, foot: 4, G: G, w: 0.7 });
    if (d.green) { stalks(d, { n: 3, spread: 17, top: 6, drop: 8, foot: 3, L: [G[1], G[2], G[3]], w: 1 }, function (p, i, side) { [0.92, 0.75].forEach(function (f, m) { var q = at(p, f), s = m ? -side : side; line(d, q[0], q[1] + 1, q[0] + s * 2, q[1] - 2, q[0] + s * 4, q[1] - 2, [G[2], G[3]], 1); }); }); return; }
    var C = d.cold ? ['#84482a', '#b8703e', '#d89c64', '#f4dcb8'] : d.dry ? ['#94502a', '#c87a3c', '#e8a868', '#fbe8c8'] : ['#7c6c3c', '#b48c50', '#d8b880', '#f8ecd0'];
    stalks(d, { n: 6, spread: 21, top: 4, drop: 8, step: 7, foot: 3, shake: 1, L: [G[1], C[0]], w: 1, tip: 1 }, function (p, i) {
      for (var j = 0; j < 29; j += 0.5) { var q = at(p, 1 - j / 62), h = Math.min(2.7, 0.3 + j * 0.2) * (j > 22 ? 0.5 : 1) * (0.55 + R() * 0.6); d.P(q[0] - h, q[1], C[R() < 0.45 ? 0 : 1], h * 2, 0.5); d.P(q[0] - h * R(), q[1], C[2], 1, 0.5); if (R() < 0.3) d.P(q[0] + (R() < 0.5 ? -h - 0.5 : h), q[1] - 0.5, C[R() < 0.5 ? 3 : 2], 0.5, 1); }
    });
  };
  own.purpletop = function (d) { // open, drooping wine-purple sprays on tall thin stems
    var G = d.cold ? ['#80683c', '#a88e5c', '#ccb480', '#e4d0a8'] : d.dry ? ['#4c6c38', '#789048', '#acac60', '#d4c484'] : ['#3a6c34', '#5a9444', '#88b85c', '#bcdc8c'], seed = !d.green;
    tuft(d, { n: 40, len: seed ? 34 : 44, low: 0.25, droop: 18, foot: 4, G: G, w: 0.8 });
    if (!seed) return;
    var C = d.cold ? ['#6c4c44', '#947060', '#b89880'] : ['#4c1c38', '#7c3458', '#b06c8c'];
    stalks(d, { n: d.cold ? 3 : 4, spread: 19, top: 4, drop: 5, step: 7, foot: 3, shake: 2, L: [G[1], G[2], C[1]], w: 1, tip: 0.5 }, function (p, i, side) {
      for (var j = 0; j < 7; j++) { var q = at(p, 0.99 - j * 0.055), s = j % 2 ? 1 : -1, r = 2.5 + j * 0.75; var b = line(d, q[0], q[1], q[0] + s * r * 0.7, q[1] - 2, q[0] + s * r, q[1] + 1.5, [C[1]], 0.5); d.P(q[0] + s * r - 0.5, q[1] + 1, C[0], 1, 3); d.P(q[0] + s * r - 0.5, q[1] + 2, C[2], 0.5, 1); d.P(q[0] + s * r * 0.55 - 0.5, q[1], C[0], 1, 2.5); d.P(q[0] + s * r * 0.55, q[1] + 1, C[1], 0.5, 1); }
      q = p[p.length - 1]; d.P(q[0] - 0.5, q[1] - 1.5, C[0], 1, 3);
    });
  };
  own.texasbluegrass = function (d) { // cool-season turf: green from fall to spring, tired in summer; narrow silvery heads in spring
    var G = d.green ? ['#6c7448', '#949458', '#bcb478', '#dcd09c'] : d.bloom ? ['#38684c', '#548c60', '#80b07c', '#b8d8a8'] : ['#34604c', '#4c8060', '#78a47c', '#acc8a0'];
    tuft(d, { n: 34, x: 19, len: 33, low: 0.3, droop: 10, foot: 7, G: G, w: 0.5 }); tuft(d, { n: 34, x: 45, len: 33, low: 0.3, droop: 10, foot: 7, G: G, w: 0.5 }); tuft(d, { n: 34, len: 38, low: 0.4, droop: 10, foot: 6, G: G, w: 0.5 });
    if (!d.bloom) return;
    var C = ['#98a888', '#d0d8bc', '#ffffff'];
    stalks(d, { n: 6, spread: 23, top: 5, drop: 5, step: 9, foot: 15, shake: 2, L: [G[1], G[2]], w: 1, tip: 1 }, function (p) { var q = p[p.length - 1]; for (var j = 0; j < 15; j++) { var h = j < 2 ? 0.5 : j < 5 ? 1 : j < 12 ? (j % 3 === 2 ? 1 : 2) : 1; d.P(q[0] - h, q[1] - 1 + j, C[j % 3 === 2 ? 0 : 1], h * 2, 1); d.P(q[0] - h + (j % 2 ? 0 : h), q[1] - 1 + j, C[2], 0.5 + h * 0.3, 0.5); } });
  };
  own.feathergrass = function (d) { // hair-fine strands from a narrow foot, all swept one way, ending in a blond haze
    var G = d.cold ? ['#8c7444', '#b0965c', '#d2b87c'] : d.dry ? ['#80803c', '#aaa056', '#d0bc78'] : ['#56803a', '#78a048', '#a0c060'], T = d.green ? ['#a8c868', '#c8dc8c', '#90b454'] : ['#d8bc80', '#f4e2b4', '#e8d09c'], R = d.R, P = d.P;
    d.P = function (a, b, c, w, h) { P(a, b, c === 'slit' ? d.mix(G[0], T[0], b < 20 ? 0.6 : b < 30 ? 0.45 : b < 42 ? 0.25 : 0) : c, w, h); }; // gaps in the haze stay pale, gaps at the foot stay green
    dense(d, 'slit', function () { for (var i = 0; i < 118; i++) { var a = 0.2 + (1 - (i * 0.618 + d.v * 0.2) % 1) * 2.72, r = i < 40 ? 0.62 + R() * 0.3 : 0.86 + R() * 0.18, c = Math.cos(a), h = Math.pow(Math.sin(a), 0.75) * r * 58, w = c * r * 25, k = 5 + R() * 5; // up and out, then every tip bends over to the right
      line(d, 30 + c * 3, GROUND, 30 + w * 0.75, 62 - h * 1.12 - 2, Math.min(62, 30 + w + k), 62 - h + 4 + R() * 5 + Math.max(0, c) * 3, i % 3 === 0 ? [G[0], G[0], G[1], G[2], T[2]] : i % 3 === 1 ? [G[1], G[1], G[2], T[0], T[1]] : [G[1], G[2], T[2], T[1], T[1]], 0.5, 0.5); } });
    d.P = P;
  };
  own.alkalisacaton = function (d) { // a wiry gray-green fountain under a see-through haze of seed
    var G = d.cold ? ['#8c7848', '#b49c64', '#d4be88', '#ecdcb0'] : d.dry ? ['#74784c', '#a09c60', '#ccba80', '#e8d8a8'] : ['#3c6250', '#5c846a', '#8cac88', '#bcd0ac'], seed = !d.green;
    tuft(d, { n: 66, len: seed ? 34 : 46, low: 0.15, droop: 13, foot: 4, G: G, w: 0.5 });
    if (!seed) return;
    var C = d.bloom ? ['#b88c88', '#dcb4a8', '#f4dcc8'] : ['#c09c64', '#e0c490', '#f8e8c4'];
    stalks(d, { n: d.cold ? 5 : 7, spread: 23, top: 4, drop: 10, step: 4, foot: 3, L: [G[1], G[2], C[0]], w: 0.5 }, function (p) {
      for (var j = 0; j < 9; j++) { var q = at(p, 0.98 - j * 0.045), s = j % 2 ? 1 : -1, r = 1.5 + j * 0.65; for (var t = 0; t <= r; t += 0.5) if (t % 1.5 < 1) d.P(q[0] + s * t, q[1] - t * 0.55, C[0], 0.5, 0.5); d.P(q[0] + s * r, q[1] - r * 0.55 - 0.5, C[1 + j % 2], 1, 1); d.P(q[0] + s * r * 0.5, q[1] - r * 0.3 - 1, C[2], 0.5, 1); }
    });
  };

  // ---- yuccas and their kin ----
  // One stiff or arching leaf with a lit edge. bend drops the tip.
  function strap(d, x, y, a, len, w, G, bend, spot) {
    var c = Math.cos(a), s = Math.sin(a), n = len * 2;
    for (var i = 0; i <= n; i++) { var t = i / n, px = x + c * len * t, py = y - s * len * t + (bend || 0) * t * t, z = Math.max(0.5, w * (t < 0.3 ? 0.7 + t : 1) * Math.min(1, (1 - t) * 2.4)); if (py > GROUND || px < 0.5 || px > 63) continue;
      var flat = Math.abs(c) > 0.7; if (flat) { d.P(px, py - z / 2, G[1], 0.5, z); if (z > 1) d.P(px, py - z / 2, G[2], 0.5, 0.5); if (z > 1) d.P(px, py + z / 2 - 0.5, G[0], 0.5, 0.5); } else { d.P(px - z / 2, py, G[1], z, 0.5); if (z > 1) { d.P(px - z / 2, py, G[2], 0.5, 0.5); d.P(px + z / 2 - 0.5, py, G[0], 0.5, 0.5); } }
      if (spot && i > 5 && i < n - 4 && i % 5 < 2) d.P(px - 0.5 + (i % 10 < 5 ? 0.7 : -0.4), py - 0.3 + (i % 10 < 5 ? 0.4 : -0.6), spot, 1, 1); }
  }
  own.texassotol = function (d) { // a burst of hundreds of thin stiff blades, and a pole of cream flowers
    var G = [['#48683c', '#5c7c48'], ['#5c7e48', '#7c9c58', '#a4c078'], ['#6c8e50', '#9cbc70', '#dce8ac']], cy = 43, i;
    dense(d, '#30482c', function () { for (i = 0; i < 80; i++) { var f = i / 80, a = (i * 0.618 % 1) * PI * 2, len = 20 + d.R() * 5, c = Math.cos(a), q = Math.sin(a), L = G[f < 0.35 ? 0 : f < 0.75 ? 1 : 2]; line(d, 32 + c * 2, cy - q * 2, 32 + c * len * 0.6, cy - q * len * 0.6, 32 + c * len * 1.15, cy - q * len + 1, L, 0.6, 0.5, '#30482c'); } });
    if (!d.bloom) return;
    for (i = 3; i < 36; i += 0.5) { var z = i < 6 ? 0.5 : i < 12 ? 1.5 : 2.5; d.P(32 - z / 2, i, '#a08850', z, 0.5); if (i > 27) d.P(32 - z / 2, i, '#cdb478', 0.5, 0.5); if (i < 27) { var h = Math.min(2.4, (i - 2) * 0.16) * (0.75 + d.R() * 0.4); d.P(32 - h, i, d.any(['#d4c078', '#e8dca0']), h * 2, 0.5); d.P(32 - h + d.R() * h, i, '#fdf8dc', 1, 0.5); if (i % 1.5 === 0) d.P(32 + h - 0.5, i, '#b49c58', 0.5, 0.5); } }
  };
  own.arkansasyucca = function (d) { // a low burst of narrow leaves with pale threads, and greenish bells down one stalk
    var i, G = [['#3e6256', '#54786a', '#54786a'], ['#4e7664', '#749880', '#a8c8a8'], ['#5e8872', '#8cb098', '#d8e8cc']];
    for (i = 0; i < 30; i++) { var f = i / 30, a = 0.1 + (i * 0.618 % 1) * (PI - 0.2), len = 25 + d.R() * 4; strap(d, 32 + Math.cos(a) * 2, 60, a, len, f < 0.35 ? 1 : 2, G[f < 0.35 ? 0 : f < 0.7 ? 1 : 2], 2 * Math.abs(Math.cos(a))); }
    for (i = 0; i < 9; i++) { a = 0.5 + i * 0.26; var r = 9 + (i * 5 % 9), x = 32 + Math.cos(a) * r, y = 60 - Math.sin(a) * r; [[0, 0], [0.5, -0.5], [1, -1], [1.5, -1], [2, -0.5], [2, 0], [1.5, 0.5]].forEach(function (q) { d.P(x + q[0] * (i % 2 ? 1 : -1), y + q[1], '#f4f0dc', 0.5, 0.5); }); }
    if (d.green) { for (i = 14; i < 48; i += 0.5) d.P(31.5, i, i % 2 ? '#8a7048' : '#b09464', i < 24 ? 0.5 : 1, 0.5); [16, 19, 22.5, 26, 30].forEach(function (y, n) { var s = n % 2 ? 1 : -1; d.P(32 + (s > 0 ? 0 : -2), y, '#8a7048', 2, 0.5); d.P(32 + s * 2 - 1, y - 2.5, '#b8976a', 2, 3); d.P(32 + s * 2 - 1, y - 2.5, '#ddc394', 0.5, 2.5); d.P(32 + s * 2 + 0.5, y - 2, '#7a5c38', 0.5, 2.5); }); } // dry pods, once it's done flowering
    if (!d.bloom) return;
    for (i = 3; i < 48; i += 0.5) d.P(31.5, i, i % 2 ? '#7c8c50' : '#94a464', i < 14 ? 0.5 : 1, 0.5);
    bells(d, 32, 3, 11, 3, ['#8ca060', '#d4e0a4', '#f8fae0']);
  };
  function bells(d, x, top, n, gap, C) { // drooping bells, staggered down both sides of a stalk
    for (var i = 0; i < n; i++) { var s = i % 2 ? 1 : -1, o = i < 2 ? 1 : i < 4 ? 2 : 3, y = top + i * gap * 0.9, a = x + s * o; d.P(x, y, C[0], s * o || 0.5, 0.5); d.P(Math.min(x, a), y, C[0], o, 0.5); d.P(a - 0.5, y + 0.5, C[1], 1.5, 1); d.P(a - 1, y + 1.5, C[1], 2.5, 2); d.P(a - 1, y + 1.5, C[2], 1, 2); d.P(a - 1.5, y + 3.5, C[2], 1, 0.5); d.P(a, y + 3.5, C[1], 0.5, 1); d.P(a + 1.5, y + 3.5, C[0], 0.5, 0.5); }
  }
  own.sacahuista = function (d) { // a flowing mop of long thin leaves, with cream plumes tucked down inside in spring
    var G = d.cold ? ['#4c5830', '#747c40', '#a4a458', '#d0c880'] : ['#3e6032', '#628440', '#92ac54', '#c8d484'];
    tuft(d, { n: 44, len: 46, low: 0.2, droop: 20, foot: 3, G: G, w: 0.5 });
    var C = ['#d0c494', '#f4ecd0', '#ffffff'];
    if (d.bloom) [[15, 30], [32, 17], [48, 27], [24, 24], [40, 23]].forEach(function (q, m) { var x = q[0] + d.R() * 2, y = q[1] + d.R() * 2; line(d, 32, GROUND, 32 + (x - 32) * 0.3, y + 20, x, y + 10, ['#8c9450'], 1, 1); for (var j = 0; j < 15; j++) { var h = j < 3 ? 1 : j < 11 ? 2.5 : 1.5; for (var b = 0; b < 3; b++) d.P(x - h + d.R() * h * 2 + (32 - x) * j * 0.02, y + j, C[(b + j) % 3], 1, 1); } });
    tuft(d, { n: 30, len: 38, low: 0.2, droop: 20, foot: 3, G: G, w: 0.5 });
  };
  own.spicelily = function (d) { // a flat star of spotted straps, and one thin stalk of cream trumpets with long threads
    var i, G = [['#44684c', '#5c8460', '#7ca078'], ['#4c7454', '#7ca47c', '#b8d4a4']], a;
    [[0.1, 28], [3.04, 28], [0.78, 29], [2.36, 29], [1.2, 24], [1.92, 25], [0.4, 30], [2.74, 30], [1, 20], [2.12, 19], [1.6, 22]].forEach(function (q, n) { strap(d, 32 + Math.cos(q[0]) * 2, 59, q[0], q[1], n < 6 ? 3 : 4, G[n < 6 ? 0 : 1], q[0] < 0.2 || q[0] > 2.9 ? 2 : 7 * Math.sin(q[0]), '#5c2c50'); });
    if (!d.bloom) return;
    for (i = 6; i < 57; i += 0.5) d.P(31.5, i, i % 2 ? '#7c7c58' : '#98a070', i < 24 ? 0.5 : 1, 0.5);
    [[-1, 25, 7], [1, 21, 7], [-1, 16, 6], [1, 12, 5.5], [-1, 8, 4]].forEach(function (q) { var s = q[0]; for (var t = 0; t <= q[2]; t += 0.5) { var w = t < q[2] * 0.5 ? 1.5 : 2.5; d.P(32 + s * t - 0.5, q[1] - t * 0.7 - w / 2, '#cfc090', 1, w); d.P(32 + s * t - 0.5, q[1] - t * 0.7 - w / 2, '#fbf4d8', 1, w * 0.6); }
      var ex = 32 + s * q[2], ey = q[1] - q[2] * 0.7; d.P(ex + s * 0.5, ey - 2.5, '#fbf4d8', 1, 1); d.P(ex + s * 0.8, ey + 1, '#e8d8a8', 1, 1); [[3, -2.8], [3.6, -1], [3.2, 0.8]].forEach(function (u) { for (var k = 0; k < 1; k += 0.2) d.P(ex + s * u[0] * k, ey + u[1] * k, '#e0d4a4', 0.5, 0.5); d.P(ex + s * u[0] - 0.5, ey + u[1], '#7c3430', 1, 1); }); });
  };

  // ---- cacti and desert stems ----
  // One ribbed stem with a round top: x middle, w half width, top row, foot row, ribs across the front.
  function barrel(d, x, w, top, foot, ribs, G, spine, every, long) {
    var cap = w * 1.05;
    for (var y = top; y < foot; y += 0.5) { var k = y < top + cap ? Math.sqrt(1 - Math.pow(1 - (y - top) / cap, 2)) : y > foot - 3 ? 1 - Math.pow((y - foot + 3) / 3, 2) * 0.18 : 1, h = w * k; for (var a = -h; a < h; a += 0.5) { var u = a / Math.max(h, 0.5), r = (Math.asin(u) / PI + 0.5) * ribs, m = r % 1, li = -u * 0.8 + (y < top + cap ? 0.35 : 0) + (m > 0.3 && m < 0.75 ? 0.5 : -0.5); d.P(x + a, y, G[li > 0.75 ? 3 : li > 0.1 ? 2 : li > -0.7 ? 1 : 0], 0.5, 0.5); } }
    for (var c = 0; c < ribs; c++) { var ua = Math.sin(((c + 0.5) / ribs - 0.5) * PI); for (y = top + 1 + (c % 2) * every * 0.5; y < foot - 1; y += every) { k = y < top + cap ? Math.sqrt(1 - Math.pow(1 - (y - top) / cap, 2)) : 1; var sx = x + ua * w * k; d.P(sx - 0.5, y, spine[0], 1, 0.5); if (long) { d.P(sx - 1.5, y + 0.5, spine[1], 1, 0.5); d.P(sx + 0.5, y + 0.5, spine[1], 1, 0.5); d.P(sx, y - 1, spine[1], 0.5, 1); if (Math.abs(ua) > 0.8) d.P(sx + (ua < 0 ? -2.5 : 1), y - 0.5, spine[1], 1.5, 0.5); } else { d.P(sx - 1, y + 0.5, spine[1], 0.5, 0.5); d.P(sx + 0.5, y + 0.5, spine[1], 0.5, 0.5); } } }
  }
  own.lacecactus = function (d) { // short rounded barrels in a lace of white spines, under huge pink flowers
    var G = ['#28442c', '#3c6440', '#5c8a56', '#84ac74'], S = ['#ffffff', '#dfe0cc'], bloom = d.bloom;
    barrel(d, 51, 9, 34, 62, 8, G, S, 1.5); barrel(d, 10.5, 8, 41, 62, 7, G, S, 1.5); barrel(d, 29.5, 15, 14, 62, 12, G, S, 1.5);
    if (bloom) { bigflower(d, 28, 14, 12); bigflower(d, 52, 33, 9); }
    else [[24, 17], [34, 18]].forEach(function (q) { d.P(q[0], q[1], '#d8b49c', 2.5, 2); d.P(q[0] + 0.5, q[1], '#f0dcc8', 1, 1); });
  };
  function bigflower(d, x, y, r) { // ragged petals, a pale throat and a green eye
    for (var ring = 0; ring < 2; ring++) for (var i = 0; i < 17; i++) { var a = (i + ring * 0.5) / 17 * PI * 2, L = r * (ring ? 0.8 : 1) * (0.9 + d.R() * 0.12); for (var t = 0; t < L; t += 0.5) { var z = t > L - 1.5 ? 1 : 2; d.P(x + Math.cos(a) * t - z / 2, y + Math.sin(a) * t * 0.82 - z / 2, t < r * 0.4 ? '#f8d8d0' : ring ? (i % 2 ? '#ee7cc0' : '#f8a4d4') : (i % 2 ? '#c43c90' : '#dc58a8'), z, z); } }
    for (i = 0; i < 12; i++) { a = i / 12 * PI * 2; d.P(x + Math.cos(a) * r * 0.32 - 0.5, y + Math.sin(a) * r * 0.27 - 0.5, i % 2 ? '#8c4c3c' : '#f4d068', 1, 1); } d.P(x - 1.5, y - 1, '#4c8c3c', 3, 2); d.P(x - 1, y - 1, '#a8d468', 1, 1);
  }
  own.claretcup = function (d) { // a mound of many short round stems, long spines, scarlet cups
    var G = ['#26472c', '#3c6a3c', '#5e9050', '#92b870'], S = ['#fff8e4', '#d8ccac'];
    [[21, 7, 21], [36, 7.5, 16], [48, 6.5, 26], [11, 6.5, 33], [28, 7.5, 28], [42, 7.5, 33], [55, 6, 40], [19, 7, 41], [33, 7.5, 42], [47, 6.5, 47], [8, 5.5, 47]].forEach(function (q, i) { barrel(d, q[0], q[1], q[2], Math.min(61.5, q[2] + 26), 5, G, S, 4, 1); });
    if (d.bloom) [[21, 17], [34, 11], [41, 14], [50, 22], [9, 30], [28, 24], [55, 37], [17, 37], [40, 30], [33, 39]].forEach(function (q, i) { var x = q[0], y = q[1] + (d.v + i) % 2; d.P(x - 1.5, y + 4, '#8c1c1c', 3, 2.5); d.P(x - 2.5, y + 1.5, '#c42a1c', 5, 3); d.P(x - 3, y - 0.5, '#e8442c', 6, 2.5); d.P(x - 3, y - 2, '#e8442c', 1.5, 2); d.P(x - 0.5, y - 2.5, '#e8442c', 1.5, 2); d.P(x + 1.5, y - 2, '#e8442c', 1.5, 2); d.P(x - 2, y - 0.5, '#ff8c50', 4, 1); d.P(x - 0.5, y - 1, '#b0d060', 1, 1.5); });
  };
  own.candelilla = function (d) { // dozens of leafless pale wax-gray pencils
    var i, n = 34, R = d.R;
    for (i = 0; i < n; i++) { var back = i < 12, u = back ? (i + 0.5) / 12 * 2 - 1 : (((i - 12) * 0.618 + 0.1) % 1) * 2 - 1, x0 = 32 + u * 17, x1 = 32 + u * 27 + (R() - 0.5) * 2, top = (back ? 5 : 9) + u * u * 13 + R() * 9, L = back ? ['#54685c', '#7c9080', '#94a694'] : ['#6c8474', '#a8bca4', '#dce6d0'];
      var p = []; for (var y = GROUND; y > top; y -= 0.5) { var t = (GROUND - y) / (GROUND - top), x = x0 + (x1 - x0) * Math.pow(t, 1.5); d.P(x - 1.5, y, '#2c3c34', 0.5, 0.5); d.P(x - 1, y, L[2], 0.5, 0.5); d.P(x - 0.5, y, L[1], 0.5, 0.5); d.P(x, y, L[0], 0.5, 0.5); if (((y * 2 | 0) + i * 5) % 17 === 0) d.P(x - 1, y, L[0], 1.5, 0.5); p.push([x, y]); }
      if (i % 4 === 1) for (y = 0; y < 5; y++) d.P(p[p.length - 1 - y][0] - 1, p[p.length - 1 - y][1], '#b05c68', 1.5, 0.5);
      if (d.bloom && !back) [2, 9, 18, 28].forEach(function (k, m) { if (m > 1 && (i + m) % 3) return; var q = p[p.length - 1 - k]; if (!q) return; var s = (i + m) % 2 ? -2 : 0; d.P(q[0] + s, q[1], '#fff4f0', 1.5, 1.5); d.P(q[0] + s + 0.5, q[1] + 0.5, '#d86c7c', 0.5, 0.5); });
    }
  };
  own.leatherstem = function (d) { // a loose clump of thin red-brown rubbery stems, small leaf tufts from a third of the way up, little white bells
    var B = ['#54281c', '#8c4c34', '#b87850'], G = ['#3f7030', '#6c9c40', '#a8cc64'], R = d.R, S = [];
    for (var j = 0; j < 9; j++) { var i = (j * 5) % 9, u = i / 8 * 2 - 1, x0 = 32 + u * 13 + R() * 2, x1 = 32 + u * 26 + (R() - 0.5) * 4, top = 6 + u * u * 15 + (i % 3) * 5 + R() * 3, L = i % 2 ? [B[1], B[1], B[2]] : [B[0], B[1], B[1], B[2]];
      var p = line(d, x0, GROUND, x0 + (i % 2 ? 0.1 : 0.75) * (x1 - x0), (GROUND + top) / 2, x1, top, L, 0.8, 0.5); S.push([p, 0.36, i]); var k = at(p, 0.4 + (i % 4) * 0.08), s = i % 2 ? 1 : -1; S.push([line(d, k[0], k[1], k[0] + s * 4, k[1] - 3, k[0] + s * 5, k[1] - 13, [B[1], B[2]], 0.5, 0.5), 0.35, i + 1]); }
    if (d.cold) return; // bare until it rains or warms up
    S.forEach(function (q) { for (var f = q[1], m = q[2]; f <= 1.01; f += q[1] > 0.355 ? 0.16 : 0.32, m++) { var a = at(q[0], f); [0.35, 2.8, f > 0.9 ? 1.5 : 0].forEach(function (z, y) { if (!z) return; z += (m % 3 - 1) * 0.25; for (var t = 0.5; t < 4; t += 0.5) { var w = t < 1.5 ? 0.5 : t < 3.5 ? 1.5 : 1; d.P(a[0] + Math.cos(z) * t - 0.5, a[1] - Math.sin(z) * t - w / 2, G[t > 2 && y !== 1 ? 2 : (m + y) % 2], 0.8, w); } }); } });
    if (d.bloom) S.forEach(function (q, n) { if (n % 4 === 1) return; var a = at(q[0], n % 2 ? 0.93 : 0.66), z = n % 4 ? 1 : -1; [[1.5 * z, 0], [3.6 * z, -1]].forEach(function (e) { var x = a[0] + e[0], y = a[1] + e[1]; for (var b = 0; b < 9; b++) d.P(x - 1.5 + (b % 3), y + 0.5 + Math.floor(b / 3) * 1.2, '#6a3a38', 1.4, 1.4); d.P(x - 0.5, y, '#c0586c', 1.5, 1); d.P(x - 1, y + 1, '#f4b8bc', 2.5, 0.8); d.P(x - 1, y + 1.5, '#fff6f0', 2.5, 1.5); d.P(x - 1.5, y + 3, '#ffffff', 1, 0.5); d.P(x + 1, y + 3, '#ffffff', 1, 0.5); d.P(x - 0.5, y + 3, '#f0c050', 1.5, 0.5); }); });
  };

  // ---- ferns ----
  own.maidenhair = function (d) { // drooping sprays of tiny fan leaflets on black wire
    var R = d.R, i;
    if (d.cold) { // dies back to a low tan mat
      for (i = 0; i < 16; i++) { var u = (i * 0.618 % 1) * 2 - 1; line(d, 32 + u * 6, GROUND, 32 + u * 16, 50 - R() * 5, 32 + u * 28, 58 + R() * 3, ['#3c2c24', '#5c4434'], 0.5); }
      for (i = 0; i < 90; i++) { u = R() * 2 - 1; var h = (1 - u * u) * 10; d.P(32 + u * 28, 60 - R() * h, d.any(['#94743c', '#b8965c', '#d8bc84', '#7c6034']), 1.5, 1.5); } return; }
    var G = [['#357a34', '#58a844', '#8cd060'], ['#418c38', '#70c04c', '#a4dc68'], ['#4c9c3c', '#88d458', '#c8f48c']], wire = '#1c1418', M = d.N * 2, n;
    function fan(x, y, s, L) { [['.xx.xx.', 1], ['xxxxxxx', 2], ['xxxxxxx', 1], ['.xxxxx.', 1], ['..xxx..', 0], ['...x...', 0]].forEach(function (r, b) { if (s < 0 && b === 2) return; for (var a = 0; a < 7; a++) if (r[0].charAt(a) === 'x' && !(s < 0 && (a < 1 || a > 5))) d.P(x + a / 2 - 1.75, y + b / 2 - 1.5 + (s < 0 && b > 2 ? -0.5 : 0), L[r[1]], 0.5, 0.5); }); }
    function shade(x, y) { for (var b = -4; b < 4; b++) for (var a = -4; a < 5; a++) { var X = Math.round(x * 2) + a, Y = Math.round(y * 2) + b; if (Math.abs(a) + Math.abs(b) < 7 && d.seen[Y * M + X]) d.P(X / 2, Y / 2, '#1f4a24', 0.5, 0.5); } }
    [[-9, 6], [8, 4], [-18, 13], [18, 10], [0, 12], [-26, 25], [26, 22], [-9, 21], [10, 20], [-17, 29], [18, 28], [-27, 41], [27, 38], [1, 28], [-10, 36], [11, 36], [-19, 45], [20, 44], [-1, 43], [-9, 47], [10, 48], [1, 50]].forEach(function (q, i) { // each frond is a black wire that bows out and hangs, with fans on short side wires
      var s = q[0] < 0 ? -1 : 1, x2 = 32 + q[0] + (R() - 0.5) * 2, y2 = q[1] + 10, L = G[i < 5 ? 0 : i < 11 ? 1 : 2], p = line(d, 32 + q[0] * 0.2, GROUND, 32 + q[0] * 0.42, q[1] - 5, x2 + s * 2, y2, [wire], 0.5);
      for (n = 0; n < 8; n++) { var c = at(p, 1 - n * 0.075), z = n % 2 ? 1 : -1, x = c[0] + (n ? z * (2.2 + (n > 2 ? 0.8 : 0)) : 0), y = c[1] + (n ? (z < 0 ? -1 : 1.4) : 1); if (y > 58.5) continue; shade(x, y); if (n) line(d, c[0], c[1], x, y, x, y, [wire], 0.5); fan(x, y, n < 2 ? -1 : 1, L); if (n > 2 && n < 7) { x += z * 3.4; y += 1.4; if (y > 58.5) continue; shade(x, y); fan(x, y, -1, L); } }
    });
  };

  // ---- grasses that were nearly right, redone with the finer blades ----
  function plume(d, p, len, w, C) { // a feathery spike that tapers at both ends, down the last len rows of a stalk
    for (var j = 0; j < len; j += 0.5) { var q = at(p, 1 - j / 62), h = w * Math.min(1, 0.15 + j / len * 2) * (j > len * 0.8 ? 0.6 : 1) * (0.65 + d.R() * 0.5); d.P(q[0] - h, q[1], C[j % 2 ? 0 : 1], h * 2, 0.5); d.P(q[0] - h + d.R() * h, q[1], C[2], Math.max(0.5, h * 0.6), 0.5); }
  }
  own.indiangrass = function (d) { // slim golden plumes over blue-green blades
    var G = pick(d, { green: ['#44746a', '#6a9c88', '#a4cab0'], dry: ['#94602c', '#c08a48', '#e4bc80'], winter: ['#94683a', '#ba9058', '#dcbc88'] }), seed = !d.green;
    tuft(d, { n: 44, len: seed ? 36 : 50, low: 0.4, droop: 14, foot: 4, G: G, w: 0.8 });
    if (seed) stalks(d, { n: 7, spread: 20, top: 4, drop: 7, step: 7, foot: 3, L: [G[1], G[2]], w: 0.8 }, function (p) { plume(d, p, 19, 1.7, d.bloom ? ['#b87820', '#e0a23c', '#f8d884'] : ['#8c5c30', '#b88850', '#e0c088']); });
  };
  own.lindheimer = function (d) { // a big blue-gray fountain with slim silver spikes
    var G = pick(d, { green: ['#507870', '#789c90', '#b0ccbc'], dry: ['#6c7c64', '#989c7c', '#ccc49c'], winter: ['#7c7c60', '#a8a07c', '#d4c8a0'] }), seed = !d.green;
    tuft(d, { n: 70, len: seed ? 42 : 52, low: 0.2, droop: 15, foot: 4, G: G, w: 0.5 });
    if (seed) stalks(d, { n: 8, spread: 23, top: 4, drop: 11, step: 5, foot: 3, L: [G[1], G[2]], w: 0.7 }, function (p) { plume(d, p, 20, 1.2, d.bloom ? ['#8c8494', '#c4bcc8', '#f0ecf0'] : ['#a09070', '#ccbc98', '#f0e6cc']); });
  };
  own.muhly = function (d) { // fine green blades below, a pink cloud from halfway up
    var G = pick(d, { green: ['#3c6a40', '#5a9050', '#98c078'], dry: ['#6c7c44', '#949c58', '#c8c480'], winter: ['#94804c', '#bca670', '#dccca0'] }), R = d.R, seed = !d.green, C = d.bloom ? ['#c85c90', '#e88cb4', '#fcc8dc'] : ['#b0946a', '#d4bc90', '#f0e2c4'];
    tuft(d, { n: 60, len: seed ? 36 : 50, low: 0.3, droop: 9, foot: 3, G: G, w: 0.5 });
    if (seed) dense(d, C[1], function () { for (var i = 0; i < 120; i++) { var a = 0.55 + (i * 0.618 % 1) * (PI - 1.1), c = Math.cos(a), s = Math.sin(a), n = i < 50 ? 57 - R() * 7 : 34 + R() * 20, x = 32 + c * n * 0.66, y = 60 - s * n; line(d, 32 + c * 15, 60 - s * 19, 32 + c * n * 0.6, 60 - s * n * 0.8, x + c * 2, y, i % 3 ? [C[0], C[1], C[2]] : [C[1], C[0], C[1]], 0.5); if (i % 2) d.P(x, y + 1 + R() * 6, C[2], 1, 0.5); } });
  };
  own.switchgrass = function (d) { // an upright clump in a loose pinkish haze
    var G = pick(d, { green: ['#3f7a44', '#64a054', '#a4cc80'], dry: ['#a07c2c', '#c8a444', '#ecd484'], winter: ['#98703c', '#c09858', '#e0c48c'] }), seed = !d.green;
    tuft(d, { n: 50, len: seed ? 40 : 53, low: 0.7, droop: 8, foot: 5, G: G, w: 0.8 });
    var C = d.bloom ? ['#a8686c', '#d49c98', '#f0ccc0'] : ['#a88454', '#d0b080', '#f0dcb4'];
    if (seed) stalks(d, { n: 8, spread: 21, top: 4, drop: 7, step: 4, foot: 4, L: [G[1], G[2], C[0]], w: 0.7 }, function (p) { for (var j = 0; j < 34; j++) { var q = at(p, 1 - j / 100), h = Math.min(4.5, j * 0.24); d.P(q[0] + (d.R() * 2 - 1) * h, q[1], C[j % 3], j % 2 ? 0.5 : 1, 0.5); } });
  };
  Object.keys(own).forEach(function (k) { A[k] = gridded(own[k]); });
})(typeof window !== 'undefined' ? window : globalThis);
