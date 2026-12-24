// The soil triangle: names a mix of sand, silt and clay, and draws where it falls. Class limits: USDA Soil Survey Manual (2017).
(function (g) {
  'use strict';
  // Corners as [sand, clay] percent. Silt is the rest.
  var AREAS = [
    ['clay', 'Clay', [[45, 40], [45, 55], [0, 100], [0, 60], [20, 40]], [19, 64]], ['siltyclay', 'Silty clay', [[0, 60], [20, 40], [0, 40]]], ['sandyclay', 'Sandy clay', [[65, 35], [45, 55], [45, 35]]],
    ['siltyclayloam', 'Silty clay loam', [[20, 40], [20, 27], [0, 27], [0, 40]]], ['clayloam', 'Clay loam', [[45, 40], [45, 27], [20, 27], [20, 40]], [31, 33]], ['sandyclayloam', 'Sandy clay loam', [[80, 20], [65, 35], [45, 35], [45, 27], [52, 20]]],
    ['loam', 'Loam', [[45, 27], [52, 20], [52, 7], [43, 7], [23, 27]], [39.5, 19.5]], ['siltloam', 'Silt loam', [[23, 27], [50, 0], [20, 0], [8, 12], [0, 12], [0, 27]], [18, 15]], ['silt', 'Silt', [[20, 0], [8, 12], [0, 12], [0, 0]]],
    ['sandyloam', 'Sandy loam', [[52, 20], [80, 20], [85, 15], [70, 0], [50, 0], [43, 7], [52, 7]], [68, 16.5]], ['loamysand', 'Loamy sand', [[85, 15], [90, 10], [85, 0], [70, 0]]], ['sand', 'Sand', [[90, 10], [100, 0], [85, 0]]]];
  function classOf(sand, clay) {
    var silt = 100 - sand - clay, t = silt + 1.5 * clay, u = silt + 2 * clay;
    return t < 15 ? 'sand' : u < 30 && clay < 15 ? 'loamysand' : clay >= 40 ? (silt >= 40 ? 'siltyclay' : sand > 45 ? 'sandyclay' : 'clay') : clay >= 35 && sand > 45 ? 'sandyclay' : clay >= 27 ? (sand <= 20 ? 'siltyclayloam' : sand <= 45 ? 'clayloam' : 'sandyclayloam') :
      clay >= 20 && silt < 28 && sand > 45 ? 'sandyclayloam' : silt >= 80 && clay < 12 ? 'silt' : silt >= 50 ? 'siltloam' : clay >= 7 && sand <= 52 && silt >= 28 ? 'loam' : 'sandyloam';
  }
  function nameOf(k) { return AREAS.find(function (a) { return a[0] === k; })[1]; }
  function kindOf(sand, clay) { return clay >= 35 ? 'clay' : sand >= 70 && clay < 15 ? 'sand' : 'loam'; } // the three kinds plants are matched on
  // Layer heights from a jar, in any unit, as whole percents that add to 100. Null when there's nothing to go on.
  function fromJar(sand, silt, clay) {
    var L = [sand, silt, clay]; if (!L.every(function (n) { return typeof n === 'number' && isFinite(n) && n >= 0 && n <= 1000; })) return null; var t = sand + silt + clay; if (!(t > 0)) return null;
    var s = Math.round(sand / t * 100), c = Math.round(clay / t * 100); return { sand: s, clay: Math.min(c, 100 - s) };
  }
  // Heights of the three marks, all measured from the bottom of the soil. NaN for an empty box.
  function fromMarks(a, b, c) { return b >= a && c >= b ? fromJar(a, b - a, c - b) : null; }
  function clean(m) { return m && typeof m === 'object' && [m.sand, m.clay].every(function (n) { return typeof n === 'number' && n >= 0 && n <= 100; }) && m.sand + m.clay <= 100.5 ? { sand: m.sand, clay: m.clay } : null; }
  function xy(p) { var silt = 100 - p[0] - p[1]; return [4 + 2.92 * (silt + p[1] / 2), 24 + 2.53 * (100 - p[1])]; }
  function says(m) { var s = Math.round(m.sand), c = Math.round(m.clay); return s + '% sand, ' + (100 - s - c) + '% silt and ' + c + '% clay'; }
  // The survey is a diamond and the jar a circle, so they can be told apart whether or not they're the one in use.
  function mark(d, x, y) { var c = d.main ? 'dot' : 'dot ring'; return d.jar ? '<circle class="' + c + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7"/>' : '<path class="' + c + '" d="M' + x.toFixed(1) + ' ' + (y - 8.5).toFixed(1) + 'l8.5 8.5l-8.5 8.5l-8.5 -8.5z"/>'; }
  // dots: [{ sand, clay, name, main, jar }]. The main one lights up its section and gets a name tag.
  function draw(dots) {
    var main = dots.find(function (d) { return d.main; }), hit = main && classOf(main.sand, main.clay), p = function (L) { return L.map(function (q) { return xy(q).map(function (n) { return n.toFixed(1); }).join(','); }).join(' '); };
    var P = dots.map(function (d) { return xy([d.sand, d.clay]); }), tag = null, clear = function (t, r) { return Math.abs(t.x - r.x) * 2 >= t.w + r.w || Math.abs(t.y - r.y) * 2 >= t.h + r.h; };
    if (main) { // above the mark, else below, else beside it: the first that stays in the picture and off the other mark
      var m = xy([main.sand, main.clay]), w = nameOf(hit).length * 8.6 + 16, tags = [[0, -25], [0, 25], [w / 2 + 14, -2], [-w / 2 - 14, -2], [0, -44], [0, 44], [w / 2 + 14, 20], [-w / 2 - 14, 20], [w / 2 + 14, -20], [-w / 2 - 14, -20]].map(function (o) { return { x: o[1] && !(Math.abs(o[0]) > 1) ? Math.max(w / 2 - 6, Math.min(306 - w / 2, m[0])) : m[0] + o[0], y: m[1] + o[1], w: w, h: 24 }; });
      tag = tags.find(function (t) { return t.x - w / 2 >= -7 && t.x + w / 2 <= 307 && t.y >= 25 && t.y <= 276 && P.every(function (o) { return clear(t, { x: o[0], y: o[1], w: 18, h: 18 }); }); }) || tags[0];
    }
    return '<svg class="tri" viewBox="-8 -4 316 312" role="img" aria-label="Soil triangle. ' + dots.map(function (d) { return d.name + ': ' + nameOf(classOf(d.sand, d.clay)).toLowerCase() + ', about ' + says(d); }).join('. ') + '.">' +
      AREAS.map(function (a) { return '<polygon class="' + (a[0] === hit ? 'hit' : '') + '" points="' + p(a[2]) + '"/>'; }).join('') +
      AREAS.filter(function (a) { if (!a[3] || a[0] === hit) return false; var q = xy(a[3]), r = { x: q[0], y: q[1], w: a[1].length * 7.6, h: 15 }; return (!tag || clear(tag, r)) && P.every(function (o) { return clear({ x: o[0], y: o[1], w: 18, h: 18 }, r); }); }).map(function (a) { var q = xy(a[3]); return '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 5).toFixed(1) + '" text-anchor="middle">' + a[1] + '</text>'; }).join('') +
      '<text class="end" x="150" y="9" text-anchor="middle">All clay</text><text class="end" x="-6" y="303">All sand</text><text class="end" x="306" y="303" text-anchor="end">All silt</text>' +
      (tag ? '<rect class="tag" x="' + (tag.x - tag.w / 2).toFixed(1) + '" y="' + (tag.y - 12).toFixed(1) + '" width="' + tag.w.toFixed(1) + '" height="24" rx="6"/><text class="end" x="' + tag.x.toFixed(1) + '" y="' + (tag.y + 5.5).toFixed(1) + '" text-anchor="middle">' + nameOf(hit) + '</text>' : '') +
      dots.map(function (d, n) { return mark(d, P[n][0], P[n][1]); }).join('') + '</svg>';
  }
  function key(d) { return '<svg class="keyDot" viewBox="-11 -11 22 22" aria-hidden="true">' + mark(d, 0, 0) + '</svg>'; }
  g.YardSoil = { classOf: classOf, nameOf: nameOf, kindOf: kindOf, fromJar: fromJar, fromMarks: fromMarks, clean: clean, says: says, draw: draw, key: key, AREAS: AREAS };
})(typeof window !== 'undefined' ? window : globalThis);
