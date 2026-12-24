// Ready-made gardens and who might visit: every look at every size and sun gives a planted bed that keeps its promise. node scripts/test_gardens.js
global.window = global; const fs = require('fs'), vm = require('vm'), path = require('path'), web = f => path.join(__dirname, '..', 'web', f);
['plant-data.js', 'plant-ranges.js', 'plant-ground.js', 'pot-data.js'].forEach(f => require(web(f)));
const h = fs.readFileSync(web('yard-map.src.html'), 'utf8'), i = h.indexOf('<script id="yard-math">'); if (i > 0) vm.runInThisContext(h.slice(h.indexOf('>', i) + 1, h.indexOf('</script>', i)));
['plants.js', 'place.js', 'ground.js', 'plant-wild.js', 'gardens.js', 'suggest.js'].forEach(f => vm.runInThisContext(fs.readFileSync(web(f), 'utf8')));
let bad = 0; const ok = (n, g, d) => { if (!g) bad++; console.log((g ? 'ok   ' : 'FAIL ') + n, g ? '' : JSON.stringify(d)); };
const GD = YardGardens, SUN = { full: 7.5, partsun: 5.2, part: 3.7, shade: 2 }, thin = [], weak = [], share = {};
for (const k in GD.THEMES) for (const z in GD.SIZES) for (const l in SUN) for (let roll = 0; roll < 4; roll++) {
  const S = GD.SIZES[z], pts = [[0, 0], [S[1], 0], [S[1], S[2]], [0, S[2]]], a = YardSuggest.suggest({ pts, list: YardPlants.LIST, sun: SUN[l], spots: null, place: null, texas: true, inGround: true, ground: null, rock: null, theme: k, roll, skip: [], backs: [] }), K = a.plants.map(YardPlants.get), n = K.filter(GD.THEMES[k][4]).length;
  if (a.plants.length < 2) thin.push([k, z, l, roll, a.plants]); (share[k + ' ' + l] = share[k + ' ' + l] || []).push(n / (K.length || 1)); if (!n) weak.push([k, z, l, roll, a.plants]);
  if (K.some(p => !GD.allows(k, p) || p.adapted)) ok('nothing left out sneaks in', false, [k, a.plants]);
}
ok('every garden has at least two kinds', !thin.length, thin.slice(0, 5)); ok('every garden has something of what was asked for', !weak.length, weak.slice(0, 6));
const avg = Object.entries(share).map(([k, L]) => [k, L.reduce((a, b) => a + b) / L.length]).sort((a, b) => a[1] - b[1]); console.log('lowest shares:', avg.slice(0, 14).map(x => x[0] + ' ' + x[1].toFixed(2)).join(', ')); ok('most of each garden is what was asked for', avg.every(x => x[1] >= 0.34), avg.slice(0, 5));
const P = k => YardPlants.get(k), G = GD.guests([P('milkweed'), P('swampmilkweed'), P('coneflower')]); ok('monarchs come first, on both milkweeds', G.young[0].name === 'Monarch' && G.young[0].on.length === 2, G.young[0]); ok('groups are not counted as kinds', !GD.guests(YardPlants.LIST).young.some(y => /^(many|various|skippers|butterflies)/i.test(y.name)));
const all = GD.guests(YardPlants.LIST).young; ok('no kind is listed twice', new Set(all.map(y => y.name.toLowerCase())).size === all.length); const N = GD.nearby(G.young, [{ name: 'Danaus plexippus', common: 'Monarch', n: 5 }]); ok('nearby sightings match', N[0].n === 5 && N.slice(1).every(r => !r.n), N);
ok('counts read right', GD.tells('hummer', [P('turkscap'), P('oats')]) === '1 of the 2 kinds is known to feed hummingbirds. The rest suit the spot and fill it out.' && GD.tells('hummer', [P('turkscap')]) === 'It is known to feed hummingbirds.', [GD.tells('hummer', [P('turkscap'), P('oats')]), GD.tells('hummer', [P('turkscap')])]);
console.log(all.map(y => y.name + (y.sci ? ' [' + y.sci + ']' : '')).join('; ').slice(0, 5000)); process.exit(bad ? 1 : 0);
