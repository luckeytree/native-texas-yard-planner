// Fills a bed with plants that fit its sun, soil and size: tall ones at the back, each kind grouped, something in bloom for as long as possible.
// Pure rules, no page access. Same input and roll, same answer.
(function (g) {
  'use strict';
  var Y = g.YardMath;
  function dice(n) { n = (n * 7919 + 13) % 2147483647 || 7; return function () { return (n = (n * 16807) % 2147483647) / 2147483647; }; }
  function inBloom(p, m) { return p.bloom[0] <= p.bloom[1] ? m >= p.bloom[0] && m <= p.bloom[1] : m >= p.bloom[0] || m <= p.bloom[1]; } // pansies bloom through the new year
  function form(p) { return p.grass ? 'grass' : p.kind === 'shrub' ? 'shrub' : p.cover ? 'cover' : 'flower'; }
  function edge(q, pts) { var d = Infinity; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length], x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y, t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * y) / L)) : 0; d = Math.min(d, Y.dist(q, [a[0] + t * x, a[1] + t * y])); } return d; }
  function toLine(q, L) { var d = Infinity; for (var i = 0; i + 1 < L.length; i++) d = Math.min(d, edge(q, [L[i], L[i + 1]])); return d; }

  // Points on a half-foot grid inside the bed, with how far each is from the edge and from whatever stands behind the bed.
  function survey(pts, backs) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), st = Math.max(0.5, Math.sqrt((x1 - x0) * (y1 - y0)) / 60), P = [], wide = 0;
    for (var y = y0 + st / 2; y < y1; y += st) for (var x = x0 + st / 2; x < x1; x += st) if (Y.inside([x, y], pts)) { var e = edge([x, y], pts); wide = Math.max(wide, e); P.push({ p: [x, y], e: e }); }
    var back = null, near = 8; // a wall or fence within 8 ft of the bed's middle edge counts as its back
    (backs || []).forEach(function (L) { var d = Math.min.apply(null, P.map(function (q) { return toLine(q.p, L); })); if (d < near) { near = d; back = L; } });
    if (back) { var D = P.map(function (q) { return toLine(q.p, back); }), a = Math.min.apply(null, D), b = Math.max.apply(null, D); P.forEach(function (q, i) { q.deep = b > a ? 1 - (D[i] - a) / (b - a) : 0.5; }); }
    else P.forEach(function (q) { q.deep = wide ? q.e / wide : 0.5; });
    return { P: P, wide: wide * 2, back: !!back };
  }

  // How far a plant is from the light it wants, in hours. 0 means it's happy.
  function off(p, h) { return h < p.sun[0] ? p.sun[0] - h : h >= p.sun[1] ? h - p.sun[1] + 0.01 : 0; }
  function share(p, spots) { return spots.filter(function (h) { return off(p, h) <= 0.25; }).length / spots.length; }
  // o: { spots (hours at points across the bed) and sunAt(x, y) when the sun map knows them, texas (no lookup yet, but it's in North Texas) }
  // o: { pts, list, sun (hours or null), place, inGround, tallest, natives, backs, roll }
  // Thorns, spines, prickles, or leaves that end in a point. From each plant's own warnings.
  var SHARP = {}; 'texaslantana paleyucca agarita mexplum dewberry arkansasyucca osageorange mesquite whitebrush fragrantmimosa coralbean texassotol sacahuista twistleafyucca pricklypear claretcup lacecactus centuryplant huisache gulfcordgrass loblolly burford rose blackberry stsmallcolor stberry stagave stsago stcitrus stvine stsucculent'.split(' ').forEach(function (k) { SHARP[k] = 1; });
  function fits(p, o) {
    var why = [];
    if (p.standin) return o.sun != null && off(p, o.sun) ? [o.sun < p.sun[0] ? 'most of these need more sun' : 'most of these need more shade'] : why; // a whole group at once, so light is all we can judge
    if (o.spots && o.spots.length ? share(p, o.spots) < 0.25 : o.sun != null && off(p, o.sun)) why.push(o.sun < p.sun[0] ? 'needs more sun' : 'needs more shade'); // a bed with a sunny end and a shady end can hold both kinds
    g.YardPlace.doubts(p, o.place, o.inGround).forEach(function (t) { why.push(t); });
    if (g.YardGround && o.inGround) g.YardGround.doubts(p, o.ground, o.rock).forEach(function (t) { why.push(t); });
    var n = g.YardPlace.native(p, o.place).is; if (o.natives && (n !== 'yes' && n !== 'state')) why.push('not native here');
    if (o.safe && (p.tox || p.maybeTox)) why.push('toxic if eaten');
    if (o.gentle && SHARP[p.key]) why.push('thorny or sharp');
    if (o.tallest && p.tall > o.tallest) why.push('too tall');
    if (o.pot && g.YardPots) g.YardPots.doubts(p, o.pot).forEach(function (t) { why.push(t); });
    if (o.skip && o.skip.indexOf(p.key) >= 0) why.push('you said not to suggest it');
    return why;
  }
  function look(o) { return g.YardStyles && o.style ? g.YardStyles.get(o.style) : null; }
  function able(p, o, wide) { var Z = look(o); if (Z && (!Z.share[g.YardStyles.role(p)] || Z.tidy && (p.runs || p.kind !== 'shrub' && p.tall > Math.max(1.5, wide * 0.67)))) return false; return !p.vine && !p.adapted && !p.byHand && (!o.theme || g.YardGardens.allows(o.theme, p)) && (!o.pot || g.YardPots.suits(p)) && !fits(p, o).length && p.gap <= Math.max(1.5, wide * 1.15); }
  // have and gone: replace one plant. have are the kinds staying, gone is the one leaving, and only its replacement comes back.
  function pick(o, wide, have, gone) {
    var area = Y.area(o.pts), want = area < 6 ? 1 : area < 20 ? 2 : area < 45 ? 3 : area < 90 || o.theme === 'tidy' ? 4 : area < 180 ? 5 : area < 350 ? 6 : 7, R = dice((o.roll || 0) * 101 + 17), got = [], months = {}, Z = look(o), spots = o.spots && o.spots.length ? o.spots : null, open = spots ? spots.map(function () { return true; }) : null;
    if (Z && area >= 20) want = Z.kinds[area < 50 ? 0 : area <= 150 ? 1 : 2]; var count = {}, first = null;
    var pool = o.list.filter(function (p) { return able(p, o, wide); }).map(function (p) { return { p: p, luck: R() * (o.roll ? 4 : 1.6) }; });
    function take(p) { got.push(p); if (Z) { var j = g.YardStyles.role(p); count[j] = (count[j] || 0) + 1; if (!first && !p.grass && !p.bloomWord) first = p; } if (spots) spots.forEach(function (h, i) { if (!off(p, h)) open[i] = false; }); if (form(p) !== 'grass') for (var m = p.bloom[0]; m <= p.bloom[1]; m++) months[m] = 1; }
    if (have) { have.forEach(take); if (spots) open = spots.map(function () { return true; }); want = have.length + 1; pool = pool.filter(function (c) { return c.p !== gone && have.indexOf(c.p) < 0; }); }
    while (got.length < want && pool.length) {
      pool.forEach(function (c) {
        var p = c.p, f = form(p), same = got.filter(function (q) { return form(q) === f; }).length, n = g.YardPlace.native(p, o.place).is, fresh = 0;
        if (f !== 'grass') for (var m = p.bloom[0]; m <= p.bloom[1]; m++) if (!months[m]) fresh++;
        c.score = c.luck + (n === 'yes' ? 3 : n === 'state' ? 1.5 : n === 'near' ? -1.5 : 0) + Math.min(4, fresh) * 0.6 - same * (f === 'flower' ? 0.7 : 2.2) + (f === 'grass' && !same && want > 2 ? 2 : 0) + (f === 'shrub' && !same && area > 60 ? 1.6 : f === 'shrub' && area < 40 ? -2 : 0);
        if (g.YardGround && o.inGround) c.score += g.YardGround.score(p, o.ground);
        if (Z) c.score += styled(p, Z, count, want, got, first, wide);
        if (o.theme) c.score += 6 * g.YardGardens.likes(o.theme, p); // what they asked for comes first, after what will live here
        if (o.inGround && g.YardPlace.soilHere(o.place) === 'clay' && !(o.ground && o.ground.wet) && g.YardPlace.wary(p)) c.score -= 3; // it wants soil that drains, so something at home in clay comes first
        if (p.runs) c.score -= area < 120 ? 2.5 : 1.2; // takes over a small tended bed
        if (area < 30 && p.tall > 5) c.score -= 3; // towers over a small bed
        if (p.annual) c.score -= area < 60 ? 1.5 : 0.2; // leaves a gap once it's gone, which a bigger bed can hide
        if (area > 150 && f !== 'shrub' && p.gap <= 1) c.score -= (area > 300 ? 2.5 : 1) + (area > 300 ? 4 : 1.5) * got.filter(function (q) { return q.gap <= 1; }).length; // one plant per square foot adds up fast in a big bed
        if (n === 'unknown' && o.texas) c.score += (p.ntx === 'yes' ? 3 : 0) - (o.inGround && p.ground && p.ground.indexOf('clay') < 0 ? 2.5 : 0); // nothing looked up yet: lean toward North Texas natives that take clay
        if (spots) c.score += 4 * spots.filter(function (h, i) { return open[i] && !off(p, h); }).length / spots.length + 2 * share(p, spots); // cover the parts of the bed nothing suits yet
        else if (o.sun != null) c.score -= Math.max(0, p.sun[0] - o.sun + 0.5) * 2; // right at the edge of what it takes
        if (gone) c.score += (f === form(gone) ? 3 : 0) - Math.abs(Math.log(p.gap / gone.gap)) * 3 - Math.abs(p.tall - gone.tall) * 0.8; // it has to fit the same spots
        got.forEach(function (q) { if ((q.pairs || []).some(function (r) { return r[0] === p.key; }) || (p.pairs || []).some(function (r) { return r[0] === q.key; })) c.score += 0.8; });
      });
      pool.sort(function (a, b) { return b.score - a.score || (a.p.key < b.p.key ? -1 : 1); });
      take(pool.shift().p);
    }
    return got;
  }
  function fillIn(o, S, out, low, join) { // join: carry on the group already growing next to the gap
    // Bare patches the rows missed, mostly in corners and narrow beds: fill each with whichever kind stands nearest and suits it.
    S.P.forEach(function (c) {
      var lit = o.sunAt ? o.sunAt(c.p[0], c.p[1]) : null, best = null, d = Infinity;
      (join ? out.filter(function (w) { return form(w.f) !== 'shrub' && Math.abs(w.x - c.p[0]) < 4 && Math.abs(w.y - c.p[1]) < 4; }).map(function (w) { return { p: [w.x, w.y], k: w.k, f: w.f }; }) : low).forEach(function (s) { var m = Math.min(1, s.f.gap * 0.4, S.wide * 0.2); if (c.e < m * 0.7 || lit != null && off(s.f, lit) > 0.25) return; var e = Y.dist(s.p, c.p); if (e >= d) return; if (out.some(function (w) { return Y.dist([w.x, w.y], c.p) < (s.f.gap + w.f.gap) * 0.45; })) return; d = e; best = s; });
      if (best) out.push({ k: best.k, x: c.p[0], y: c.p[1], f: best.f });
    });
  }
  function finish(o, out, order) {
    if (o.fill === 'open') { // wider gaps: drop plants that stand too close to one already kept, so the rest can grow into the space
      var kept = []; out.forEach(function (q) { if (form(q.f) === 'shrub' || !kept.some(function (w) { return w.k === q.k && Y.dist([w.x, w.y], [q.x, q.y]) < q.f.gap * 1.45; })) kept.push(q); }); out = kept;
    } else if (o.fill === 'start') { // a few of each, standing together
      out = order.reduce(function (L, p) {
        var A = out.filter(function (q) { return q.k === p.key; }); if (form(p) === 'shrub') return L.concat(A.slice(0, 1)); if (!A.length) return L;
        var cx = A.reduce(function (n, q) { return n + q.x; }, 0) / A.length, cy = A.reduce(function (n, q) { return n + q.y; }, 0) / A.length, c = A.slice().sort(function (a, b) { return Y.dist([a.x, a.y], [cx, cy]) - Y.dist([b.x, b.y], [cx, cy]); })[0];
        return L.concat(A.sort(function (a, b) { return Y.dist([a.x, a.y], [c.x, c.y]) - Y.dist([b.x, b.y], [c.x, c.y]); }).slice(0, p.gap > 1.7 ? 3 : 5));
      }, []);
    }
    return out.map(function (q) { return { k: q.k, x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 }; });
  }
  var RING = ['red', 'orange', 'yellow', 'green', 'blue', 'pink'];
  function styled(p, Z, count, want, got, first, wide) { // how much this look wants this plant next
    var j = g.YardStyles.role(p), n = Math.max(-1.5, Math.min(1, Z.share[j] * want - (count[j] || 0))) * 4, W = (g.PlantWild || {})[p.key], hue = g.YardGardens.hue(p), blooms = !p.grass && !p.bloomWord;
    if (j !== 'shrub') n -= Math.max(0, p.tall - Math.max(2, wide * 0.67)); // tall plants crowd a narrow bed
    if (Z.hue && first && blooms && hue !== g.YardGardens.hue(first) && hue !== 'white' && hue !== 'green') n -= 3; // one flower color
    if (Z.stretch && first && blooms) { var a = RING.indexOf(hue), b = RING.indexOf(g.YardGardens.hue(got.filter(function (q) { return !q.grass && !q.bloomWord; }).pop())); if (a >= 0 && b >= 0) n += [1.2, 1.2, 0, -1][Math.min(Math.abs(a - b), 6 - Math.abs(a - b))]; } // neighbors on the color wheel run together
    if (Z.tidy) n += (blooms ? Math.min(6, (p.bloom[1] - p.bloom[0] + 13) % 12) * 0.25 : 0) - (p.annual ? 2 : 0);
    if (p.gap < 1 && want > 5) n -= 3; // hundreds of tiny plants
    if (Z.open && j === 'shrub' && count.shrub) n -= 10; if (Z.open && j === 'shrub') n += Math.min(p.gap, wide * 0.6) * 0.6; // the main plant has to hold the eye
    if (Z.wild && W) n += /[scu]/.test(W.w) ? 1.2 : 0; if (Z.base && p.annual) n -= 1; return n;
  }
  // Set a bed out in one of the looks in styles.js. Two ways to plant: groups with something running between them, or an area for each kind.
  function compose(o, kinds, S, Z) {
    var R = dice(Math.round(Y.area(o.pts) * 10) + (o.roll || 0) * 37 + 3), ROLE = g.YardStyles.role, P = S.P, area = Y.area(o.pts), out = [], order = kinds.slice().sort(function (a, b) { return b.tall - a.tall || (a.key < b.key ? -1 : 1); });
    if (!P.length) return []; if (area < 12) return null;
    var cx = 0, cy = 0, xx = 0, xy = 0, yy = 0; P.forEach(function (q) { cx += q.p[0] / P.length; cy += q.p[1] / P.length; }); P.forEach(function (q) { var x = q.p[0] - cx, y = q.p[1] - cy; xx += x * x; xy += x * y; yy += y * y; });
    var turn = Math.atan2(2 * xy, xx - yy) / 2, u = [Math.cos(turn), Math.sin(turn)], T = P.map(function (q) { return (q.p[0] - cx) * u[0] + (q.p[1] - cy) * u[1]; }), t0 = Math.min.apply(null, T), t1 = Math.max.apply(null, T), flip = R() < 0.5;
    var tilt = turn + (Z.slant || 0) * (flip ? 1 : -1), a = [Math.cos(tilt), Math.sin(tilt)], st = Z.stretch || 1; P.forEach(function (q, i) { q.t = t1 > t0 ? (T[i] - t0) / (t1 - t0) : 0.5; });
    function away(p, q) { var x = p[0] - q[0], y = p[1] - q[1], f = (x * a[0] + y * a[1]) / st, h = y * a[0] - x * a[1]; return Math.sqrt(f * f + h * h); }
    var share = {}, many = {}, all = 0; order.forEach(function (p) { var j = ROLE(p); many[j] = (many[j] || 0) + 1; }); order.forEach(function (p) { var j = ROLE(p); share[p.key] = Z.share[j] / many[j]; all += share[p.key]; }); order.forEach(function (p) { share[p.key] /= all; });
    var low = Math.min.apply(null, order.map(function (p) { return p.tall; })), high = Math.max.apply(null, order.map(function (p) { return p.tall; })), rank = {}; order.forEach(function (p, i) { rank[p.key] = order.length > 1 ? (0.88 - 0.76 * i / (order.length - 1)) * 0.6 + (high > low ? 0.12 + 0.76 * (p.tall - low) / (high - low) : 0.5) * 0.4 : 0.5; });
    function dark(p, q) { return o.sunAt ? off(p, o.sunAt(q[0], q[1])) : 0; }
    function room(p, x, y, k) { var m = Math.min(1, p.gap * 0.4, S.wide * 0.2); return Y.inside([x, y], o.pts) && edge([x, y], o.pts) >= m * 0.7 && dark(p, [x, y]) <= 1 && !out.some(function (w) { return Y.dist([w.x, w.y], [x, y]) < (p.gap + w.f.gap) * k; }); }
    function put(p, x, y) { out.push({ k: p.key, x: x, y: y, f: p }); }
    var seeds = [];
    function seed(p, n, of, at) { // the best open spot for one more group: right depth, right light, away from its own kind
      var best = null, b = Infinity, size = Math.max(2.2, Math.sqrt(area / Math.max(3, order.length * 1.6))), shrub = ROLE(p) === 'shrub';
      for (var i = 0; i < 160; i++) {
        var q = P[Math.floor(R() * P.length)]; if (shrub && q.e < Math.min(p.gap * 0.42, S.wide * 0.4)) continue; if (Z.tidy && p.tall > 2 && !shrub && (S.back ? (1 - q.deep) * S.wide : q.e) < Math.min(1.5, S.wide * 0.25)) continue;
        var cost = Math.abs(q.deep - (at ? at[1] : rank[p.key])) * Z.depth + dark(p, q.p) * 8 + (at ? Math.abs(q.t - at[0]) * 6 : Z.even ? Math.abs(q.t - (n + 0.5) / of) * Z.even : 0);
        seeds.forEach(function (s) { cost += (s.k === p.key ? 2.4 : 1) * Math.max(0, 1.6 - Y.dist(s.p, q.p) / size); }); if (cost < b) { b = cost; best = q; }
      }
      if (best) { best = { p: best.p, k: p.key, f: p }; seeds.push(best); } return best;
    }
    var shrubs = order.filter(function (p) { return ROLE(p) === 'shrub'; }), rest = order.filter(function (p) { return ROLE(p) !== 'shrub'; }), foot = function (p) { return p.gap * p.gap * 0.87; };
    shrubs.forEach(function (p, i) {
      var n = Z.how === 'clumps' ? 1 : Math.max(1, Math.min(Z.wild ? 5 : 3, Math.round(share[p.key] * area / foot(p)))); for (var j = 0; j < n; j++) { var s = seed(p, j, n, !i && !j && Z.open ? [flip ? 0.33 : 0.67, 0.55] : null); if (s && dark(p, s.p) <= 1 && !out.some(function (q) { return Y.dist([q.x, q.y], s.p) < (q.f.gap + p.gap) * 0.45; })) put(p, s.p[0], s.p[1]); }
    });
    if (Z.how === 'clumps') {
      var base = Z.base ? rest.filter(function (p) { return ROLE(p) === Z.base; }) : [], groups = rest.filter(function (p) { return base.indexOf(p) < 0; }), left = {}; if (base.length < 1 && Z.base) base = rest.filter(function (p) { return ROLE(p) === 'low'; }); groups = groups.filter(function (p) { return base.indexOf(p) < 0; });
      var spare = area * (1 - (Z.open || 0)); groups.forEach(function (p) { left[p.key] = share[p.key] * spare / foot(p); });
      for (var turnNo = 0; turnNo < 40 && groups.length; turnNo++) { // one group of each kind at a time, odd numbers, until each has its share
        var go = groups.filter(function (p) { return left[p.key] >= (turnNo ? 1.5 : 0); }); if (!go.length) break;
        go.forEach(function (p) {
          var n = p.gap > 2.4 ? 1 : left[p.key] >= 6 && (Z.open ? !turnNo : R() < 0.5) ? (p.gap < 1.3 && Z.open ? 7 : 5) : left[p.key] >= 2 || !turnNo ? 3 : 1, s = seed(p, turnNo, 3), had = out.length; left[p.key] -= n; if (!s) return;
          var w = R() * 6.28, tries = [[0, 0]]; for (var ring = 1; ring < 3; ring++) for (var i = 0; i < 6 * ring; i++) tries.push([Math.cos(w + i * 6.283 / (6 * ring)) * ring * p.gap * 0.96, Math.sin(w + i * 6.283 / (6 * ring)) * ring * p.gap * 0.96]);
          tries.some(function (d) { var x = s.p[0] + d[0], y = s.p[1] + d[1]; if (room(p, x, y, 0.44)) put(p, x, y); return out.length - had >= n; });
        });
      }
      if (base.length) { var g0 = Math.max.apply(null, base.map(function (p) { return p.gap; })) * 0.98, B = base.map(function (p) { return { p: p, n: 0 }; }), xs = o.pts.map(function (p) { return p[0]; }), ys = o.pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), row = 0;
        for (var y = y0 + g0 * 0.4; y < Math.max.apply(null, ys); y += g0 * 0.87, row++) for (var x = x0 + g0 * (row % 2 ? 0.9 : 0.4); x < Math.max.apply(null, xs); x += g0) { var qx = x + (R() - 0.5) * g0 * 0.25, qy = y + (R() - 0.5) * g0 * 0.25; B.sort(function (m, n) { return m.n * n.p.gap * n.p.gap - n.n * m.p.gap * m.p.gap || (m.p.key < n.p.key ? -1 : 1); }).some(function (b) { if (!room(b.p, qx, qy, 0.42)) return false; put(b.p, qx, qy); b.n++; return true; }); }
        fillIn(o, S, out, B.map(function (b) { return { p: [cx, cy], k: b.p.key, f: b.p }; }));
      }
    } else {
      rest.forEach(function (p) { var n = Math.max(1, Math.min(Z.reps + (area > 250 ? 1 : 0), Math.round(share[p.key] * area / (foot(p) * (p.gap > 1.7 ? 2 : 3.5))))); for (var j = 0; j < n; j++) seed(p, j, n); });
      var F = seeds.filter(function (s) { return ROLE(s.f) !== 'shrub'; }), lean = {}, step = Math.max(1, Math.floor(P.length / 700)), Q = P.filter(function (q, i) { return i % step === 0; }), open = 1 - shrubs.reduce(function (n, p) { return n + share[p.key]; }, 0);
      function owner(q, lit) { var best = null, d = Infinity; F.forEach(function (s) { var e = away(s.p, q) + (lean[s.k] || 0) + (lit == null ? 0 : off(s.f, lit) * 12); if (e < d) { d = e; best = s; } }); return best; }
      var lits = Q.map(function (q) { return o.sunAt ? o.sunAt(q.p[0], q.p[1]) : null; });
      for (var pass = 0; F.length && pass < 24; pass++) { var tally = {}; Q.forEach(function (q, i) { var s = owner(q.p, lits[i]); tally[s.k] = (tally[s.k] || 0) + 1 / Q.length; }); rest.forEach(function (p) { lean[p.key] = Math.max(-5, Math.min(5, (lean[p.key] || 0) + ((tally[p.key] || 0) - share[p.key] / open) * 5)); }); } // stretch or shrink each kind's ground toward its share
      var X = o.pts.map(function (p) { return p[0]; }), V = o.pts.map(function (p) { return p[1]; }), ax = Math.min.apply(null, X), bx = Math.max.apply(null, X), ay = Math.min.apply(null, V), by = Math.max.apply(null, V);
      rest.slice().sort(function (m, n) { return n.gap - m.gap; }).forEach(function (p) { var h = p.gap * 0.87, m = Math.min(1, p.gap * 0.4, S.wide * 0.2), r = 0; for (var y = ay + m + ((by - ay - 2 * m) % h) / 2; y <= by; y += h, r++) for (var x = ax + m + ((bx - ax - 2 * m) % p.gap) / 2 + (r % 2 ? p.gap / 2 : 0); x <= bx; x += p.gap) { var qx = x + (R() - 0.5) * p.gap * 0.16, qy = y + (R() - 0.5) * p.gap * 0.16; if (!room(p, qx, qy, 0.38)) continue; var s = owner([qx, qy], o.sunAt ? o.sunAt(qx, qy) : null); if (s && s.k === p.key) put(p, qx, qy); } });
      if (!o.fill) fillIn(o, S, out, F, true);
    }
    return finish(o, out, order.slice().reverse());
  }
  // Where everything goes. Shrubs stand alone, the rest grow in groups around them.
  function arrange(o, kinds, S) {
    var Z = look(o), C = Z && !o.pot ? compose(o, kinds, S, Z) : null; if (C) return C;
    var R = dice(Math.round(Y.area(o.pts) * 10) + (o.roll || 0) * 37 + 3), area = Y.area(o.pts), order = kinds.slice().sort(function (a, b) { return a.tall - b.tall; }), seeds = [], out = [];
    if (!S.P.length) return [];
    if (area < 6) { var c = Y.mid(o.pts); return kinds.slice(0, 1).map(function (p) { return { k: p.key, x: c[0], y: c[1] }; }); }
    var size = Math.max(2.2, Math.sqrt(area / Math.max(3, kinds.length * 1.6)));
    order.forEach(function (p, i) {
      var shrub = form(p) === 'shrub', times = Math.max(1, Math.min(shrub ? 3 : p.gap < 1.4 ? 2 : 4, Math.round(area / kinds.length / (shrub ? Math.max(50, p.gap * p.gap * 4) : 40)))), aim = order.length > 1 ? 0.12 + 0.76 * i / (order.length - 1) : 0.5;
      for (var n = 0; n < times; n++) {
        var best = null, b = Infinity;
        for (var t = 0; t < 140; t++) {
          var q = S.P[Math.floor(R() * S.P.length)]; if (shrub && q.e < Math.min(p.gap * 0.42, S.wide * 0.4)) continue;
          var cost = Math.abs(q.deep - aim) * 5 + (o.sunAt ? off(p, o.sunAt(q.p[0], q.p[1])) * 8 : 0); seeds.forEach(function (s) { var d = Y.dist(s.p, q.p) / size; cost += (s.k === p.key ? 2.4 : 1) * Math.max(0, 1.6 - d); });
          if (cost < b) { b = cost; best = q; }
        }
        if (best) seeds.push({ p: best.p, k: p.key, f: p });
      }
    });
    seeds.filter(function (s) { return form(s.f) === 'shrub' && (!o.sunAt || off(s.f, o.sunAt(s.p[0], s.p[1])) <= 1); }).forEach(function (s) { if (!out.some(function (q) { return Y.dist([q.x, q.y], s.p) < (q.f.gap + s.f.gap) * 0.45; })) out.push({ k: s.k, x: s.p[0], y: s.p[1], f: s.f }); });
    var low = seeds.filter(function (s) { return form(s.f) !== 'shrub'; }), xs = o.pts.map(function (p) { return p[0]; }), ys = o.pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    order.forEach(function (p) {
      if (form(p) === 'shrub') return; var row = 0, gap = p.gap, m = Math.min(1, gap * 0.4, S.wide * 0.2), step = gap * 0.87, H = y1 - y0 - 2 * m, W = x1 - x0 - 2 * m, oy = y0 + m + (H % step) / 2, ox = x0 + m + (W % gap) / 2; // spare room is split between both sides
      for (var y = oy; y <= y1; y += step, row++) for (var x = ox + (row % 2 ? gap / 2 : 0); x <= x1; x += gap) {
        var q = [x + (R() - 0.5) * gap * 0.2, y + (R() - 0.5) * gap * 0.2]; if (!Y.inside(q, o.pts) || edge(q, o.pts) < m * 0.7) continue;
        var best = null, d = Infinity; var lit = o.sunAt ? o.sunAt(q[0], q[1]) : null; low.forEach(function (s) { var e = Y.dist(s.p, q) + (lit == null ? 0 : off(s.f, lit) * 12); if (e < d) { d = e; best = s; } });
        if (best && best.k === p.key && (lit == null || off(p, lit) <= 1) && !out.some(function (w) { return Y.dist([w.x, w.y], q) < (gap + w.f.gap) * (form(w.f) === 'shrub' ? 0.42 : 0.38); })) out.push({ k: p.key, x: q[0], y: q[1], f: p });
      }
    });
    if (!o.fill) fillIn(o, S, out, low);
    return finish(o, out, order);
  }
  function bloomMonths(kinds) { var B = []; for (var m = 1; m <= 12; m++) B.push(kinds.filter(function (p) { return !p.grass && !p.bloomWord && inBloom(p, m); }).map(function (p) { return p.key; })); return B; }
  // What's wrong with a plan: kinds that found no room, months from April to October with no flowers, tall plants standing in front of short ones.
  function faults(used, own, asked, S, Z) {
    if (!own.length) return 99;
    var n = (asked - used.length) * 1.5, B = bloomMonths(used); if (used.length > 2) for (var m = 4; m <= 10; m++) if (!B[m - 1].length) n += Z && Z.hue ? 0.1 : 0.6;
    return n + fronts(used, own, S).length * (Z && Z.how === 'clumps' ? 0.2 : 1);
  }
  // Pairs where the tall kind stands in front of one at least 1.5 ft shorter, by where each kind stands on average
  function fronts(used, own, S) {
    var bad = [];
    if (S.back && used.length > 1) {
      var at = used.map(function (p) { var Q = own.filter(function (q) { return q.k === p.key; }); return { p: p, t: p.tall, d: Q.reduce(function (a, q) { var b = 0.5, d = Infinity; S.P.forEach(function (c) { var e = Math.abs(c.p[0] - q.x) + Math.abs(c.p[1] - q.y); if (e < d) { d = e; b = c.deep; } }); return a + b; }, 0) / Q.length }; });
      at.forEach(function (a, i) { at.slice(i + 1).forEach(function (b) { var hi = a.t > b.t ? a : b, lo = hi === a ? b : a; if (hi.t - lo.t >= 1.5 && hi.d < lo.d - 0.1) bad.push([hi.p, lo.p]); }); });
    }
    return bad;
  }
  function suggest(o) {
    // Some picks find no room, or leave a month with nothing in flower. Plan it a few ways and keep the best; the first wins a tie.
    var S = survey(o.pts, o.backs), top = null, best = Infinity;
    for (var t = 0; t < 6 && best > 0.5; t++) {
      var c = t ? Object.assign({}, o, { roll: (o.roll || 0) + t * 1000 }) : o, K = pick(c, S.wide), A = arrange(c, K, S), U = K.filter(function (p) { return A.some(function (q) { return q.k === p.key; }); }), f = faults(U, A, K.length, S, look(o));
      if (f < best - 0.01) { best = f; top = [A, U]; }
    }
    if (!top[0].length && look(o)) return Object.assign(suggest(Object.assign({}, o, { style: '' })), { plain: true }); // nothing here can make that look
    var own = top[0], used = top[1];
    return { own: own, plants: used.map(function (p) { return p.key; }), back: S.back, bloom: bloomMonths(used) };
  }
  // The best plant to take over from one that's leaving. at: where it stood, so the new one suits the light there.
  function instead(o, have, gone, at) {
    var q = Object.assign({}, o); if (o.sunAt && at.length) { q.spots = at.map(function (p) { return o.sunAt(p.x, p.y); }); q.sun = q.spots.reduce(function (n, h) { return n + h; }, 0) / q.spots.length; }
    return pick(q, survey(o.pts, o.backs).wide, have, gone)[have.length] || null;
  }
  // The best few stand-ins for one plant, for someone who wants to choose. The look and theme give way before the light and soil do.
  function others(o, have, gone, at, n) {
    var L = [], q = Object.assign({}, o); for (var t = 0; t < 2; t++) { while (L.length < n) { q.skip = (o.skip || []).concat(L.map(function (p) { return p.key; })); var p = instead(q, have, gone, at); if (!p) break; L.push(p); } if (L.length >= 2 || !(o.style || o.theme)) break; q.style = q.theme = ''; }
    return L;
  }
  // The tall kinds in front of short ones in a bed someone arranged by hand, and the same plants set out again with the tall ones at the back
  function inFront(o, kinds, own) { return own.length > 600 ? [] : fronts(kinds, own, survey(o.pts, o.backs)); }
  function reorder(o, kinds) {
    var S = survey(o.pts, o.backs), top = null, best = Infinity;
    for (var t = 0; t < 8 && best > 0; t++) { var A = arrange(Object.assign({}, o, { roll: (o.roll || 0) + t * 1000 }), kinds, S); if (!kinds.every(function (p) { return A.some(function (q) { return q.k === p.key; }); })) continue; var f = fronts(kinds, A, S).length; if (f < best) { best = f; top = A; } }
    return top;
  }
  // A plant that flowers in months nothing else does, tucked into a planted bed. Returns { p, n, own, gone: kinds it took room from } or null.
  function fillMonth(o, have, own, gap) {
    var S = survey(o.pts, o.backs), W = Object.assign({}, o, { theme: '' }), L = W.list.filter(function (p) { return have.indexOf(p) < 0 && form(p) !== 'grass' && !p.bloomWord && able(p, W, S.wide) && gap.some(function (m) { return inBloom(p, m); }); }).map(function (p) {
      var n = g.YardPlace.native(p, o.place).is, s = 3 * gap.filter(function (m) { return inBloom(p, m); }).length + (n === 'yes' ? 3 : n === 'state' ? 1.5 : n === 'near' ? -1.5 : n === 'unknown' && o.texas && p.ntx === 'yes' ? 3 : 0) - (p.runs ? 2 : 0) - (p.annual ? 1 : 0) - Math.max(0, p.gap - 2.5) * 1.5;
      if (o.theme && g.YardGardens.allows(o.theme, p)) s += 4 * g.YardGardens.likes(o.theme, p); if (g.YardGround && o.inGround) s += g.YardGround.score(p, o.ground);
      have.forEach(function (q) { if ((q.pairs || []).some(function (r) { return r[0] === p.key; }) || (p.pairs || []).some(function (r) { return r[0] === q.key; })) s += 0.8; }); return { p: p, s: s };
    }).sort(function (a, b) { return b.s - a.s || (a.p.key < b.p.key ? -1 : 1); });
    var gapOf = {}; have.forEach(function (p) { gapOf[p.key] = p.gap; });
    function deep(q) { var b = 0.5, d = Infinity; S.P.forEach(function (c) { var e = Math.abs(c.p[0] - q.x) + Math.abs(c.p[1] - q.y); if (e < d) { d = e; b = c.deep; } }); return b; }
    var D = own.map(deep);
    for (var i = 0; i < Math.min(L.length, 6); i++) {
      var p = L[i].p, aim = have.length ? have.filter(function (q) { return q.tall < p.tall; }).length / have.length : 0.5, most = form(p) === 'shrub' || p.gap > 2.4 ? 1 : p.gap > 1.7 ? 2 : 3;
      var seeds = own.map(function (q, j) { return { q: q, c: Math.abs(D[j] - aim) * 5 + (o.sunAt ? off(p, o.sunAt(q.x, q.y)) * 8 : 0) + (gapOf[q.k] > 2.4 ? 3 : 0) }; }).sort(function (a, b) { return a.c - b.c; });
      for (var j = 0; j < Math.min(seeds.length, 40); j++) for (var n = most; n > 0; n--) {
        var s = seeds[j].q, at = [], near = own.slice().sort(function (a, b) { return Y.dist([a.x, a.y], [s.x, s.y]) - Y.dist([b.x, b.y], [s.x, s.y]); });
        near.some(function (q) { if (at.every(function (w) { return Y.dist([w.x, w.y], [q.x, q.y]) >= p.gap * 0.87; }) && Y.dist([q.x, q.y], [s.x, s.y]) <= p.gap * 2.2 && (!o.sunAt || off(p, o.sunAt(q.x, q.y)) <= 1)) at.push({ k: p.key, x: q.x, y: q.y }); return at.length >= n; }); if (at.length < n) continue;
        var keep = own.filter(function (q) { return at.every(function (w) { return Y.dist([w.x, w.y], [q.x, q.y]) >= (p.gap + (gapOf[q.k] || 1)) * 0.4; }); });
        if (!have.every(function (q) { return keep.some(function (r) { return r.k === q.key; }); })) continue; // never push a whole kind out
        return { p: p, n: at.length, own: keep.concat(at), gone: have.filter(function (q) { return own.filter(function (r) { return r.k === q.key; }).length > keep.filter(function (r) { return r.k === q.key; }).length; }) };
      }
    }
    return null;
  }
  g.YardSuggest = { inFront: inFront, reorder: reorder, fillMonth: fillMonth, SHARP: SHARP, suggest: suggest, instead: instead, others: others, suits: function (p, h) { return off(p, h) <= 0.25; }, fits: fits, survey: survey, bloomMonths: bloomMonths, form: form };
})(typeof window !== 'undefined' ? window : globalThis);
