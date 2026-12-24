// node scripts/test_place.js SCRATCH : checks the location rules against saved answers for a public garden in Dallas.
const fs = require('fs'), assert = require('assert'); require('../web/place.js'); const P = globalThis.YardPlace, S = process.argv[2];
const ok = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { console.log('FAIL', n, e.message); process.exitCode = 1; } };
ok('zones match USDA 5-degree bands', () => { [[-60, '1a'], [10, '8a'], [15, '8b'], [19.9, '8b'], [20, '9a'], [-20, '5a'], [30, '10a']].forEach(q => assert.equal(P.zoneFor(q[0]), q[1])); });
if (S) ok('Dallas weather', () => { const c = P.climate(JSON.parse(fs.readFileSync(S + '/acis.txt')).data); console.log(c, P.dayName(c.last), P.dayName(c.first), P.zoneFor(c.low)); assert(/^(February|March)/.test(P.dayName(c.last)) && /^(November|December)/.test(P.dayName(c.first)) && P.zoneFor(c.low) === '8b' && c.rain > 30 && c.rain < 50); });
const days = (f) => { const L = []; for (let d = Date.UTC(2006, 6, 1); d < Date.UTC(2026, 6, 1); d += 864e5) { const t = new Date(d); L.push([t.toISOString().slice(0, 10), f(t), 0]); } return L; };
ok('no frost where it never freezes', () => { const c = P.climate(days(() => 60)); assert(c.first === null && c.last === null); });
ok('missing days are ignored', () => { assert.equal(P.climate(days(() => -999)), null); assert.equal(P.climate([]), null); });
ok('soil skips paved land', () => { const s = P.soil([{ name: 'Urban land', clay: null, sand: null }, { name: 'Ferris', clay: '52.5', sand: '18.2', ph: '8.2', drain: 'Well drained' }]); assert(s.kind === 'clay' && s.word === 'heavy clay' && s.city); assert.match(P.soilText(s), /heavy clay, on the alkaline side/); });
ok('no soil data', () => assert.equal(P.soil([{ name: 'Urban land', clay: null, sand: null }]), null));
const TX = { zone: '8a', region: { state: 'TX', l3: '32' }, soil: { kind: 'clay' } }, OH = { zone: '6a', region: { state: 'OH', l3: '55' } }, p = { tx: ['32'], states: ['TX', 'OH'], zones: [7, 9], ground: ['loam', 'sand'] };
// real answers from the survey, Dec 2026: the Dallas Arboretum, Mount Bonnell and the Trinity bottoms
const row = (name, slope, rock, flood, swell, top) => ({ name, slope, rock, flood, swell, top, pond: '0' });
ok('slope, rock, flooding and swelling clay', () => {
  const D = P.land([row('Ferris', '9', '104', 'None', '17', '0'), row('Ferris', '9', '104', 'None', '7.5', '104'), row('Urban land', '7', '104', 'None', null, null)]); assert.deepEqual(D, { slope: 9, rock: 41, flood: 'none', pond: 0, swell: 17 }); assert.deepEqual(P.landText(D).map(q => q[0]), ['Slope', 'Clay']); assert.match(P.landText(D)[0][1], /gentle to steep, about 9 ft/);
  const B = P.landText(P.land([row('Urban land', '5', '46', 'None'), row('Brackett', '8', '46', 'None', '4', '0')])); assert.match(B[1][1], /18 inches/);
  const T = P.landText(P.land([row('Frio', '0.5', null, 'Frequent', '4.5', '0')])); assert.deepEqual(T, [['Slope', 'mostly flat'], ['Flooding', 'happens often']]);
  assert.equal(P.land([]), null); assert.deepEqual(P.landText(null), []); assert.deepEqual(P.clean({ at: [32, -96], land: { slope: 'x', rock: -4, flood: 'toString', swell: 9 } }).land, { swell: 9 });
});
ok('native answers', () => { assert.equal(P.native(p, TX).is, 'yes'); assert.equal(P.native({ tx: ['35'] }, TX).is, 'near'); assert.equal(P.native(p, OH).is, 'state'); assert.equal(P.native({ tx: ['32'], states: ['TX'] }, OH).is, 'no'); assert.equal(P.native(p, null).is, 'unknown'); });
ok('doubts', () => { assert.deepEqual(P.doubts(p, TX, true), ['heavy clay may stay too wet']); assert.deepEqual(P.doubts(p, TX, false), []); assert.deepEqual(P.doubts(p, OH, true), ['winters may be too cold']); assert.deepEqual(P.doubts(p, null, true), []); });
ok('hostile place is refused', () => { assert.equal(P.clean({ at: ['x', 1] }), null); const c = P.clean({ at: [32, -96], zone: '<b>', region: { state: 'ZZ', name: 'x'.repeat(999) }, mySoil: 'constructor', soil: { kind: 'toString' } }); assert(!c.zone && c.region.state === '' && c.region.name.length === 60 && !c.mySoil && !c.soil); });
const pt = (full, name, type, dir, town, y, x) => ({ attributes: { full_addr: full, st_name: name, st_postyp: type, st_predir: dir, post_comm: town, post_code: '75218' }, geometry: { y, x } }), spot = { lat: 32.8, lon: -96.7, zip: '75218' };
ok('the exact house: right street, kind and side of town', () => {
  const L = [pt('100 OAK DR', 'OAK', 'DR', null, 'Dallas', 32.8001, -96.7001), pt('100 OAK LN', 'Oak', 'LN', null, 'Dallas', 32.803, -96.703), pt('100 ELM ST', 'ELM', 'ST', null, 'Dallas', 32.8, -96.7)];
  assert.equal(P.choose(L, '100 Oak Lane, Dallas, TX', spot).lat, 32.803); assert.equal(P.choose(L, '100 oak dr dallas', spot).lat, 32.8001); assert.equal(P.choose(L, '100 Pine St, Dallas', spot), null);
  assert.equal(P.choose([pt('5 N MAIN ST', 'MAIN', 'ST', 'N', 'Dallas', 32.8, -96.7), pt('5 S MAIN ST', 'MAIN', 'ST', 'S', 'Dallas', 32.801, -96.7)], '5 South Main Street', spot).lat, 32.801);
  assert.equal(P.choose([pt('5 LAKE RIDGE RD', 'LAKE RIDGE', 'RD', null, 'Waco', 31.5, -97.1), pt('5 LAKE RIDGE RD', 'LAKE RIDGE', 'RD', null, 'Dallas', 32.9, -96.8)], '5 Lake Ridge Rd, Dallas, TX', null).lat, 32.9); assert.equal(P.choose([{}, { attributes: {}, geometry: { x: 1, y: 2 } }], '5 A St', spot), null);
});
ok('asks for a town only when there is none', () => {
  ['100 Oak Lane', '100 oak ln', '5 N Main Street', '12 Court St', '100 Oak Ave NW'].forEach(t => assert.equal(P.noTown(t), true, t));
  ['100 Oak Lane, Dallas', '100 oak ln dallas', '100 Oak Ln 75218', '500 Broadway', '1200 Highway 80', '32.8, -96.7', '-32.8 96.7', 'White Rock Lake', '5 Lake Dr Waco TX', '8 St Marys'].forEach(t => assert.equal(P.noTown(t), false, t));
});
ok('census answer', () => { assert.equal(P.readCensus({ result: { addressMatches: [] } }), null); assert.equal(P.readCensus({ result: { addressMatches: [{ coordinates: { x: -96.7, y: 32.8 }, addressComponents: { zip: '75218' }, matchedAddress: 'A' }] } }).zip, '75218'); });
