// Sun exposure for every spot in the yard. Pure math, no page access; needs SkyMath (sun position, sky picture geometry) and YardMath.
// Feet throughout: x east, y south, z up. A "pass" value is the share of direct sun that gets through, 0 to 1.
(function (g) {
  'use strict';
  var D = Math.PI / 180, K = g.SkyMath, Y = g.YardMath;
  var LEAFY = 0.1, BARE = 0.6; // sun getting through a tree crown with and without leaves
  var PLANT_Z = 1, PHONE_Z = 4.5; // height of a low plant, and of a phone held for a scan

  function guessHeight(o) { return o.type === 'tree' ? Math.min(60, Math.max(10, o.r * 2 * 1.2)) : o.type === 'fence' ? o.tall : 18; }
  function leafOn(month, south) { return south ? month >= 10 || month <= 5 : month >= 4 && month <= 11; }

  // Things that cast shade, ready for fast testing. heights: id -> feet.
  function solids(objs, heights) {
    return objs.filter(function (o) { return o.type === 'tree' || o.type === 'house' || o.type === 'fence'; }).map(function (o) {
      var h = o.type === 'fence' ? o.tall : o.tall || heights[o.id] || guessHeight(o);
      if (o.type === 'tree') return { id: o.id, tree: true, green: !!o.evergreen, x: o.x, y: o.y, r: o.r, h: h, rad: o.r };
      var x = 0, y = 0, rad = 0; o.pts.forEach(function (p) { x += p[0] / o.pts.length; y += p[1] / o.pts.length; });
      o.pts.forEach(function (p) { rad = Math.max(rad, Math.hypot(p[0] - x, p[1] - y)); });
      return { id: o.id, wall: true, open: o.type === 'fence', pts: o.pts, x: x, y: y, h: h, rad: rad };
    });
  }
  // How much sun gets past one solid, from point (x, y, z) toward unit direction d = [east, south, up].
  function passOne(s, x, y, z, d, leaves) {
    var hx = d[0], hy = d[1], flat = Math.hypot(hx, hy), ox = s.x - x, oy = s.y - y;
    if (flat < 1e-6) flat = 1e-6;
    var ux = hx / flat, uy = hy / flat, along = ox * ux + oy * uy, side = Math.abs(ox * uy - oy * ux), up = d[2] / flat;
    if (side > s.rad || along < -s.rad) return 1;
    if (z + up * Math.max(0, along - s.rad) > s.h) return 1; // already above it by the time the ray gets there
    if (s.tree) {
      // crown: an egg from a quarter of the way up to the top
      var c = s.h * 0.625, b = s.h * 0.375, k = s.r / b, dz = (c - z) * k, vz = d[2] * k;
      var A = hx * hx + hy * hy + vz * vz, B = ox * hx + oy * hy + dz * vz, C = ox * ox + oy * oy + dz * dz - s.r * s.r, q = B * B - A * C;
      if (q <= 0 || B + Math.sqrt(q) <= 0) return 1;
      return s.green || leaves ? LEAFY : BARE;
    }
    var n = s.pts.length, m = s.open ? n - 1 : n, near = Infinity;
    for (var i = 0; i < m; i++) {
      var p = s.pts[i], w = s.pts[(i + 1) % n], ax = p[0] - x, ay = p[1] - y, ex = w[0] - p[0], ey = w[1] - p[1], den = ux * ey - uy * ex;
      if (Math.abs(den) < 1e-9) continue;
      var t = (ax * ey - ay * ex) / den, v = (ax * uy - ay * ux) / den;
      if (t > 0 && v >= 0 && v <= 1 && t < near) near = t;
    }
    return near < Infinity && z + up * near < s.h ? 0 : 1;
  }
  function pass(list, x, y, z, d, leaves, skip) {
    var p = 1;
    for (var i = 0; i < list.length && p > 0.001; i++) if (i !== skip) p *= passOne(list[i], x, y, z, d, leaves);
    return p;
  }
  function toward(alt, az) { var c = Math.cos(alt * D); return [c * Math.sin(az * D), -c * Math.cos(az * D), Math.sin(alt * D)]; }

  // What a scan saw in a direction: 1 sky, 0 blocked, null not seen. eye = { W, H, px (brightness), cam }
  function saw(eye, alt, az) {
    var p = K.skyToPixel(alt, az, { W: eye.W, H: eye.H, heading: eye.cam.heading, mirror: eye.cam.mirror, lens: eye.cam.lens });
    if (!p.inView) return null;
    var v = eye.px[Math.floor(p.y) * eye.W + Math.floor(p.x)];
    return v > 119 && v < 137 ? null : v > 128 ? 1 : 0;
  }

  // Heights nobody typed in, worked out from how high each thing reaches in the scans.
  function fitHeights(objs, eyes) {
    var fit = {}, dirs = [], a, z;
    for (a = 2; a < 86; a += 3) for (z = 0; z < 360; z += 3) dirs.push({ alt: a, az: z, d: toward(a, z), w: Math.cos(a * D) });
    var views = eyes.map(function (e) { return dirs.map(function (q) { return saw(e, q.alt, q.az); }); });
    for (var round = 0; round < 2; round++) solids(objs, fit).forEach(function (s, k, list) {
      var o = objs.find(function (q) { return q.id === s.id; });
      if (o.type === 'fence' || o.tall) return;
      var tests = [];
      eyes.forEach(function (e, i) {
        var dist = Math.hypot(s.x - e.x, s.y - e.y);
        if (dist > 120 + s.rad || dist < s.rad * 0.6) return; // too far to matter, or standing under it
        var to = Math.atan2(s.x - e.x, -(s.y - e.y)) / D, half = dist > s.rad ? Math.asin(s.rad / dist) / D : 90;
        dirs.forEach(function (q, j) {
          var off = Math.abs(((q.az - to) % 360 + 540) % 360 - 180);
          if (off > half || views[i][j] == null) return;
          tests.push({ e: e, q: q, v: views[i][j], rest: pass(list, e.x, e.y, PHONE_Z, q.d, e.leaves, k) });
        });
      });
      if (tests.length < 25) return;
      var start = guessHeight(o), best = null, score = Infinity, first = 0;
      for (var h = o.type === 'house' ? 9 : 6; h <= (o.type === 'house' ? 40 : 80); h += h < 30 ? 1.5 : 3) {
        var t = Object.assign({}, s, { h: h }), err = 0;
        tests.forEach(function (c) { var m = c.rest * passOne(t, c.e.x, c.e.y, PHONE_Z, c.q.d, c.e.leaves) - c.v; err += m * m * c.q.w; });
        err = err / tests.length + 0.02 * Math.pow(Math.log(h / start), 2); // lean gently toward an ordinary height
        if (Math.abs(h - start) < 1.6) first = err;
        if (err < score) { score = err; best = h; }
      }
      if (best != null && (!first || first - score > 0.002)) { fit[s.id] = best; s.h = best; }
    });
    return fit;
  }

  // Sun positions every 15 minutes on the 15th of each month.
  function sunTimes(lat, lon, year) {
    var out = [];
    for (var m = 1; m <= 12; m++) for (var t = 7.5; t < 1440; t += 15) {
      var p = K.solarPosition(K.dateFromSolarTime(year, m, 15, t / 60, lon), lat, lon);
      if (p.altitude > 0) out.push({ m: m - 1, alt: p.altitude, az: p.azimuth, d: toward(p.altitude, p.azimuth), leaves: leafOn(m, lat < 0) });
    }
    return out;
  }
  // For each scan and each sun time: how far off the drawing alone was.
  function misses(list, eyes, times) {
    return eyes.map(function (e) { return times.map(function (t) { var v = saw(e, t.alt, t.az); return v == null ? null : v - pass(list, e.x, e.y, PHONE_Z, t.d, e.leaves); }); });
  }
  // Hours of sun in each month at one spot. leave: index of a scan to ignore, for checking the model against it.
  // later: things planned but not there yet. The scans can't have seen them, so they shade the corrected answer.
  function hoursAt(x, y, z, list, times, eyes, miss, leave, later) {
    var h = new Float32Array(12), w = eyes.map(function (e, i) { return i === leave ? 0 : 1 / (Math.pow(e.x - x, 2) + Math.pow(e.y - y, 2) + 25); });
    // skip solids that are too low from here to block even the lowest useful sun
    var close = list.filter(function (s) { var d = Math.hypot(s.x - x, s.y - y) - s.rad; return d <= 0 || (s.h - z) / d > 0.02; });
    for (var i = 0; i < times.length; i++) {
      var t = times[i], p = pass(close, x, y, z, t.d, t.leaves), up = 0, down = 1 / 1600; // far from any scan the drawing decides
      for (var k = 0; k < eyes.length; k++) { var r = miss[k][i]; if (w[k] && r != null) { up += w[k] * r; down += w[k]; } }
      p = Math.min(1, Math.max(0, p + up / down));
      if (later && later.length && p > 0) p *= pass(later, x, y, z, t.d, t.leaves);
      h[t.m] += p * 0.25;
    }
    return h;
  }
  function average(h, months) { return months.reduce(function (n, m) { return n + h[m - 1]; }, 0) / months.length; }
  function growing(south) { return south ? [10, 11, 12, 1, 2, 3] : [4, 5, 6, 7, 8, 9]; }

  // Compare the map with what each scan measured, using only the sky that scan could see and the leaves on the trees that day.
  // alone false: predict each scan's spot from the drawing and the other scans. alone true: from the drawing by itself.
  function check(eyes, times, list, miss, south, alone) {
    if (eyes.length < (alone ? 1 : 2)) return null;
    var ms = growing(south), d = eyes.map(function (e, i) {
      var real = new Float32Array(12), seen = [], T = [];
      times.forEach(function (t, k) { var v = saw(e, t.alt, t.az); if (v == null) return; real[t.m] += v * 0.25; seen.push(k); T.push(Object.assign({}, t, { leaves: e.leaves })); });
      var M = alone ? [] : miss.map(function (row) { return seen.map(function (k) { return row[k]; }); });
      return { name: e.name, off: average(hoursAt(e.x, e.y, PHONE_Z, list, T, alone ? [] : eyes, M, i), ms) - average(real, ms) };
    });
    return { mean: d.reduce(function (n, q) { return n + Math.abs(q.off); }, 0) / d.length, worst: d.reduce(function (a, b) { return Math.abs(b.off) > Math.abs(a.off) ? b : a; }), all: d };
  }

  // The part of the map to color: inside the property line if it goes all the way around, otherwise around what is in the yard.
  // The house these yard points belong to: the nearest one, if it's within 60 ft.
  function home(objs, P) {
    var best = null, d = 60; objs.forEach(function (o) { if (o.type !== 'house') return; var xs = o.pts.map(function (p) { return p[0]; }), ys = o.pts.map(function (p) { return p[1]; }), a = Math.min.apply(null, xs), b = Math.max.apply(null, xs), c = Math.min.apply(null, ys), e = Math.max.apply(null, ys);
      P.forEach(function (p) { var q = Math.hypot(Math.max(a - p[0], 0, p[0] - b), Math.max(c - p[1], 0, p[1] - e)); if (q < d || q === d && !best) { d = q; best = o; } }); }); return best;
  }
  function region(objs) {
    var lot = objs.filter(function (o) { return o.type === 'line' && o.loop; }).map(function (o) { return o.pts; }), P = [];
    if (lot.length) lot.forEach(function (p) { P = P.concat(p); });
    else {
      objs.forEach(function (o) { if (o.type === 'scan') P.push([o.x - 25, o.y - 25], [o.x + 25, o.y + 25]); else if (o.type === 'bed' || o.type === 'lawn') P = P.concat(o.pts); else if (o.type === 'fence' || o.type === 'line' || o.type === 'patio') P = P.concat(o.pts); });
      if (!P.length) objs.filter(function (o) { return o.type === 'house'; }).slice(0, 1).forEach(function (o) { P = P.concat(o.pts.map(function (p) { return [p[0] - 40, p[1] - 40]; }), o.pts.map(function (p) { return [p[0] + 40, p[1] + 40]; })); });
      else { var own = home(objs, P); if (own) P = P.concat(own.pts.map(function (p) { return [p[0] - 24, p[1] - 24]; }), own.pts.map(function (p) { return [p[0] + 24, p[1] + 24]; })); } // the ground around the house is yard too
      if (!P.length) return null;
    }
    var xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), pad = lot.length ? 0 : 6;
    var x0 = Math.min.apply(null, xs) - pad, y0 = Math.min.apply(null, ys) - pad, w = Math.max.apply(null, xs) + pad - x0, h = Math.max.apply(null, ys) + pad - y0;
    var cell = Math.max(2, Math.sqrt(w * h / 11000));
    return { x: x0, y: y0, cell: cell, nx: Math.max(1, Math.ceil(w / cell)), ny: Math.max(1, Math.ceil(h / cell)), lot: lot };
  }

  g.SunModel = { solids: solids, passOne: passOne, pass: pass, toward: toward, saw: saw, fitHeights: fitHeights, guessHeight: guessHeight, sunTimes: sunTimes, misses: misses, hoursAt: hoursAt, average: average, growing: growing, check: check, home: home, region: region, leafOn: leafOn, PLANT_Z: PLANT_Z, PHONE_Z: PHONE_Z };
})(typeof window !== 'undefined' ? window : globalThis);
