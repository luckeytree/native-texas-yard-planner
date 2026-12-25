// The native plants a bed can hold: facts, pixel drawings, and where each one goes in a bed. No page access beyond a canvas.
// Facts come from plant-data.js.
(function (g) {
  'use strict';
  var Y = g.YardMath, N = 64, FINE = 2; // drawings are laid out on a 64 by 64 grid and painted FINE times as sharp
  var ALL = g.PlantData.concat(g.PlantStandins || []), LIST = ALL.filter(function (p) { return !p.tree; }); // facts and sources live in plant-data.js. LIST can go in a bed; trees go on the map with the Tree tool.

  // Kinds of tree. A kind whose key is also in plant-data.js has its own page. leaf and fall are leaf colors, bloom is [first month, last month, color],
  // fruit the same (it can run past December). early kinds flower on bare branches.
  var TREES = [
    { key: 'texasredoak', name: 'Texas red oak', leaf: '#5f8c40', fall: '#c4432a', re: /texas red ?oak|buckley/i }, { key: 'postoak', name: 'Post oak', leaf: '#557a3a', fall: '#a8692f', re: /post ?oak/i },
    { key: 'osageorange', name: 'Osage orange', leaf: '#5c9038', fall: '#dcc23a', fruit: [9, 11, '#b7d43a'], re: /osage|bodark|bois d|hedge ?apple|horse ?apple/i }, { key: 'mesquite', name: 'Honey mesquite', leaf: '#86a860', fall: '#b9b45a', bloom: [4, 5, '#dcd878'], fruit: [6, 9, '#cfae62'], re: /mesquite/i },
    { key: 'mountainlaurel', name: 'Texas mountain laurel', green: true, leaf: '#4a7a40', bloom: [2, 4, '#7c4fb8'], re: /mountain ?laurel/i }, { key: 'cherrylaurel', name: 'Carolina cherrylaurel', green: true, leaf: '#3f7a38', bloom: [2, 4, '#fbf7e2'], fruit: [9, 1, '#241f2a'], re: /cherry ?laurel/i },
    { key: 'waferash', name: 'Wafer ash', leaf: '#6f9a48', fall: '#d8c34a', bloom: [4, 5, '#dfe3b0'], fruit: [6, 11, '#d6d79a'], re: /wafer ?ash|hop ?tree/i }, { key: 'redbuckeye', name: 'Red buckeye', leaf: '#5f9040', fall: '#c9a03c', bloom: [3, 5, '#d0342c'], re: /red buckeye/i },
    { key: 'liveoak', name: 'Live oak', green: true, leaf: '#56743a', re: /live ?oak/i }, { key: 'shumard', name: 'Shumard oak', leaf: '#5d8a3f', fall: '#b23c26', re: /shumard|red oak/i }, { key: 'buroak', name: 'Bur oak', leaf: '#5b7d3e', fall: '#b8923f', re: /\bburr? oak/i },
    { key: 'chinquapin', name: 'Chinquapin oak', leaf: '#6a9446', fall: '#c98f3a', re: /chin(qua|ka)pin/i },
    { key: 'oak', name: 'Other oak', leaf: '#63873c', fall: '#a8502c', re: /oak/i }, { key: 'mexplum', name: 'Mexican plum', early: true, leaf: '#6f9a4e', fall: '#d08a3c', bloom: [3, 4, '#fdf6f2'], re: /mexican plum/i },
    { key: 'possumhaw', name: 'Possumhaw', leaf: '#6b9450', fall: '#cdb24c', fruit: [9, 3, '#d8261c'], heavy: true, re: /possum ?haw|deciduous holly/i },
    { key: 'cypress', name: 'Bald cypress', leaf: '#86a552', fall: '#b5622f', re: /cypress/i }, { key: 'crape', name: 'Crape myrtle', leaf: '#5f8b42', fall: '#d0672e', bloom: [6, 9, '#e0559a'], re: /myrtle/i },
    { key: 'peach', name: 'Peach or nectarine', early: true, leaf: '#6f9c48', fall: '#d3a640', bloom: [3, 4, '#f29ab8'], fruit: [5, 7, '#f0924e'], re: /peach|nectarine/i }, { key: 'plum', name: 'Garden plum', early: true, leaf: '#6c9450', fall: '#c78a3c', bloom: [3, 4, '#fdf6f2'], fruit: [5, 6, '#7a2e6a'], re: /plum/i },
    { key: 'apple', name: 'Apple', leaf: '#668f46', fall: '#cda63e', bloom: [4, 4, '#f7e1e6'], fruit: [7, 10, '#c8372d'], re: /apple/i }, { key: 'fig', name: 'Fig', leaf: '#5f8f45', fall: '#cdb445', fruit: [6, 10, '#6d3f58'], re: /\bfigs?\b/i },
    { key: 'pear', name: 'Bradford pear', early: true, leaf: '#4f7f3c', fall: '#a83a2e', bloom: [3, 4, '#ffffff'], re: /bradford|callery|flowering pear/i }, { key: 'jmaple', name: 'Japanese maple', leaf: '#8a3038', fall: '#c8281e', re: /japanese maple/i },
    { key: 'pistache', name: 'Chinese pistache', leaf: '#5f8a42', fall: '#d8541f', re: /pistache/i },
    { key: 'soapberry', name: 'Western soapberry', leaf: '#7aa04e', fall: '#e0b93a', bloom: [5, 6, '#f1edd2'], fruit: [9, 3, '#d9a441'], re: /soapberry/i }, { key: 'evesnecklace', name: "Eve's necklace", leaf: '#6f9c50', fall: '#d6c04e', bloom: [4, 5, '#f3c9d6'], fruit: [8, 1, '#241f26'], re: /eve.?s necklace/i },
    { key: 'blackhaw', name: 'Rusty blackhaw', leaf: '#4f7f3a', fall: '#a3324a', bloom: [3, 4, '#fbfaf0'], fruit: [9, 11, '#2c3a66'], re: /black ?haw/i }, { key: 'mexbuckeye', name: 'Mexican buckeye', early: true, leaf: '#74a04e', fall: '#e2c23c', bloom: [3, 4, '#e58ab8'], fruit: [8, 2, '#4f3018'], re: /mexican buckeye/i },
    { key: 'desertwillow', name: 'Desert willow', leaf: '#7f9f58', fall: '#c9b75a', bloom: [4, 10, '#dc8fc6'], fruit: [11, 2, '#8a6a44'], re: /desert ?willow/i }, { key: 'flamesumac', name: 'Flame-leaf sumac', leaf: '#5f8d43', fall: '#c8331f', bloom: [7, 8, '#e6e2b8'], fruit: [9, 1, '#8e3226'], re: /sumac/i },
    { key: 'redcedar', name: 'Eastern red cedar', green: true, leaf: '#4a6c48', re: /red ?cedar|virginiana/i }, { key: 'persimmon', name: 'Eastern persimmon', leaf: '#5b8a40', fall: '#dba33a', fruit: [9, 12, '#e8822c'], re: /(eastern|common|american|native|wild) persimmon/i },
    { key: 'fruit', name: 'Other small fruit tree', leaf: '#6f9c48', fall: '#d3a640', bloom: [3, 4, '#fbeef0'], fruit: [6, 9, '#e8772e'], re: /fruit|pear|citrus|persimmon/i },
    { key: 'cedarelm', name: 'Cedar elm', leaf: '#5f8a40', fall: '#d9b13c', re: /cedar elm/i }, { key: 'elm', name: 'Other elm', leaf: '#628c40', fall: '#d9b13c', re: /\belm/i }, { key: 'pecan', name: 'Pecan', leaf: '#6d9443', fall: '#cfae45', re: /pecan/i },
    { key: 'redbud', name: 'Redbud', early: true, leaf: '#76a052', fall: '#d8bd4a', bloom: [3, 4, '#c94fa0'], re: /redbud/i }, { key: 'cedar', name: 'Other cedar or juniper', green: true, leaf: '#4d6e4a', re: /cedar|juniper/i },
    { key: 'loblolly', name: 'Loblolly pine', green: true, leaf: '#5a7f42', re: /loblolly/i }, { key: 'pine', name: 'Other pine', green: true, leaf: '#577a44', re: /\bpine/i },
    { key: 'leadtree', name: 'Goldenball leadtree', leaf: '#83a85c', fall: '#cbbd58', bloom: [4, 10, '#f3c31e'], fruit: [11, 1, '#8a6a44'], re: /lead ?tree/i }, { key: 'bigtoothmaple', name: 'Bigtooth maple', leaf: '#5f9145', fall: '#dc5a24', re: /bigtooth|big ?tooth/i },
    { key: 'escarpmentoak', name: 'Escarpment live oak', green: true, leaf: '#5c7a46', re: /escarpment|fusiformis/i }, { key: 'dogwood', name: 'Flowering dogwood', early: true, leaf: '#5f9348', fall: '#a02f38', bloom: [3, 5, '#fbf8ee'], fruit: [9, 11, '#cf2a26'], re: /dogwood/i },
    { key: 'sweetgum', name: 'Sweetgum', leaf: '#5c9140', fall: '#b83a34', fruit: [11, 2, '#6b4a2e'], re: /sweet ?gum/i }, { key: 'arizonacypress', name: 'Arizona cypress', green: true, leaf: '#7f9f98', re: /arizona cypress/i },
    { key: 'mexicanolive', name: 'Mexican olive', green: true, leaf: '#6d8f5a', bloom: [3, 10, '#ffffff'], re: /mexican olive|anacahuita/i },
    { key: 'huisache', name: 'Huisache', early: true, leaf: '#8caa60', fall: '#bdb560', bloom: [1, 3, '#f4b41c'], fruit: [6, 9, '#4a3020'], re: /huisache/i }, { key: 'smoketree', name: 'American smoketree', leaf: '#6b9a6c', fall: '#e0702a', bloom: [5, 8, '#d9a9ae'], re: /smoke ?tree/i },
    { key: 'texaspersimmon', name: 'Texas persimmon', leaf: '#4f7a40', fall: '#a9a04a', fruit: [7, 9, '#1f1a20'], re: /texas persimmon/i }, { key: 'magnolia', name: 'Southern magnolia', green: true, leaf: '#41693a', bloom: [5, 6, '#fbf6e6'], re: /magnolia/i }
  ];
  ['texaspersimmon', 'arizonacypress', 'escarpmentoak'].forEach(function (k) { TREES.unshift(TREES.splice(TREES.findIndex(function (t) { return t.key === k; }), 1)[0]); }); // their names contain a more general one, so they're matched first
  var WALLS = { brick: '#a9674e', siding: '#d9d2c0', stucco: '#d8c7a8', stone: '#b9ab95' }; // starting colors
  // General kinds for store trees we don't have pages for. The first two go ahead of anything their names contain.
  TREES.unshift({ key: 'narrowtree', name: 'Tall narrow evergreen (Italian cypress, Thuja Green Giant)', green: true, leaf: '#3f6e4a', re: /italian cypress|arborvitae|thuja|skyrocket|spartan juniper|hollywood juniper/i }, { key: 'conifertree', name: 'Other cone tree (deodar cedar, spruce, Leyland cypress)', green: true, leaf: '#5a7f78', re: /deodar|atlas cedar|spruce|leyland/i });
  TREES.push({ key: 'shadetree', name: 'Other shade tree (ash, maple, sycamore, ginkgo)', leaf: '#669a44', fall: '#d8a034', re: /\bash\b|maple|sycamore|ginkgo|zelkova|willow|poplar|plane tree/i }, { key: 'bloomtree', name: 'Other flowering tree (cherry, crabapple, tulip magnolia)', early: true, leaf: '#6a9a4c', fall: '#c87a3c', bloom: [2, 4, '#f4b4cc'], re: /cherry|crab ?apple|mimosa|golden ?rain/i }, { key: 'vitex', name: 'Vitex, or chaste tree', leaf: '#6f9470', fall: '#b0a458', bloom: [5, 9, '#8a78cc'], re: /vitex|chaste/i }, { key: 'hollytree', name: 'Other evergreen tree (holly, loquat, olive)', green: true, leaf: '#3f6e3c', fruit: [11, 2, '#c42a24'], re: /holly|loquat|\bolive|blueberry tree/i });
  function treeKind(o) { return TREES.find(function (t) { return t.key === o.kind; }) || (o.kind ? null : TREES.find(function (t) { return t.re.test(o.name); })) || null; }
  function get(k) { return LIST.find(function (p) { return p.key === k; }); } // a plant a bed can hold
  function any(k) { return ALL.find(function (p) { return p.key === k; }); } // that, or a tree
  function plain(n) { return /^(Gulf|Turk|Texas|American|Gregg|Lindheimer|Indian |Maximilian|Mexican|Shumard|Asian |Knock Out|Japanese|Chinese|Bradford|Emory|Missouri|Ohio|Canada|Engelmann|Virginia|Eve|Barbados|Barbara|Arizona|Drummond|Carolina|Arkansas|Osage)/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); } // for the middle of a sentence; names of people and places keep their capital
  function dice(n) { n = (n * 7919 + 13) % 2147483647 || 7; return function () { return (n = (n * 16807) % 2147483647) / 2147483647; }; }

  // The nearest spot on a fence: where it is, how far away, and which way the fence runs there.
  function cling(o, p) {
    var L = o.loop ? o.pts.concat([o.pts[0]]) : o.pts, best = null;
    for (var i = 0; i + 1 < L.length; i++) { var a = L[i], b = L[i + 1], x = b[0] - a[0], y = b[1] - a[1], n = x * x + y * y; if (!n) continue; var t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / n)), q = [a[0] + t * x, a[1] + t * y], d = Y.dist(q, p); if (!best || d < best.d) best = { x: q[0], y: q[1], d: d, i: i, along: t * Math.sqrt(n), len: Math.sqrt(n), ang: Math.atan2(y, x) }; }
    return best;
  }
  // Vines evenly spaced along a whole fence, skipping spots that already have one.
  function lineUp(o, k) {
    var gap = get(k).gap, L = o.loop ? o.pts.concat([o.pts[0]]) : o.pts, have = (o.own || []).slice(), out = [];
    for (var i = 0; i + 1 < L.length; i++) { var a = L[i], b = L[i + 1], n = Y.dist(a, b), c = Math.max(n > gap * 0.5 ? 1 : 0, Math.round(n / gap)); for (var j = 0; j < c; j++) { var t = (j + 0.5) / c, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (have.concat(out).some(function (w) { return Y.dist([w.x, w.y], q) < (get(w.k).gap + gap) * 0.33; })) continue; out.push({ k: k, x: q[0], y: q[1] }); } }
    return out;
  }

  // Fill a bed with drifts: each plant gets a few patches, and stands at its own spacing inside them.
  function layout(bed) {
    if (bed.own) return bed.own.filter(function (q) { return get(q.k); }).map(function (q, i) { return { k: q.k, x: q.x, y: q.y, v: i % 3, flip: i % 2 === 1, size: 0.9 + (i * 7 % 5) * 0.05 }; }); // placed by hand or suggested
    var keys = (bed.plants || []).filter(get); if (!keys.length) return [];
    var xs = bed.pts.map(function (p) { return p[0]; }), ys = bed.pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var R = dice(Math.round(Y.area(bed.pts) * 10) + 1), seeds = [], want = keys.length * Math.max(1, Math.min(6, Math.round(Y.area(bed.pts) / keys.length / 45))), tries = 0;
    while (seeds.length < want && tries++ < 4000) {
      var p = [x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)]; if (!Y.inside(p, bed.pts)) continue;
      if (tries < 1500 && seeds.some(function (s) { return Y.dist(s.p, p) < 0.7 * Math.sqrt(Y.area(bed.pts) / want); })) continue;
      seeds.push({ p: p, k: keys[seeds.length % keys.length] });
    }
    var out = [];
    if (Y.area(bed.pts) < 12) { // a pot or a pocket bed: one of each, close together
      var c = Y.mid(bed.pts), r = keys.length > 1 ? Math.min(0.9, Math.sqrt(Y.area(bed.pts)) * 0.25) : 0;
      return keys.map(function (k, i) { var a = i / keys.length * 6.283 + 0.6; return { k: k, x: c[0] + Math.cos(a) * r, y: c[1] + Math.sin(a) * r, v: i % 3, flip: i % 2 === 1, size: 0.8 }; });
    }
    var cell = Math.max.apply(null, keys.map(function (k) { return get(k).gap; })) * 0.72, near = {}, at = function (a, b) { return Math.floor(a / cell) + ',' + Math.floor(b / cell); };
    function crowded(q, gap) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) if ((near[at(q[0] + a * cell, q[1] + b * cell)] || []).some(function (o) { return Y.dist([o.x, o.y], q) < (gap + get(o.k).gap) * 0.36; })) return true; return false; }
    keys.forEach(function (k) {
      var gap = get(k).gap, row = 0, step = gap * Math.max(1, Math.sqrt((x1 - x0) * (y1 - y0) / gap / gap / 20000)); // a field gets a sample, so a page never freezes
      for (var y = y0 + gap * 0.4; y < y1; y += step * 0.87, row++) for (var x = x0 + gap * (row % 2 ? 0.9 : 0.4); x < x1; x += step) {
        var q = [x + (R() - 0.5) * gap * 0.35, y + (R() - 0.5) * gap * 0.35]; if (!Y.inside(q, bed.pts)) continue;
        var best = null, d = Infinity; seeds.forEach(function (s) { var e = Y.dist(s.p, q); if (e < d) { d = e; best = s; } });
        if (best && best.k === k && !crowded(q, gap)) { var one = { k: k, x: q[0], y: q[1], v: Math.floor(R() * 3), flip: R() < 0.5, size: 0.88 + R() * 0.24 }, w = at(q[0], q[1]); out.push(one); (near[w] = near[w] || []).push(one); }
      }
    });
    return out;
  }

  // ---------- drawings ----------
  // Which empty pixels are open air: ones a 3 by 3 brush can reach from the edge of the picture without touching the plant.
  function outside(A, M) {
    var fits = new Uint8Array(M * M), out = new Uint8Array(M * M), S = [], x, y, i;
    for (y = 0; y < M; y++) for (x = 0; x < M; x++) { var ok = 1; for (var b = -1; b < 2 && ok; b++) for (var a = -1; a < 2; a++) if (x + a >= 0 && y + b >= 0 && x + a < M && y + b < M && A[(y + b) * M + x + a]) { ok = 0; break; } fits[y * M + x] = ok; }
    for (i = 0; i < M; i++) [i, (M - 1) * M + i, i * M, i * M + M - 1].forEach(function (q) { if (fits[q] === 1) { fits[q] = 2; S.push(q); } });
    while (S.length) { i = S.pop(); x = i % M; y = (i - x) / M; if (x && fits[i - 1] === 1) { fits[i - 1] = 2; S.push(i - 1); } if (x < M - 1 && fits[i + 1] === 1) { fits[i + 1] = 2; S.push(i + 1); } if (y && fits[i - M] === 1) { fits[i - M] = 2; S.push(i - M); } if (y < M - 1 && fits[i + M] === 1) { fits[i + M] = 2; S.push(i + M); }
      for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) if (x + a >= 0 && y + b >= 0 && x + a < M && y + b < M) out[(y + b) * M + x + a] = 1; }
    return out;
  }
  // Shrubs share one drawing. leaf runs dark to light, rx and ry are half the width and height, w is leaf size; show is what each state carries.
  var SHRUB = {
    beautyberry: { leaf: ['#3a7030', '#4f8f3c', '#6cab4e', '#97cc6c'], rx: 28, ry: 27, n: 105, w: 8, arch: 2.1, show: { bloom: { n: 12, is: 'dots', c: ['#e3b6d2', '#f8e4ee'] }, fall: { n: 34, is: 'berries', c: ['#7a2a94', '#b04cc6', '#e8a6f2'] } } },
    coralberry: { leaf: ['#40663a', '#578450', '#76a268', '#a3c48c'], fall: ['#6c6a34', '#8b8440', '#a99a54', '#c9b878'], rx: 28, ry: 24, n: 150, w: 5, arch: 2.2, show: { bloom: { n: 14, is: 'dots', c: ['#dfe6c6', '#fbfbe8'] }, fall: { n: 34, is: 'berries', c: ['#b0244e', '#db4470', '#ffa9bd'] }, winter: { n: 26, is: 'berries', c: ['#a0244a', '#c93d68', '#f29bb0'] } } },
    sumac: { leaf: ['#33652f', '#47813c', '#62a04e', '#8cc270'], fall: ['#8f2f1f', '#bd4a26', '#dd7434', '#f2a552'], rx: 29, ry: 27, n: 120, w: 7, show: { bloom: { n: 18, is: 'dots', c: ['#dcd45c', '#f6f29a'] } } },
    yaupon: { green: true, leaf: ['#22462c', '#30603a', '#457c4a', '#6d9f66'], rx: 28, ry: 27, n: 300, w: 3.6, show: {} },
    autumnsage: { green: true, leaf: ['#3d6638', '#527f47', '#6f9c5c', '#97bd7c'], cold: ['#4d5f3f', '#647650', '#7f9068', '#a3b088'], rx: 27, ry: 25, n: 240, w: 3.6, show: { bloom: { n: 24, is: 'flower', c: ['#c4163a', '#e8304e', '#ff8a92'] } } },
    cenizo: { green: true, leaf: ['#7d8f86', '#98a99e', '#b4c2b4', '#d3dccd'], rx: 26, ry: 28, n: 260, w: 4.2, up: 1, show: { bloom: { n: 28, is: 'flower', c: ['#a45cc0', '#c583da', '#eccdf5'] } } },
    rockrose: { leaf: ['#4a6e3e', '#62894f', '#80a666', '#a9c88c'], rx: 27, ry: 25, n: 150, w: 5, show: { bloom: { n: 15, is: 'disc', c: ['#e0569a', '#f58fc0', '#ffe07a'] } } },
    buttonbush: { leaf: ['#2f5f33', '#457d42', '#66a05a', '#96c67e'], rx: 29, ry: 28, n: 110, w: 7, show: { bloom: { n: 17, is: 'mop', r: 3, c: ['#cfcbb0', '#efeddd', '#ffffff'] }, fall: { n: 13, is: 'berries', c: ['#7a4a2c', '#a5673c', '#d3996a'] } } },
    acanthus: { leaf: ['#4a7a36', '#639646', '#82b45c', '#acd284'], rx: 25, ry: 28, n: 170, w: 4.4, thin: 1, up: 1, show: { bloom: { n: 24, is: 'tubes', c: ['#e2401c', '#ff6a34'] } } },
    elbowbush: { leaf: ['#4a7038', '#638b4b', '#83aa62', '#aac986'], rx: 29, ry: 25, n: 170, w: 3.6, arch: 0.8, foot: 9, twigs: 9, early: true, show: { bloom: { n: 70, is: 'dots', c: ['#c9b93a', '#f2ea7c'] }, green: { n: 34, is: 'dots', c: ['#2f3f74', '#6478b8'] } } }, // blooms on bare twigs
    boxwood: { green: true, best: 'green', leaf: ['#2b5228', '#3d6d34', '#568a44', '#7fae5e'], rx: 25, ry: 23, n: 420, w: 2.6, show: {} },
    hawthorn: { green: true, leaf: ['#29502f', '#3b6a3e', '#568751', '#84ad72'], rx: 28, ry: 23, n: 200, w: 5, show: { bloom: { n: 26, is: 'mop', r: 3, c: ['#d98aa6', '#f0b8ca', '#fbe6ec'] }, winter: { n: 12, is: 'berries', c: ['#22253f', '#3d4270', '#7f86b8'] } } },
    rose: { leaf: ['#2c5a34', '#3f7642', '#5b9450', '#86b96c'], rx: 27, ry: 27, n: 170, w: 5, show: { bloom: { n: 24, is: 'rose', c: ['#a3142e', '#d3203f', '#f2596b'] } } },
    nandina: { green: true, best: 'winter', leaf: ['#3a6b36', '#528845', '#72a658', '#a6c87c'], fall: ['#5a4a34', '#8a4a34', '#a8623c', '#a6c87c'], cold: ['#6b2a26', '#963a2c', '#b9553a', '#87a35a'], rx: 22, ry: 28, n: 230, w: 5, thin: 1, show: { bloom: { n: 16, is: 'dots', c: ['#e4dccb', '#fffaf0'] }, fall: { n: 14, is: 'berries', c: ['#a5161c', '#dc2a28', '#ff8f7c'] }, winter: { n: 22, is: 'berries', c: ['#a5161c', '#dc2a28', '#ff8f7c'] } } },
    loropetalum: { green: true, leaf: ['#3d1f35', '#5a2c48', '#7a3d5c', '#a35c7c'], rx: 29, ry: 25, n: 210, w: 5, show: { bloom: { n: 34, is: 'fringe', c: ['#e0348a', '#ff6cb4', '#ffb0d6'] } } },
    abelia: { green: true, leaf: ['#355f34', '#4b7d42', '#6b9c55', '#9cc47a'], cold: ['#4e4634', '#6d5a3c', '#8a6a48', '#a88a62'], rx: 28, ry: 25, n: 260, w: 3.8, show: { bloom: { n: 40, is: 'dots', c: ['#f0c8d4', '#ffffff'] } } },
    burford: { green: true, best: 'winter', leaf: ['#1c4526', '#2b5f33', '#3f7c42', '#74a864'], rx: 27, ry: 27, n: 230, w: 4.6, show: { fall: { n: 18, is: 'berries', c: ['#a5161c', '#dc2a28', '#ff8f7c'] }, winter: { n: 28, is: 'berries', c: ['#a5161c', '#dc2a28', '#ff8f7c'] } } },
    azalea: { green: true, leaf: ['#2f5a30', '#437540', '#5f9152', '#8bb572'], rx: 28, ry: 24, n: 200, w: 4.4, show: { bloom: { n: 74, is: 'flower', c: ['#c8286f', '#ea4c92', '#ffc0dc'] } } },
    hydrangea: { leaf: ['#2f6431', '#458540', '#66a553', '#96cb78'], rx: 28, ry: 26, n: 90, w: 9, show: { bloom: { n: 13, is: 'mop', r: 6, c: ['#c25f94', '#e291ba', '#f8cfe2'] } } },
    photinia: { green: true, leaf: ['#254d2c', '#37693a', '#51864b', '#7fae68'], flush: ['#254d2c', '#3e6b38', '#a03328', '#d9503c'], rx: 26, ry: 29, n: 190, w: 6, show: { bloom: { n: 9, is: 'mop', r: 4, c: ['#d8d3bd', '#f1eedf', '#ffffff'] } } },
    privet: { green: true, leaf: ['#23492a', '#346539', '#4c824a', '#7faa68'], rx: 25, ry: 29, n: 240, w: 4.8, show: { bloom: { n: 22, is: 'mop', r: 3, c: ['#d8d6bd', '#f1f0df', '#ffffff'] }, winter: { n: 20, is: 'berries', c: ['#1c2440', '#384a78', '#7d90bf'] } } },
    rosemary: { green: true, leaf: ['#3f5f52', '#557a66', '#75987f', '#a4bfa4'], rx: 25, ry: 26, n: 330, w: 6, thin: 1, up: 1, show: { bloom: { n: 44, is: 'dots', c: ['#6f86dc', '#b3c2ff'] } } },
    blackberry: { leaf: ['#33632f', '#4a8240', '#6aa054', '#98c67a'], rx: 29, ry: 24, n: 115, w: 6, arch: 2.3, show: { bloom: { n: 30, is: 'berries', c: ['#1b1026', '#3a2150', '#8d6aa8'] } } },
    texaslantana: { leaf: ['#3a6a34', '#528745', '#74a75e', '#a2c886'], rx: 28, ry: 23, n: 170, w: 5, arch: 1.8, show: { bloom: { n: 24, is: 'head', c: ['#e2611c', '#f79a24', '#ffd94e'] } } },
    elderberry: { leaf: ['#33682f', '#4a883f', '#6cab54', '#9bcf7a'], rx: 29, ry: 28, n: 100, w: 9, arch: 1.5, show: { bloom: { n: 12, is: 'flat', c: ['#cfcdae', '#f3f0dc', '#ffffff'] }, fall: { n: 24, is: 'berries', c: ['#1d1430', '#3b2452', '#8a68a6'] } } },
    agarita: { green: true, leaf: ['#4f6e62', '#6b8b7c', '#8dab99', '#b9cfbe'], rx: 27, ry: 24, n: 190, is: 'spiky', w: 5, show: { bloom: { n: 60, is: 'dots', c: ['#dba514', '#ffdb3f'] }, green: { n: 22, is: 'berries', c: ['#a81d1a', '#dc3a2a', '#ff9d86'] }, fall: { n: 0 } } },
    chilepequin: { best: 'bloom-fall', leaf: ['#3a6e30', '#528b42', '#74aa5a', '#a2cc80'], rx: 26, ry: 25, n: 190, w: 4.4, show: { bloom: { n: 26, is: 'pepper', c: ['#d3281a', '#ff6a4a'] }, fall: { n: 44, is: 'pepper', c: ['#c8201a', '#ff6248'] } } },
    boneset: { best: 'bloom-fall', leaf: ['#3f6c34', '#578745', '#79a75f', '#a5c986'], rx: 28, ry: 25, n: 170, w: 5, show: { bloom: { n: 25, is: 'mop', r: 3, c: ['#d8cfd0', '#f3eeee', '#ffffff'] }, fall: { n: 25, is: 'mop', r: 3, c: ['#d8cfd0', '#f3eeee', '#ffffff'] } } },
    dewberry: { leaf: ['#2f6030', '#457c40', '#659d55', '#94c47a'], cold: ['#5a3a34', '#7a4a3e', '#6f7a48', '#93a064'], green: true, rx: 30, ry: 14, n: 130, w: 5, arch: 2.2, show: { bloom: { n: 15, is: 'disc', c: ['#e9e9ef', '#ffffff', '#c9b44a'] } } },
    blackdalea: { best: 'bloom-fall', leaf: ['#55704f', '#6e8a63', '#90aa80', '#b8cda4'], rx: 28, ry: 23, n: 330, w: 2.6, arch: 1.5, show: { bloom: { n: 34, is: 'mop', r: 2, c: ['#6c2a88', '#9a48b8', '#d49ae6'] }, fall: { n: 34, is: 'mop', r: 2, c: ['#6c2a88', '#9a48b8', '#d49ae6'] } } },
    waxmyrtle: { green: true, best: 'winter', leaf: ['#43602f', '#5b7a3d', '#7b9a52', '#a6bf78'], rx: 26, ry: 29, n: 260, w: 5, thin: 1, up: 1, show: { fall: { n: 34, is: 'berries', c: ['#55677c', '#8ea2b8', '#dbe6ef'] }, winter: { n: 34, is: 'berries', c: ['#55677c', '#8ea2b8', '#dbe6ef'] } } },
    kidneywood: { leaf: ['#4c7a3a', '#68964e', '#8bb46c', '#b4d294'], rx: 27, ry: 28, n: 230, w: 3, thin: 1, arch: 1.3, show: { bloom: { n: 30, is: 'mop', r: 2, c: ['#d9d5c0', '#f7f5ea', '#ffffff'] } } },
    evergreensumac: { green: true, best: 'green-fall', leaf: ['#2c5a30', '#42753f', '#619455', '#93bd7a'], cold: ['#3a4a30', '#5a5a3c', '#7a7450', '#9aa06a'], rx: 28, ry: 27, n: 190, w: 5.4, show: { bloom: { n: 18, is: 'mop', r: 3, c: ['#d5d3b8', '#f2f1de', '#ffffff'] }, fall: { n: 24, is: 'berries', c: ['#9c241c', '#d2402c', '#ff9a80'] }, winter: { n: 16, is: 'berries', c: ['#9c241c', '#d2402c', '#ff9a80'] } } },
    esperanza: { leaf: ['#377034', '#4f8d46', '#73ad5e', '#a3d084'], rx: 26, ry: 29, n: 160, w: 6, thin: 1, up: 1, show: { bloom: { n: 26, is: 'bell', c: ['#eaa90c', '#ffd22c', '#fff08a'] } } },
    barbadoscherry: { green: true, leaf: ['#2f6431', '#45803f', '#639d55', '#92c278'], rx: 28, ry: 26, n: 260, w: 3.8, show: { bloom: { n: 32, is: 'flower', c: ['#e08ab4', '#f7bcd4', '#ffe9f1'] }, fall: { n: 24, is: 'berries', c: ['#b81a1c', '#e8372c', '#ff9c86'] } } },
    whitebrush: { leaf: ['#5a7f4a', '#77995f', '#98b67e', '#c0d4a4'], rx: 28, ry: 28, n: 190, w: 3.2, arch: 1.6, twigs: 8, show: { bloom: { n: 90, is: 'dots', c: ['#eceadb', '#ffffff'] } } },
    fragrantmimosa: { leaf: ['#5c8048', '#79995d', '#9ab67a', '#c2d6a0'], rx: 29, ry: 24, n: 150, w: 2.8, arch: 1.5, twigs: 9, show: { bloom: { n: 34, is: 'mop', r: 2, c: ['#d983a8', '#f3b3cc', '#fde4ec'] } } },
    coralbean: { leaf: ['#3a6f36', '#528b48', '#74aa60', '#a4cc86'], rx: 27, ry: 23, n: 90, w: 7.5, thin: 1, show: { bloom: { n: 9, is: 'torch', c: ['#c4121e', '#ee2c30', '#ff8a80'] }, fall: { n: 14, is: 'berries', c: ['#8f1014', '#d81f22', '#3a2030'] } } },
    apacheplume: { best: 'bloom-fall', leaf: ['#5f7c56', '#7a966c', '#9cb388', '#c4d4ac'], rx: 28, ry: 24, n: 240, w: 2.8, arch: 1.3, show: { bloom: { n: 18, is: 'disc', c: ['#e6e6e0', '#ffffff', '#e2c04a'] }, fall: { n: 26, is: 'mop', r: 3, c: ['#c98a9c', '#e6b4be', '#f8dfe2'] } } },
    woollybutterflybush: { green: true, leaf: ['#94a493', '#b0beac', '#cdd7c6', '#e8eee0'], rx: 26, ry: 26, n: 210, w: 5, show: { bloom: { n: 22, is: 'mop', r: 2, c: ['#e07a18', '#f8a62c', '#ffd070'] } } },
    whiteplumbago: { leaf: ['#3f7639', '#589149', '#7bb064', '#a9d08c'], rx: 29, ry: 22, n: 180, w: 5, arch: 1.8, show: { bloom: { n: 34, is: 'flower', c: ['#dfe3ea', '#ffffff', '#ffffff'] } } },
    spicebush: { best: 'green-fall', leaf: ['#3f7a38', '#58964a', '#7bb564', '#a9d489'], fall: ['#c89a1c', '#e2ba30', '#f2d458', '#fbe98c'], rx: 27, ry: 27, n: 150, w: 6.4, foot: 9, twigs: 9, early: true, show: { bloom: { n: 60, is: 'dots', c: ['#dcc02c', '#f6e566'] }, fall: { n: 22, is: 'berries', c: ['#a8141a', '#de2a28', '#ff9486'] } } }
  };
  // What's on top of a wildflower's stem. c is the plant's own colors, dark to light.
  var FLOWER = {
    none: function () {},
    flag: function (P, x, y, c) { P(x - 1, y - 6, c[1], 3, 6); P(x - 3, y - 5, c[1], 2, 4); P(x + 2, y - 5, c[1], 2, 4); [-1, 1].forEach(function (d) { for (var e = 0; e < 6; e++) P(x + d * (1 + e), y + Math.pow(e, 1.5) * 0.45, e > 3 ? c[2] : c[0], 2, 3); }); P(x - 1, y, c[0], 3, 6); P(x, y, c[3], 1, 3); P(x - 3, y + 1, c[3], 1, 1); P(x + 3, y + 1, c[3], 1, 1); }, // an iris: petals up, petals down
    starry: function (P, x, y, c) { [[-7, 2], [7, 2], [-5, -3], [5, -3], [-3, 6], [4, 6]].forEach(function (q, i) { for (var e = 1; e <= 7; e++) P(x + q[0] * e / 7, y + q[1] * e / 7 + (e > 5 ? 1 : 0), e > 5 ? c[2] : c[i % 2], e < 5 ? 2 : 1, e < 5 ? 2 : 1); }); P(x - 1, y - 1, c[3], 3, 3); P(x, y - 1, c[1], 1, 1); }, // white leaves around a tiny flower head
    sun: function (P, x, y) { for (var a = 0; a < 14; a++) for (var r = 3; r < 8; r++) P(x + Math.cos(a * 0.449) * r, y + Math.sin(a * 0.449) * r * 0.92, r > 6 ? '#e0a010' : a % 2 ? '#ffd02c' : '#f5bb18', 2, 2); P(x - 3, y - 2, '#4a2414', 7, 6); P(x - 2, y - 3, '#4a2414', 5, 8); P(x - 2, y - 2, '#7a4324', 3, 2); },
    burst: function (P, x, y, c, any) { for (var a = 0; a < 9; a++) { var q = 0.1 + a / 8 * 2.95, X = x + Math.cos(q) * 5, Y = y - Math.sin(q) * 5; P(x + Math.cos(q) * 2, y - Math.sin(q) * 2, '#8fae6a', 1, 1); P(X - 1, Y, c[0], 3, 1); P(X, Y - 1, c[1], 1, 3); P(X, Y, c[2], 1, 1); } P(x - 2, y - 1, c[3], 2, 2); P(x + 1, y - 2, c[3], 2, 2); P(x, y, '#b0707c', 1, 1); },
    button: function (P, x, y, c) { P(x - 1, y + 3, c[3], 3, 2); for (var i = 0; i < 40; i++) { var a = i * 2.4, r = Math.sqrt(i / 40) * 4.6; P(x + Math.cos(a) * r, y - 1 + Math.sin(a) * r * 0.85, c[i > 27 ? (i % 2 ? 1 : 0) : i % 3 ? 1 : 2], i > 30 ? 1 : 2, i > 30 ? 1 : 2); } },
    fives: function (P, x, y, c) { [[-3, 0], [2, -2], [1, 3]].forEach(function (q) { var X = x + q[0], Y = y + q[1]; P(X - 2, Y - 1, c[0], 5, 3); P(X - 1, Y - 2, c[1], 3, 5); P(X - 2, Y, c[1], 5, 1); P(X, Y - 1, c[2], 1, 1); P(X, Y, c[3], 1, 1); }); },
    curl: function (P, x, y, c) { [-1, 1].forEach(function (d) { for (var i = 0; i < 13; i++) { var a = i * 0.42, r = 5.4 - i * 0.33, X = x + d * (3 + Math.cos(a) * r * 0.75), Y = y + 1 - Math.sin(a) * r * 0.8; P(X, Y, c[i % 2 ? 1 : 0], 2, 2); if (i % 3 === 0) { P(X, Y - 2, c[2], 1, 2); P(X + d, Y - 3, '#efe9ff', 1, 1); } } }); },
    ringed: function (P, x, y, c) { P(x - 4, y, c[0], 10, 2); P(x - 1, y - 4, c[0], 3, 10); P(x - 3, y - 2, c[0], 8, 6); P(x - 2, y - 3, c[0], 6, 8); P(x - 3, y - 1, c[1], 7, 3); P(x - 2, y - 3, c[1], 5, 7); P(x - 1, y - 2, c[2], 3, 5); P(x - 2, y - 1, c[2], 5, 3); P(x - 1, y - 1, c[3], 3, 3); },
    droop: function (P, x, y, c) { [[-5, 2, 6], [-3, 2, 9], [-1, 3, 10], [1, 3, 10], [3, 2, 9], [5, 2, 6]].forEach(function (q, i) { P(x + q[0], y + q[1], c[i % 2], 1, q[2]); }); P(x - 3, y - 1, c[2], 8, 4); P(x - 2, y - 3, c[2], 6, 4); P(x - 2, y - 2, c[3], 1, 1); P(x, y - 3, c[3], 1, 1); P(x + 2, y - 2, c[3], 1, 1); P(x - 1, y, c[3], 1, 1); P(x + 3, y, c[3], 1, 1); },
    peas: function (P, x, y, c) { for (var i = 0; i < 4; i++) { var s = i % 2 ? 1 : -3; P(x + s, y + i * 3, c[0], 4, 3); P(x + s, y + i * 3, c[1], 3, 2); P(x + s + 1, y + i * 3, c[2], 1, 1); } },
    lobes: function (P, x, y, c) { P(x - 1, y - 3, c[0], 3, 3); P(x - 3, y, c[0], 7, 2); P(x - 1, y - 2, c[1], 3, 3); P(x - 3, y, c[1], 3, 2); P(x + 1, y, c[1], 3, 2); P(x - 1, y + 1, c[1], 3, 3); P(x, y, c[3], 1, 1); P(x, y + 1, c[2], 1, 1); },
    mallow: function (P, x, y, c) { P(x - 6, y - 2, c[0], 13, 6); P(x - 3, y - 6, c[0], 8, 13); P(x - 5, y - 4, c[0], 11, 10); P(x - 5, y - 2, c[1], 11, 5); P(x - 3, y - 5, c[1], 7, 11); P(x - 4, y - 3, c[2], 3, 2); P(x + 2, y - 3, c[2], 2, 2); P(x - 1, y + 3, c[2], 3, 1); P(x - 2, y - 1, c[3], 5, 3); P(x - 1, y - 2, c[3], 3, 5); P(x, y - 1, '#fff2b8', 1, 3); },
    fuzz: function (P, x, y, c, any) { for (var i = 0; i < 26; i++) P(x - 5 + (i * 7) % 11, y - 3 + (i * 5) % 6 + (i % 11 > 5 ? 0 : 1), any(c), i % 3 ? 2 : 1, 2); },
    tiny: function (P, x, y, c) { P(x - 2, y, c[0], 5, 2); P(x - 1, y - 1, c[1], 3, 4); P(x, y, c[2], 1, 2); },
    flutter: function (P, x, y, c) { for (var i = 0; i < 5; i++) { var s = i % 2 ? 2 : -3, Y = y + i * 6; if (!i) { P(x, Y - 2, c[3], 1, 4); continue; } P(x + s - 1, Y - 1, c[0], 4, 3); P(x + s - 1, Y - 2, c[1], 2, 2); P(x + s + 1, Y - 2, c[1], 2, 2); P(x + s, Y, c[2], 2, 1); P(x + s, Y + 2, c[3], 1, 3); } },
    spike: function (P, x, y, c, any) { for (var i = 0; i < 32; i++) { var w = i < 4 ? 1 : 2; for (var j = -w; j <= w; j++) P(x + j, y + i, any(c), 1, 1); if (i % 2 && i > 3) P(x + (i % 4 > 1 ? w + 1 : -w - 1), y + i, c[2], 1, 1); } },
    funnel: function (P, x, y, c) { [[-6, -5], [-3, -7], [0, -7], [3, -7], [6, -5]].forEach(function (q, i) { for (var e = 0; e <= 7; e++) P(x + q[0] * e / 7 - 1, y + q[1] * e / 7, i % 2 ? c[0] : c[1], 3, 2); }); P(x - 2, y - 1, c[1], 5, 3); P(x - 1, y + 2, '#dfe6c8', 3, 4); P(x, y - 4, c[2], 1, 3); },
    hoods: function (P, x, y, c) { for (var i = 0; i < 6; i++) { var s = i % 2 ? 1 : -4, Y = y + i * 4; if (i) { P(x + s, Y, c[0], 4, 3); P(x + s, Y - 1, c[1], 3, 2); P(x + (s > 0 ? 3 : -4), Y + 1, c[2], 2, 1); } else P(x - 1, Y, c[1], 3, 3); P(x, Y, '#6b7f58', 1, 4); } },
    lantern: function (P, x, y, c) { P(x, y - 4, '#7a5a3a', 1, 3); [-3, -1, 1, 3].forEach(function (d) { P(x + d, y - 6 + Math.abs(d) / 2, c[0], 1, 7); P(x + d, y - 7 + Math.abs(d) / 2, c[1], 1, 1); }); P(x - 4, y, c[1], 9, 3); P(x - 3, y + 1, c[0], 7, 3); P(x - 2, y + 3, c[2], 5, 3); P(x, y + 6, '#fff0a0', 1, 3); },
    bracts: function (P, x, y, c) { [[-7, 1], [7, 1], [-5, -4], [5, -4], [-4, 5], [4, 5]].forEach(function (q, i) { for (var e = 0; e <= 6; e++) P(x + q[0] * e / 6 - 1, y + q[1] * e / 6, e > 4 ? c[2] : c[i % 2], 3, 2); }); P(x - 1, y - 1, c[3], 3, 3); P(x, y, '#8a9a34', 1, 1); },
    tail: function (P, x, y, c, any, d) { for (var i = 0; i < 20; i++) { var u = i / 19, X = x + d * 6 * Math.pow(1 - u, 2.4) * 1.3, Y = y + (u < 0.25 ? 5 * Math.pow(1 - u * 4, 2) : 0) + (u < 0.25 ? 0 : (u - 0.25) * 20); P(X - 1, Y, c[0], 3, 2); P(X - (i % 2), Y, c[1], 2, 1); } }
  };
  // Low flowering mounds, mostly store annuals: h is how high the leaves go, n how many flowers.
  var MOUND = {
    petunia: { G: ['#4a7a3a', '#639650', '#8bbb70'], h: 26, n: 22, f: 'trumpet', c: ['#a0288c', '#cf48b4', '#f0a4de', '#5a1450'] }, begonia: { G: ['#4a5f34', '#5f7d42', '#8aa95e'], h: 32, n: 34, f: 'small', c: ['#d84a6c', '#f58aa2', '#ffe08a'] },
    marigold: { G: ['#3f6a30', '#588640', '#7ea85c'], h: 30, n: 19, f: 'pom', c: ['#d9700c', '#f59a1c', '#ffc648'] }, pansy: { G: ['#3f6f3a', '#58904c', '#7fb468'], h: 24, n: 19, f: 'face', c: ['#5b2f9c', '#8a5bd0', '#f6c92c', '#2a1248'] },
    vinca: { G: ['#2c5f34', '#417f44', '#66a35c'], h: 34, n: 24, f: 'five', c: ['#d9528f', '#f58cba', '#ffffff'] }, lantana: { G: ['#3f6d34', '#588a45', '#80ad62'], h: 38, n: 24, f: 'head', c: ['#e4572c', '#f79a2e', '#ffd84a'] }
  };
  // Prairie flowers: h is how high the leaves go, n how many flower stems, top where the tallest one ends, leaf how the leaves look, f what's on top. mat hugs the ground; base keeps green leaves in winter.
  var WILD = {
    primrose: { G: ['#4a7442', '#648f55', '#8cb276'], h: 20, n: 14, top: 34, f: 'cup', base: 1, mat: 1 }, verbena: { G: ['#3f7040', '#5a8d52', '#86b376'], h: 15, n: 13, top: 40, leaf: 'fern', f: 'verbena', base: 1, mat: 1 },
    mexhat: { G: ['#4a7646', '#66925a', '#8db47c'], h: 26, n: 10, top: 5, leaf: 'fern', f: 'hat', base: 1 }, beebalm: { G: ['#44703c', '#5e8b4e', '#86ad6c'], h: 32, n: 6, top: 4, leaf: 'thin', f: 'tiers' },
    engelmann: { G: ['#4a7040', '#648a52', '#8aac70'], h: 30, n: 12, top: 8, leaf: 'fern', f: 'daisy', base: 1 }, asperula: { G: ['#4d7350', '#688e66', '#90b088'], h: 26, n: 9, top: 26, leaf: 'thin', f: 'ball', mat: 1 },
    cobaea: { G: ['#3b6a3c', '#54864e', '#7dab6e'], h: 22, n: 5, top: 5, f: 'bells', base: 1 }, partridgepea: { G: ['#3f7436', '#599049', '#86b668'], h: 42, n: 15, top: 14, leaf: 'fern', f: 'pea' },
    gayfeather: { G: ['#466f3e', '#5f8a4f', '#86ab6c'], h: 24, n: 8, top: 4, leaf: 'grass', f: 'wand' }, cypressflower: { G: ['#3d6e38', '#568a4a', '#7eae68'], h: 14, n: 5, top: 2, leaf: 'fern', f: 'spire', base: 1 },
    frostweed: { G: ['#35632f', '#4e8042', '#78a662'], h: 44, n: 9, top: 7, leaf: 'big', f: 'cloud' }, rainlily: { G: ['#3f6f3f', '#5b8d52', '#86b072'], h: 16, n: 3, top: 12, leaf: 'grass', f: 'lily', base: 1 },
    horseherb: { G: ['#3f7337', '#5a924b', '#85b86c'], h: 18, n: 22, top: 40, f: 'speck', mat: 1, cold: ['#5b6038', '#77784a', '#988f5e'] },
    yellowstar: { G: ['#44743a', '#5e904d', '#8ab870'], h: 28, n: 11, top: 14, f: 'star' }, squarebud: { G: ['#4a7048', '#66905e', '#93b583'], h: 26, n: 17, top: 24, leaf: 'thin', f: 'cup', c: ['#e3b81e', '#f7d63c', '#ffe978', '#fff6c0', '#c9a01a'] },
    mozprimrose: { G: ['#456f4a', '#618c5f', '#90b385'], h: 20, n: 9, top: 32, leaf: 'thin', f: 'cup', mat: 1, big: 1, c: ['#e6c01c', '#f9dc42', '#ffee86', '#fff8cc', '#c7a21c'] }, spiderwort: { G: ['#3f7050', '#5b8d68', '#8ab592'], h: 34, n: 10, top: 8, leaf: 'grass', f: 'three' },
    goldenrod: { G: ['#3f6d38', '#588a4a', '#82ae68'], h: 42, n: 9, top: 5, leaf: 'thin', f: 'plume' }, giantconeflower: { G: ['#5c8580', '#7ca39a', '#a9c8bd'], h: 22, n: 5, top: 3, leaf: 'paddle', f: 'tower', base: 1 },
    wildpetunia: { G: ['#416f3c', '#5b8b4e', '#86b070'], h: 26, n: 11, top: 26, f: 'trumpet' }, scarletsage: { G: ['#3a6b36', '#538748', '#7dae68'], h: 36, n: 5, top: 4, f: 'whorls' },
    commonsunflower: { G: ['#3a6a30', '#548745', '#7dac62'], h: 44, n: 6, top: 5, leaf: 'big', f: 'sun' }, wildonion: { G: ['#3f7440', '#5a9152', '#8ab876'], h: 20, n: 6, top: 14, leaf: 'grass', f: 'burst', base: 1, c: ['#d9a9c6', '#f8e8f2', '#ffffff', '#c98aa0'] },
    barbarasbuttons: { G: ['#44743c', '#5f924e', '#8cb874'], h: 15, n: 6, top: 9, leaf: 'thin', f: 'button', base: 1, c: ['#d8c3cf', '#f3e6ee', '#ffffff', '#8fae78'] }, phlox: { G: ['#44743a', '#5f924e', '#8ab870'], h: 24, n: 13, top: 22, leaf: 'thin', f: 'fives', c: ['#b81e4c', '#e23c70', '#ff9ab8', '#ffe6ee'] },
    babyblueeyes: { G: ['#3f7436', '#5a924a', '#88ba6c'], h: 22, n: 15, top: 32, leaf: 'fern', f: 'cup', mat: 1, c: ['#6c7edc', '#8f9ef0', '#c3ccfa', '#ffffff', '#6a6a94'] }, bluecurls: { G: ['#42703e', '#5e8c52', '#8ab274'], h: 32, n: 9, top: 9, leaf: 'fern', f: 'curl', c: ['#6a5cc4', '#8f80e0', '#c4b9f6'] },
    goldenwave: { G: ['#41713a', '#5a8e4a', '#85b468'], h: 22, n: 11, top: 13, leaf: 'fern', f: 'ringed', c: ['#e8ac14', '#ffce30', '#9c2a1a', '#3a1610'] }, narrowconeflower: { G: ['#44703e', '#5f8c50', '#8ab074'], h: 18, n: 6, top: 6, leaf: 'thin', f: 'droop', base: 1, c: ['#b0609c', '#d690c4', '#7a2f16', '#d2622a'] },
    scarletpea: { G: ['#4a7548', '#66925e', '#92b886'], h: 18, n: 13, top: 36, leaf: 'fern', f: 'peas', mat: 1, c: ['#d24a38', '#f07a64', '#ffb9a6'] }, snakeherb: { G: ['#456f38', '#60894a', '#8bb06c'], h: 27, n: 15, top: 28, leaf: 'thin', f: 'lobes', c: ['#8468c0', '#a88cdc', '#dccdf6', '#5c3f96'] },
    hibiscus: { G: ['#346a38', '#4d884a', '#77ac68'], h: 46, n: 8, top: 9, leaf: 'big', f: 'mallow', c: ['#e39ab8', '#f7c6d8', '#fdeaf1', '#a81e48'] }, bluemistflower: { G: ['#3f7038', '#5a8d4a', '#86b56c'], h: 34, n: 13, top: 15, leaf: 'big', f: 'fuzz', c: ['#6c62c4', '#9088e0', '#bdb7f6'] },
    texasaster: { G: ['#42703e', '#5c8b50', '#88ae74'], h: 36, n: 30, top: 8, leaf: 'big', f: 'tiny', c: ['#8c74cc', '#b09ae6', '#ffd64a'] }, gaura: { G: ['#4a7440', '#668f54', '#93b67c'], h: 22, n: 10, top: 4, leaf: 'thin', f: 'flutter', base: 1, c: ['#f0b4c8', '#fdf0f4', '#ffffff', '#c65a80'] },
    prairieblazingstar: { G: ['#466f3e', '#5f8a4f', '#86ab6c'], h: 26, n: 6, top: 2, leaf: 'grass', f: 'spike', c: ['#8a2f94', '#b04fb4', '#dc94dc'] }, giantspiderwort: { G: ['#3f7050', '#5b8d68', '#8ab592'], h: 38, n: 11, top: 5, leaf: 'grass', f: 'three', base: 1, c: ['#8a4fc0', '#9e64d4', '#c396ee', '#c9a0f0', '#5c2f8c'] },
    giantrainlily: { G: ['#4a7a5c', '#669674', '#94ba9c'], h: 20, n: 4, top: 9, leaf: 'grass', f: 'funnel', base: 1, c: ['#e6dfe4', '#ffffff', '#e8c84a'] }, heartskullcap: { G: ['#416f40', '#5c8c54', '#88b278'], h: 28, n: 8, top: 7, leaf: 'big', f: 'hoods', base: 1, c: ['#4a4eb4', '#6f74d8', '#c3c8f8'] },
    bushyskullcap: { G: ['#5a7a52', '#76966a', '#a0bc90'], h: 28, n: 30, top: 32, f: 'lobes', mat: 1, c: ['#5a369c', '#7a54c4', '#cdb8f2', '#3f2470'] }, chocolatedaisy: { G: ['#5a7a4e', '#769666', '#a2bc8e'], h: 20, n: 9, top: 12, leaf: 'fern', f: 'ringed', base: 1, c: ['#e6b416', '#ffdc40', '#8fa04a', '#5c1f18'] },
    columbine: { G: ['#4a7a50', '#669668', '#94bc90'], h: 24, n: 9, top: 9, leaf: 'fern', f: 'lantern', base: 1, c: ['#b8281c', '#e04a30', '#ffd24a'] }, riverfern: { G: ['#3f7a34', '#5c9a48', '#90c46e'], h: 44, n: 0, top: 6, leaf: 'frond', f: 'none' },
    ponyfoot: { G: ['#8fa196', '#b0beb3', '#dde6dc'], h: 18, n: 0, top: 40, leaf: 'round', f: 'none', mat: 1, base: 1 }, wildpoinsettia: { G: ['#356b34', '#4f8a46', '#7cb066'], h: 36, n: 9, top: 13, leaf: 'thin', f: 'bracts', c: ['#c8301c', '#ee5a34', '#3f7a3a', '#e6d65a'] },
    goldeneye: { G: ['#476f3a', '#628a4c', '#8eb270'], h: 46, n: 32, top: 7, leaf: 'thin', f: 'tiny', c: ['#eab018', '#ffd43a', '#b87a10'] }, greeneyes: { G: ['#4f7642', '#6b9156', '#98b87e'], h: 26, n: 9, top: 9, leaf: 'big', f: 'ringed', base: 1, c: ['#e8b41a', '#ffd93e', '#9dbb4e', '#5f8436'] },
    lizardtail: { G: ['#3c7038', '#568d4a', '#82b46c'], h: 38, n: 8, top: 10, leaf: 'big', f: 'tail', c: ['#dcdcc6', '#ffffff'] },
    damianita: { G: ['#3f6b38', '#58874a', '#82ac68'], h: 27, n: 38, top: 26, leaf: 'thin', f: 'tiny', base: 1, mat: 1, c: ['#edb414', '#ffd634', '#c98a10'] }, desertmarigold: { G: ['#8c9f84', '#acbda2', '#d3ddca'], h: 18, n: 11, top: 13, leaf: 'fern', f: 'ringed', base: 1, c: ['#f0bc12', '#ffdc3a', '#f7c81e', '#d99a0c'] },
    greggdalea: { G: ['#7f9584', '#9eb3a0', '#c8d6c6'], h: 20, n: 20, top: 34, leaf: 'fern', f: 'fuzz', mat: 1, base: 1, c: ['#7a3f9c', '#a35fc4', '#d2a4e4'] }, desertgoldeneye: { G: ['#4a7440', '#658f54', '#90b678'], h: 40, n: 28, top: 10, leaf: 'fern', f: 'ringed', c: ['#e8b014', '#ffd43a', '#eebf28', '#c88c10'] },
    globemallow: { G: ['#6d8568', '#8ba384', '#b8caac'], h: 28, n: 12, top: 6, f: 'mallow', c: ['#d8632c', '#f28a4a', '#ffbd8a', '#8a2e14'] }, fleabane: { G: ['#547c4c', '#709a62', '#9bbf88'], h: 20, n: 19, top: 26, leaf: 'thin', f: 'ringed', base: 1, c: ['#dcd6ea', '#ffffff', '#f6d23a', '#e0ac1c'] },
    rockpenstemon: { G: ['#3f6e42', '#5a8b56', '#86b07a'], h: 28, n: 11, top: 15, f: 'hoods', base: 1, c: ['#c41c28', '#e8383c', '#ff9a88'] }, silversunflower: { G: ['#97a99c', '#b7c6b8', '#dde6da'], h: 46, n: 6, top: 5, leaf: 'big', f: 'sun' },
    clammyweed: { G: ['#4c7a40', '#679554', '#94bd7a'], h: 34, n: 9, top: 9, f: 'fuzz', c: ['#ffffff', '#f3e6ea', '#b03a72', '#e6b7c8'] }, paperflower: { G: ['#6d8b5c', '#8aa676', '#b4c99e'], h: 28, n: 46, top: 22, leaf: 'thin', f: 'tiny', mat: 1, c: ['#e8b818', '#ffde40', '#d09c12'] },
    prairiegoldenrod: { G: ['#5c7a52', '#78966a', '#a2bc90'], h: 22, n: 8, top: 14, leaf: 'thin', f: 'plume' },
    maidenhair: { G: ['#4f8f3a', '#74b152', '#a8d67e'], h: 30, n: 0, top: 20, leaf: 'round', f: 'none' }, blueflag: { G: ['#4a7f56', '#68a070', '#9cc79a'], h: 38, n: 5, top: 10, leaf: 'grass', f: 'flag', c: ['#5a4cc0', '#7f72dc', '#a99ef0', '#ffd84a'] },
    saltmarshmallow: { G: ['#5a8250', '#769e68', '#a2c28e'], h: 42, n: 11, top: 9, f: 'mallow', c: ['#e07aa8', '#f4a4c4', '#fcd6e4', '#f3cf3c'] }, stemodia: { G: ['#93a89c', '#b3c4b6', '#dce6da'], h: 15, n: 18, top: 44, leaf: 'round', f: 'tiny', base: 1, mat: 1, c: ['#7a5cc0', '#a58ae0', '#efe8ff'] },
    mountainmint: { G: ['#5f8560', '#86a884', '#c6d6c2'], h: 36, n: 13, top: 14, f: 'fuzz', c: ['#ffffff', '#e4ece0', '#cdd9cc', '#b89ac8'] }, whitetopsedge: { G: ['#4f8a40', '#6fa856', '#a0cf80'], h: 30, n: 7, top: 12, leaf: 'grass', f: 'starry', c: ['#eef2e2', '#ffffff', '#6fa856', '#d9dcc0'] }
  };
  var TUFT = {
    texasgrama: { G: ['#6a8a56', '#86a46c', '#adc48e'], dry: ['#a08c58', '#bfab72', '#dccb98'], n: 38, h: 40, wide: 40, heads: 9, top: 14, is: 'flags', c: ['#b08a58', '#d8ba84', '#f2e0b8'] },
    texasbluegrass: { G: ['#4a7a52', '#669668', '#94bc8e'], dry: ['#8f8c5c', '#b0ac78', '#d0cb9c'], n: 54, h: 30, wide: 46, heads: 10, top: 6, is: 'silk', c: ['#b9c0a4', '#dfe3cc', '#ffffff'] },
    creeksedge: { G: ['#4a7d34', '#679a48', '#97c26e'], dry: ['#5f7a40', '#7c9552', '#a3b874'], winter: ['#4f7038', '#6b8c4a', '#93b06a'], n: 66, h: 26, wide: 60, thick: 2, heads: 8, top: 18, is: 'burrs', c: ['#7f9c4c', '#c3d488'] },
    hairygrama: { G: ['#5f8456', '#7b9e6c', '#a5c08e'], dry: ['#9a8654', '#b9a46e', '#d8c694'], n: 44, h: 38, wide: 40, heads: 9, top: 11, is: 'combs', point: 1, c: ['#5c3f54', '#8d6a78', '#c9a8a8'] },
    bluegrama: { G: ['#5a8468', '#769f7e', '#a2c2a0'], dry: ['#a89460', '#c6b27c', '#e2d2a4'], n: 58, h: 38, wide: 48, heads: 11, top: 13, is: 'combs', c: ['#8a7a4c', '#bfae74', '#e8dcae'] },
    feathergrass: { G: ['#7f9a58', '#9fb672', '#c9d89c'], dry: ['#b59c60', '#d3bc80', '#efdfae'], n: 110, h: 20, wide: 50, heads: 34, top: 8, is: 'hair', c: ['#d6c084', '#ecdcae', '#fdf4d6'] },
    sacahuista: { G: ['#5a7f48', '#789c60', '#a6c288'], dry: ['#5f8048', '#7c9a5e', '#a8bf86'], n: 120, h: 30, wide: 60, heads: 9, top: 24, is: 'silk', c: ['#d8cf9c', '#f0ebcc', '#ffffff'] },
    gulfcordgrass: { G: ['#5f8c58', '#7fa872', '#adcb9c'], dry: ['#9a8a54', '#baa96e', '#d9ca94'], n: 90, h: 12, wide: 48, heads: 9, top: 4, is: 'combs', point: 1, c: ['#a08a58', '#cbb680', '#e8d9ae'] },
    alkalisacaton: { G: ['#6c8a6c', '#8aa686', '#b4c8aa'], dry: ['#a8925a', '#c7b078', '#e2d09e'], n: 74, h: 26, wide: 50, heads: 14, top: 4, is: 'sprays', c: ['#c0a884', '#dfcba8', '#f3e6cc'] },
    blackgrama: { G: ['#728c62', '#8ea67a', '#b6c89c'], dry: ['#a49260', '#c2ae7a', '#dfcfa0'], n: 46, h: 38, wide: 46, heads: 9, top: 16, is: 'combs', c: ['#9c8a60', '#cdb98a', '#efe2c0'] },
    texassedge: { G: ['#3f7a30', '#5c9944', '#8fc468'], dry: ['#577a3c', '#74954e', '#9cb872'], winter: ['#4a6e34', '#668a46', '#8eac66'], n: 100, h: 34, wide: 60, heads: 8, top: 34, is: 'burrs', c: ['#94a85a', '#d3dc9c'] },
    purpletop: { G: ['#4a7644', '#668f58', '#92b67e'], dry: ['#98804c', '#b89e66', '#d8c28e'], n: 46, h: 26, wide: 48, heads: 8, top: 3, is: 'sprays', c: ['#7a3a5c', '#a05a80', '#cf98b4'] }
  };
  // Evergreen fountains of stiff leaves: n leaves, len and wide in pixels, teeth along the edge, and what the stalk carries.
  var SPIKY = {
    texassotol: { G: ['#5a7f56', '#7a9f70', '#a9c694'], n: 78, len: 30, wide: 1.6, teeth: '#d8d6a0', stalk: 'plume', c: ['#c9c088', '#e8e2b4', '#fbf8dc'] }, twistleafyucca: { G: ['#4f7a4c', '#6f9a62', '#a0c088'], n: 26, len: 25, wide: 3, twist: 1, teeth: '#d9b46a', stalk: 'bells', c: ['#d6dcb8', '#f6f8e6', '#a3b07c'] },
    centuryplant: { G: ['#6d8f8c', '#8fb0a8', '#bfd5ca'], n: 17, len: 31, wide: 7, teeth: '#4a3a34' }, spicelily: { G: ['#5f8468', '#7fa384', '#a8c4a4'], n: 13, len: 27, wide: 5, low: 1, spots: '#5a3450', stalk: 'threads', c: ['#cfd8a4', '#eef0cc', '#8f5a5c'] }
  };
  var CACTUS = { pricklypear: 1, claretcup: 1, lacecactus: 1, candelilla: 1 };
  var VINE4 = {
    scarletleather: { G: ['#3a7446', '#569260', '#88b98a'], n: 130, leaf: 'oval', f: 'urn', c: ['#b0142c', '#dc2c3c', '#ff8c88'], nf: 17 }, snapdragonvine: { G: ['#4a7c3c', '#679a52', '#97c27a'], n: 170, leaf: 'arrow', f: 'snap', c: ['#5e2c94', '#8a4cc0', '#fff6d8'], nf: 20 },
    wisteria: { G: ['#457c38', '#62994e', '#93c276'], n: 150, leaf: 'oval', f: 'chain', c: ['#7d68c4', '#a493e2', '#d6ccf6'], nf: 11 }, mustanggrape: { G: ['#3f7034', '#5a8d48', '#d3dccb'], n: 95, leaf: 'grape', f: 'bunch', c: ['#1c1428', '#3a2850', '#8872a4'], nf: 11 }
  };
  var MATS = { stemodia: 1, greggdalea: 1, frogfruit: 1, winecup: 1, horseherb: 1, buffalograss: 1, verbena: 1, primrose: 1, asianjasmine: 1, ponyfoot: 1, scarletpea: 1 }; // low plants that spread into a carpet, wider than they are tall
  // Stand-ins bring their own drawings, or borrow another plant's
  var TABLES = { SHRUB: SHRUB, SPIKY: SPIKY, WILD: WILD, TUFT: TUFT, VINE4: VINE4, MOUND: MOUND }, LIKE = {}, PALM = {}, BAMBOO = {};
  (g.PlantStandins || []).forEach(function (p) { var t = p.art[0]; if (t === 'LIKE') LIKE[p.key] = p.art[1]; else if (t === 'PALM') PALM[p.key] = p.art[1]; else if (t === 'BAMBOO') BAMBOO[p.key] = 1; else TABLES[t][p.key] = p.art[1]; if (p.art[1].mat && p.key !== 'stsucculent') MATS[p.key] = 1; });
  function look(k, month) { // month 1 to 12, northern hemisphere
    var p = any(k), cold = month === 12 || month <= 2;
    if (p.tree) { var K = TREES.find(function (t) { return t.key === k; }), has = K.fruit && (K.fruit[0] <= K.fruit[1] ? month >= K.fruit[0] && month <= K.fruit[1] : month >= K.fruit[0] || month <= K.fruit[1]);
      if (K.green) return K.bloom && month >= K.bloom[0] && month <= K.bloom[1] ? 'green-bloom' : has ? 'green-fruit' : 'green';
      return K.bloom && month >= K.bloom[0] && month <= K.bloom[1] ? (K.early && month === 3 ? 'winter' : 'green') + '-bloom' : (cold || month === 3 ? 'winter' : month >= 10 ? 'fall' : 'green') + (has ? '-fruit' : ''); }
    if (p.annual && p.adapted) return (p.bloom[0] <= p.bloom[1] ? month >= p.bloom[0] && month <= p.bloom[1] : month >= p.bloom[0] || month <= p.bloom[1]) ? 'bloom' : 'gone'; // store annuals go in blooming and come out dead
    if (p.warm && (month > 10 || month < 4)) return 'gone'; // comes up in spring, dies with the cold
    if (p.annual) return month >= p.bloom[0] && month <= p.bloom[1] ? 'bloom' : month > p.bloom[1] && month < 10 ? 'gone' : 'green';
    if (SHRUB[k]) return (cold ? 'winter' : (p.bloom[0] <= p.bloom[1] ? month >= p.bloom[0] && month <= p.bloom[1] : month >= p.bloom[0] || month <= p.bloom[1]) ? 'bloom' : 'green') + (month >= 9 && month <= 11 ? '-fall' : '');
    if (WILD[k] && WILD[k].base && !p.annual) return month >= p.bloom[0] && month <= p.bloom[1] ? 'bloom' : 'green'; // a green tuft or mat all winter
    if (k === 'lyreleaf' || k === 'groundsel') return month >= p.bloom[0] && month <= p.bloom[1] ? 'bloom' : 'green';
    if (SPIKY[k] || CACTUS[k]) return month >= p.bloom[0] && month <= p.bloom[1] ? 'bloom' : 'green';
    if (PALM[k] || BAMBOO[k]) return 'green';
    if (p.key === 'palmetto') return month >= p.bloom[0] && month <= p.bloom[1] ? 'bloom' : 'green'; // a palm stays green
    if (p.vine && cold) return p.bare ? 'winter' : 'green';
    if (k === 'virginiacreeper' && month >= 10) return 'dry'; // red leaves in fall
    return cold ? 'winter' : month >= p.bloom[0] && month <= p.bloom[1] ? (p.grass && month >= 10 && p.bloom[0] < 10 ? 'dry' : 'bloom') : p.grass && month >= 10 ? 'dry' : 'green';
  }
  function season(k, month) { var st = look(k, month); return month === 4 && [4, 7, 10, 1].every(function (m) { return look(k, m).indexOf('bloom') < 0; }) && look(k, 5).indexOf('bloom') >= 0 ? look(k, 5) : st; } // spring stands for March to May, so a plant that only flowers from May still shows it
  function best(k) { if (TREE[k]) return TREE[k].best || 'green'; if (SHRUB[k] && SHRUB[k].best) return SHRUB[k].best; if (k === 'virginiacreeper') return 'dry'; return k === 'beautyberry' || k === 'coralberry' ? 'bloom-fall' : 'bloom'; } // the look it's known for
  // Trees share one drawing. rx and ry are half the canopy's width and height, cy its middle, w the leaf size, stems the number of trunks.
  var TREE = {
    texasredoak: { rx: 25, ry: 22, cy: 25, w: 5, trunk: 3, stems: 2, best: 'fall' }, postoak: { rx: 26, ry: 22, cy: 24, w: 6, trunk: 5, stems: 1 }, osageorange: { rx: 26, ry: 23, cy: 26, w: 5, trunk: 5, stems: 1, ball: 1, best: 'green-fruit' }, mesquite: { rx: 28, ry: 18, cy: 24, w: 2.6, trunk: 3, stems: 2, pods: 1, best: 'green-fruit' },
    mountainlaurel: { rx: 23, ry: 23, cy: 29, w: 4.4, trunk: 2, stems: 4, few: 2, best: 'green-bloom' }, cherrylaurel: { rx: 21, ry: 26, cy: 29, w: 5, trunk: 3, stems: 1, few: 2, best: 'green-bloom' }, waferash: { rx: 24, ry: 21, cy: 28, w: 5, trunk: 3, stems: 1, best: 'green-fruit' }, redbuckeye: { rx: 25, ry: 22, cy: 30, w: 7, trunk: 2, stems: 3, few: 4, candle: 1, best: 'green-bloom' },
    liveoak: { rx: 27, ry: 17, cy: 25, w: 4, trunk: 5, stems: 1 }, shumard: { rx: 25, ry: 23, cy: 25, w: 5, trunk: 4, stems: 1, best: 'fall' }, buroak: { rx: 28, ry: 22, cy: 24, w: 6, trunk: 5, stems: 1 },
    cypress: { rx: 17, ry: 27, cy: 30, w: 4, trunk: 5, stems: 1, cone: 1, best: 'fall' }, cedarelm: { rx: 21, ry: 25, cy: 27, w: 3.4, trunk: 4, stems: 1 }, pecan: { rx: 27, ry: 24, cy: 26, w: 5, trunk: 5, stems: 1 },
    redbud: { rx: 28, ry: 20, cy: 26, w: 5, trunk: 3, stems: 3, best: 'winter-bloom' }, mexplum: { rx: 27, ry: 21, cy: 26, w: 4, trunk: 3, stems: 1, best: 'winter-bloom' }, possumhaw: { rx: 25, ry: 23, cy: 29, w: 3.6, trunk: 2, stems: 5, best: 'winter-fruit' },
    peach: { rx: 25, ry: 19, cy: 29, w: 5, trunk: 3, stems: 1, best: 'green-fruit' }, plum: { rx: 24, ry: 21, cy: 27, w: 4, trunk: 3, stems: 1, best: 'winter-bloom' }, apple: { rx: 25, ry: 21, cy: 27, w: 5, trunk: 4, stems: 1, best: 'green-fruit' },
    fig: { rx: 28, ry: 23, cy: 31, w: 8, trunk: 2, stems: 5 }, crape: { rx: 24, ry: 20, cy: 23, w: 4, trunk: 2, stems: 5, best: 'green-bloom' }, pear: { rx: 20, ry: 25, cy: 27, w: 4, trunk: 4, stems: 1, best: 'winter-bloom' },
    chinquapin: { rx: 26, ry: 24, cy: 26, w: 5, trunk: 4, stems: 1 }, soapberry: { rx: 23, ry: 23, cy: 26, w: 4, trunk: 3, stems: 1, best: 'fall-fruit' }, evesnecklace: { rx: 20, ry: 23, cy: 27, w: 3.4, trunk: 2, stems: 2, best: 'green-bloom' },
    blackhaw: { rx: 23, ry: 21, cy: 28, w: 5, trunk: 3, stems: 1, best: 'green-bloom' }, mexbuckeye: { rx: 26, ry: 21, cy: 29, w: 4.6, trunk: 2, stems: 5, best: 'winter-bloom' },
    jmaple: { rx: 27, ry: 18, cy: 27, w: 3.4, trunk: 2, stems: 3 }, pistache: { rx: 27, ry: 22, cy: 25, w: 4, trunk: 4, stems: 1, best: 'fall' },
    desertwillow: { rx: 25, ry: 23, cy: 27, w: 3, trunk: 2, stems: 3, few: 4, best: 'green-bloom' }, flamesumac: { rx: 26, ry: 19, cy: 24, w: 4.6, trunk: 2, stems: 3, few: 4, best: 'fall-fruit' }, redcedar: { rx: 17, ry: 29, cy: 31, w: 3.4, trunk: 4, stems: 1, cone: 1 }, persimmon: { rx: 21, ry: 25, cy: 27, w: 5, trunk: 4, stems: 1, best: 'fall-fruit' },
    leadtree: { rx: 23, ry: 22, cy: 27, w: 3, trunk: 2, stems: 3, few: 4, puff: 1, best: 'green-bloom' }, bigtoothmaple: { rx: 23, ry: 24, cy: 26, w: 5, trunk: 3, stems: 2, best: 'fall' }, escarpmentoak: { rx: 26, ry: 18, cy: 25, w: 3.6, trunk: 3, stems: 3 },
    dogwood: { rx: 26, ry: 19, cy: 25, w: 5, trunk: 3, stems: 1, few: 2, best: 'winter-bloom' }, sweetgum: { rx: 19, ry: 28, cy: 30, w: 5, trunk: 4, stems: 1, cone: 1, best: 'fall' }, loblolly: { rx: 19, ry: 18, cy: 20, w: 5, trunk: 4, stems: 1, bark: ['#6e4630', '#8f6043', '#b18463'] },
    magnolia: { rx: 23, ry: 27, cy: 29, w: 8, trunk: 4, stems: 1, few: 7, best: 'green-bloom' }, arizonacypress: { rx: 18, ry: 28, cy: 30, w: 3.6, trunk: 4, stems: 1, cone: 1 },
    mexicanolive: { rx: 25, ry: 22, cy: 27, w: 7, trunk: 3, stems: 2, few: 4, best: 'green-bloom' }, huisache: { rx: 27, ry: 19, cy: 25, w: 2.4, trunk: 2, stems: 4, puff: 1, best: 'winter-bloom' }, smoketree: { rx: 23, ry: 23, cy: 28, w: 6, trunk: 2, stems: 3, few: 2, best: 'fall' },
    texaspersimmon: { rx: 22, ry: 23, cy: 27, w: 3, trunk: 2, stems: 5, bark: ['#a59d92', '#c4beb4', '#e2ddd4'], best: 'green-fruit' }
  };
  function mix(a, b, t) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), o = '#'; [16, 8, 0].forEach(function (s) { o += ('0' + Math.round((A >> s & 255) + ((B >> s & 255) - (A >> s & 255)) * t).toString(16)).slice(-2); }); return o; }
  function draw(k, state, v, wall) { k = LIKE[k] || k; // wall: a vine spread over a fence, with no trellis. state can carry the season too, like 'green-fall'
    var extra = (state.match(/-(bloom|fruit)$/) || [])[1]; state = state.replace(/-(bloom|fruit)$/, ''); var month = /-fall$/.test(state) ? 'fall' : ''; state = state.replace('-fall', '');
    var c = document.createElement('canvas'); c.width = c.height = N * FINE; var x = c.getContext('2d'), R = dice(v * 97 + k.length * 31 + 5), i;
    function P(a, b, col, w, h) { x.fillStyle = col; x.fillRect(Math.round(a * FINE), Math.round(b * FINE), Math.max(1, Math.round((w || 1) * FINE)), Math.max(1, Math.round((h || 1) * FINE))); }
    function any(L) { return L[Math.floor(R() * L.length)]; } var any1 = any;
    function stem(x0, x1, top, L, bend, w) { // from the ground at x0 to (x1, top); bend above 1 arches over
      var n = Math.max(2, N - 2 - top) * 1.3 * FINE; for (var t = 0; t <= 1; t += 1 / n) P(x0 + (x1 - x0) * Math.pow(t, bend || 1.6), N - 2 - (N - 2 - top) * (bend > 2 ? Math.sin(t * 1.75) : t), L[Math.min(L.length - 1, Math.floor(t * L.length))], (w || 1) * (t < 0.45 ? 1 : 0.5), 0.5); // thick at the foot, thin at the tip
    }
    function leaf(a, b, dir, len, L) { for (var j = 0; j < len; j++) { var h = j < 2 || j > len - 3 ? 1 : 2; P(a + dir * j, b - j * 0.55, L[j % 2 ? 0 : 1], 1, h + (j > 2 && j < len - 4 ? 1 : 0)); } }
    function blade(L) { return R() < 0.4 ? [L[0], L[0], L[1]] : R() < 0.6 ? L : [L[0], L[1], L[1]]; }
    var spread, tx, ty, brown = ['#6b4c2f', '#8a6642', '#a5805a'], G;
    if (state === 'gone') return c;
    var own = g.YardArt && g.YardArt[k]; // web/art-*.js can draw any plant its own way
    if (own && own({ k: k, state: state, fall: month === 'fall', extra: extra || '', v: v, wall: !!wall, best: best(k), P: P, R: R, any: any, stem: stem, leaf: leaf, blade: blade, mix: mix, brown: brown, N: N, plant: ALL.find(function (p) { return p.key === k; }), tree: TREE[k], kind: TREES.find(function (q) { return q.key === k; }) }) !== false) ; // false means: use the drawing below after all
    else if (TREE[k]) {
      var t = TREE[k], K = TREES.find(function (q) { return q.key === k; }), base = state === 'fall' ? K.fall : K.leaf, bark = t.bark ? t.bark : k === 'cypress' ? ['#7a5642', '#97705a', '#b48c74'] : ['#5a4a3c', '#776554', '#978470'], twigs = []; G = [mix(base, '#16241a', 0.42), mix(base, '#16241a', 0.2), base, mix(base, '#fff3b0', 0.3)];
      var bareT = state === 'winter', low = Math.min(N - 8, t.cy + t.ry * 0.7);
      function limb(x0, y0, x1, y1, w) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.4 + 1; for (var j = 0; j <= n; j++) { var f = j / n, z = Math.max(1, Math.round(w * (1 - f * 0.75))); P(x0 + (x1 - x0) * f - z / 2, y0 + (y1 - y0) * Math.pow(f, 0.85), bark[Math.min(2, Math.floor(f * 2 + R()))], z, 1); } }
      for (i = 0; i < t.stems; i++) { var so1 = i - (t.stems - 1) / 2, fx1 = 32 + so1 * (t.stems > 1 ? 7 : 0); for (var yt = N - 2; yt > low - 4; yt--) { var f2 = (N - 2 - yt) / (N - low + 2), tw = t.trunk + (yt > N - 5 && t.stems < 2 ? 2 : 0) + (t.cone && yt > N - 9 ? 2 : 0); P(32 + so1 * 2 + (fx1 - 32 - so1 * 2) * f2 - tw / 2, yt, bark[1], tw, 1); P(32 + so1 * 2 + (fx1 - 32 - so1 * 2) * f2 - tw / 2, yt, bark[0], Math.max(1, tw * 0.35), 1); } }
      var many = t.cone ? 34 : bareT && !extra ? 25 : 38; for (i = 0; i < many; i++) { // limbs reach the canopy's edge, and carry flowers or berries when it's bare
        var ex, ey, sy; if (t.cone) { ey = t.cy + t.ry - 4 - (i / many) * (t.ry * 2 - 5); var half = t.rx * Math.pow((ey - (t.cy - t.ry)) / (2 * t.ry), 0.8); ex = 32 + (i % 2 ? 1 : -1) * half * (0.7 + R() * 0.3); sy = Math.min(low + 4, ey + 5); limb(32, sy, ex, ey, 1.6); }
        else { a2 = 0.12 + (i + R() * 0.5) / many * 2.9; r2 = i % 3 ? 0.9 + R() * 0.1 : 0.5 + R() * 0.3; ex = 32 + Math.cos(a2) * r2 * t.rx; ey = t.cy + t.ry * 0.45 - Math.sin(a2) * r2 * t.ry * 1.4; var from = 32 + (ex - 32) * 0.12 + (t.stems > 1 ? (i % t.stems - (t.stems - 1) / 2) * 5 : 0); limb(from, low - 2, (from + ex) / 2 + (R() - 0.5) * 5, (low + ey) / 2, 2.4); limb((from + ex) / 2, (low + ey) / 2, ex, ey, 1.4); twigs.push([(from + ex) / 2, (low + ey) / 2]); }
        twigs.push([ex, ey], [ex * 0.85 + 32 * 0.15, ey * 0.85 + (t.cone ? ey : low) * 0.15]);
      }
      if (t.cone) for (var yc = low + 4; yc > t.cy - t.ry; yc--) P(31, yc, bark[1], yc > t.cy ? 3 : 2, 1);
      if (!bareT) { // clumps of leaves, lit from the upper left
        var clumps = []; for (i = 0; i < (t.cone ? 30 : 26); i++) { a2 = i * 2.4; r2 = Math.sqrt((i + 0.5) / 26); if (t.cone) { var f3 = (i + 0.5) / 30, hw = t.rx * Math.pow(f3, 0.75); clumps.push([32 + (i % 2 ? 1 : -1) * hw * (i % 4 < 2 ? 0.75 : 0.3) * (0.8 + R() * 0.3), t.cy - t.ry + 3 + f3 * (t.ry * 2 - 8), 4 + f3 * 5]); } else clumps.push([32 + Math.cos(a2) * r2 * (t.rx - 6), t.cy + Math.sin(a2) * r2 * (t.ry - 5), 7 + R() * 2]); }
        clumps.sort(function (a, b) { return b[1] - a[1]; }).forEach(function (c) { for (var j = 0; j < 26; j++) { var a = R() * 6.283, r = Math.sqrt(R()), dx = Math.cos(a) * r, dy = Math.sin(a) * r, li = -dy * 0.7 - dx * 0.35 + (t.cy - c[1]) / t.ry * 0.45, col = G[li > 0.62 ? 3 : li > 0.1 ? 2 : li > -0.5 ? 1 : 0]; P(c[0] + dx * c[2], c[1] + dy * c[2] * 0.8, col, t.w * (0.5 + R() * 0.5), Math.max(1, t.w * 0.45)); } });
      }
      if (extra === 'bloom') { var B2 = K.bloom[2], two = [mix(B2, '#3a1030', 0.25), B2, mix(B2, '#ffffff', 0.45)]; twigs.forEach(function (q, qi) { if (t.few && qi % t.few) return; if (t.puff) { P(q[0] - 2, q[1] - 1, two[0], 5, 3); P(q[0] - 1, q[1] - 2, two[1], 3, 5); P(q[0] - 1, q[1] - 1, two[2], 1, 1); return; } if (t.candle) { for (var cj = 0; cj < 11; cj++) P(q[0] - (cj > 3 ? 1 : 0), q[1] - 7 + cj, any1(two), cj > 3 ? 3 : 2, 1); return; } for (var j = 0; j < 9; j++) P(q[0] + (R() - 0.5) * 9, q[1] + (R() - 0.5) * 7, any1(two), 2, 2); }); }
      if (extra === 'fruit') twigs.forEach(function (q, qi) { if (t.ball) { if (qi % 10) return; P(q[0] - 2, q[1] - 1, mix(K.fruit[2], '#2a3a10', 0.5), 5, 4); P(q[0] - 1, q[1] - 2, K.fruit[2], 3, 5); P(q[0] - 2, q[1] - 1, K.fruit[2], 4, 2); P(q[0] - 1, q[1] - 1, mix(K.fruit[2], '#ffffff', 0.5), 1, 1); return; } if (t.pods) { if (qi % 5) return; P(q[0], q[1], K.fruit[2], 1, 6); P(q[0] + 2, q[1] + 1, mix(K.fruit[2], '#ffffff', 0.3), 1, 5); return; } for (var j = 0; j < (bareT ? 4 : 1); j++) { var bx = q[0] + (R() - 0.5) * 8, by = q[1] + (R() - 0.5) * 6; P(bx, by, K.fruit[2], 2, 2); P(bx, by, mix(K.fruit[2], '#ffffff', 0.5)); } });
    } else if (k === 'coneflower' || k === 'susan') {
      var cone = k === 'coneflower', top = cone ? 6 : 12; G = state === 'winter' ? brown : cone ? ['#2c5a2a', '#3f7a36', '#57954a'] : ['#38652c', '#4d8238', '#6a9c4a'];
      if (state === 'winter') { for (i = 0; i < 7; i++) { tx = 32 + (i - 3) * 6 + R() * 3; ty = top + 14 + R() * 14; stem(32 + (i - 3) * 2, tx, ty, brown); P(tx - 1, ty - 3, '#3b291c', 4, 3); } }
      else {
        for (i = 0; i < 16; i++) leaf(32 + (R() - 0.5) * 16, N - 3 - R() * (cone ? 20 : 15), R() < 0.5 ? -1 : 1, 9 + R() * 7, G);
        var n = cone ? 7 : 9, order = []; for (i = 0; i < n; i++) order.push(i); order.sort(function (a, b) { return Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2); });
        order.forEach(function (i) {
          tx = 32 + (i - (n - 1) / 2) * (cone ? 7.6 : 6.2) + (R() - 0.5) * 3; ty = top + Math.abs(i - (n - 1) / 2) * 3.2 + R() * 12; stem(32 + (i - n / 2) * 2, tx, ty + 2, G, 1.5, 1);
          tx = Math.round(tx); ty = Math.round(ty);
          if (state !== 'bloom') { P(tx - 1, ty, '#7fa65a', 3, 3); return; }
          if (cone) { // petals droop under a round orange cone
            [[-5, 3, 2, 3], [-3, 2, 2, 5], [-1, 3, 3, 5], [2, 2, 2, 5], [4, 3, 2, 3]].forEach(function (q, j) { P(tx + q[0], ty + q[1], ['#c45fa6', '#e08cc6', '#cf6fb3', '#e08cc6', '#b04f94'][j], q[2], q[3]); });
            P(tx - 3, ty, '#8a3b14', 7, 3); P(tx - 2, ty - 2, '#b5531a', 5, 3); P(tx - 1, ty - 2, '#e58a35', 2, 1); P(tx + 1, ty - 1, '#e58a35');
          } else { // flat yellow daisy, dark eye
            P(tx - 5, ty + 1, '#f2b91d', 11, 2); P(tx - 4, ty - 1, '#ffd23f', 9, 6); P(tx - 2, ty - 2, '#ffd23f', 5, 8); P(tx - 3, ty + 3, '#d9940f', 2, 1); P(tx + 2, ty + 3, '#d9940f', 2, 1); P(tx - 1, ty, '#3a2114', 3, 3); P(tx - 1, ty, '#6b3f22', 1, 1);
          }
        });
      }
    } else if (k === 'milkweed' || k === 'antelopehorn' || k === 'swampmilkweed') { // several stiff leafy stems, each topped by flat clusters
      var mw = { milkweed: ['#d9520a', '#f26a0f', '#ff8a2b', '#b8430a', ['#ffb347', '#ffc861', '#ff9a3d']], antelopehorn: ['#8fa85a', '#c5d38a', '#eef3cf', '#7a5a86', ['#ffffff', '#e3ecb8', '#a98bb5']], swampmilkweed: ['#b04a7c', '#d6799f', '#f0a8c4', '#8d3a63', ['#f8c9dc', '#ffe0ec', '#e58bb0']] }[k]; G = state === 'winter' ? brown : ['#3a6530', '#4f7a3a', '#6d9a4c'];
      if (state === 'winter') for (i = 0; i < 5; i++) stem(32 + (i - 2) * 2, 32 + (i - 2) * 6, 40 + R() * 10, brown, 1.3);
      else for (i = 0; i < 9; i++) {
        var o = [0, 8, 1, 7, 2, 6, 3, 5, 4][i] - 4; tx = Math.round(32 + o * 6 + (R() - 0.5) * 2); ty = Math.round(13 + Math.abs(o) * 3.4 + R() * 4); stem(32 + o * 1.8, tx, ty, G, 1.4);
        for (var y1 = 0; y1 < 9; y1++) { var yy1 = ty + 5 + y1 * 4, f1 = Math.max(0, (N - 2 - yy1) / (N - 2 - ty)), x1 = 32 + o * 1.8 + (tx - 32 - o * 1.8) * Math.pow(f1, 1.4); if (yy1 < N - 5) leaf(x1, yy1, y1 % 2 ? 1 : -1, 6 + R() * 3, G); }
        if (state !== 'bloom') { P(tx - 2, ty, '#8fb35e', 5, 2); continue; }
        P(tx - 5, ty + 1, mw[0], 11, 2); P(tx - 4, ty - 1, mw[1], 9, 3); P(tx - 3, ty - 2, mw[2], 7, 1); for (var q1 = 0; q1 < 7; q1++) P(tx - 4 + R() * 8, ty - 2 + R() * 4, any(mw[4])); P(tx - 3, ty + 3, mw[3], 2, 1); P(tx + 2, ty + 3, mw[3], 2, 1);
      }
    } else if (k === 'sage') {
      G = state === 'winter' ? ['#6f6a55', '#8b8468', '#a49c7d'] : ['#4f7358', '#6f9270', '#92ad8a'];
      for (i = 0; i < 22; i++) leaf(32 + (R() - 0.5) * 22, N - 3 - R() * 24, R() < 0.5 ? -1 : 1, 6 + R() * 5, G);
      for (i = 0; i < 10; i++) {
        tx = Math.round(32 + (i - 4.5) * 5.2 + (R() - 0.5) * 3); ty = Math.round(6 + Math.abs(i - 4.5) * 2.4 + R() * 9); stem(32 + (i - 4.5) * 2.4, tx, ty, G, 1.4);
        if (state === 'bloom') for (var j = 0; j < 17; j++) { var w = j < 3 ? 1 : j % 3 === 2 ? 2 : 3; P(tx - (w > 1 ? 1 : 0), ty + j, any(['#4a50c8', '#5d66e0', '#7f8af2', '#3a3da0']), w); }
        else if (state === 'winter') P(tx, ty, '#5a523f', 1, 12);
      }
    } else if (k === 'bluestem') {
      G = state === 'winter' ? ['#8a4a2c', '#b36f42', '#d3a06c'] : state === 'dry' ? ['#7d4a3a', '#b0613f', '#d98d5a'] : ['#4d7d78', '#6fa195', '#9cc2ac'];
      for (i = 0; i < 46; i++) { spread = (R() - 0.5); stem(32 + spread * 24, 32 + spread * 44, 5 + Math.abs(spread) * 30 + R() * 20, R() < 0.25 && state === 'bloom' ? ['#6b6f8f', '#8f7f95', '#b58a86'] : blade(G), 1.7); }
      if (state !== 'green') for (i = 0; i < 26; i++) { spread = R() - 0.5; P(32 + spread * 36, 6 + Math.abs(spread) * 24 + R() * 14, any(['#f3e8d6', '#e6d3b8']), 1, 2); }
    } else if (k === 'oats') {
      G = state === 'winter' ? ['#8f7a52', '#b39c6c', '#cdb988'] : state === 'dry' ? ['#7f7a3c', '#a89a55', '#cdb56e'] : ['#2f6e35', '#4a9147', '#74b463'];
      for (i = 0; i < 40; i++) { spread = R() - 0.5; stem(32 + spread * 24, 32 + spread * 54, 22 + Math.abs(spread) * 22 + R() * 16, blade(G), 1.9); }
      for (i = 0; i < 14; i++) leaf(32 + (R() - 0.5) * 20, N - 6 - R() * 26, R() < 0.5 ? -1 : 1, 8 + R() * 6, G);
      if (state !== 'green') for (i = 0; i < 9; i++) { // flat seed heads hang from arching stems
        spread = (i - 4) / 8; tx = Math.round(32 + spread * 50); ty = Math.round(9 + Math.abs(spread) * 16 + R() * 6); stem(32 + spread * 8, tx, ty, G, 1.9);
        var S = state === 'bloom' ? ['#a9cf6a', '#d3e89b', '#7fae4a'] : ['#c79a55', '#ecca8b', '#9c7238'];
        [[0, 1], [spread < 0 ? -4 : 4, 5], [spread < 0 ? 3 : -3, 8]].forEach(function (q) { var a = tx + q[0], b = ty + q[1]; P(a, b, S[2]); P(a - 1, b + 1, S[0], 3, 4); P(a, b + 1, S[1], 1, 4); P(a, b + 5, S[2]); });
      }
    } else if (k === 'zexmenia' || k === 'aster') { // leafy mounds covered in small daisies
      var zx = k === 'zexmenia'; G = zx ? ['#47683a', '#5f854b', '#7ea362'] : ['#3f6b45', '#55865a', '#77a878'];
      if (state === 'winter') for (i = 0; i < 16; i++) { spread = R() - 0.5; stem(32 + spread * 14, 32 + spread * 50, 34 + Math.abs(spread) * 20 + R() * 10, brown, 1.3); }
      else {
        for (i = 0; i < 150; i++) { var a2 = R() * 3.1416, r2 = Math.sqrt(R()), mx2 = 32 + Math.cos(a2) * r2 * 28, my2 = N - 4 - Math.sin(a2) * r2 * (zx ? 38 : 42), h2 = Math.sin(a2) * r2; leaf(mx2, my2, R() < 0.5 ? -1 : 1, 4 + R() * 3, h2 > 0.65 ? [G[1], G[2]] : h2 > 0.3 ? [G[1], G[1]] : [G[0], G[0]]); }
        if (state === 'bloom') for (i = 0; i < (zx ? 15 : 74); i++) {
          a2 = 0.25 + R() * 2.65; r2 = zx ? 0.55 + R() * 0.5 : 0.35 + R() * 0.66; tx = Math.round(32 + Math.cos(a2) * r2 * 27); ty = Math.round(N - 6 - Math.sin(a2) * r2 * (zx ? 42 : 43));
          if (zx) { P(tx - 3, ty, '#f5a81c', 7, 2); P(tx - 1, ty - 2, '#ffc23d', 3, 6); P(tx - 2, ty - 1, '#ffb52b', 5, 4); P(tx, ty, '#a85a10', 1, 2); }
          else { P(tx - 2, ty, any(['#8a6fd1', '#9c84e0', '#7458bd']), 5, 2); P(tx - 1, ty - 1, '#a893ea', 3, 4); P(tx, ty, '#ffd64a', 1, 2); }
        }
      }
    } else if (k === 'muhly') { // fine green fountain under a pink cloud
      G = state === 'winter' ? ['#a08a5c', '#bfa977', '#d8c69a'] : ['#38603c', '#4f7f4b', '#75a265'];
      for (i = 0; i < 60; i++) { spread = R() - 0.5; stem(32 + spread * 14, 32 + spread * 56, 26 + Math.abs(spread) * 34 + R() * 10, blade(G), 1.8); }
      if (state !== 'green') { // the cloud: many hair-thin arching plumes, thick in the middle and ragged at the edge
        var K2 = state === 'bloom' ? ['#d06a98', '#e58bb0', '#f2aac8', '#f9d0e0'] : ['#b99d6b', '#d2ba8c', '#e4d2ac', '#f0e4c8'];
        for (i = 0; i < 150; i++) { a2 = 0.12 + R() * 2.9; r2 = 0.55 + R() * 0.45; stem(32 + (R() - 0.5) * 10, 32 + Math.cos(a2) * r2 * 29, N - 8 - Math.sin(a2) * r2 * 50, [G[1], K2[0], K2[1], K2[i % 4]], 1.7); }
        for (i = 0; i < 520; i++) { a2 = R() * 6.283; r2 = Math.pow(R(), 0.6); tx = 32 + Math.cos(a2) * r2 * 26; ty = 21 + Math.sin(a2) * r2 * 16; P(tx, ty, K2[Math.min(3, Math.floor((1 - (ty - 5) / 32) * 3 + R() * 1.4))], 2, 1); }
      }
    } else if (k === 'bluebonnet') {
      if (state === 'gone') return c;
      G = ['#3f6f4a', '#588c5c', '#80b07c'];
      for (i = 0; i < 34; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * 25; ty = N - 5 - Math.sin(a2) * r2 * (state === 'bloom' ? 20 : 7); P(tx - 3, ty, G[1], 7, 1); P(tx, ty - 3, G[2], 1, 6); P(tx - 2, ty - 2, G[1], 1, 1); P(tx + 2, ty - 2, G[1], 1, 1); P(tx - 2, ty + 2, G[0], 1, 1); P(tx + 2, ty + 2, G[0], 1, 1); }
      if (state === 'bloom') for (i = 0; i < 6; i++) { tx = Math.round(32 + (i - 2.5) * 8.5 + (R() - 0.5) * 3); ty = Math.round(8 + Math.abs(i - 2.5) * 4 + R() * 6); stem(32 + (i - 2.5) * 4, tx, ty + 18, G, 1.3, 2);
        P(tx, ty, '#f2f4ff', 1, 2); P(tx - 1, ty + 2, '#e4e8ff', 3, 2); // white tip, then rings of small pea flowers
        for (var j2 = 0; j2 < 7; j2++) { var y2 = ty + 4 + j2 * 3, w2 = j2 < 1 ? 2 : j2 < 3 ? 3 : 4, o2 = j2 % 2; for (var x2 = -w2; x2 <= w2; x2 += 2) { P(tx + x2 + (o2 ? 0 : 1) - 1, y2 + (Math.abs(x2) > 2 ? 1 : 0), any(['#3d52c6', '#5569e0', '#2f3fa3']), 2, 2); } P(tx + (o2 ? -1 : 1), y2, '#eef0ff', 1, 1); }
      }
    } else if (k === 'crossvine' || k === 'passionflower') { // two more vines on the same trellis
      var cv = k === 'crossvine'; if (!wall) for (i = 0; i < 4; i++) P(17 + i * 10, 3, '#9a7a54', 2, N - 5); if (!wall) for (i = 0; i < 6; i++) P(14, 7 + i * 10, '#86683f', 37, 2);
      if (state === 'winter' && !cv) for (i = 0; i < (wall ? 11 : 6); i++) stem(wall ? 12 + i * 4 : 26 + i * 2.4, wall ? 4 + i * 5.6 : 18 + i * 5.6, (wall ? 8 : 26) + R() * 18, brown, 1.2);
      else {
        G = cv ? (state === 'winter' || state === 'dry' ? ['#4b3f3a', '#6b4c48', '#5c6b44'] : ['#2c5a35', '#3f7746', '#6ba464']) : ['#35682f', '#4c8a40', '#7fb762'];
        for (i = 0; i < (wall ? 230 : 118); i++) { tx = 32 + (R() - 0.5) * (wall ? 62 : 38); ty = 5 + Math.pow(R(), 0.9) * 52; if (R() < (ty > 44 ? 0.4 : 0)) continue; if (cv) { P(tx - 1, ty - 3, G[1], 2, 7); P(tx, ty - 3, G[2], 1, 5); P(tx + 2, ty - 1, G[0], 2, 5); } else { P(tx - 3, ty, G[1], 7, 2); P(tx - 1, ty - 3, G[2], 2, 5); P(tx - 2, ty + 1, G[0], 1, 2); P(tx + 2, ty + 1, G[0], 1, 2); } }
        if (state === 'bloom') for (i = 0; i < (cv ? 20 : 11); i++) { tx = Math.round(32 + ((i * 0.618) % 1 - 0.5) * (wall ? 56 : 36)); ty = Math.round(8 + i / (cv ? 20 : 11) * 40 + R() * 4);
          if (cv) { P(tx - 1, ty - 3, '#b8371f', 3, 4); P(tx - 2, ty + 1, '#d9512a', 5, 2); P(tx - 3, ty + 3, '#f0a53a', 7, 2); P(tx - 1, ty + 3, '#ffd873', 3, 2); }
          else { P(tx - 4, ty - 1, '#a98bdc', 9, 3); P(tx - 1, ty - 4, '#a98bdc', 3, 9); P(tx - 3, ty - 3, '#c3adf0', 7, 7); P(tx - 2, ty - 2, '#6d3fa8', 5, 5); P(tx - 1, ty - 1, '#f3f0dc', 3, 3); P(tx, ty, '#7c9a4a', 1, 1); } }
      }
    } else if (k === 'leatherflower' || k === 'virginiacreeper') { // nodding purple bells, or leaves in fives that turn red
      var lf = k === 'leatherflower', red = !lf && state === 'dry'; if (!wall) for (i = 0; i < 4; i++) P(17 + i * 10, 3, '#9a7a54', 2, N - 5); if (!wall) for (i = 0; i < 6; i++) P(14, 7 + i * 10, '#86683f', 37, 2);
      if (state === 'winter') for (i = 0; i < (wall ? 11 : 6); i++) stem(wall ? 12 + i * 4 : 26 + i * 2.4, wall ? 4 + i * 5.6 : 18 + i * 5.6, (wall ? 8 : 26) + R() * 18, brown, 1.2);
      else {
        G = lf ? ['#2f6a35', '#478a43', '#76b35e'] : red ? ['#8a1f22', '#bd3328', '#e8674a'] : ['#2b6132', '#3f8042', '#6dae5e'];
        for (i = 0; i < (wall ? (lf ? 260 : 200) : lf ? 100 : 112); i++) { tx = 32 + (R() - 0.5) * (wall ? 60 : 38); ty = 5 + Math.pow(R(), 0.9) * 52; if (R() < (ty > 44 ? 0.4 : 0)) continue; if (lf) { P(tx - 2, ty, G[1], 4, 3); P(tx - 1, ty - 1, G[2], 2, 2); P(tx, ty + 2, G[0], 1, 2); } else { P(tx, ty - 3, G[2], 1, 4); P(tx - 3, ty - 1, G[1], 3, 2); P(tx + 1, ty - 1, G[1], 3, 2); P(tx - 2, ty + 1, G[0], 2, 2); P(tx + 1, ty + 1, G[0], 2, 2); } }
        if (state === 'bloom' && lf && wall) for (i = 0; i < 9; i++) { tx = Math.round(32 + ((i * 0.618) % 1 - 0.5) * 48); ty = Math.round(7 + i * 4.8 + R() * 3); P(tx - 5, ty, '#7a2f9e', 11, 3); P(tx - 6, ty + 2, '#9a45c0', 13, 3); P(tx - 3, ty, '#c583e0', 4, 4); P(tx - 7, ty + 4, '#d9a4ee', 4, 2); P(tx + 4, ty + 4, '#d9a4ee', 4, 2); } // a fence panel is narrow and tall, so its bells are drawn wide
        if (state === 'bloom' && lf && !wall) for (i = 0; i < 15; i++) { tx = Math.round(32 + ((i * 0.618) % 1 - 0.5) * 36); ty = Math.round(7 + i / 15 * 42 + R() * 4); P(tx, ty - 3, G[0], 1, 3); P(tx - 1, ty, '#6f3a8c', 3, 2); P(tx - 2, ty + 1, '#8c52ac', 5, 4); P(tx - 1, ty + 1, '#b98ad2', 1, 3); P(tx - 3, ty + 5, '#d3b2e2', 2, 1); P(tx + 2, ty + 5, '#d3b2e2', 2, 1); P(tx, ty + 5, '#efe2c4', 1, 1); }
        if (red) for (i = 0; i < 12; i++) { tx = 32 + (R() - 0.5) * (wall ? 54 : 34); ty = 10 + R() * 36; P(tx, ty, '#232b4c', 2, 2); P(tx + 2, ty + 2, '#38446e', 2, 2); }
      }
    } else if (k === 'indiangrass' || k === 'switchgrass') { // two tall grasses: gold plumes, or an airy haze
      var ig = k === 'indiangrass'; G = state === 'winter' ? ['#9a6f3c', '#bd9155', '#d9b67c'] : state === 'dry' ? (ig ? ['#9a6a34', '#c08a48', '#dcb06c'] : ['#a88a34', '#cbab4a', '#e6cf7c']) : ig ? ['#47746a', '#639386', '#8fb8a4'] : ['#3f7548', '#5a9458', '#8abb74'];
      for (i = 0; i < 52; i++) { spread = R() - 0.5; stem(32 + spread * 16, 32 + spread * (ig ? 48 : 40), 24 + Math.abs(spread) * 30 + R() * 14, blade(G), ig ? 1.8 : 1.5); }
      if (state !== 'green') for (i = 0; i < (ig ? 9 : 13); i++) { var og = i - (ig ? 4 : 6); tx = 32 + og * (ig ? 4.8 : 3.4) + (R() - 0.5) * 2; ty = 3 + Math.abs(og) * 1.5 + R() * 5; stem(32 + og * 1.6, tx, ty, [G[0], G[1]], 1.4);
        if (ig) for (var g1 = 0; g1 < 15; g1++) P(tx - (g1 > 2 ? 1 : 0) + (R() - 0.5), ty + g1, any(state === 'bloom' ? ['#c98a2e', '#e3ab48', '#f3cd7a'] : ['#b98d56', '#d6b27c']), g1 > 2 && g1 < 12 ? 3 : 1, 1);
        else for (g1 = 0; g1 < 26; g1++) { var gy = R() * 20; P(tx + (R() - 0.5) * gy * 0.7, ty + gy, any(state === 'bloom' ? ['#b57f86', '#d3a3a0', '#e8c8b8'] : ['#dcc68c', '#efe0b0']), 1, 1); } }
    } else if (k === 'coreopsis') { // thin branching stems under a cloud of small gold and maroon daisies
      if (state === 'gone') return c; G = ['#41713a', '#5a8e4a', '#85b468'];
      if (state === 'green') for (i = 0; i < 46; i++) { spread = R() - 0.5; stem(32 + spread * 12, 32 + spread * 44, N - 12 - R() * 10 + Math.abs(spread) * 8, blade(G), 1.8); }
      else { for (i = 0; i < 26; i++) { spread = (i + 0.5) / 26 - 0.5; stem(32 + spread * 14, 32 + spread * 50, 14 + Math.abs(spread) * 22 + R() * 12, G, 1.4); } for (i = 0; i < 46; i++) leaf(32 + (R() - 0.5) * 34, N - 4 - R() * 26, R() < 0.5 ? -1 : 1, 4 + R() * 4, G);
        for (i = 0; i < 26; i++) { a2 = i * 2.4; r2 = Math.sqrt((i + 0.5) / 26); tx = Math.round(32 + Math.cos(a2) * r2 * 27); ty = Math.round(21 + Math.sin(a2) * r2 * 14 + Math.abs(Math.cos(a2) * r2) * 6); P(tx - 3, ty, '#f3b61a', 7, 2); P(tx - 2, ty - 1, '#ffcf33', 5, 4); P(tx - 1, ty - 2, '#ffcf33', 3, 6); P(tx - 1, ty - 1, '#8c2318', 3, 3); P(tx, ty, '#4a140e', 1, 1); } }
    } else if (k === 'honeysuckle') { // a vine on a simple trellis
      if (!wall) for (i = 0; i < 4; i++) P(17 + i * 10, 3, '#9a7a54', 2, N - 5); if (!wall) for (i = 0; i < 6; i++) P(14, 7 + i * 10, '#86683f', 37, 2);
      G = ['#3b6b45', '#4f8a58', '#86b98a'];
      for (i = 0; i < (wall ? 240 : 125); i++) { tx = 32 + (R() - 0.5) * (wall ? 61 : 38); ty = 5 + Math.pow(R(), 0.85) * 52; if (R() < (ty > 40 ? 0.35 : 0)) continue; P(tx - 2, ty, any(G), 5, 3); P(tx - 1, ty - 1, G[2], 2, 1); }
      if (state === 'bloom') for (i = 0; i < (wall ? 24 : 17); i++) { tx = Math.round(32 + (R() - 0.5) * (wall ? 58 : 36)); ty = Math.round(6 + R() * 36); [-2, 0, 2].forEach(function (q) { P(tx + q, ty + Math.abs(q), '#d8433b', 1, 5); P(tx + q, ty + 5 + Math.abs(q), '#ffc861', 1, 1); }); P(tx - 1, ty - 1, '#b52f2f', 3, 2); }
    } else if (SHRUB[k]) { // rounded leafy shrubs that differ in leaf, outline and what they carry
      var H = SHRUB[k], up = H.up || 0, bare = state === 'winter' && !H.green || state === 'bloom' && !!H.early, foot = H.foot || 15; G = state === 'winter' && H.cold ? H.cold : month === 'fall' && H.fall ? H.fall : state === 'bloom' && H.flush ? H.flush : H.leaf;
      var tips = []; if (bare) for (i = 0; i < (H.twigs || 30); i++) { spread = (i + 0.5) / (H.twigs || 30) - 0.5; tx = 32 + spread * H.rx * 2.1; ty = N - 6 - H.ry * 1.95 * (0.5 + R() * 0.45) + Math.abs(spread) * 12; stem(32 + spread * foot, tx, ty, brown, H.arch || 1.3); if (H.early) for (var sq = 0; sq < 3; sq++) { var tq = 0.35 + sq * 0.2, bx = 32 + spread * foot + (tx - 32 - spread * foot) * Math.pow(tq, H.arch), by = N - 2 - (N - 2 - ty) * tq, dq = (sq + i) % 2 ? 1 : -1; for (var lq = 0; lq < 7; lq++) P(bx + dq * lq, by - lq * 0.35, brown[1], 1, 1); tips.push([bx + dq * 6, by - 2]); } if (i % 3 === 0) stem(32 + spread * (foot + 3), tx + (R() - 0.5) * 12, ty + 6 + R() * 8, [brown[1], brown[2]], 1.6); for (var u = 0.55; u < 1; u += 0.2) tips.push([32 + spread * foot + (tx - 32 - spread * foot) * Math.pow(u, H.arch || 1.3), N - 2 - (N - 2 - ty) * u]); }
      else {
        for (i = 0; i < 7; i++) stem(32 + (i - 3) * 2, 32 + (i - 3) * H.rx / 4, N - 6 - H.ry * 1.2, ['#4a3a26', '#5f4b33'], 1.2);
        for (i = 0; i < H.n; i++) {
          var a3 = R() * 6.283, r3 = Math.sqrt(R()), h3 = Math.sin(a3) * r3, lx3 = 32 + Math.cos(a3) * r3 * H.rx * (up ? 1 - 0.35 * Math.max(0, h3) : 1), ly3 = N - 4 - H.ry - h3 * H.ry, t3 = Math.max(0, Math.min(3, Math.floor((h3 + 1) * 1.7 + R() * 0.8))), w3 = H.w * (0.8 + R() * 0.4), c3 = G[t3];
          if (H.is === 'spiky') { P(lx3 - 3, ly3, c3, 7, 1); P(lx3, ly3 - 3, c3, 1, 6); P(lx3 - 1, ly3 - 1, c3, 3, 3); P(lx3 - 1, ly3 - 1, G[Math.min(3, t3 + 1)], 1, 1); } // three stiff leaflets, holly-like
          else if (H.thin) { P(lx3 - 1, ly3, c3, 1, w3); P(lx3, ly3 - 1, c3, 1, w3); } else { P(lx3 - w3 / 2, ly3, c3, w3, Math.max(1, w3 * 0.55)); P(lx3 - w3 / 4, ly3 - 1, c3, w3 / 2, Math.max(2, w3 * 0.55 + 2)); if (w3 > 4) P(lx3, ly3, G[Math.min(3, t3 + 1)], 1, 2); }
        }
      }
      var show = H.show[state === 'bloom' && month === 'fall' && H.show.fall ? 'fall' : month === 'fall' && H.show.fall ? 'fall' : state]; if (show) for (i = 0; i < show.n; i++) {
        a3 = i * 2.4 + 0.3; r3 = Math.sqrt((i + 0.6) / show.n); lx3 = Math.round(32 + Math.cos(a3) * r3 * (H.rx - 1)); ly3 = Math.round(N - 6 - H.ry - Math.sin(a3) * r3 * (H.ry - 1)); if (bare) { var at3 = tips[Math.floor(R() * tips.length)]; lx3 = Math.round(at3[0]); ly3 = Math.round(at3[1]); }
        if (show.is === 'berries') { P(lx3 - 1, ly3 - 1, show.c[0], 4, 4); P(lx3, ly3, show.c[1], 2, 2); P(lx3, ly3 - 1, show.c[2], 1, 1); }
        else if (show.is === 'mop') { for (var mp = 0; mp < show.r * show.r * 1.6; mp++) { var ma = R() * 6.283, mr = Math.sqrt(R()) * show.r; P(lx3 + Math.cos(ma) * mr, ly3 + Math.sin(ma) * mr * 0.75, show.c[Math.sin(ma) < -0.2 ? 2 : Math.sin(ma) < 0.5 ? 1 : 0], 2, 2); } }
        else if (show.is === 'flat') { P(lx3 - 5, ly3, show.c[0], 11, 2); P(lx3 - 4, ly3 - 1, show.c[1], 9, 2); for (var fl = 0; fl < 7; fl++) P(lx3 - 4 + R() * 8, ly3 - 2 + R() * 2, show.c[2], 1, 1); }
        else if (show.is === 'head') { P(lx3 - 3, ly3 - 1, show.c[0], 7, 4); P(lx3 - 2, ly3 - 2, show.c[0], 5, 6); P(lx3 - 2, ly3 - 1, show.c[1], 5, 3); P(lx3 - 1, ly3 - 1, show.c[2], 3, 2); }
        else if (show.is === 'rose') { P(lx3 - 2, ly3 - 2, show.c[0], 5, 5); P(lx3 - 1, ly3 - 3, show.c[1], 3, 5); P(lx3 - 2, ly3 - 1, show.c[1], 4, 2); P(lx3 - 1, ly3 - 2, show.c[2], 2, 2); }
        else if (show.is === 'fringe') { P(lx3 - 2, ly3 - 2, show.c[0], 1, 3); P(lx3, ly3 - 3, show.c[1], 1, 5); P(lx3 + 2, ly3 - 2, show.c[0], 1, 4); P(lx3 - 1, ly3, show.c[2], 1, 2); P(lx3 + 1, ly3 - 1, show.c[2], 1, 2); }
        else if (show.is === 'pepper') { P(lx3, ly3 - 2, show.c[0], 2, 4); P(lx3, ly3 - 2, show.c[1], 1, 2); } // small and upright
        else if (show.is === 'dots') { P(lx3, ly3, show.c[0], 2, 2); P(lx3, ly3, show.c[1], 1, 1); }
        else if (show.is === 'disc') { P(lx3 - 3, ly3 - 1, show.c[0], 7, 3); P(lx3 - 1, ly3 - 3, show.c[0], 3, 7); P(lx3 - 2, ly3 - 2, show.c[1], 5, 5); P(lx3, ly3, show.c[2], 1, 2); }
        else if (show.is === 'bell') { P(lx3 - 1, ly3 - 4, show.c[0], 3, 3); P(lx3 - 2, ly3 - 2, show.c[1], 5, 4); P(lx3 - 3, ly3 + 1, show.c[1], 7, 2); P(lx3 - 1, ly3 - 1, show.c[2], 1, 3); }
        else if (show.is === 'torch') for (var jt = 0; jt < 8; jt++) { P(lx3, ly3 - 10 + jt * 2, show.c[0], 1, 3); P(lx3 + (jt % 2 ? 1 : -4), ly3 - 10 + jt * 2, show.c[jt % 3 ? 1 : 0], 4, 1); if (jt % 3 === 0) P(lx3 + (jt % 2 ? 4 : -4), ly3 - 10 + jt * 2, show.c[2], 1, 1); }
        else if (show.is === 'tubes') { P(lx3, ly3 - 2, show.c[0], 1, 5); P(lx3 - 1, ly3 - 3, show.c[1], 3, 2); P(lx3 + 1, ly3 - 1, show.c[0], 1, 2); }
        else { P(lx3 - 2, ly3 - 1, show.c[0], 5, 3); P(lx3 - 1, ly3 - 2, show.c[1], 3, 4); P(lx3, ly3, show.c[2], 1, 2); }
      }
    } else if (k === 'redyucca') { // an evergreen fountain with tall coral stalks
      G = ['#3f5a45', '#5b7a5c', '#86a27c']; for (i = 0; i < 58; i++) { spread = R() - 0.5; stem(32 + spread * 12, 32 + spread * 54, 34 + Math.abs(spread) * 30 + R() * 8, blade(G), 1.7); }
      for (i = 0; i < 5; i++) { tx = Math.round(32 + (i - 2) * 9 + (R() - 0.5) * 4); ty = Math.round(3 + Math.abs(i - 2) * 4 + R() * 5); if (state !== 'bloom') { if (i % 2) stem(32 + (i - 2) * 3, tx, ty + 6, brown, 1.3); continue; }
        stem(32 + (i - 2) * 3, tx, ty, ['#8c4a46', '#b5605a'], 1.3); for (var j3 = 0; j3 < 8; j3++) { var o3 = j3 % 2 ? 1 : -3; P(tx + o3, ty + 1 + j3 * 3, any(['#e0604f', '#ee7d68', '#c94b45']), 3, 2); P(tx + o3 + 1, ty + 2 + j3 * 3, '#ffc9a0', 1, 1); } }
    } else if (k === 'paleyucca') { // a low star of broad, pale blue-green blades, with one tall stalk of white bells
      G = ['#6d8f86', '#8fb0a4', '#bcd3c6', '#dfe6c8'];
      for (i = 0; i < 25; i++) { var ay = 0.08 + (i * 0.618 % 1) * 2.98, ly1 = 19 + (i % 5) * 1.6, dk = i < 12 ? 0 : 1; for (var ey1 = 0; ey1 < ly1; ey1++) { var ty1 = ey1 / ly1, wy1 = Math.max(1, Math.round(4.4 * Math.sin(Math.min(1, ty1 * 0.8 + 0.2) * 3.0))); P(32 + Math.cos(ay) * (3 + ey1 * 1.12) - wy1 / 2, N - 5 - Math.sin(ay) * ey1 * 1.05, G[dk], wy1, 2); P(32 + Math.cos(ay) * (3 + ey1 * 1.12) - wy1 / 2, N - 5 - Math.sin(ay) * ey1 * 1.05, G[ey1 % 6 ? dk + 1 : 3], 1, 2); } }
      if (state === 'bloom') { P(31, 3, '#7f9a72', 2, N - 22); P(31, 3, '#a5b98a', 1, N - 22); for (i = 0; i < 13; i++) { var sy2 = i % 2 ? 1 : -1, wy2 = i < 2 || i > 11 ? 2 : 3; ty = 4 + i * 2.5; tx = 32 + sy2 * wy2; P(tx - 2, ty + 1, '#e6e8cf', 5, 4); P(tx - 1, ty, '#fbfbee', 3, 4); P(tx - 2, ty + 4, '#a9b48c', 5, 1); } }
    } else if (k === 'sedge') { // a low, soft mop of fine green blades
      G = state === 'winter' ? ['#4c6a35', '#678746', '#8aa562'] : ['#3f6d2f', '#5a8f3f', '#86b85c']; for (i = 0; i < 110; i++) { spread = R() - 0.5; stem(32 + spread * 26, 32 + spread * 60, 20 + Math.abs(spread) * 46 + R() * 16, blade(G), 2); }
      if (state === 'bloom') for (i = 0; i < 9; i++) { spread = R() - 0.5; tx = Math.round(32 + spread * 34); ty = Math.round(14 + Math.abs(spread) * 30 + R() * 6); P(tx, ty, '#c9b46a', 1, 5); P(tx + 1, ty + 1, '#e6d694', 1, 3); }
    } else if (k === 'pigeonberry') { // a loose, low mat with hanging red beads and pale pink spikes
      G = state === 'winter' ? brown : ['#2f6433', '#44824a', '#6aa762']; if (state === 'winter') { for (i = 0; i < 14; i++) { spread = R() - 0.5; stem(32 + spread * 16, 32 + spread * 56, 42 + R() * 12, brown, 1.5); } }
      else { for (i = 0; i < 120; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); leaf(32 + Math.cos(a2) * r2 * 27, N - 4 - Math.sin(a2) * r2 * 42, R() < 0.5 ? -1 : 1, 5 + R() * 4, Math.sin(a2) * r2 > 0.55 ? [G[1], G[2]] : [G[0], G[1]]); }
        if (state === 'bloom') for (i = 0; i < 13; i++) { a2 = 0.3 + (i + R() * 0.6) / 13 * 2.6; r2 = 0.5 + R() * 0.48; tx = Math.round(32 + Math.cos(a2) * r2 * 25); ty = Math.round(N - 8 - Math.sin(a2) * r2 * 44); if (i % 3) for (var b3 = 0; b3 < 4; b3++) { P(tx + (b3 % 2), ty + b3 * 3, '#d3202c', 2, 2); P(tx + (b3 % 2), ty + b3 * 3, '#ff7a6c', 1, 1); } else P(tx, ty - 5, '#f6d3df', 2, 8); } }
    } else if (k === 'lyreleaf' || k === 'groundsel') { // a flat rosette with bare stems of flowers above it
      var ly = k === 'lyreleaf'; G = ly ? ['#3f6b3c', '#588a4c', '#7f5a72'] : ['#2f6436', '#45844a', '#6faa62'];
      for (i = 0; i < 26; i++) { var d5 = i % 2 ? 1 : -1, len5 = 9 + R() * 16, up5 = 2 + R() * 12, w5 = ly ? 3 : 4, x5, y5; for (var j5 = 0; j5 < len5; j5++) { var t5 = j5 / len5; x5 = 32 + d5 * (j5 + 1); y5 = N - 3 - up5 * Math.sin(t5 * 2.1); var fat = Math.max(1, Math.round(w5 * Math.sin(Math.min(1, t5 * 1.15 + 0.12) * 2.9))); P(x5, y5 - fat / 2, i < 13 ? G[0] : G[1], 1, fat + 1); if (fat > 1) P(x5, y5 - fat / 2, i < 13 ? G[1] : ly ? '#7ba765' : G[2], 1, 1); if (ly && j5 % 3 === 1) P(x5, y5, G[2], 1, Math.max(1, fat - 1)); } }
      if (state === 'bloom') for (i = 0; i < (ly ? 7 : 8); i++) { tx = Math.round(32 + (i - 3.5) * 6 + (R() - 0.5) * 4); ty = Math.round(5 + Math.abs(i - 3.5) * 2.6 + R() * 7); stem(32 + (i - 3.5) * 3, tx, ty, ly ? ['#5b4a52', '#6f7a4c'] : G, 1.3);
        if (ly) for (var j4 = 0; j4 < 5; j4++) { P(tx - 3, ty + j4 * 5, '#a9b4ec', 3, 2); P(tx + 1, ty + j4 * 5 + 1, '#c3ccf6', 3, 2); P(tx - 1, ty + j4 * 5, '#6b4a63', 2, 2); }
        else [[0, 0], [-4, 3], [4, 3], [-1, 5]].forEach(function (q) { P(tx + q[0] - 2, ty + q[1], '#f4c21c', 5, 2); P(tx + q[0] - 1, ty + q[1] - 1, '#ffd640', 3, 4); P(tx + q[0], ty + q[1], '#c27a10', 1, 2); }); }
    } else if (k === 'mistflower' || k === 'penstemon' || k === 'cedarsage' || k === 'indianblanket' || k === 'sunflower' || k === 'cardinal' || k === 'obedient' || k === 'ironweed') { // leafy stems, told apart by what's on top
      if (state === 'gone') return c;
      var U = { mistflower: { G: ['#4a7a34', '#64984a', '#8dbb68'], h: 26, n: 11, top: 10 }, penstemon: { G: ['#2f5f38', '#447a48', '#69a062'], h: 30, n: 7, top: 5 }, cedarsage: { G: ['#3d6b45', '#558758', '#7da877'], h: 20, n: 6, top: 6 }, indianblanket: { G: ['#4c7446', '#668f58', '#8bb076'], h: 24, n: 9, top: 9 }, sunflower: { G: ['#3f6a34', '#58864a', '#7ca868'], h: 44, n: 7, top: 3 }, cardinal: { G: ['#2c5f30', '#417c40', '#68a35a'], h: 32, n: 6, top: 4 }, obedient: { G: ['#3b6d38', '#54894a', '#80b26a'], h: 32, n: 7, top: 6 }, ironweed: { G: ['#3a6237', '#527e49', '#7ca467'], h: 40, n: 8, top: 4 } }[k]; G = U.G;
      if (state === 'winter') { if (k === 'penstemon' || k === 'cedarsage') for (i = 0; i < 34; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); P(32 + Math.cos(a2) * r2 * 17 - 3, N - 4 - Math.sin(a2) * r2 * 8, G[i % 3], 6, 2); P(32 + Math.cos(a2) * r2 * 17 - 2, N - 5 - Math.sin(a2) * r2 * 8, G[2], 3, 1); } else for (i = 0; i < 13; i++) { tx = 32 + (i - 6) * 4.4 + R() * 3; ty = U.top + 12 + R() * 14; stem(32 + (i - 6) * 1.8, tx, ty, brown); P(tx - 1, ty - 2, brown[0], 3, 3); } }
      else {
        for (i = 0; i < 9; i++) stem(32 + (i - 4) * 2.4, 32 + (i - 4) * (k === 'sunflower' ? 4 : 5.4), N - 2 - U.h * (1 - Math.abs(i - 4) * 0.1), G, 1.4);
        for (i = 0; i < (k === 'sunflower' ? 90 : 80); i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * (k === 'sunflower' ? 17 : 23); ty = N - 3 - Math.sin(a2) * r2 * U.h; leaf(tx, ty, tx > 32 ? -1 : 1, 5 + R() * 6, Math.sin(a2) * r2 > 0.55 ? [G[1], G[2]] : [G[0], G[1]]); }
        if (state === 'bloom') for (i = 0; i < U.n; i++) { var off = i - (U.n - 1) / 2; tx = Math.round(32 + off * (54 / U.n) + (R() - 0.5) * 3); ty = Math.round(U.top + Math.abs(off) * (k === 'sunflower' ? 2.4 : 2.2) + R() * (k === 'mistflower' ? 16 : 9)); stem(32 + off * 2.6, tx, ty + 2, G, 1.4);
          if (k === 'mistflower') { for (var m1 = 0; m1 < 26; m1++) P(tx - 4 + R() * 9, ty - 3 + R() * 6, any(['#8f86d8', '#a9a0ec', '#c9c3fa', '#7a70c4']), 1, 2); }
          else if (k === 'penstemon') { for (var m2 = 0; m2 < 5; m2++) { var sd = m2 % 2 ? 1 : -4; P(tx + sd, ty + m2 * 5, '#b277d6', 4, 3); P(tx + sd + (sd > 0 ? 3 : 0), ty + m2 * 5 + 1, '#e2c1f4', 2, 2); } }
          else if (k === 'cedarsage') { for (var m3 = 0; m3 < 5; m3++) { P(tx - 4, ty + m3 * 5, '#d8202c', 4, 2); P(tx + 1, ty + m3 * 5 + 2, '#f04a42', 4, 2); P(tx, ty + m3 * 5, '#7a2a30', 1, 3); } }
          else if (k === 'cardinal') { for (var c1 = 0; c1 < 8; c1++) { var sc = c1 % 2 ? 1 : -3; if (c1) { P(tx + sc, ty + c1 * 3, any(['#d0101f', '#ef2f38']), 3, 2); P(tx + sc + (sc > 0 ? 2 : 0), ty + c1 * 3 + 1, '#ff7a72', 1, 1); } P(tx, ty + c1 * 3, '#8f0d18', 1, 3); } }
          else if (k === 'obedient') { for (var o1 = 0; o1 < 6; o1++) { P(tx - 3, ty + o1 * 4, any(['#c98bc4', '#dba6d6']), 3, 3); P(tx + 1, ty + o1 * 4 + 1, any(['#c98bc4', '#b574b0']), 3, 3); P(tx - 3, ty + o1 * 4, '#f3d8f0', 1, 1); P(tx, ty + o1 * 4, '#6d8a52', 1, 4); } }
          else if (k === 'ironweed') { for (var w1 = 0; w1 < 9; w1++) { var ix = tx - 5 + R() * 9, iy = ty - 2 + R() * 7; P(ix, iy, any(['#8e3fa8', '#a65cc0']), 3, 2); P(ix, iy - 1, '#d49be6', 2, 1); P(ix + 1, iy + 2, '#4a3a55', 1, 1); } }
          else if (k === 'indianblanket') { P(tx - 4, ty, '#f4b92a', 9, 3); P(tx - 1, ty - 3, '#f4b92a', 3, 9); P(tx - 3, ty - 2, '#f4b92a', 7, 7); P(tx - 2, ty - 1, '#d8402c', 5, 5); P(tx - 3, ty + 1, '#d8402c', 7, 1); P(tx - 1, ty, '#7a2318', 3, 3); }
          else for (var m4 = 0; m4 < 4; m4++) { var fx = tx + (m4 % 2 ? 3 : -3) * (m4 > 0 ? 1 : 0), fy = ty + m4 * 6; P(fx - 3, fy, '#f2bd1c', 7, 2); P(fx - 2, fy - 2, '#ffd63e', 5, 6); P(fx, fy, '#7a5316', 2, 2); }
        }
      }
    } else if (k === 'frogfruit' || k === 'winecup') { // flat, spreading mats
      if (state === 'gone') return c; var wc = k === 'winecup'; G = state === 'winter' ? (wc ? ['#5c6f46', '#788b5c', '#97a878'] : ['#7d6a4a', '#998461', '#b5a17c']) : wc ? ['#3f6d3a', '#5a8c4e', '#82b06e'] : ['#4b7440', '#669454', '#8fb874'];
      for (i = 0; i < (state === 'winter' ? 60 : 120); i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * 29; ty = N - 3 - Math.sin(a2) * r2 * (wc ? 26 : 24); if (wc) { P(tx - 2, ty, G[1], 5, 1); P(tx, ty - 2, G[2], 1, 4); P(tx - 2, ty - 2, G[0], 1, 1); P(tx + 2, ty - 2, G[0], 1, 1); } else { P(tx - 2, ty, any(G), 4, 2); P(tx - 1, ty - 1, G[2], 2, 1); } }
      if (state === 'bloom') for (i = 0; i < (wc ? 11 : 16); i++) { a2 = 0.2 + (i + R() * 0.7) / (wc ? 11 : 16) * 2.75; r2 = 0.45 + R() * 0.6; tx = Math.round(32 + Math.cos(a2) * r2 * 26); ty = Math.round(N - 8 - Math.sin(a2) * r2 * 27); if (ty < N - 14) stem(tx, tx, ty + 3, G, 1);
        if (wc) { P(tx - 3, ty - 2, '#c2247e', 7, 5); P(tx - 2, ty - 3, '#d8409a', 5, 5); P(tx - 1, ty - 1, '#f3d6ea', 3, 2); } else { P(tx - 2, ty - 1, '#f4e8f2', 5, 3); P(tx - 1, ty - 2, '#fffafd', 3, 1); P(tx - 1, ty - 1, '#7a3f6e', 3, 2); } }
    } else if (k === 'blackfoot' || k === 'fournerve') { // small daisies: white on a mound, or yellow on bare stems over a tuft
      var bf = k === 'blackfoot'; G = bf ? (state === 'winter' ? ['#6d6f58', '#88896c', '#a5a586'] : ['#56704e', '#718b64', '#97ae86']) : ['#5f7f66', '#7d9c80', '#a6bf a2'.replace(' ', '')];
      if (bf) for (i = 0; i < 170; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); P(32 + Math.cos(a2) * r2 * 27, N - 4 - Math.sin(a2) * r2 * 38, Math.sin(a2) * r2 > 0.55 ? G[2] : any(G), 1 + R() * 3, 2); }
      else for (i = 0; i < 70; i++) { spread = R() - 0.5; stem(32 + spread * 18, 32 + spread * 46, N - 10 - R() * 14 + Math.abs(spread) * 12, blade(G), 1.6); }
      if (state === 'bloom') for (i = 0; i < (bf ? 26 : 9); i++) { if (bf) { a2 = i * 2.4; r2 = Math.sqrt((i + 0.5) / 26); tx = Math.round(32 + Math.cos(a2) * r2 * 25); ty = Math.round(N - 22 - Math.sin(a2) * r2 * 18); } else { tx = Math.round(32 + (i - 4) * 6 + (R() - 0.5) * 3); ty = Math.round(7 + Math.abs(i - 4) * 2.5 + R() * 10); stem(32 + (i - 4) * 2.6, tx, ty + 2, G, 1.4); }
        if (bf) { P(tx - 3, ty, '#ffffff', 7, 2); P(tx - 1, ty - 2, '#ffffff', 4, 6); P(tx - 2, ty - 1, '#f2f3ea', 5, 4); P(tx, ty, '#f0b41e', 2, 2); } else { P(tx - 4, ty, '#f4b91a', 9, 2); P(tx - 1, ty - 3, '#f4b91a', 3, 8); P(tx - 3, ty - 2, '#ffd238', 7, 6); P(tx - 1, ty - 1, '#e08e12', 3, 3); } }
    } else if (k === 'sideoats' || k === 'lindheimer') {
      var so = k === 'sideoats'; G = state === 'winter' ? ['#a48a58', '#c2a974', '#ddc898'] : so ? (state === 'dry' ? ['#8a7a42', '#ab9753', '#cbb677'] : ['#4d7a4a', '#6a965c', '#97b983']) : ['#5b7f78', '#7a9f93', '#a5c2b2'];
      for (i = 0; i < (so ? 44 : 74); i++) { spread = R() - 0.5; stem(32 + spread * (so ? 14 : 20), 32 + spread * 56, (so ? 30 : 24) + Math.abs(spread) * 34 + R() * 10, blade(G), 1.9); }
      if (state !== 'green') for (i = 0; i < (so ? 9 : 15); i++) { var o6 = i - (so ? 4 : 7); tx = 32 + o6 * (so ? 5.6 : 3.7) + (R() - 0.5) * 3; ty = 4 + Math.abs(o6) * 1.6 + R() * 6; stem(32 + o6 * 1.4, tx, ty, so ? [G[1], '#a98a5a'] : [G[1], '#b9aa86'], 1.6);
        if (so) for (var q6 = 0; q6 < 8; q6++) { P(tx + (o6 < 0 ? 1 : -2), ty + 2 + q6 * 3, state === 'bloom' ? any(['#b5563c', '#c9774e', '#8d6a62']) : '#cdb27a', 2, 2); } // seeds hang down one side
        else for (q6 = 0; q6 < 20; q6++) P(tx - 1 + (R() - 0.5) * 2, ty + q6, state === 'bloom' ? any(['#cbbfb6', '#e2d8cc', '#b5a7a4']) : any(['#e6d8b4', '#d2c196']), 1 + (q6 > 4 && q6 < 15 ? 1 : 0), 1); }
    } else if (WILD[k]) {
      if (state === 'gone') return c; var W = WILD[k]; G = state === 'winter' && W.cold || W.G;
      if (state === 'winter' && !W.cold) for (i = 0; i < 12; i++) { tx = 32 + (i - 5.5) * 4.4 + R() * 3; ty = Math.min(N - 14, W.top + 10 + R() * 14); stem(32 + (i - 5.5) * 1.8, tx, ty, brown, 1.4); P(tx - 1, ty - 2, brown[0], 3, 3); }
      else {
        var hh = state === 'bloom' || W.mat ? W.h : W.h * (W.base ? 0.6 : 0.85), wide9 = W.mat ? 29 : W.leaf === 'big' ? 22 : 20;
        if (W.leaf === 'grass') for (i = 0; i < 44; i++) { spread = R() - 0.5; stem(32 + spread * 18, 32 + spread * 46, N - hh - 4 - R() * 6 + Math.abs(spread) * 14, blade(G), 1.8); }
        else if (W.leaf === 'frond') [-4, 4, -3, 3, -2, 2, -1, 1, 0].forEach(function (nf, qf) { // back to front
          var L0 = 26 + (4 - Math.abs(nf)) * 5.5, af = nf * 0.27, dk0 = qf % 2 ? 0 : 1, xf = 32 + nf * 1.2, yf = N - 3, an = -1.571 + af * 0.55; for (var ef = 0; ef < L0; ef++) { xf += Math.cos(an); yf += Math.sin(an); an += af * 0.052; var uf = ef / L0, wf = uf < 0.2 ? 0 : 6.5 * Math.sin((uf - 0.2) * 3.6 + 0.35) + 0.6; if (wf > 0.8 && ef % 3 < 2) for (var hf = 1; hf <= wf; hf++) { P(xf - Math.sin(an) * hf, yf + Math.cos(an) * hf + hf * 0.25, G[ef % 3 ? dk0 : dk0 + 1], 1, 1); P(xf + Math.sin(an) * hf, yf - Math.cos(an) * hf + hf * 0.25, G[ef % 3 ? dk0 : dk0 + 1], 1, 1); } P(xf, yf, uf < 0.2 ? '#7a6a3a' : G[0], 1, 1); }
        }); // arching fronds, cut into leaflets
        else if (W.leaf === 'round') for (i = 0; i < 125; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * 28; ty = N - 5 - Math.sin(a2) * r2 * hh; var Lr = Math.sin(a2) * r2 > 0.5 ? 1 : 0; P(tx - 2, ty - 1, G[Lr], 5, 3); P(tx - 1, ty - 2, G[Lr + 1], 3, 4); P(tx, ty - 1, G[2], 1, 1); }
        else if (W.leaf === 'paddle') for (i = 0; i < 19; i++) { var ap = 0.22 + (i * 0.618 % 1) * 2.7, lp = 17 + (i % 4) * 2.4; for (var ep = 0; ep < lp; ep++) { var wp = ep < 5 ? 1 : Math.max(1, Math.round(6 * Math.sin(Math.min(1, (ep - 4) / (lp - 4)) * 2.9 + 0.15))), px = 32 + Math.cos(ap) * (3 + ep * 1.05), py = N - 4 - Math.sin(ap) * ep * 1.1; P(px - wp / 2, py, i < 10 ? G[0] : G[1], wp, 2); P(px, py, i < 10 ? G[1] : G[2], 1, 2); } } // broad upright leaves on short stalks
        else for (i = 0; i < (W.leaf === 'big' ? 60 : W.leaf === 'fern' ? 78 : 95); i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * wide9; ty = N - 3 - Math.sin(a2) * r2 * hh; var L9 = Math.sin(a2) * r2 > 0.55 ? [G[1], G[2]] : [G[0], G[1]], d9 = Math.abs(tx - 32) < 9 ? (R() < 0.5 ? -1 : 1) : tx > 32 ? 1 : -1;
          if (W.leaf === 'fern') { for (var e9 = 0; e9 < 7; e9++) { P(tx + d9 * e9, ty - e9 * 0.5, L9[1]); if (e9 % 2) { P(tx + d9 * e9, ty - e9 * 0.5 - 2, L9[1], 1, 2); P(tx + d9 * e9, ty - e9 * 0.5 + 1, L9[0], 1, 2); } } }
          else if (W.leaf === 'big') { P(tx - 4, ty, L9[0], 9, 3); P(tx - 3, ty - 1, L9[1], 7, 3); P(tx - 1, ty, L9[1], 5, 1); }
          else if (W.leaf === 'thin') leaf(tx, ty, d9, 8 + R() * 4, L9); else { P(tx - 2, ty, L9[0], 5, 2); P(tx - 1, ty - 1, L9[1], 3, 2); } }
        if (state === 'bloom') for (i = 0; i < W.n; i++) { var o9 = i - (W.n - 1) / 2, z9; tx = Math.round(32 + o9 * ((W.mat ? 56 : 50) / W.n) + (R() - 0.5) * 3); ty = Math.round(W.top + Math.abs(o9) * (W.mat ? 13 : 16) / W.n + R() * (W.mat ? 14 : W.n > 9 ? 14 : 8)); if (W.f === 'tiny' ? i % 5 === 0 : !W.mat || ty < N - W.h) stem(32 + o9 * (W.f === 'tiny' ? 0.7 : 2.4), tx, ty + 2, W.f === 'lily' ? ['#8a6a58', '#9fb07c'] : G, 1.4);
          if (FLOWER[W.f]) { FLOWER[W.f](P, tx, ty, W.c, any, o9 < 0 ? -1 : 1); continue; }
          if (W.f === 'bells') for (z9 = 0; z9 < 34; z9++) P(tx, ty + z9, G[z9 > 16 ? 0 : 1], 1, 1);
          if (W.f === 'cup') { var c9 = W.c || ['#e79ab8', '#f2b8cc', '#fbdde6', '#fffbe8', '#e6d24a'], b0 = W.big ? 1 : 0; P(tx - 4 - b0, ty - 1 - b0, c9[0], 9 + 2 * b0, 4 + 2 * b0); P(tx - 3 - b0, ty - 3 - b0, c9[1], 7 + 2 * b0, 7 + 2 * b0); P(tx - 2 - b0, ty - 2 - b0, c9[2], 5 + 2 * b0, 4 + b0); P(tx - 1, ty - 1, c9[3], 3, 2); P(tx, ty - 1, c9[4], 1, 2); }
          else if (W.f === 'star') { [[0, -5], [-5, -1], [5, -1], [-3, 4], [3, 4]].forEach(function (q) { for (var e = 1; e <= 5; e++) P(tx + q[0] * e / 5 - 1, ty + q[1] * e / 5 - 1, e > 3 ? '#ffd83a' : '#f2be1a', 3, 3); P(tx + q[0] * 1.15, ty + q[1] * 1.15, '#b98a10', 1, 1); }); P(tx - 1, ty - 1, '#d08f12', 3, 3); P(tx, ty, '#8f5d0c', 1, 1); } // five petals, notched at the tip
          else if (W.f === 'three') { var c3p = W.c || ['#6a62cc', '#7d74dd', '#9a92ee', '#a39cf2', '#4a3f9c']; P(tx - 4, ty - 2, c3p[0], 4, 4); P(tx + 1, ty - 2, c3p[0], 4, 4); P(tx - 2, ty + 1, c3p[1], 5, 4); P(tx - 3, ty - 2, c3p[2], 2, 2); P(tx + 2, ty - 2, c3p[2], 2, 2); P(tx - 1, ty + 2, c3p[3], 2, 2); P(tx - 1, ty - 1, c3p[4], 3, 2); P(tx - 1, ty - 1, '#ffe05a', 1, 1); P(tx + 1, ty - 1, '#ffe05a', 1, 1); P(tx, ty + 1, '#ffe05a', 1, 1); P(tx - 2, ty + 6, G[1], 1, 3); P(tx + 2, ty + 6, G[1], 1, 3); }
          else if (W.f === 'plume') { var h11 = o9 < 0 ? -1 : 1; for (z9 = 0; z9 < 4; z9++) for (var q9 = 0; q9 < 9 + z9; q9++) { var u11 = q9 / (9 + z9); P(tx + (z9 % 2 ? 1 : -1) * u11 * (4 + z9 * 1.6), ty + z9 * 5 - Math.sin(u11 * 2.6) * 3 + u11 * 2, any(['#e2ab14', '#f7cc2c', '#ffe26a']), 2, 2); } P(tx, ty - 1, '#ffe26a', 2, 2); P(tx + h11, ty - 2, '#f7cc2c', 1, 2); }
          else if (W.f === 'tower') { for (z9 = 0; z9 < 26; z9++) P(tx, ty + 12 + z9, G[z9 > 12 ? 0 : 1], 1, 1); [[-4, 10, 2, 5], [-2, 10, 1, 7], [0, 10, 1, 8], [2, 10, 1, 7], [3, 10, 2, 5]].forEach(function (q, j) { P(tx + q[0], ty + q[1], j % 2 ? '#edb51a' : '#ffd338', q[2], q[3]); }); P(tx - 2, ty + 1, '#3a2416', 5, 9); P(tx - 1, ty, '#4e3220', 3, 10); P(tx - 1, ty + 2, '#7a5636', 1, 6); }
          else if (W.f === 'trumpet') { P(tx - 4, ty - 1, '#9a82d0', 9, 3); P(tx - 1, ty - 4, '#9a82d0', 3, 8); P(tx - 3, ty - 3, '#b6a2e4', 7, 6); P(tx - 2, ty - 2, '#d2c4f4', 3, 2); P(tx - 1, ty - 1, '#7a5fb4', 3, 2); P(tx, ty, '#f1ebff', 1, 1); }
          else if (W.f === 'whorls') for (z9 = 0; z9 < 6; z9++) { P(tx, ty + z9 * 4, '#6a2430', 1, 4); if (z9) { var w11 = z9 > 2 ? 3 : 2; P(tx - w11, ty + z9 * 4, any(['#d81a26', '#ef3a36']), w11, 2); P(tx + 1, ty + z9 * 4 + 1, any(['#d81a26', '#ef3a36']), w11, 2); P(tx - w11, ty + z9 * 4 + 1, '#ff8a78', 1, 1); } }
          else if (W.f === 'verbena') { for (z9 = 0; z9 < 12; z9++) P(tx - 4 + R() * 8, ty - 2 + R() * 4, any(['#8f58c4', '#a873da', '#c79cf0']), 2, 2); P(tx - 1, ty, '#e8d4fb', 1, 1); }
          else if (W.f === 'hat') { P(tx - 1, ty - 5, '#6d5a44', 3, 6); P(tx, ty - 5, '#a08a66', 1, 5); [[-4, 2, 3], [-2, 1, 4], [1, 1, 4], [3, 2, 3]].forEach(function (q) { P(tx + q[0], ty + q[1], '#e9a91f', 2, q[2]); P(tx + q[0], ty + q[1], '#8c2a1c', 2, q[2] - 1); }); }
          else if (W.f === 'tiers') for (z9 = 0; z9 < 4; z9++) { var w9 = 1.5 + z9 * 0.4, y9 = ty + z9 * 7; P(tx - w9 - 1, y9 + 2, '#d9c6e6', w9 * 2 + 3, 1); P(tx - w9, y9, any(['#b98ad0', '#c9a0dc']), w9 * 2 + 1, 2); P(tx - w9 + 1, y9 - 1, '#ecd9f5', 2, 1); P(tx + 1, y9 - 1, '#9d6bb8', 2, 1); }
          else if (W.f === 'daisy') { P(tx - 4, ty, '#eab418', 9, 2); P(tx - 1, ty - 3, '#eab418', 3, 8); P(tx - 3, ty - 2, '#ffd338', 7, 6); P(tx - 1, ty - 1, '#c98a14', 3, 3); P(tx, ty - 1, '#e8b038', 1, 1); }
          else if (W.f === 'ball') { P(tx - 4, ty - 1, '#8fa867', 9, 4); P(tx - 3, ty - 3, '#b9cc8c', 7, 7); for (z9 = 0; z9 < 8; z9++) P(tx - 3 + R() * 6, ty - 3 + R() * 6, any(['#eef0cc', '#7d3f58', '#dbe5ae'])); }
          else if (W.f === 'bells') for (z9 = 0; z9 < 5; z9++) { var s9 = z9 % 2 ? 1 : -6; P(tx + s9, ty + z9 * 6, '#d9a8c8', 6, 5); P(tx + s9 + 1, ty + z9 * 6, '#f8ebf3', 3, 3); P(tx + s9 + (s9 > 0 ? 4 : 0), ty + z9 * 6 + 1, '#b06a98', 1, 3); }
          else if (W.f === 'pea') { P(tx - 3, ty - 1, '#e8b01a', 7, 3); P(tx - 2, ty - 3, '#ffd23a', 5, 6); P(tx - 1, ty, '#a83a1c', 2, 1); P(tx + 1, ty - 1, '#7a2a18', 1, 2); }
          else if (W.f === 'wand') for (z9 = 0; z9 < 24; z9++) { P(tx - (z9 > 3 ? 1 : 0) + (R() - 0.5) * 2, ty + z9, any(['#9a4fc0', '#b873d8', '#d6a2ee']), z9 > 3 ? 3 : 1, 1); }
          else if (W.f === 'spire') for (z9 = 0; z9 < 13; z9++) { var s10 = z9 % 2 ? 1 : -4; if (z9) { P(tx + s10, ty + z9 * 3, any(['#d32a1c', '#ee4a2e']), 4, 2); P(tx + s10 + (s10 > 0 ? 3 : 0), ty + z9 * 3 + 1, '#ffb27a', 1, 1); } P(tx, ty + z9 * 3, '#a3261a', 1, 3); }
          else if (W.f === 'cloud') { for (z9 = 0; z9 < 16; z9++) P(tx - 5 + R() * 10, ty - 2 + R() * 5, any(['#ffffff', '#f1f0e2', '#dddcc6']), 2, 2); P(tx - 1, ty, '#8d9468', 1, 1); }
          else if (W.f === 'lily') { P(tx - 3, ty - 3, '#ffffff', 2, 5); P(tx + 2, ty - 3, '#ffffff', 2, 5); P(tx - 1, ty - 4, '#ffffff', 3, 7); P(tx - 2, ty, '#f3eef0', 5, 3); P(tx, ty - 2, '#e8c84a', 1, 2); P(tx - 3, ty - 4, '#f2d8e0', 1, 1); P(tx + 3, ty - 4, '#f2d8e0', 1, 1); }
          else { P(tx - 1, ty, '#f2c21e', 3, 1); P(tx, ty - 1, '#f2c21e', 1, 3); P(tx, ty, '#c98a14', 1, 1); } }
      }
    } else if (SPIKY[k]) {
      var Z = SPIKY[k]; G = Z.G; for (i = 0; i < Z.n; i++) { var az = Z.low ? 0.12 + (i * 0.618 % 1) * 2.9 : 0.04 + (i * 0.618 % 1) * 3.06, back4 = i < Z.n / 2, lz = Z.len * (0.82 + (i % 5) * 0.045); for (var ez = 0; ez < lz; ez++) { var uz = ez / lz, wz = Math.max(1, Math.round(Z.wide * (uz < 0.25 ? 0.75 + uz : 1) * Math.min(1, (1 - uz) * 2.6))), zx1 = 32 + Math.cos(az) * (2 + ez * 1.02) + (Z.twist ? Math.sin(ez * 0.42 + i) * 1.6 : 0), zy = N - 5 - Math.sin(az) * ez * (Z.low ? 0.62 : 1.02) + (Z.low ? uz * uz * 7 : 0); if (zy > N - 3) continue;
          P(zx1 - wz / 2, zy, G[back4 ? 0 : 1], wz, 2); if (wz > 2) P(zx1 - wz / 2, zy, G[back4 ? 1 : 2], 1, 2); else if (!back4 && ez % 3 === 0) P(zx1, zy, G[2], 1, 1); if (Z.teeth && !back4 && wz > 1 && ez % 5 === 2) P(zx1 + wz / 2, zy, Z.teeth, 1, 1); if (Z.spots && !back4 && (ez + i) % 5 === 0) P(zx1 - 1, zy, Z.spots, 2, 1); } if (Z.wide > 5) P(32 + Math.cos(az) * (3 + lz * 1.02), N - 6 - Math.sin(az) * lz * 1.02, '#3a2a28', 1, 2); }
      if (state === 'bloom' && Z.stalk) { P(31, 2, '#8a9a6a', 2, Z.low ? N - 14 : N - 24); if (Z.stalk === 'plume') for (i = 0; i < 90; i++) { var uh = R(); P(32 + (R() - 0.5) * (2 + Math.sin(uh * 3) * 6), 2 + uh * 28, any(Z.c), 2, 2); }
        else if (Z.stalk === 'bells') for (i = 0; i < 13; i++) { var sb = i % 2 ? 1 : -1; ty = 3 + i * 2.6; tx = 32 + sb * (i < 2 || i > 11 ? 1 : 3); P(tx - 2, ty + 1, Z.c[0], 5, 4); P(tx - 1, ty, Z.c[1], 3, 3); P(tx - 2, ty + 4, Z.c[2], 4, 1); }
        else for (i = 0; i < 9; i++) { var st4 = i % 2 ? 1 : -1; ty = 4 + i * 3; P(32 + (st4 > 0 ? 1 : -5), ty, Z.c[0], 5, 2); P(32 + st4 * 5, ty - 3, Z.c[1], 1, 4); P(32 + st4 * 7, ty - 3, Z.c[1], 1, 4); P(32 + st4 * 5, ty - 4, Z.c[2], 1, 1); P(32 + st4 * 7, ty - 4, Z.c[2], 1, 1); } }
    } else if (k === 'pricklypear') { // flat pads stacked on each other, with yellow flowers along the top edges
      G = ['#4f7f5a', '#6d9f70', '#9cc494']; var pads = [[32, 50, 9], [20, 48, 8], [45, 48, 8], [12, 37, 8], [27, 35, 9], [41, 34, 8], [53, 37, 7], [18, 24, 7], [33, 20, 8], [47, 22, 7]]; pads.forEach(function (q) { for (var yo = -q[2]; yo <= q[2]; yo++) { var wo = Math.sqrt(1 - yo * yo / (q[2] * q[2] + 1)) * q[2] * 0.82; P(q[0] - wo, q[1] + yo, G[0], wo * 2, 1); P(q[0] - wo + 1, q[1] + yo, G[1], wo * 2 - 3, 1); if (yo < q[2] * 0.2) P(q[0] - wo + 1, q[1] + yo, G[2], Math.max(1, wo * 0.5), 1); } for (var ho = 0; ho < 7; ho++) P(q[0] - 4 + ho * 5 % 9, q[1] - 5 + ho * 7 % 11, '#3f6a4c', 1, 1); });
      if (state === 'bloom') [[12, 28], [18, 16], [23, 18], [33, 11], [38, 13], [47, 14], [54, 29]].forEach(function (q) { P(q[0] - 3, q[1] - 1, '#e8b81c', 7, 3); P(q[0] - 2, q[1] - 3, '#ffdc48', 5, 5); P(q[0] - 1, q[1] - 2, '#fff2a0', 2, 1); P(q[0] - 1, q[1] + 2, '#7fa05a', 3, 2); });
    } else if (k === 'claretcup' || k === 'lacecactus') { // a mound of ribbed stems, or a few short columns in a lace of spines
      var cc = k === 'claretcup', cols = cc ? [[14, 40, 5], [23, 34, 5], [41, 34, 5], [50, 40, 5], [32, 30, 6], [19, 44, 5], [45, 44, 5], [28, 40, 5], [37, 41, 5], [32, 47, 5]] : [[22, 38, 6], [43, 36, 6], [32, 28, 7], [27, 47, 5], [39, 48, 5]]; G = cc ? ['#3f6a44', '#5b8a5a', '#8ab282'] : ['#6f8468', '#94a688', '#dcd9c4'];
      cols.forEach(function (q) { for (var yo = q[1]; yo < N - 3; yo++) { var wo = q[2] * Math.min(1, 0.55 + (yo - q[1]) * 0.16); P(q[0] - wo, yo, G[0], wo * 2, 1); for (var rb = -wo + 1; rb < wo - 1; rb += 3) P(q[0] + rb, yo, G[1], 1, 1); if ((yo - q[1]) % (cc ? 3 : 2) === 0) for (rb = -wo; rb < wo; rb += cc ? 3 : 2) P(q[0] + rb, yo, cc ? '#d9d2ac' : G[2], cc ? 1 : 2, 1); } });
      if (state === 'bloom') (cc ? cols.slice(0, 9) : cols.slice(0, 4)).forEach(function (q) { var c4 = cc ? ['#c4201c', '#ee4428', '#ff9a5c', '#c9e08a'] : ['#c03a8c', '#ea6cb4', '#fbc0de', '#9ac25c']; P(q[0] - 5, q[1] - 3, c4[0], 11, 4); P(q[0] - 4, q[1] - 5, c4[1], 9, 5); P(q[0] - 2, q[1] - 4, c4[2], 5, 2); P(q[0] - 1, q[1] - 3, c4[3], 3, 2); });
    } else if (k === 'candelilla' || k === 'leatherstem') { // bundles of bare stems: pale waxy pencils, or thick rubbery ones that leaf out after rain
      var wx = k === 'candelilla', ns = wx ? 46 : 15; G = wx ? ['#7f9c88', '#a3bca4', '#d0dec8'] : ['#6a4a3a', '#8a6450', '#b08a72'];
      for (i = 0; i < ns; i++) { spread = i / (ns - 1) - 0.5; tx = 32 + spread * (wx ? 48 : 50) + (R() - 0.5) * 3; ty = 12 + Math.abs(spread) * 24 + R() * 14; stem(32 + spread * 24, tx, ty, wx ? blade(G) : G, 1.4, wx ? 1.6 : 3);
        if (wx) { if (state === 'bloom' && i % 2) { P(tx - 1, ty - 1, '#f2dfe4', 3, 2); P(tx, ty, '#c8506e', 1, 1); } } else if (R() < 0.95) for (var jl = 0; jl < 7; jl++) { var fy = ty + jl * 5; if (fy > N - 12) break; P(tx + (32 + spread * 24 - tx) * (fy - ty) / (N - ty) + (jl % 2 ? 2 : -3), fy, jl % 3 ? '#6f9a50' : '#94bd6c', 3, 2); }
        if (!wx && state === 'bloom' && i % 3 === 0) { P(tx - 1, ty - 3, '#f7e9ea', 3, 4); P(tx, ty - 3, '#e2a0ac', 1, 2); } }
    } else if (VINE4[k]) { // four more vines, on a trellis or a fence
      var U = VINE4[k], evergreen4 = false; if (!wall) { for (i = 0; i < 4; i++) P(17 + i * 10, 3, '#9a7a54', 2, N - 5); for (i = 0; i < 6; i++) P(14, 7 + i * 10, '#86683f', 37, 2); }
      if (state === 'winter') for (i = 0; i < (wall ? 11 : 6); i++) stem(wall ? 12 + i * 4 : 26 + i * 2.4, wall ? 4 + i * 5.6 : 18 + i * 5.6, (wall ? 8 : 26) + R() * 18, brown, 1.2, U.leaf === 'grape' || U.f === 'chain' ? 2 : 1);
      else { G = U.G; for (i = 0; i < U.n * (wall ? 1.8 : 1); i++) { tx = 32 + (R() - 0.5) * (wall ? 60 : 38); ty = 5 + Math.pow(R(), 0.9) * 52; if (R() < (ty > 44 ? 0.4 : 0)) continue;
          if (U.leaf === 'grape') { P(tx - 4, ty - 1, G[0], 9, 4); P(tx - 3, ty - 3, G[1], 7, 5); P(tx - 1, ty - 4, G[1], 3, 2); if (i % 5 === 0) P(tx - 3, ty - 2, G[2], 5, 3); } else if (U.leaf === 'arrow') { P(tx - 2, ty, G[0], 5, 1); P(tx - 1, ty - 2, G[1], 3, 2); P(tx, ty - 3, G[2], 1, 1); } else { P(tx - 2, ty, G[0], 5, 2); P(tx - 1, ty - 1, G[1], 3, 3); P(tx, ty - 1, G[2], 1, 1); } }
        if (state === 'bloom') for (i = 0; i < U.nf * (wall ? 1.4 : 1); i++) { tx = Math.round(32 + ((i * 0.618) % 1 - 0.5) * (wall ? 54 : 34)); ty = Math.round(7 + (i / U.nf % 1) * 38 + R() * 4); var c5 = U.c;
          if (U.f === 'urn') { P(tx, ty - 3, G[0], 1, 3); P(tx - 1, ty, c5[1], 3, 5); P(tx - 2, ty + 1, c5[0], 1, 3); P(tx + 2, ty + 1, c5[0], 1, 3); P(tx - 1, ty + 5, c5[2], 1, 1); P(tx + 1, ty + 5, c5[2], 1, 1); }
          else if (U.f === 'snap') { P(tx - 2, ty - 2, c5[1], 5, 3); P(tx - 1, ty + 1, c5[0], 3, 2); P(tx, ty, c5[2], 1, 1); }
          else if (U.f === 'chain') for (var jc = 0; jc < 12; jc++) { var wc = jc < 3 ? 3 : jc < 8 ? 2 : 1; for (var dc = -wc; dc <= wc; dc++) P(tx + dc, ty + jc, any(c5), 1, 1); }
          else { [[-2, 0], [1, 0], [-1, 2], [-3, 2], [2, 2], [0, 4], [-2, 4]].forEach(function (q) { P(tx + q[0], ty + q[1], c5[1], 3, 3); P(tx + q[0], ty + q[1] + 2, c5[0], 3, 1); P(tx + q[0], ty + q[1], c5[2], 1, 1); }); } } }
    } else if (TUFT[k]) { // short bunch grasses, told apart by their seed heads
      var F = TUFT[k], live = state === 'green' || state === 'bloom'; G = live ? F.G : state === 'winter' && F.winter || F.dry;
      for (i = 0; i < F.n; i++) { spread = R() - 0.5; stem(32 + spread * F.wide * 0.38, 32 + spread * F.wide, F.h + Math.abs(spread) * 24 + R() * 12, blade(G), 1.9, F.thick && i % 3 === 0 ? F.thick : 1); }
      if (state !== 'green' && !(F.winter && state !== 'bloom')) for (i = 0; i < F.heads; i++) { var og9 = i - (F.heads - 1) / 2, ug = og9 / (F.heads / 2), dg = og9 < 0 ? -1 : 1, C9 = state === 'bloom' ? F.c : [mix(F.c[0], '#c9b27c', 0.6), mix(F.c[1], '#dcc894', 0.6), mix(F.c[Math.min(2, F.c.length - 1)], '#f2e6c4', 0.5)], j9; tx = Math.round(32 + ug * F.wide * 0.5 + (R() - 0.5) * 3); ty = Math.round(F.top + Math.abs(ug) * 8 + R() * 6); if (F.is !== 'hair') stem(32 + og9 * 1.5, tx, ty, [G[1], G[1], mix(G[1], C9[0], 0.5)], 1.6);
        if (F.is === 'flags') for (j9 = 0; j9 < 5; j9++) { P(tx + 1, ty + j9 * 4, C9[1], 3, 2); P(tx + 2, ty + 1 + j9 * 4, C9[0], 3, 2); P(tx + 4, ty + 2 + j9 * 4, C9[2], 1, 1); }
        else if (F.is === 'combs') { [[0, 1], [6, -1]].slice(0, i % 2 ? 2 : 1).forEach(function (q) { for (j9 = 0; j9 < 10; j9++) { var Yc = ty + q[0] - Math.sin(j9 / 9 * 2.6) * 2.4, Xc = tx + q[1] * dg * j9; P(Xc, Yc, C9[0], 1, 1); P(Xc, Yc + 1, C9[j9 % 2 ? 1 : 2], 1, 2); } if (F.point) P(tx + q[1] * dg * 10, ty + q[0] - 2, C9[0], 3, 1); }); }
        else if (F.is === 'silk') for (j9 = 0; j9 < 46; j9++) { var ys = R() * 17, ws = Math.sin((ys + 1) / 18 * 3) * 2.8; P(tx + (R() - 0.5) * 2 * ws, ty + ys, any(C9), 1, 2); }
        else if (F.is === 'burrs') [0, 5, 9].forEach(function (q, n0) { P(tx + (n0 % 2 ? 1 : -1), ty + q, C9[0], 2, 4); P(tx + (n0 % 2 ? 1 : -1), ty + q, C9[1], 1, 3); });
        else if (F.is === 'hair') stem(32 + ug * 7, Math.min(63, tx + 7 + R() * 5), ty + 4 + Math.abs(ug) * 10, [G[1], C9[0], C9[1], C9[2]], 2.0);
        else for (j9 = 0; j9 < 7; j9++) { var sg = j9 % 2 ? 1 : -1, lg = 3 + j9 * 0.9; for (var e9b = 0; e9b < lg; e9b++) P(tx + sg * e9b, ty + j9 * 3 + e9b * e9b * 0.14, C9[e9b > lg - 3 ? 0 : 1], e9b > lg - 3 ? 2 : 1, 1); P(tx + sg * lg, ty + j9 * 3 + lg * lg * 0.14, C9[2], 1, 1); } }
    } else if (k === 'arkansasyucca') { // a low burst of narrow blades with pale curly threads, and a stalk of greenish bells
      G = ['#54785a', '#719470', '#a3bf98', '#eef0dc'];
      for (i = 0; i < 46; i++) { var ak = 0.05 + (i * 0.618 % 1) * 3.04, lk = 23 + (i % 5) * 1.8; for (var ek = 0; ek < lk; ek++) { P(32 + Math.cos(ak) * (2 + ek * 1.12), N - 5 - Math.sin(ak) * ek * 0.98, G[i < 23 ? 0 : 1], ek < lk * 0.7 ? 2 : 1, 1); if (i > 22 && ek % 2) P(32 + Math.cos(ak) * (2 + ek * 1.12), N - 5 - Math.sin(ak) * ek * 0.98, G[2], 1, 1); } if (i % 3 === 0) { P(32 + Math.cos(ak) * lk * 0.62, N - 7 - Math.sin(ak) * lk * 0.55, G[3], 2, 1); P(33 + Math.cos(ak) * lk * 0.62, N - 8 - Math.sin(ak) * lk * 0.55, G[3], 1, 1); } }
      if (state === 'bloom') { P(32, 3, '#8aa070', 1, N - 22); P(31, 4, '#8aa070', 1, N - 24); for (i = 0; i < 9; i++) { var sk = i % 2 ? 2 : -5; ty = 4 + i * 3.6; P(32 + sk, ty + 1, '#c3d2a0', 4, 4); P(33 + sk, ty, '#eef3d8', 2, 4); P(32 + sk, ty + 5, '#93a870', 1, 1); P(35 + sk, ty + 5, '#93a870', 1, 1); } }
    } else if (k === 'trumpetcreeper' || k === 'yellowpassion' || k === 'jessamine') { // three more vines
      var tc = k === 'trumpetcreeper', yp = k === 'yellowpassion', nl = tc ? (wall ? 190 : 100) : yp ? (wall ? 170 : 92) : wall ? 280 : 150; if (!wall) for (i = 0; i < 4; i++) P(17 + i * 10, 3, '#9a7a54', 2, N - 5); if (!wall) for (i = 0; i < 6; i++) P(14, 7 + i * 10, '#86683f', 37, 2);
      if (state === 'winter' && k !== 'jessamine') for (i = 0; i < (wall ? 11 : 6); i++) stem(wall ? 12 + i * 4 : 26 + i * 2.4, wall ? 4 + i * 5.6 : 18 + i * 5.6, (wall ? 8 : 26) + R() * 18, brown, 1.2, tc ? 2 : 1);
      else {
        G = tc ? ['#2f6a30', '#478840', '#76b05e'] : yp ? ['#4a7c38', '#68994e', '#98c274'] : ['#235a30', '#377840', '#66a45c'];
        for (i = 0; i < nl; i++) { tx = 32 + (R() - 0.5) * (wall ? 60 : 38); ty = 5 + Math.pow(R(), 0.9) * 52; if (R() < (ty > 44 ? 0.4 : 0)) continue;
          if (tc) { for (var lt = -3; lt <= 3; lt += 2) { P(tx + lt, ty - 2, G[2], 1, 2); P(tx + lt, ty + 1, G[1], 1, 2); } P(tx - 3, ty, G[0], 7, 1); } else if (yp) { P(tx - 3, ty - 1, G[1], 7, 3); P(tx - 1, ty - 3, G[2], 3, 5); P(tx - 2, ty + 2, G[0], 5, 1); } else { P(tx - 3, ty, G[1], 3, 2); P(tx + 1, ty - 1, G[2], 3, 2); P(tx, ty + 1, G[0], 1, 2); } }
        if (state === 'bloom') { var nb = tc ? 10 : yp ? 20 : 26; for (i = 0; i < nb; i++) { tx = Math.round(32 + ((i * 0.618) % 1 - 0.5) * (wall ? 54 : 36)); ty = Math.round(7 + i / nb * 42 + R() * 4);
          if (tc) [-3, 0, 3].forEach(function (d) { P(tx + d, ty - 4 + Math.abs(d) / 3, '#c23a14', 2, 3); P(tx + d, ty - 1 + Math.abs(d) / 3, '#e85a20', 2, 4); P(tx + d - 1, ty + 3 + Math.abs(d) / 3, '#ff8a3c', 4, 2); P(tx + d, ty + 4 + Math.abs(d) / 3, '#ffcf6a', 1, 1); });
          else if (yp) { P(tx - 2, ty, '#dbe58a', 5, 1); P(tx, ty - 2, '#dbe58a', 1, 5); P(tx - 1, ty - 1, '#f4f7c4', 3, 3); P(tx, ty, '#8fa83a', 1, 1); }
          else { P(tx - 1, ty - 4, '#d99a10', 3, 3); P(tx - 3, ty - 1, '#f2c216', 7, 3); P(tx - 2, ty - 2, '#ffdc3c', 5, 5); P(tx, ty, '#c98a10', 1, 1); } } }
      }
    } else if (k === 'bigbluestem' || k === 'wildrye' || k === 'canadarye') { // turkey-foot seed heads on tall stems, or bristly nodding ones
      var bb = k === 'bigbluestem', cr = k === 'canadarye'; G = state === 'winter' ? ['#8a5a34', '#b07c4c', '#d0a474'] : state === 'dry' ? (bb ? ['#8a4a34', '#b0684a', '#cf9468'] : ['#9a8a50', '#bba968', '#d8c98e']) : bb ? ['#3f6f5c', '#5c8d72', '#8cb494'] : cr ? ['#4a7566', '#68927e', '#98bda6'] : ['#4a7a4a', '#679660', '#94bb84'];
      for (i = 0; i < (bb ? 52 : 44); i++) { spread = R() - 0.5; stem(32 + spread * 18, 32 + spread * (bb ? 50 : 52), (bb ? 24 : 28) + Math.abs(spread) * 30 + R() * 14, blade(G), 1.8); }
      if (state !== 'green') for (i = 0; i < (bb ? 8 : 9); i++) { var b9 = i - (bb ? 3.5 : 4), H9 = state === 'bloom' ? (bb ? ['#8a4a5c', '#b0707c', '#d9a0a0'] : ['#9cb872', '#c4d69a', '#7f9c58']) : (bb ? ['#a5714c', '#c8966a'] : ['#c9b67a', '#e6d8a4', '#ab9658']); tx = Math.round(32 + b9 * (cr ? 4.6 : 5.8) + (R() - 0.5) * 3); ty = Math.round((bb ? 4 : 9) + Math.abs(b9) * 2 + R() * 6); stem(32 + b9 * 1.8, tx, ty + (bb ? 9 : 5), [G[1], bb ? '#8a5a52' : G[1]], 1.4);
        if (bb) [[-0.5, 9], [0, 10], [0.5, 9]].forEach(function (q) { for (var e = 0; e < q[1]; e++) P(tx + q[0] * e, ty + 9 - e, any(H9), 1, 1); P(tx + q[0] * q[1], ty + 9 - q[1], H9[0], 1, 1); });
        else { var n9 = b9 < 0 ? -1 : 1; for (var e10 = 0; e10 < (cr ? 19 : 13); e10++) { var u9 = tx + n9 * (cr ? e10 * 0.5 : e10 * e10 * 0.03), v9 = cr ? ty + 7 - 8 * Math.sin(e10 / 19 * 2.9) + e10 * 0.75 : ty + 6 - 8 * Math.sin(e10 / 13 * 2.2) + e10 * 0.25; P(u9, v9, any(H9), 2, 2); if (e10 % 2) { P(u9 + n9 * 2, v9 - 2, H9[1], 1, 2); if (cr) { P(u9 + n9 * 2, v9 + 1, H9[1], 1, 3); P(u9 - n9, v9 + 2, H9[0], 1, 3); } } } } }
    } else if (k === 'bushybluestem') { // stiff upright stems with a cottony club on top
      G = state === 'winter' ? ['#a05a30', '#c47c46', '#e2ac78'] : state === 'dry' ? ['#8f5a34', '#b8804a', '#d8a870'] : ['#47764e', '#639262', '#92b888'];
      for (i = 0; i < 40; i++) { spread = R() - 0.5; stem(32 + spread * 16, 32 + spread * 40, 26 + Math.abs(spread) * 30 + R() * 14, blade(G), 1.6); }
      if (state !== 'green') for (i = 0; i < 9; i++) { var bu = i - 4, C5 = state === 'bloom' ? ['#b98a62', '#dcb894', '#f2dcc2'] : ['#cdb08a', '#ecdcc0', '#ffffff']; tx = Math.round(32 + bu * 5 + (R() - 0.5) * 2); ty = Math.round(3 + Math.abs(bu) * 2.4 + R() * 5); stem(32 + bu * 1.8, tx, ty + 12, [G[0], G[1]], 1.3); for (var u5 = 0; u5 < 52; u5++) { var v5 = R() * 15, w5b = Math.sin((v5 + 1.5) / 17 * 3.1) * 3.4; P(tx + (R() - 0.5) * 2 * w5b, ty + v5, any(C5), R() < 0.3 ? 2 : 1, 2); } }
    } else if (k === 'buffalograss') { // a low, curly turf with small flags held just above it
      G = state === 'winter' || state === 'dry' ? ['#a8935c', '#c6b27c', '#dfcf9f'] : ['#5f8260', '#7d9f78', '#a6c199'];
      for (i = 0; i < 190; i++) { spread = R() - 0.5; var g9 = 32 + spread * 58, t9 = 6 + R() * 12 * (1 - Math.abs(spread) * 0.7), d10 = R() < 0.5 ? -1 : 1; for (var e11 = 0; e11 < t9; e11++) P(g9 + d10 * e11 * e11 * 0.035, N - 3 - e11, G[Math.min(2, Math.floor(e11 / t9 * 3))], 1, 1); }
      if (state === 'bloom') for (i = 0; i < 15; i++) { tx = Math.round(5 + i * 3.9 + R() * 2); ty = Math.round(N - 24 - R() * 7 + Math.abs(i - 7) * 0.7); for (var e12 = ty; e12 < N - 12; e12++) P(tx, e12, G[1], 1, 1); P(tx, ty, '#d9a25a', 3, 1); P(tx + 1, ty + 3, '#e9bd7c', 2, 1); }
    } else if (MOUND[k]) {
      if (state === 'gone') return c; var Q = MOUND[k]; G = state === 'winter' ? brown : Q.G;
      if (state === 'winter') for (i = 0; i < 18; i++) { spread = R() - 0.5; stem(32 + spread * 14, 32 + spread * 50, 34 + Math.abs(spread) * 18 + R() * 12, brown, 1.3); }
      else for (i = 0; i < 135; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * 28; ty = N - 4 - Math.sin(a2) * r2 * Q.h; var hi = Math.sin(a2) * r2; if (k === 'begonia') { P(tx - 3, ty, hi > 0.5 ? G[2] : G[1], 6, 4); P(tx - 2, ty - 1, hi > 0.5 ? G[2] : G[1], 4, 1); P(tx - 2, ty + 3, G[0], 4, 1); } else leaf(tx, ty, R() < 0.5 ? -1 : 1, 4 + R() * 4, hi > 0.55 ? [G[1], G[2]] : [G[0], G[1]]); }
      if (state === 'bloom') for (i = 0; i < Q.n; i++) { a2 = 0.1 + ((i * 0.618) % 1) * 2.94; r2 = 0.2 + 0.84 * Math.sqrt((i + 0.5) / Q.n); tx = Math.round(32 + Math.cos(a2) * r2 * 27); ty = Math.round(N - 7 - Math.sin(a2) * r2 * (Q.h + 1)); var C = Q.c;
        if (Q.f === 'trumpet') { P(tx - 3, ty - 1, C[0], 7, 4); P(tx - 2, ty - 2, C[1], 5, 6); P(tx - 3, ty, C[1], 7, 2); P(tx - 1, ty - 1, C[2], 3, 3); P(tx, ty, C[3], 1, 2); }
        else if (Q.f === 'small') { P(tx - 1, ty - 1, C[0], 4, 3); P(tx, ty - 2, C[1], 2, 4); P(tx, ty, C[2], 1, 1); }
        else if (Q.f === 'pom') { P(tx - 3, ty - 1, C[0], 7, 4); P(tx - 2, ty - 2, C[0], 5, 6); P(tx - 2, ty - 1, C[1], 5, 3); P(tx - 1, ty - 2, C[2], 2, 2); P(tx + 1, ty, C[2], 1, 1); }
        else if (Q.f === 'face') { P(tx - 3, ty - 3, C[1], 3, 3); P(tx + 1, ty - 3, C[1], 3, 3); P(tx - 3, ty, C[0], 7, 3); P(tx - 2, ty + 1, i % 3 ? C[2] : C[0], 5, 3); P(tx - 1, ty - 1, C[3], 3, 2); P(tx, ty + 1, C[2], 1, 1); }
        else if (Q.f === 'five') { P(tx - 3, ty - 1, C[0], 7, 2); P(tx - 1, ty - 3, C[0], 3, 6); P(tx - 2, ty - 2, C[1], 5, 4); P(tx - 2, ty + 2, C[0], 2, 1); P(tx + 1, ty + 2, C[0], 2, 1); P(tx, ty - 1, C[2], 1, 2); }
        else { P(tx - 3, ty - 1, C[0], 7, 4); P(tx - 2, ty - 2, C[0], 5, 6); P(tx - 2, ty - 1, C[1], 5, 3); P(tx - 1, ty - 1, C[2], 3, 2); } }
    } else if (k === 'liriope' || k === 'daylily' || k === 'spiderlily') { // arching straps, with purple spikes or orange trumpets
      var sl = k === 'spiderlily', dl = k === 'daylily' || sl; G = dl ? (state === 'winter' ? ['#8d7d54', '#ab9a6c', '#c9ba8c'] : ['#3f7434', '#5a9447', '#8abb66']) : state === 'winter' ? ['#3d5f38', '#557a49', '#7d9c66'] : ['#27552d', '#3b7339', '#68a052'];
      for (i = 0; i < (dl ? 46 : 74); i++) { spread = R() - 0.5; stem(32 + spread * (dl ? 16 : 22), 32 + spread * 60, (dl ? (state === 'winter' ? 46 : 30) : 26) + Math.abs(spread) * 40 + R() * 12, blade(G), 2, dl && i % 2 ? 2 : 1); }
      if (state === 'bloom') for (i = 0; i < (dl ? 8 : 11); i++) { var lo = i - (dl ? 3.5 : 5); tx = Math.round(32 + lo * (dl ? 6.6 : 4.6) + (R() - 0.5) * 3); ty = Math.round((dl ? 6 : 12) + Math.abs(lo) * 2 + R() * 10); stem(32 + lo * 2, tx, ty + 3, [G[1], G[1]], 1.3);
        if (sl) { [[-5, -3], [5, -3], [-5, 3], [5, 3], [0, -5]].forEach(function (d) { for (var e = 0; e <= 5; e++) P(tx + d[0] * e / 5, ty + d[1] * e / 5, '#ffffff', 1, 1); }); P(tx - 2, ty - 1, '#f4f3ea', 5, 3); P(tx - 1, ty, '#d9e08a', 3, 1); P(tx - 3, ty - 4, '#e0a53a', 1, 1); P(tx + 3, ty - 4, '#e0a53a', 1, 1); }
        else if (dl) { P(tx - 4, ty - 1, '#e4701c', 3, 3); P(tx + 2, ty - 1, '#e4701c', 3, 3); P(tx - 2, ty - 3, '#f28a2c', 5, 4); P(tx - 3, ty, '#f59d3e', 7, 3); P(tx - 1, ty - 1, '#ffd45c', 3, 3); P(tx - 1, ty + 3, '#c85a14', 2, 2); }
        else for (var l1 = 0; l1 < 15; l1++) P(tx - (l1 > 2 ? 1 : 0), ty + l1, any(['#7a5cc0', '#9a7edc', '#c0aaf2']), l1 > 2 ? 3 : 1, 1); }
    } else if (k === 'asianjasmine') { // a low, thick carpet of small glossy leaves
      G = state === 'winter' ? ['#23442c', '#37593a', '#4f7446', '#7f9a68'] : ['#1f4a2a', '#2f6638', '#47844a', '#7cac6c'];
      for (i = 0; i < 260; i++) { a2 = R() * 3.1416; r2 = Math.sqrt(R()); tx = 32 + Math.cos(a2) * r2 * 30; ty = N - 3 - Math.sin(a2) * r2 * 26; var g3 = Math.min(3, Math.floor(Math.sin(a2) * r2 * 2.6 + R() * 1.3)); P(tx - 2, ty, G[g3], 4, 2); P(tx - 1, ty - 1, G[Math.min(3, g3 + 1)], 2, 1); }
      if (state === 'bloom') for (i = 0; i < 9; i++) { a2 = 0.2 + (i * 0.618 % 1) * 2.74; r2 = 0.35 + (i * 0.37 % 1) * 0.6; tx = 32 + Math.cos(a2) * r2 * 27; ty = N - 5 - Math.sin(a2) * r2 * 23; P(tx - 1, ty, '#f3e6b4', 3, 1); P(tx, ty - 1, '#fdf6d8', 1, 3); } // small cream stars
    } else if (k === 'maidengrass') { // a big fountain with feathery tan plumes
      G = state === 'winter' ? ['#a68a58', '#c4a975', '#dfcb9c'] : state === 'dry' ? ['#7d7440', '#a89a58', '#cbbb80'] : ['#3f6f42', '#5c8f57', '#93ba80'];
      for (i = 0; i < 84; i++) { spread = R() - 0.5; stem(32 + spread * 20, 32 + spread * 60, 16 + Math.abs(spread) * 46 + R() * 12, blade(G), 2); }
      if (state !== 'green') for (i = 0; i < 12; i++) { var mg = i - 5.5; tx = 32 + mg * 4.6 + (R() - 0.5) * 2; ty = 3 + Math.abs(mg) * 1.7 + R() * 4; stem(32 + mg * 1.8, tx, ty + 4, [G[1], '#b9a274'], 1.5); for (var pl = 0; pl < 34; pl++) { var py = R() * 13; P(tx + (R() - 0.5) * (1.5 + py * 0.5) + (mg > 0 ? py * 0.12 : -py * 0.12), ty + py, any(state === 'bloom' ? ['#d9b8a0', '#ecd6bd', '#c39a84'] : ['#efe3c4', '#dccba2', '#fbf4e0']), 1, 2); } }
    } else if (k === 'gamagrass' || k === 'emorysedge') { // a broad fountain with finger-like spikes, or a stiff, upright sedge
      var gg = k === 'gamagrass'; G = state === 'winter' ? (gg ? ['#8f7a4c', '#b39d68', '#d3c08e'] : ['#5f7340', '#7d9152', '#a3b377']) : state === 'dry' ? ['#7d7a3e', '#a39c55', '#c9be7c'] : gg ? ['#3a6b34', '#558b47', '#8ab86c'] : ['#4a6f2f', '#6c9240', '#9cbf65'];
      for (i = 0; i < (gg ? 64 : 92); i++) { spread = R() - 0.5; stem(32 + spread * (gg ? 24 : 30), 32 + spread * (gg ? 60 : 44), (gg ? 20 : 14) + Math.abs(spread) * (gg ? 40 : 20) + R() * 14, blade(G), gg ? 2 : 1.4); }
      if (state !== 'green') for (i = 0; i < (gg ? 8 : 14); i++) { var g7 = i - (gg ? 3.5 : 6.5); tx = 32 + g7 * (gg ? 6.4 : 3.1) + (R() - 0.5) * 3; ty = (gg ? 4 : 9) + Math.abs(g7) * (gg ? 2 : 0.9) + R() * 5; stem(32 + g7 * 2, tx, ty + 4, [G[1], G[1]], 1.6);
        if (gg) [-2, 0, 2].forEach(function (d) { for (var e = 0; e < 11; e++) P(tx + d * (1 - e / 14), ty + e, e < 6 ? any(['#d98a4a', '#c06f3a', '#f0b878']) : '#a8b06a', 1, 1); }); else { P(tx - 1, ty, '#8a6b3a', 2, 6); P(tx, ty + 1, '#c4a062', 1, 4); } }
    } else if (PALM[k]) { // a trunk with a crown of arching fronds
      var tall1 = PALM[k]; for (i = 0; i < tall1; i++) P(30 + (i % 4 < 2 ? 0 : 1), N - 3 - i, i % 3 ? '#8a6a48' : '#6a4e34', 4, 1); for (i = 0; i < tall1; i += 3) P(29 + i % 2, N - 3 - i, '#a88660', 2, 1);
      G = ['#2f6236', '#4a8248', '#74a864', '#a8cc88']; for (i = 0; i < 15; i++) { var ap1 = 0.05 + i / 14 * 3.04, Lp = 27 + i % 3 * 2, dp = i % 2; for (var ep1 = 2; ep1 < Lp; ep1++) { var up1 = ep1 / Lp, xp = 32 + Math.cos(ap1) * ep1 * 1.02, yp = N - 4 - tall1 - Math.sin(ap1) * ep1 * 0.78 + up1 * up1 * 15; if (xp < 0 || xp > 63) continue; P(xp, yp, G[dp + 1], 1, 2); if (ep1 > 5 && ep1 % 2) { P(xp - 1, yp + 1, G[dp], 1, 4 * (1 - up1 * 0.6)); P(xp + 1, yp - 1, G[dp + 2], 1, 2); } } }
    } else if (BAMBOO[k]) { // a clump of jointed canes with narrow leaves
      G = ['#4a7a34', '#6a9c44', '#a0c868']; for (i = 0; i < 13; i++) { var xb = 32 + (i - 6) * 1.7, xt = 32 + (i - 6) * 4.2 + (R() - 0.5) * 3, tb = 3 + Math.abs(i - 6) * 2 + R() * 6; stem(xb, xt, tb, i % 2 ? ['#7a8c34', '#9aac48', '#a8ba58'] : ['#8e9c3c', '#b0be58', '#bccb6c'], 1.5, 2); }
      for (i = 0; i < 190; i++) { var yb = 3 + Math.pow(R(), 0.8) * 46, wb = 27 - yb * 0.32, xl = 32 + (R() - 0.5) * 2 * wb; leaf(xl, yb, xl < 32 ? -1 : 1, 5 + R() * 3, R() < 0.5 ? [G[0], G[1]] : [G[1], G[2]]); }
    } else if (k === 'palmetto') { // fans of stiff leaves on short stalks
      G = ['#2f5a3c', '#4f7f5b', '#7aa883', '#a9cda8'];
      [[32, 27, 16, 0], [19, 32, 14, -0.45], [45, 32, 14, 0.45], [12, 45, 11, -0.95], [52, 45, 11, 0.95], [24, 45, 13, -0.3], [40, 46, 13, 0.3]].forEach(function (f, n7) { // back fans first, darker
        var fx7 = f[0], fy7 = f[1], dim = n7 < 3 ? 0 : 1; stem(32 + (fx7 - 32) * 0.18, fx7, fy7, ['#4f6e42', '#76925c'], 1.3);
        for (var s7 = -8; s7 <= 8; s7++) { var a7 = -1.571 + f[3] + s7 * 0.235, L7 = f[2] * (1 - Math.abs(s7) * 0.025); for (var e7 = 1; e7 < L7; e7++) P(fx7 + Math.cos(a7) * e7, fy7 + Math.sin(a7) * e7, e7 < 2 ? '#24452e' : G[Math.min(3, dim + (s7 % 2 ? 0 : 1) + (e7 > L7 * 0.7 ? 1 : 0))], 1, 1); }
      });
      if (state === 'bloom') for (i = 0; i < 3; i++) { tx = 32 + (i - 1) * 9; ty = 3 + Math.abs(i - 1) * 4; stem(32 + (i - 1) * 2, tx, ty, ['#8a9a5a', '#b5bd84'], 1.2); for (var w7 = 0; w7 < 26; w7++) P(tx + (R() - 0.5) * 9, ty + R() * 16, any(['#ece8cf', '#ffffff', '#cfd0a4']), 1, 1); }
    } else { // Turk's cap: a round leafy shrub with small red turbans
      if (state === 'winter') for (i = 0; i < 18; i++) { spread = R() - 0.5; stem(32 + spread * 10, 32 + spread * 46, 22 + R() * 18, brown, 1.3); }
      else {
        G = ['#235426', '#347236', '#4d934a', '#74b36a']; for (i = 0; i < 9; i++) stem(32 + (i - 4) * 2, 32 + (i - 4) * 5, 30, ['#4a3a26'], 1.3);
        for (i = 0; i < 95; i++) { var a = R() * 6.28, r = Math.sqrt(R()), lx = 32 + Math.cos(a) * r * 25, ly = 33 + Math.sin(a) * r * 23, s = 4 + R() * 3, li = ly < 24 ? 3 : ly < 36 ? 2 : ly < 46 ? 1 : 0, col = G[Math.max(0, li - (R() < 0.35 ? 1 : 0))]; P(lx - s / 2, ly, col, s, s * 0.6); P(lx - s / 4, ly - 1, col, s / 2, s * 0.6 + 2); P(lx, ly, G[Math.min(3, li + 1)], 1, 2); }
        if (state === 'bloom') for (i = 0; i < 13; i++) { a = i * 2.4; r = Math.sqrt((i + 0.5) / 13); lx = Math.round(32 + Math.cos(a) * r * 23); ly = Math.round(30 + Math.sin(a) * r * 19); P(lx, ly, '#d81f2a', 3, 5); P(lx + 1, ly, '#ff5a52', 1, 4); P(lx + 1, ly - 3, '#ffb3a0', 1, 3); P(lx, ly + 5, '#2c5a2a', 3, 1); }
      }
    }
    // A dark edge keeps each plant readable against its neighbors. It follows the outside only, so small gaps between blades stay open.
    var M = N * FINE, im = x.getImageData(0, 0, M, M), D = im.data, A = new Uint8Array(M * M); for (i = 0; i < M * M; i++) A[i] = D[i * 4 + 3] > 40 ? 1 : 0;
    var out = outside(A, M);
    for (var yy = 0; yy < M; yy++) for (var xx = 0; xx < M; xx++) {
      i = yy * M + xx; if (A[i]) { D[i * 4 + 3] = 255; continue; } if (!out[i] && yy < M * 0.6) continue; // gaps near the ground fill with shade
      var m = xx && A[i - 1] ? i - 1 : xx < M - 1 && A[i + 1] ? i + 1 : yy && A[i - M] ? i - M : yy < M - 1 && A[i + M] ? i + M : -1;
      if (m >= 0) { for (var q = 0; q < 3; q++) D[i * 4 + q] = D[m * 4 + q] * 0.4; D[i * 4 + 3] = 255; }
    }
    x.putImageData(im, 0, 0); return c;
  }
  // How much of its picture each tree fills, measured from the drawings in art-trees.js
  var BOX = { loblolly: { rx: 26, ry: 19, cy: 20 }, desertwillow: { rx: 28, ry: 22, cy: 25 }, liveoak: { rx: 32, ry: 23, cy: 34 }, escarpmentoak: { rx: 31, ry: 24, cy: 27 }, buroak: { rx: 32, ry: 21, cy: 23 }, postoak: { rx: 32, ry: 23, cy: 24 }, cedarelm: { rx: 24, ry: 25, cy: 27 }, pecan: { rx: 31, ry: 22, cy: 23 }, evesnecklace: { rx: 24, ry: 21, cy: 23 }, chinquapin: { rx: 32, ry: 21, cy: 22 }, soapberry: { rx: 27, ry: 22, cy: 24 }, waferash: { rx: 28, ry: 21, cy: 25 }, leadtree: { rx: 28, ry: 22, cy: 26 }, bigtoothmaple: { rx: 27, ry: 25, cy: 26 }, dogwood: { rx: 31, ry: 22, cy: 25 }, sweetgum: { rx: 25, ry: 25, cy: 26 }, magnolia: { rx: 31, ry: 28, cy: 30 }, mexicanolive: { rx: 27, ry: 23, cy: 26 }, plum: { rx: 31, ry: 20, cy: 22 }, peach: { rx: 31, ry: 19, cy: 25 }, apple: { rx: 31, ry: 20, cy: 23 }, mexplum: { rx: 32, ry: 20, cy: 23 }, fig: { rx: 31, ry: 23, cy: 31 }, shumard: { rx: 31, ry: 21, cy: 22 }, texasredoak: { rx: 30, ry: 23, cy: 25 }, osageorange: { rx: 32, ry: 23, cy: 25 }, mesquite: { rx: 31, ry: 18, cy: 23 }, redbud: { rx: 32, ry: 19, cy: 23 }, pistache: { rx: 32, ry: 22, cy: 23 } };
  g.YardPlants = { mat: function (k) { return !!MATS[k]; }, WALLS: WALLS, TREES: TREES, treeKind: treeKind, LIST: LIST, ALL: ALL, plain: plain, get: get, any: any, cling: cling, lineUp: lineUp, layout: layout, look: look, season: season, best: best, draw: draw, shape: function (k) { return BOX[k] || TREE[k]; }, early: function (k) { return TREES.some(function (t) { return t.key === k && t.early; }); } };
})(typeof window !== 'undefined' ? window : globalThis);
