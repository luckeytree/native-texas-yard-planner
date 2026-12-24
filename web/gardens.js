// Ready-made gardens: what someone wants from a bed, and which plants help. Also who a set of plants may bring in.
// Pure rules, no page access. "Known to" means a source on the plant's own page says so.
(function (g) {
  'use strict';
  var W = g.PlantWild || {};
  function has(p, c) { return !!W[p.key] && W[p.key].w.indexOf(c) >= 0; }
  function hue(p) { // the flower's color family, from the color we draw it in
    var c = p.petal || p.color, r = parseInt(c.slice(1, 3), 16) / 255, G = parseInt(c.slice(3, 5), 16) / 255, b = parseInt(c.slice(5, 7), 16) / 255, hi = Math.max(r, G, b), lo = Math.min(r, G, b), d = hi - lo, s = hi ? d / hi : 0;
    if (s < 0.22) return hi > 0.8 ? 'white' : 'gray';
    var h = hi === r ? ((G - b) / d + 6) % 6 : hi === G ? (b - r) / d + 2 : (r - G) / d + 4; h *= 60;
    return h < 18 || h >= 348 ? 'red' : h < 40 ? 'orange' : h < 68 ? 'yellow' : h < 170 ? 'green' : h < 285 ? 'blue' : 'pink';
  }
  function flower(p) { return !p.grass && !p.bloomWord; }
  function monarch(p) { return (p.eats || []).some(function (e) { return e[0] === 'Monarch'; }); }
  function months(p, a, b) { for (var m = a; m <= b; m++) if (p.bloom[0] <= p.bloom[1] ? m >= p.bloom[0] && m <= p.bloom[1] : m >= p.bloom[0] || m <= p.bloom[1]) return true; return false; }
  // name, one line, how well a plant fits (0 no, 1 yes, more is better), what the fit means, and what's left out entirely
  var T = {
    butterfly: ['Butterflies', 'Flowers to drink from, and leaves for their caterpillars.', function (p) { return (has(p, 'c') ? 0.8 : 0) + (has(p, 'u') ? 0.4 : 0) + (monarch(p) ? 0.5 : 0); }, ['feeds butterflies or their caterpillars', 'feed butterflies or their caterpillars'], function (p) { return has(p, 'c') || has(p, 'u'); }],
    hummer: ['Hummingbirds', 'Flowers they\'re known to visit.', function (p) { return has(p, 'h') ? 1 + (/red|orange/.test(hue(p)) ? 0.2 : 0) : 0; }, ['is known to feed hummingbirds', 'are known to feed hummingbirds'], function (p) { return has(p, 'h'); }],
    bird: ['Songbirds', 'Seeds and berries, and grasses to hide in.', function (p) { return has(p, 's') ? 1 : 0; }, ['is known to feed or shelter birds', 'are known to feed or shelter birds'], function (p) { return has(p, 's'); }],
    bee: ['Bees', 'Something in flower for as much of the year as we can manage.', function (p) { return has(p, 'b') ? 1 : 0; }, ['is known to feed bees', 'are known to feed bees'], function (p) { return has(p, 'b'); }],
    prairie: ['Pocket prairie', 'Native grasses with wildflowers mixed through them.', function (p) { return p.grass ? 1 : flower(p) && p.kind !== 'shrub' ? 0.6 : 0; }, ['is a grass or wildflower', 'are grasses or wildflowers'], function (p) { return p.kind !== 'shrub'; }],
    tidy: ['Neat and tidy', 'Lower plants, fewer kinds and no hard spreaders. A good fit for a front yard.', function (p) { return p.tall <= 2 ? 1 : 0.4; }, ['stays under 3 ft', 'stay under 3 ft'], function (p) { return p.tall < 3; }, function (p) { return p.tall < 3 && !p.runs && !p.annual; }],
    deer: ['Deer country', 'Plants that deer seldom eat. A hungry deer may still try them.', function (p) { return W[p.key] && W[p.key].d === 'rarely' ? 1 : 0; }, ['is one that deer seldom eat', 'are ones that deer seldom eat'], function (p) { return !!W[p.key] && W[p.key].d === 'rarely'; }, function (p) { return !W[p.key] || !/sometimes|often/.test(W[p.key].d); }],
    scent: ['Scented', 'Flowers or leaves with a scent, for a path, a door or a bench.', function (p) { return W[p.key] && W[p.key].n ? 1 : 0; }, ['has scented flowers or leaves', 'have scented flowers or leaves'], function (p) { return !!W[p.key] && !!W[p.key].n; }],
    dry: ['Low water', 'Plants that need little water after their first year or two.', function (p) { return /^(very )?low(?! to)/i.test(p.water) ? 1 : 0; }, ['needs little water once it\'s settled', 'need little water once they\'ve settled'], function (p) { return /^(very )?low(?! to)/i.test(p.water); }, function (p) { return /^(very )?low/i.test(p.water); }],
    spring: ['Spring show', 'Most of the flowers come between March and May.', function (p) { return flower(p) && months(p, 3, 5) ? 1 : 0; }, ['flowers in spring', 'flower in spring'], function (p) { return flower(p) && months(p, 3, 5); }],
    fall: ['Fall show', 'Late flowers for September to November, when a lot of beds are done.', function (p) { return flower(p) && months(p, 9, 11) ? (p.bloom[0] >= 7 ? 1.2 : 0.8) : p.grass && months(p, 9, 11) ? 0.6 : 0; }, ['flowers in fall', 'flower in fall'], function (p) { return months(p, 9, 11); }],
    warm: ['Hot colors', 'Reds, oranges and yellows.', function (p) { return flower(p) && /red|orange|yellow/.test(hue(p)) ? 1 : 0; }, ['has red, orange or yellow flowers', 'have red, orange or yellow flowers'], function (p) { return flower(p) && /red|orange|yellow/.test(hue(p)); }, function (p) { return !flower(p) || /red|orange|yellow/.test(hue(p)); }],
    cool: ['Cool colors', 'Blues, purples and pinks.', function (p) { return flower(p) && /blue|pink/.test(hue(p)) ? 1 : 0; }, ['has blue, purple or pink flowers', 'have blue, purple or pink flowers'], function (p) { return flower(p) && /blue|pink/.test(hue(p)); }, function (p) { return !flower(p) || /blue|pink|white|gray/.test(hue(p)); }],
    pale: ['White and cream', 'Pale flowers that show up at dusk.', function (p) { return flower(p) && /white|gray/.test(hue(p)) ? 1 : 0; }, ['has white or cream flowers', 'have white or cream flowers'], function (p) { return flower(p) && /white|gray/.test(hue(p)); }]
  };
  var NAMES = { butterfly: 'Butterfly garden', hummer: 'Hummingbird garden', bird: 'Songbird garden', bee: 'Bee garden', prairie: 'Pocket prairie', tidy: 'Tidy garden', deer: 'Deer country garden', scent: 'Scented garden', dry: 'Low-water garden', spring: 'Spring garden', fall: 'Fall garden', warm: 'Hot color garden', cool: 'Cool color garden', pale: 'White and cream garden' };
  var SIZES = { small: ['8 by 4 ft', 8, 4], medium: ['12 by 6 ft', 12, 6], large: ['20 by 8 ft', 20, 8] };
  function likes(k, p) { return T[k] ? T[k][2](p) : 0; }
  function allows(k, p) { return !T[k] || !T[k][5] || T[k][5](p); }
  function tells(k, L) { // the honest count, for "why these plants"
    if (!T[k] || !L.length) return ''; var n = L.filter(T[k][4]).length, all = n === L.length;
    return (n === 0 ? 'We found nothing for this spot that' : all ? (n === 1 ? 'It' : n === 2 ? 'Both' : 'All ' + n + ' kinds') : n + ' of the ' + L.length + ' kinds') + ' ' + T[k][3][n < 2 ? 0 : 1] + '.' + (all || !n ? '' : ' The rest suit the spot and fill it out.');
  }
  var ALSO = { buckeye: 'common buckeye', 'northern hairstreak': 'southern hairstreak', 'hickory horndevil': 'hickory horned devil', 'tiger swallowtail': 'eastern tiger swallowtail' }, MOVED = { 'papilio cresphontes': 'heraclides rumiko', 'eurema nicippe': 'abaeis nicippe', 'atrytone logan': 'anatrytone logan', 'euptychia hermes': 'hermeuptychia hermes' }; // names that sources and sighting logs give differently
  function plain(n) { n = n.toLowerCase().replace(/[-\u2019']/g, function (c) { return c === '-' ? ' ' : ''; }).replace(/ (moth|butterfly)$/, ''); return ALSO[n] || n; }
  // Who a plan may bring in. K: plants. Many entries in the records are groups ("Skippers"), so only named kinds are counted.
  var GROUP = /^(many|various|butterflies|hairstreak butterflies|elfin butterflies|sulphur butterflies|skippers|branded skippers|satyr butterflies|dogface butterflies|yucca moths|spring and summer azure)\b/i;
  function guests(K) {
    var seen = {}, list = [], by = function (c) { return K.filter(function (p) { return has(p, c); }); };
    K.forEach(function (p) { (p.eats || []).forEach(function (e) { if (GROUP.test(e[0])) return; var k = plain(e[0]), r = seen[k]; if (!r) { r = seen[k] = { name: e[0], sci: '', on: [] }; list.push(r); } if (e[1]) r.sci = e[1]; if (r.on.indexOf(p) < 0) r.on.push(p); }); });
    list.sort(function (a, b) { return (b.name === 'Monarch') - (a.name === 'Monarch') || b.on.length - a.on.length || (a.name < b.name ? -1 : 1); });
    return { young: list, butterflies: by('u'), hummingbirds: by('h'), bees: by('b'), birds: by('s'), moths: by('m') };
  }
  // Match our list against what people have logged nearby. seen: [{ name, common, n }]
  function nearby(young, seen) {
    var S = {}, C = {}; seen.forEach(function (t) { S[t.name.toLowerCase()] = t; if (t.common) C[plain(t.common)] = t; });
    return young.map(function (y) { var c = y.sci.toLowerCase(), t = c && (S[c] || S[MOVED[c]]) || C[plain(y.name)]; return { y: y, n: t ? t.n : 0 }; });
  }
  g.YardGardens = { THEMES: T, NAMES: NAMES, SIZES: SIZES, likes: likes, allows: allows, tells: tells, guests: guests, nearby: nearby, hue: hue };
})(typeof window !== 'undefined' ? window : globalThis);
