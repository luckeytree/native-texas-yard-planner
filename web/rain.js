// Rain on the yard: where water runs and where it collects. Heights come from the USGS; the water is worked out here, in the browser.
// The checks: scripts/test_rain.js
(function (g) {
  'use strict';
  // ---------- the ground: bare-earth heights from the USGS, in metres. Row 0 is north ----------
  var BASE = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage';
  function url(lat, lon, n, side) { // side: ground metres
    var R = 6378137, x = R * lon * Math.PI / 180, y = R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)), h = side / 2 / Math.cos(lat * Math.PI / 180);
    return BASE + '?bbox=' + [x - h, y - h, x + h, y + h].map(function (v) { return v.toFixed(2); }).join(',') + '&bboxSR=3857&imageSR=3857&size=' + n + ',' + n + '&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image';
  }
  function read(buf) { // uncompressed 32-bit float TIFF, tiled or striped; row 0 is north
    var v = new DataView(buf), le = v.getUint16(0) === 0x4949, u16 = function (p) { return v.getUint16(p, le); }, u32 = function (p) { return v.getUint32(p, le); };
    if (u16(2) !== 42) throw new Error('not a TIFF');
    var T = {}, o = u32(4), i, j;
    for (i = 0; i < u16(o); i++) {
      var p = o + 2 + 12 * i, type = u16(p + 2), count = u32(p + 4), size = type === 3 ? 2 : type === 4 ? 4 : 0; if (!size) continue;
      var at = size * count <= 4 ? p + 8 : u32(p + 8), L = []; for (j = 0; j < count; j++) L.push(size === 2 ? u16(at + 2 * j) : u32(at + 4 * j)); T[u16(p)] = L;
    }
    var w = T[256][0], h = T[257][0]; if (T[258][0] !== 32 || (T[259] && T[259][0] !== 1)) throw new Error('unexpected TIFF layout');
    var z = new Float64Array(w * h), tw = T[324] ? T[322][0] : w, th = T[324] ? T[323][0] : T[278][0], off = T[324] || T[273], across = Math.ceil(w / tw);
    off.forEach(function (s, k) {
      var x0 = (k % across) * tw, y0 = Math.floor(k / across) * th;
      for (var y = 0; y < th && y0 + y < h; y++) for (var x = 0; x < tw && x0 + x < w; x++) z[(y0 + y) * w + x0 + x] = v.getFloat32(s + (y * tw + x) * 4, le);
    });
    return { w: w, h: h, z: z };
  }
  async function grid(lat, lon, n, side) {
    var u = url(lat, lon, n, side), ask = function () { return fetch(u, { signal: AbortSignal.timeout(20000) }); }, r = await ask().catch(ask); // the service can be slow to wake, so ask twice if (!r.ok) throw new Error('status ' + r.status);
    var d = read(await r.arrayBuffer()), min = Infinity, max = -Infinity; d.z.forEach(function (q) { min = Math.min(min, q); max = Math.max(max, q); });
    if (!(min > -500 && max < 7000)) throw new Error('no elevation here');
    d.cell = side / n; d.flat = max - min < 0.005; return d; // flat: probably water, or nothing measured
  }

  // ---------- the water ----------
  // Each step: rain falls, water moves to lower neighbours at a friction speed, the ground soaks some up, and water leaves where the edge falls away.
  // o: { z, w, h, cell (m), rain (m), duration (s), soak (m/s, per cell or one number), suck (m: how much extra dry ground takes at first),
  //      building (0/1 per cell), rough (Manning n), after (s to keep going once rain stops), dt (s), every (s between frames), closed, onFrame }
  function simulate(o) {
    var w = o.w, h = o.h, n = w * h, dx = o.cell, A = dx * dx, dt = o.dt || 1, every = o.every || 300;
    var z = o.z, B = o.building || new Uint8Array(n);
    var per = function (v, i, d) { return v == null ? d : typeof v === 'number' ? v : v[i]; };
    var d = new Float64Array(n), F = new Float64Array(n), dv = new Float64Array(n), max = new Float64Array(n), flow = new Float64Array(n), fx = new Float64Array(n), fy = new Float64Array(n);
    var soaked = 0, left = 0, fallen = 0, frames = [];
    var fill = function (v, d0) { return Float64Array.from({ length: n }, function (_, i) { return per(v, i, d0); }); };
    var soak = fill(o.soak, 0), suck = fill(o.suck, 0), inv = fill(o.rough, 0.1).map(function (v) { return 1 / v; }), out = new Float64Array(4);
    var nb = new Int32Array(n * 4).fill(-1), i, k, j, x, y;
    for (i = 0; i < n; i++) {
      x = i % w; y = (i / w) | 0;
      var c = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      for (k = 0; k < 4; k++) nb[i * 4 + k] = c[k] >= 0 && !B[c[k]] ? c[k] : -1;
    }
    // Roof water: each connected building sheds its rain evenly onto the open cells touching it.
    var share = new Float64Array(n), seen = new Uint8Array(n);
    for (i = 0; i < n; i++) {
      if (!B[i] || seen[i]) continue;
      var stack = [i], roof = 0, rim = new Set(); seen[i] = 1;
      while (stack.length) {
        var a = stack.pop(); roof++; x = a % w; y = (a / w) | 0;
        [x > 0 ? a - 1 : -1, x < w - 1 ? a + 1 : -1, y > 0 ? a - w : -1, y < h - 1 ? a + w : -1].forEach(function (b) {
          if (b < 0) return; if (!B[b]) rim.add(b); else if (!seen[b]) { seen[b] = 1; stack.push(b); }
        });
      }
      if (!rim.size) throw new Error('a building covers the whole grid');
      rim.forEach(function (b) { share[b] += roof / rim.size; });
    }
    // Edge cells: slope continuing off the grid, or -1 when the ground rises toward the edge.
    var edge = new Float64Array(n).fill(-1);
    if (!o.closed) for (i = 0; i < n; i++) {
      x = i % w; y = (i / w) | 0; var s = -1;
      if (x === 0) s = Math.max(s, (z[i + 1] - z[i]) / dx);
      if (x === w - 1) s = Math.max(s, (z[i - 1] - z[i]) / dx);
      if (y === 0) s = Math.max(s, (z[i + w] - z[i]) / dx);
      if (y === h - 1) s = Math.max(s, (z[i - w] - z[i]) / dx);
      if (s >= 0 && !B[i]) edge[i] = Math.max(s, 0.002);
    }
    var rate = o.rain / o.duration, end = o.duration + (o.after == null ? 7200 : o.after), t = 0, next = 0;
    function save() { var fr = { t: t, depth: Float32Array.from(d) }; if (o.onFrame) o.onFrame(fr); else frames.push(fr); next += every; }
    save();
    while (t < end - 1e-9) {
      var step = Math.min(dt, end - t, t < o.duration ? o.duration - t : dt);
      var r = t < o.duration ? rate * step : 0;
      if (r) for (i = 0; i < n; i++) { var add = r * ((B[i] ? 0 : 1) + share[i]); d[i] += add; fallen += add * A; }
      dv.fill(0);
      for (i = 0; i < n; i++) {
        var di = d[i]; if (di < 1e-5 || B[i]) continue;
        var H = z[i] + di, sum = 0, v = Math.cbrt(di * di) * inv[i] * step / dx, mv = di * v / Math.sqrt(dx); // Manning speed x time / distance
        for (k = 0; k < 4; k++) {
          j = nb[i * 4 + k]; out[k] = 0; if (j < 0) continue;
          var drop = H - z[j] - d[j]; if (drop <= 0) continue;
          // friction-limited amount, never more than a fifth of the level difference (keeps it from sloshing)
          var q = mv * Math.sqrt(drop), lim = drop * 0.2; out[k] = q < lim ? q : lim; sum += out[k];
        }
        var off = edge[i] >= 0 ? di * v * Math.sqrt(edge[i]) : 0; sum += off;
        if (!sum) continue;
        var f = sum > di ? di / sum : 1; // can't send more than the cell holds
        for (k = 0; k < 4; k++) if (out[k]) { j = nb[i * 4 + k]; dv[j] += out[k] * f; dv[i] -= out[k] * f; flow[i] += out[k] * f * A; if (k < 2) fx[i] += (k ? 1 : -1) * out[k] * f * A; else fy[i] += (k > 2 ? 1 : -1) * out[k] * f * A; }
        dv[i] -= off * f; left += off * f * A; flow[i] += off * f * A;
      }
      for (i = 0; i < n; i++) {
        d[i] += dv[i]; if (d[i] < 0) d[i] = 0; // only rounding dust can be negative
        if (d[i] > 0) {
          var cap = soak[i] * step; if (suck[i]) cap *= 1 + suck[i] / Math.max(F[i], 0.002); var take = d[i] < cap ? d[i] : cap;
          d[i] -= take; F[i] += take; soaked += take * A;
          if (d[i] > max[i]) max[i] = d[i];
        }
      }
      t += step;
      if (t >= next - 1e-9) save();
    }
    if (next - every < t - 1e-9) save();
    var stored = 0, drain = new Float64Array(n); // drain: seconds for what is left to soak away (Infinity on sealed ground)
    for (i = 0; i < n; i++) { stored += d[i] * A; drain[i] = d[i] > 0.005 ? d[i] / soak[i] : 0; }
    return { frames: frames, depth: d, max: max, flow: flow, fx: fx, fy: fy, drain: drain, rain: fallen, stored: stored, soaked: soaked, left: left };
  }

  // ---------- the yard, turned into cells ----------
  var IN = 0.0254, FT = 0.3048, N = 60;
  var STORMS = { light: ['A steady rain', 0.5], heavy: ['A heavy storm', 1.5], big: ['A big downpour', 2.5], huge: ['An extreme downpour', 3.6] };
  var SOAK = { sand: [0.8, 0.5], loam: [0.35, 0.7], clay: [0.06, 1.9] }; // inches an hour once wet, and inches of extra room when it starts dry
  // reach: the square to look up, in feet, with room around the yard for water coming from uphill
  function reach(P) {
    var xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var side = Math.max(160, Math.min(330, Math.ceil((Math.max(x1 - x0, y1 - y0) + 60) / 10) * 10)); return { x: (x0 + x1) / 2 - side / 2, y: (y0 + y1) / 2 - side / 2, side: side, cell: side / N, n: N };
  }
  function spot(at, R) { var cx = (R.x + R.side / 2) * FT, cy = (R.y + R.side / 2) * FT; return { lat: at.lat - cy / 111195, lon: at.lon + cx / (111195 * Math.cos(at.lat * Math.PI / 180)) }; }
  // what the simulator needs. a: { ground: heights, R, objs, storm, dry, soil, inside, mid }
  function setup(a) {
    var R = a.R, n = R.n * R.n, z = Float64Array.from(a.ground.z), house = new Uint8Array(n), soak = new Float64Array(n), suck = new Float64Array(n), rough = new Float64Array(n), S = SOAK[a.soil] || SOAK.clay, i;
    var solid = a.objs.filter(function (o) { return o.type === 'house'; }), hard = a.objs.filter(function (o) { return o.type === 'patio' && o.surface !== 'bare' && o.surface !== 'mulch'; }), beds = a.objs.filter(function (o) { return o.type === 'bed' && o.kind !== 'pot'; });
    var lows = beds.filter(function (b) { return b.ground && b.ground.wet; }).map(function (b) { return { pts: b.pts, c: a.mid(b.pts), far: Math.max.apply(null, b.pts.map(function (p) { var c = a.mid(b.pts); return Math.hypot(p[0] - c[0], p[1] - c[1]); })), dip: b.ground.wet === 'days' && b.ground.fix === 'fill' ? 0 : b.ground.wet === 'days' ? b.ground.dip || 4 : 2 }; });
    for (i = 0; i < n; i++) {
      var p = [R.x + (i % R.n + 0.5) * R.cell, R.y + ((i / R.n | 0) + 0.5) * R.cell], hit = function (o) { return a.inside(p, o.pts); };
      soak[i] = S[0] * IN / 3600; suck[i] = a.dry ? S[1] * IN : 0; rough[i] = 0.15;
      if (solid.some(hit)) { house[i] = 1; continue; }
      if (hard.some(hit)) { soak[i] = 1e-9; suck[i] = 0; rough[i] = 0.02; }
      beds.forEach(function (b) { if (hit(b)) { rough[i] = 0.24; if (b.kind === 'raised') z[i] += (b.high || 12) * IN; } });
      lows.forEach(function (q) { if (a.inside(p, q.pts)) z[i] -= q.dip * IN * Math.max(0.35, 1 - Math.hypot(p[0] - q.c[0], p[1] - q.c[1]) / (q.far * 1.4)); }); // someone who's seen water sit there knows better than the height map
    }
    return { z: z, w: R.n, h: R.n, cell: R.side * FT / R.n, rain: (STORMS[a.storm] || STORMS.heavy)[1] * IN, duration: 3600, after: 7200, every: 120, dt: 1, soak: soak, suck: suck, rough: rough, building: house };
  }
  // run it off to the side so the page stays quick. on(frame) for each picture, then done(result). Returns a way to stop
  function run(o, on, done, fail) {
    var w = null, src = 'var simulate=' + simulate.toString() + ';onmessage=function(e){var o=e.data;o.onFrame=function(f){postMessage(f,[f.depth.buffer])};var r=simulate(o);r.frames=null;postMessage({done:r})}';
    try { var u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); w = new Worker(u); URL.revokeObjectURL(u); } catch (e) { fail(e); return function () {}; }
    w.onmessage = function (e) { if (e.data.done) { w.terminate(); done(e.data.done); } else on(e.data); }; w.onerror = function (e) { w.terminate(); fail(e); }; w.postMessage(o);
    return function () { w.terminate(); };
  }
  // ---------- saying what happened ----------
  var WAYS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
  function way(x, y) { return WAYS[((Math.round(Math.atan2(y, x) / (Math.PI / 4)) % 8) + 8) % 8]; }
  var WET = 1 * IN; // less than an inch is below what the height map can show
  // a: { R, res, set, objs, inside, lot: outline cells to judge by }
  function tell(a) {
    var R = a.R, d = a.res.depth, B = a.set.building, sx = 0, sy = 0, all = 0, lo = Infinity, hi = -Infinity, i, cellFt = R.cell * R.cell, sit = [], wall = {}, open = 0;
    function at(i) { return [R.x + (i % R.n + 0.5) * R.cell, R.y + ((i / R.n | 0) + 0.5) * R.cell]; }
    var mine = a.lot && a.lot.length > 2 ? a.lot : null;
    for (i = 0; i < d.length; i++) { if (B[i]) continue; var p = at(i); if (mine && !a.inside(p, mine)) continue; sx += a.res.fx[i]; sy += a.res.fy[i]; all += a.res.flow[i]; var g0 = (a.ground || a.set.z)[i]; lo = Math.min(lo, g0); hi = Math.max(hi, g0); }
    a.objs.forEach(function (o) { if (!/^(bed|lawn)$/.test(o.type) || o.kind === 'pot' || o.kind === 'raised') return; var n = 0, wet = 0; for (var i = 0; i < d.length; i++) if (!B[i] && a.inside(at(i), o.pts)) { n++; if (d[i] >= WET) wet++; } if (wet * cellFt >= 20 || n && wet / n > 0.4) sit.push(o); });
    var home = a.home; if (home) for (i = 0; i < d.length; i++) if (!B[i] && d[i] >= WET) { var q = at(i), near = home.pts.reduce(function (m, p, k) { return Math.min(m, a.seg(q, p, home.pts[(k + 1) % home.pts.length])); }, Infinity); if (near <= 5) { var c = a.mid(home.pts), s = way(q[0] - c[0], q[1] - c[1]); wall[s] = (wall[s] || 0) + cellFt; } }
    for (i = 0; i < d.length; i++) { if (B[i] || d[i] < WET) continue; var z = at(i); if (mine && !a.inside(z, mine) || a.objs.some(function (o) { return /^(bed|lawn)$/.test(o.type) && a.inside(z, o.pts); })) continue; open += cellFt; }
    return { drop: (hi - lo) / FT, own: !!mine, beds: a.objs.filter(function (o) { return /^(bed|lawn)$/.test(o.type) && o.kind !== 'pot' && o.kind !== 'raised'; }).length, way: all && Math.hypot(sx, sy) / all > 0.3 ? way(sx, sy) : '', sit: sit, wall: Object.keys(wall).filter(function (k) { return wall[k] >= 20; }), open: open >= 40 };
  }
  // ---------- pictures ----------
  // how wet a cell looks: 0 nothing, 1 damp, 2 shallow, 3 deeper
  function level(m) { var i = m / IN; return i < 0.12 ? 0 : i < 1 ? 1 : i < 3 ? 2 : 3; }
  function paint(cv, depth, n, B, rgb) { // one pixel a cell, blended between shades so moving water doesn't flicker
    cv.width = cv.height = n; var x = cv.getContext('2d'), im = x.createImageData(n, n);
    for (var i = 0; i < n * n; i++) { if (B[i]) continue; var v = depth[i] / IN; if (v < 0.04) continue; var k = v < 1 ? 0 : v < 3 ? 1 : 2, c = rgb[k], a = v < 0.12 ? 40 : v < 1 ? 70 + 70 * v : v < 3 ? 180 : 225; im.data.set([c[0], c[1], c[2], a], i * 4); }
    x.putImageData(im, 0, 0); return cv;
  }
  function arrows(res, R, B) { // a few arrows where the most water passes: [x, y, dx, dy, size 0 to 1], in feet
    var L = [], st = 4, most = 0; for (var y = 0; y < R.n; y += st) for (var x = 0; x < R.n; x += st) { var fx = 0, fy = 0, ok = 0; for (var j = 0; j < st; j++) for (var i = 0; i < st; i++) { var k = (y + j) * R.n + x + i; if (k < res.flow.length && !B[k]) { fx += res.fx[k]; fy += res.fy[k]; ok++; } }
      var m = Math.hypot(fx, fy); if (ok < st * st * 0.75 || !m) continue; most = Math.max(most, m); L.push([R.x + (x + st / 2) * R.cell, R.y + (y + st / 2) * R.cell, fx / m, fy / m, m]); }
    L.forEach(function (q) { q[4] = Math.sqrt(q[4] / most); }); return L.filter(function (q) { return q[4] > 0.12; });
  }
  g.YardRain = { grid: grid, read: read, url: url, simulate: simulate, reach: reach, spot: spot, setup: setup, run: run, tell: tell, level: level, paint: paint, arrows: arrows, STORMS: STORMS, SOAK: SOAK, N: N };
  if (typeof module !== 'undefined') module.exports = g.YardRain;
})(typeof window !== 'undefined' ? window : globalThis);
