// The printable plan: the yard to scale, each bed with numbered plants, and a shopping list.
(function (g) {
  'use strict';
  var Y = g.YardMath, PL = g.YardPlants, PLC = g.YardPlace, CARE = g.YardCare;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function r1(n) { return (Math.round(n * 10) / 10).toLocaleString(); }
  function letter(i) { return i < 26 ? String.fromCharCode(65 + i) : letter(Math.floor(i / 26) - 1) + letter(i % 26); }
  function feet(n) { var i = Math.round(n * 12); return i < 24 ? i + ' in' : r1(n) + ' ft'; }
  function bags(sqft, inches) { var v = Y.volume(sqft, inches); return r1(v.cuft) + ' cubic feet, or ' + v.bags + (v.bags === 1 ? ' bag' : ' bags') + ' of 2 cubic feet' + (v.cuyd >= 1 ? ' (' + r1(v.cuyd) + ' cubic yards in bulk)' : ''); }
  function turner(deg) { var a = (deg || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return function (p) { return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }; }
  function pts(L) { return L.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' '); }
  function frame(P, pad, label, turn, body, whole, across) { // P: turned points that must show. across: how many letters wide the drawing is, so a pot's numbers print big enough to read
    var xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs) - pad, x1 = Math.max.apply(null, xs) + pad, y0 = Math.min.apply(null, ys) - pad, y1 = Math.max.apply(null, ys) + pad, w = x1 - x0, h = y1 - y0, f = Math.max(w, h * 1.5) / (across || 48);
    var bar = [1, 2, 5, 10, 20, 50, 100].find(function (n) { return n > w / 8; }) || 200, foot = f * 3.4, by = y1 + foot * 0.45, nx = x1 - f * 1.6;
    return '<div' + (whole ? '' : ' class="draw"') + '><svg viewBox="' + [x0, y0, w, h + foot].map(function (n) { return n.toFixed(2); }).join(' ') + '" role="img" aria-label="' + esc(label) + '" style="font-size:' + f.toFixed(2) + 'px">' + body(f) +
      '<g stroke="#222" stroke-width="' + f * 0.12 + '" fill="none"><path d="M' + (x0 + f) + ' ' + (by - f * 0.4) + 'v' + f * 0.4 + 'h' + bar + 'v' + -f * 0.4 + '"/></g><text x="' + (x0 + f + bar / 2) + '" y="' + (by + f * 1.1) + '" text-anchor="middle">' + bar + ' ft</text>' +
      '<g transform="translate(' + nx + ' ' + (by - f * 0.1) + ')"><path transform="rotate(' + (turn || 0) + ')" d="M0 ' + -f * 1.1 + 'l' + f * 0.6 + ' ' + f * 1.9 + 'l' + -f * 0.6 + ' ' + -f * 0.45 + 'l' + -f * 0.6 + ' ' + f * 0.45 + 'z" fill="#222"/><text x="' + -f * 1.3 + '" y="' + f * 0.5 + '" text-anchor="end">North</text></g></svg></div>';
  }
  function yardPic(objs, beds, turn, runs, num) {
    var T = turner(turn), P = [], show = objs.filter(function (o) { return o.type !== 'scan'; });
    var core = show.filter(function (o) { return o.type === 'line' || o.type === 'fence'; }); if (!core.length) core = show.filter(function (o) { return o.pts; });
    core.concat(beds).forEach(function (o) { o.pts.forEach(function (p) { P.push(T(p)); }); }); // trees and buildings next door can run off the edge
    if (show.some(function (o) { return o.type === 'house'; })) { var home = show.filter(function (o) { return o.type === 'house'; })[0]; home.pts.forEach(function (p) { P.push(T(p)); }); }
    if (!P.length) return '';
    return frame(P, 6, 'The whole yard to scale, with each bed lettered', turn, function (f) {
      var h = '', sw = f * 0.14;
      ['patio', 'lawn', 'house', 'bed', 'line', 'fence', 'tree'].forEach(function (t) { show.forEach(function (o) {
        if (o.type !== t) return; var q = o.pts && o.pts.map(T), c = q ? Y.mid(q) : T([o.x, o.y]);
        if (t === 'tree') { h += '<circle cx="' + c[0].toFixed(2) + '" cy="' + c[1].toFixed(2) + '" r="' + o.r + '" fill="#5f8b42" fill-opacity="0.13" stroke="#3f6a2c" stroke-width="' + sw + '"' + (o.planned ? ' stroke-dasharray="' + f * 0.6 + '"' : '') + '/><circle cx="' + c[0].toFixed(2) + '" cy="' + c[1].toFixed(2) + '" r="' + f * 0.3 + '" fill="#3f6a2c"/>'; return; }
        if (t === 'line' || t === 'fence') { h += '<' + (o.loop ? 'polygon' : 'polyline') + ' points="' + pts(q) + '" fill="none" stroke="' + (t === 'fence' ? '#5b3a1e' : '#777') + '" stroke-width="' + (t === 'fence' ? sw * 2 : sw) + '"' + (t === 'line' ? ' stroke-dasharray="' + f + ' ' + f * 0.5 + '"' : '') + '/>'; return; }
        h += '<polygon points="' + pts(q) + '" fill="' + (t === 'house' ? '#d9d9d9' : t === 'patio' ? '#efe9da' : t === 'lawn' ? '#e3ebc9' : '#e6d3bf') + '" stroke="#333" stroke-width="' + sw + '"/>'; if (t === 'house' || t === 'lawn') h += '<text x="' + c[0].toFixed(2) + '" y="' + (c[1] + f * 0.35).toFixed(2) + '" text-anchor="middle">' + esc(o.name.slice(0, 22)) + '</text>';
      }); });
      runs.forEach(function (o) { o.own.forEach(function (q) { var c = T([q.x, q.y]); h += '<circle cx="' + c[0].toFixed(2) + '" cy="' + c[1].toFixed(2) + '" r="' + f * 0.75 + '" fill="#d5e6cb" stroke="#2f6b3a" stroke-width="' + sw + '"/><text x="' + c[0].toFixed(2) + '" y="' + (c[1] + f * 0.33).toFixed(2) + '" text-anchor="middle" style="font-size:' + (f * 0.9).toFixed(2) + 'px">' + num[q.k] + '</text>'; }); });
      beds.forEach(function (o, i) { var c = Y.mid(o.pts.map(T)); h += '<circle cx="' + c[0].toFixed(2) + '" cy="' + c[1].toFixed(2) + '" r="' + f * 1.05 + '" fill="#fff" stroke="#222" stroke-width="' + sw + '"/><text x="' + c[0].toFixed(2) + '" y="' + (c[1] + f * 0.37).toFixed(2) + '" text-anchor="middle" font-weight="700">' + letter(i) + '</text>'; });
      return h;
    }, true);
  }
  function bedPic(o, L, num, turn, name) {
    var T = turner(turn), q = o.pts.map(T), pot = o.kind === 'pot', all = q; if (pot) L.forEach(function (p) { var c = T([p.x, p.y]), r = PL.get(p.k).gap * 0.46; all = all.concat([[c[0] - r, c[1] - r], [c[0] + r, c[1] + r]]); });
    return frame(all, pot ? 0.15 : 1.5, name + ' to scale, with a numbered circle for each plant', turn, function (f) {
      return '<polygon points="' + pts(q) + '" fill="#f4ebdf" stroke="#333" stroke-width="' + f * 0.16 + '"/>' + L.map(function (p) { var c = T([p.x, p.y]), k = PL.get(p.k), r = k.gap * 0.46; return '<circle cx="' + c[0].toFixed(2) + '" cy="' + c[1].toFixed(2) + '" r="' + r.toFixed(2) + '" fill="' + k.color + '" fill-opacity="0.45" stroke="#222" stroke-width="' + f * 0.07 + '"/>'; }).join('') + L.map(function (p) { var c = T([p.x, p.y]), k = PL.get(p.k), z = Math.min(k.gap * 0.529, f * 1.1); return '<text class="num" x="' + c[0].toFixed(2) + '" y="' + (c[1] + z * 0.36).toFixed(2) + '" text-anchor="middle" style="font-size:' + z.toFixed(2) + 'px;stroke-width:' + (z * 0.22).toFixed(2) + 'px">' + num[p.k] + '</text>'; }).join('');
    }, false, pot ? 24 : 0);
  }
  // a: { objs, place, turn, covers: [[key, name]], today }
  function lawnPart(o, a) { // a native lawn or meadow from seed
    var T = g.YardTurf, K = T.KINDS[o.turf], p = o.prep && a.prep ? a.prep(o) : null, warn = T.cautions(o.turf, a.sun ? a.sun(o) : null);
    return '<section class="bedpage"><h2>' + esc(o.name) + ': ' + K.name.toLowerCase() + '</h2><p>' + r1(Y.area(o.pts)) + ' square feet. ' + K.line + '. About ' + T.amount(o.turf, Y.area(o.pts)) + ' of seed. Check the rate on the bag, since mixes differ.</p><h3>Before you buy seed</h3><ul>' + warn.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' + (p ? '<h3>How to clear it and sow it</h3><p>' + (p.how === 'none' ? 'Clear the weeds' : g.YardPrep.HOW[p.how]) + '. Plan to sow in ' + p.when + '.</p>' + stepsOf(p) : '') + '<h3>The first year</h3><ul>' + T.firstYear(o.turf).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></section>';
  }
  function stepsOf(p) { return '<ol>' + p.steps.map(function (s) { return '<li><strong>' + s.when + ': ' + s.title + '.</strong> ' + s.text + '</li>'; }).join('') + '</ol>' + (p.warn.length ? '<p><strong>Watch for:</strong> ' + p.warn.join(' ') + '</p>' : ''); }
  function howTo(b, p) { // the steps for turning lawn into this bed
    return '<h3>How to make this bed</h3><p>' + (p.how === 'none' ? 'Clear the weeds' : g.YardPrep.HOW[p.how]) + '. Plan to plant in ' + p.when + '.</p>' + stepsOf(p);
  }
  function groundTo(p, line) { return p.parts.map(function (q) { return '<h3>' + q.title + '</h3>' + (q.warn ? '<p><strong>Careful:</strong> ' + q.warn + '</p>' : '') + '<' + q.list + '>' + q.lines.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</' + q.list + '>' + (q.list === 'ol' && p.buy ? '<p>You\'ll need ' + line(p.buy) + '.</p>' : ''); }).join(''); }
  function build(a) {
    var beds = a.objs.filter(function (o) { return o.type === 'bed'; }), runs = a.objs.filter(function (o) { return o.type === 'fence' && o.own && o.own.length; }), full = beds.map(PL.layout), num = {}, total = {}, n = 0, mat = {}, soil = 0, edging = 0;
    full.concat(runs.map(function (o) { return o.own; })).forEach(function (L) { L.forEach(function (q) { if (!num[q.k]) num[q.k] = ++n; total[q.k] = (total[q.k] || 0) + 1; }); });
    var made = beds.map(function (b) { return b.prep && !b.kind && a.prep ? a.prep(b) : null; }), extra = [];
    var pots = beds.filter(function (b) { return b.kind === 'pot'; }), only = pots.length === beds.length && pots.length > 0;
    beds.forEach(function (b, i) { if (b.kind === 'pot') return; var s = Y.area(b.pts), c = b.cover || 'mulch', M = made[i], deep = M && M.buy.filter(function (q) { return q.length > 2; })[0]; if (M) M.buy.forEach(function (q) { if (q.length < 3 && !/^Edging/.test(q[0])) extra.push([q[0] + ' for ' + esc(b.name), q[1]]); });
      if (deep) mat.chips = (mat.chips || 0) + s * deep[1] / 12; else if (c !== 'bare' && b.mulch) mat[c] = (mat[c] || 0) + s * b.mulch / 12; soil += s * (b.soil || 0) / 12; var gp = !b.kind && a.ground && a.ground(b); if (gp && gp.buy) extra.push(['Soil to fill the low spot in ' + esc(b.name), a.soilAmount(gp.buy)]); edging += Y.perimeter(b.pts); });
    var lawns = a.objs.filter(function (o) { return o.type === 'lawn' && o.turf; }); if (lawns.length) only = false;
    lawns.forEach(function (o) { var K = g.YardTurf.KINDS[o.turf], M = o.prep && a.prep ? a.prep(o) : null; extra.push([K.buy, 'about ' + g.YardTurf.amount(o.turf, Y.area(o.pts)) + ' for ' + esc(o.name)]); if (M) M.buy.forEach(function (q) { extra.push([q[0] + ' for ' + esc(o.name), q.length > 2 ? bags(Y.area(o.pts) * q[1] / 12, 12) : q[1]]); }); });
    if (pots.length) { var W = {}, fillUp = pots.reduce(function (n, b) { var w = g.YardPots.inches(b.pts) + ' inches wide'; W[w] = (W[w] || 0) + 1; return n + g.YardPots.mix(b); }, 0); extra.push(['Pots with drainage holes', Object.keys(W).map(function (w) { return W[w] + ', ' + w; }).join('; ')], ['Potting mix', 'about ' + r1(fillUp) + ' cubic feet in all']); }
    var keys = Object.keys(num).sort(function (x, y) { return num[x] - num[y]; });
    function tag(p) { var is = PLC.native(p, a.place); return is.is === 'yes' ? 'Native here' : is.is === 'state' ? is.text : is.is === 'foreign' ? 'Not a Texas native' : is.is === 'near' || is.is === 'no' ? (PLC.doubts(p, a.place, true).length ? 'Not native here' : 'Adapted') : ''; }
    var tags = keys.some(function (k) { return tag(PL.get(k)); });
    function table(rows, count) { return '<table><thead><tr><th scope="col">No.</th><th scope="col">Plant</th><th scope="col">Full height</th><th scope="col">Space apart</th>' + (tags ? '<th scope="col">Native?</th>' : '') + '<th scope="col">' + count + '</th></tr></thead><tbody>' + rows.map(function (r) { var p = PL.get(r[0]); return '<tr><td>' + num[r[0]] + '</td><td>' + esc(p.name) + '<br><em>' + esc(p.sci) + '</em></td><td>' + (p.vine ? 'climbs' : feet(p.tall)) + '</td><td>' + feet(p.gap) + '</td>' + (tags ? '<td>' + tag(p) + '</td>' : '') + '<td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table>'; }
    var things = a.covers.filter(function (c) { return mat[c[0]]; }).map(function (c) { return [c[1], bags(mat[c[0]], 12)]; }); if (soil) things.push(['Soil to add', bags(soil, 12)]); things = things.concat(extra); if (edging) things.push(['Edging, if you want it', 'up to ' + r1(edging) + ' ft']);
    var h = '<h1>Planting plan</h1><p>' + esc(a.today) + '. Drawn to scale from your map.' + (beds.length ? ' Each circle ' : '') + (!beds.length ? '' : only ? 'in a pot shows how wide a plant gets once it\'s grown, so some reach past the rim.' : 'in a bed shows the room a plant needs once it\'s grown.') + (runs.length ? ' Green circles on a fence are vines.' : '') + (only ? '' : ' Measure before you dig.') + (a.place && a.place.zone ? ' Hardiness zone ' + a.place.zone + (a.place.region ? ', ' + esc(a.place.region.name) : '') + '.' : '') + '</p>' + yardPic(a.objs, beds, a.turn, runs, num);
    if (keys.length || things.length) h += '<section><h2>Shopping list</h2>' + (keys.length ? table(keys.map(function (k) { return [k, total[k]]; }), 'Buy') : '') + (things.length ? '<div class="stuff"><h3>Materials</h3><dl>' + things.map(function (t) { return '<div><dt>' + t[0] + '</dt><dd>' + t[1] + '</dd></div>'; }).join('') + '</dl></div>' : '') + '</section>';
    if (keys.length || lawns.length) h += buySheet(a);
    var tox = PLC.toxic(keys.map(PL.get));
    h += '<section><h2>' + (keys.length || only ? 'Before you plant' : 'Before you dig') + '</h2><ul>' + (tox ? '<li><strong>' + tox + '</strong> Read their pages before you plant near kids or animals.</li>' : '') + '' + (only ? '<li>Set the pots where they\'ll live before you fill them. They\'re hard to move once they\'re full.</li>' : '<li>Call 811 at least two business days before you dig. Some states ask for more. It\'s free. They mark the utility companies\' lines, but usually not private ones like sprinklers or septic.</li>' + (!keys.length ? '' : '<li>Set the pots out on the ground first and look at them from the house and the street.</li><li>Small plants will look far apart. They need that room once they\'re grown.</li>')) + '</ul></section>';
    if (pots.length) h += '<section><h2>Looking after pots</h2><ul>' + g.PotCare.map(function (r) { return '<li>' + r[0] + '</li>'; }).join('') + '</ul></section>';
    beds.forEach(function (b, i) {
      var L = full[i], c = {}; L.forEach(function (q) { c[q.k] = (c[q.k] || 0) + 1; });
      var cover = a.covers.find(function (q) { return q[0] === (b.cover || 'mulch'); })[1], what = b.kind === 'pot' ? g.YardPots.inches(b.pts) + ' inches wide and ' + b.high + ' inches tall.' : r1(Y.area(b.pts)) + ' square feet' + (b.kind === 'raised' ? ', raised ' + b.high + ' in' : '') + '. ' + (made[i] && made[i].how === 'cardboard' ? 'Wood chips on top. See the steps below.' : b.cover === 'bare' ? 'Bare soil on top.' : b.mulch ? b.mulch + ' in of ' + cover.toLowerCase() + ' on top.' : '');
      h += '<section class="bedpage' + (b.kind === 'pot' ? ' potpage' : '') + '"><h2>' + letter(i) + '. ' + esc(b.name) + '</h2><p>' + what + '</p>' + (L.length ? bedPic(b, L, num, a.turn, b.name) + table(Object.keys(c).sort(function (x, y) { return num[x] - num[y]; }).map(function (k) { return [k, c[k]]; }), 'How many') : '<p>No plants in this ' + (b.kind === 'pot' ? 'pot' : 'bed') + ' yet.</p>') + (!b.kind && a.ground ? groundTo(a.ground(b), a.soilLine) : '') + (made[i] ? howTo(b, made[i]) : '') + '</section>';
    });
    lawns.forEach(function (o) { h += lawnPart(o, a); });
    runs.forEach(function (o) { // fences with vines come after the beds
      var c = {}, L = o.pts.reduce(function (n, p, i) { return i ? n + Y.dist(o.pts[i - 1], p) : 0; }, 0); o.own.forEach(function (q) { c[q.k] = (c[q.k] || 0) + 1; });
      h += '<section class="bedpage"><h2>' + esc(o.name) + '</h2><p>' + r1(L) + ' ft of fence, ' + o.tall + ' ft tall. The green circles on the yard drawing show where each vine goes.</p>' + table(Object.keys(c).sort(function (x, y) { return num[x] - num[y]; }).map(function (k) { return [k, c[k]]; }), 'How many') + '</section>';
    });
    var text = 'SHOPPING LIST\n\n' + keys.map(function (k) { return total[k] + ' x ' + PL.get(k).name + ' (' + PL.get(k).sci + ')'; }).join('\n') + (things.length ? '\n\n' + things.map(function (t) { return t[0] + ': ' + t[1]; }).join('\n') : '');
    var kinds = keys.map(PL.get);
    return { html: h, text: text, plants: keys.length, kinds: kinds, care: careSheet(kinds, a), hoa: function (P) { return hoaSheet(a, { beds: beds, runs: runs, lawns: lawns, num: num, keys: keys, total: total, tags: tags, tag: tag, yard: yardPic(a.objs, beds, a.turn, runs, num), covers: mat, edging: edging }, P); } };
  }
  function where(a) { // Texas, North Texas or somewhere else
    var r = a.place && a.place.region; return { known: !!r, texas: !!r && r.state === 'TX', north: !!r && r.state === 'TX' && /^(27|29|32)$/.test(r.l3) };
  }
  function cite(keys) { var L = CARE.sources(keys); return L.length ? '<h3>Sources</h3><ul class="src">' + L.map(function (s) { return '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a></li>'; }).join('') + '</ul>' : ''; }
  function names(L, most) { var n = L.map(function (p) { return esc(PL.plain(p.name)); }); return n.length > most ? n.slice(0, most - 1).join(', ') + ' and ' + (n.length - most + 1) + ' more' : n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0]; }
  // what to do through the year for the plants on this map
  function careSheet(kinds, a) {
    var at = where(a), h = '<h1>Through the year</h1>'; if (!kinds.length) return h + '<p>Add some plants to a bed first. Then this page shows what they need each month.</p>';
    var C = CARE.calendar(kinds), now = a.month || new Date().getMonth() + 1, jobs = [], used = [];
    C.forEach(function (m) { m.jobs.forEach(function (j) { var had = jobs.find(function (q) { return q.title === j.title; }); if (had) had.months.push(m.m); else jobs.push({ title: j.title, text: j.text, who: j.who, src: j.src, months: [m.m] }); }); });
    h += '<p>For the ' + kinds.length + (kinds.length === 1 ? ' kind of plant' : ' kinds of plants') + ' on your map. The months fit North Texas.' + (at.known && !at.north ? ' Where you live, spring and fall may come earlier or later, so ask your county extension office.' : '') + '</p>';
    var here = C[now - 1].jobs; h += '<section><h2>In ' + CARE.MONTHS[now - 1] + '</h2>' + (here.length ? '<ul>' + here.map(function (j) { return '<li><strong>' + j.title + '.</strong>' + (j.who.length ? ' For ' + names(j.who, 5) + '.' : '') + '</li>'; }).join('') + '</ul>' : '<p>Nothing to do. Enjoy it.</p>') + '</section>';
    h += '<section><h2>While your plants settle in</h2><dl class="steps">' + CARE.firstYear(kinds).map(function (r) { used = used.concat(r[2]); return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl></section><section><h2>Month by month</h2><div class="year">' + jobs.map(function (j) { used = used.concat(j.src);
      return '<div class="job"><h3>' + j.title + '</h3><p class="when">' + span(j.months) + '</p><div class="strip" aria-hidden="true">' + CARE.MONTHS.map(function (m, i) { return '<span class="' + (j.months.indexOf(i + 1) >= 0 ? 'on' : '') + '">' + m.charAt(0) + '</span>'; }).join('') + '</div><p>' + j.text + '</p>' + (j.who.length ? '<p class="who">For ' + names(j.who, 8) + '</p>' : '') + '</div>'; }).join('') + '</div></section>';
    return h + '<section>' + cite(used) + '</section>';
  }
  function span(L) { // [11, 12, 1] in words, starting after a gap
    var s = L.slice().sort(function (x, y) { return x - y; }); if (s.length === 12) return 'All year'; var at = 0; if (s[0] === 1 && s[s.length - 1] === 12) s.forEach(function (m, i) { if (s.indexOf(m === 1 ? 12 : m - 1) < 0) at = i; });
    var runs = []; for (var i = 0; i < s.length; i++) { var m = s[(at + i) % s.length], r = runs[runs.length - 1]; if (r && (r[1] % 12) + 1 === m) r[1] = m; else runs.push([m, m]); }
    return runs.map(function (r) { var x = CARE.MONTHS[r[0] - 1], y = CARE.MONTHS[r[1] - 1]; return r[0] === r[1] ? x : (r[0] % 12) + 1 === r[1] ? x + ' and ' + y : x + ' to ' + y; }).join(', then ');
  }
  function buySheet(a) {
    var L = CARE.buy(where(a)); if (!where(a).known) L = CARE.buy({ texas: true, north: true });
    return '<section class="buy"><h2>Where to buy</h2><dl class="steps">' + L.map(function (b) { return '<div><dt><a href="' + b[2] + '" target="_blank" rel="noopener">' + b[0] + '</a></dt><dd>' + b[1] + '</dd></div>'; }).join('') + '</dl><h3>Ask before you buy</h3><ul>' + CARE.ASK.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></section>';
  }
  function low1(p) { return /^(very )?low(?! to (medium|high))/i.test(p.water || ''); }
  function dry(p) { return (low1(p) || /(handles|takes) drought|drought is fine/i.test(p.water || '')) && !/moisture|dry out|soggy/i.test(p.water); } // fine without much water once it's settled in
  function water(p) { var w = p.water || ''; return low1(p) ? 'Low' : /^high/i.test(w) ? 'High' : /^low to high/i.test(w) ? 'Low to high' : /^((very )?low|medium to low)/i.test(w) ? 'Low to medium' : /high|regular/i.test(w) ? 'Medium to high' : 'Medium'; }
  function top(p) { var m = /stalks? (?:up )?to (\d+)(?: or (\d+))?/.exec(p.size || ''); return Math.max(p.tall, p.stalk || 0, m ? +(m[2] || m[1]) : 0); } // with its flower stalks, since an HOA will see those
  function full(p) { return feet(p.tall) + (top(p) > p.tall ? ', ' + feet(top(p)) + ' with flower stalks' : ''); }
  // a request an HOA can read: a letter to change, the drawing, and what each plant is. P: photo credits, when they loaded
  function hoaSheet(a, d, P) {
    var at = where(a), K = d.keys.map(PL.get), nat = K.filter(function (p) { return d.tag(p) === 'Native here'; }).length, low = K.filter(dry), n = d.beds.filter(function (b) { return b.kind !== 'pot'; }), area = n.reduce(function (s, b) { return s + Y.area(b.pts); }, 0), lawn = d.lawns.reduce(function (s, b) { return s + Y.area(b.pts); }, 0);
    var tall = K.filter(function (p) { return !p.tree && !p.vine; }).reduce(function (m, p) { return !m || top(p) > top(m) ? p : m; }, null), mostly = low.length > K.length / 2;
    var parts = []; if (n.length) parts.push(n.length + (n.length === 1 ? ' bed' : ' beds') + ', about ' + Math.round(area).toLocaleString() + ' square feet in all'); if (lawn) parts.push('about ' + Math.round(lawn).toLocaleString() + ' square feet of native grass or meadow');
    var L = ['To the architectural committee,', 'I\'d like your approval to plant ' + (mostly ? (low.length === K.length ? 'a drought-resistant bed' : 'a mostly drought-resistant bed') + (nat ? ' with native plants' : '') : nat ? 'native plants' : 'a new bed') + ' at [your address]. My plan is attached. It has a drawing to scale and a list of every plant.',
      (parts.length ? 'The plan covers ' + parts.join(', and ') + '. ' : '') + (K.length ? 'It uses ' + K.length + (K.length === 1 ? ' kind of plant' : ' kinds of plants') + (nat ? ', and ' + (nat === K.length ? (nat === 1 ? 'it is' : 'all of them are') : nat + (nat === 1 ? ' is' : ' are')) + ' native to this area' : '') + '. ' + (tall ? (K.some(function (p) { return p.tree || p.vine; }) ? 'Apart from the trees and vines, the' : 'The') + ' tallest grows to about ' + feet(top(tall)) + (top(tall) > tall.tall ? ' with its flower stalks' : '') + '.' : '') : ''),
      'I\'ll keep the planting weeded, trimmed and off the sidewalk.', at.texas && mostly ? 'Texas Property Code section 202.007 covers drought-resistant landscaping. An association can ask to review a plan like this one for how it fits the neighborhood, but it may not unreasonably deny approval.' : '', 'Please tell me if you need anything else.', 'Thank you,\n[Your name]\n[Your phone or email]'].filter(Boolean);
    var h = '<h1>Request to plant</h1><div class="advice noprint"><h2>Before you send it</h2><ul>' + CARE.HOA.steps.concat(at.texas && mostly ? ['Your letter mentions a Texas law on drought-resistant yards. Some associations are exempt from it, so read it before you count on it.'] : []).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><p>This box won\'t print. Sources: ' + CARE.HOA.src.filter(function (s) { return at.texas || !/Property Code/.test(s[0]); }).map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>'; }).join(', ') + '.</p></div>';
    h += '<p class="noprint" id="letterTip">Tap or click the letter to change it. Fill in the parts in brackets. What you type here isn\'t saved, so print it or copy it when you\'re done.</p><div id="letter" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Letter to your HOA" aria-describedby="letterTip" spellcheck="true">' + L.map(function (t) { return '<p>' + esc(t).replace(/\n/g, '<br>') + '</p>'; }).join('') + '</div>';
    h += '<section class="bedpage"><h2>The yard, to scale</h2><p>' + esc(a.today) + '.' + (d.beds.length ? ' Each letter is a bed or pot.' : '') + (d.runs.length ? ' Green circles on a fence are vines.' : '') + '</p>' + d.yard + (d.beds.length ? '<ul>' + d.beds.map(function (b, i) { var c = a.covers.find(function (q) { return q[0] === (b.cover || 'mulch'); }); return '<li><strong>' + letter(i) + '. ' + esc(b.name) + '.</strong> ' + (b.kind === 'pot' ? 'A pot.' : r1(Y.area(b.pts)) + ' square feet' + (b.cover === 'bare' || !b.mulch ? '.' : ', topped with ' + c[1].toLowerCase() + '.')) + '</li>'; }).join('') + '</ul>' : '') + '</section>';
    if (K.length) h += '<section><h2>The plants</h2><table><thead><tr><th scope="col">Plant</th><th scope="col">Full height</th>' + (d.tags ? '<th scope="col">Native?</th>' : '') + '<th scope="col">Water once settled</th><th scope="col">How many</th></tr></thead><tbody>' + K.map(function (p) { return '<tr><td>' + esc(p.name) + '<br><em>' + esc(p.sci) + '</em></td><td>' + (p.vine ? 'climbs' : full(p)) + '</td>' + (d.tags ? '<td>' + d.tag(p) + '</td>' : '') + '<td>' + water(p) + '</td><td>' + d.total[p.key] + '</td></tr>'; }).join('') + '</tbody></table></section>';
    var pics = P ? K.slice().sort(function (x, y) { return d.total[y.key] - d.total[x.key]; }).filter(function (p) { return P[p.key] && P[p.key][0]; }).slice(0, 9) : [];
    if (pics.length) h += '<section><h2>What they look like</h2><div class="pics">' + pics.map(function (p) { return '<figure><img src="plants/' + p.key + '-1.jpg" alt="' + esc(P[p.key][0].alt) + '"><figcaption>' + esc(p.name) + '</figcaption></figure>'; }).join('') + '</div><p class="cred">Photos: ' + pics.map(function (p) { var q = P[p.key][0]; return esc(PL.plain(p.name)) + ', ' + esc(q.who) + ' (' + esc(q.lic) + ')'; }).join('; ') + '. Cropped and resized.</p></section>';
    return { html: h, text: L.join('\n\n') };
  }
  g.YardPaper = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);
