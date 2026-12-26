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
ok('hostile place is refused', () => { assert.equal(P.clean({ at: ['x', 1] }), null); const c = P.clean({ at: [32, -96], zone: '<b>', region: { state: 'ZZ', name: 'x'.repeat(999) }, mySoil: 'constructor', soil: { kind: 'toString' } }); assert(!c.zone && c.region.state === 'TX' && c.region.name.length === 60 && !c.mySoil && !c.soil); });
const pt = (full, name, type, dir, town, y, x) => ({ attributes: { full_addr: full, st_name: name, st_postyp: type, st_predir: dir, post_comm: town, post_code: '75218' }, geometry: { y, x } }), spot = { lat: 32.8, lon: -96.7, zip: '75218' };
ok('the exact house: right street, kind and side of town', () => {
  const L = [pt('100 OAK DR', 'OAK', 'DR', null, 'Dallas', 32.8001, -96.7001), pt('100 OAK LN', 'Oak', 'LN', null, 'Dallas', 32.803, -96.703), pt('100 ELM ST', 'ELM', 'ST', null, 'Dallas', 32.8, -96.7)];
  assert.equal(P.choose(L, '100 Oak Lane, Dallas, TX', spot).lat, 32.803); assert.equal(P.choose(L, '100 oak dr dallas', spot).lat, 32.8001); assert.equal(P.choose(L, '100 Pine St, Dallas', spot), null);
  assert.equal(P.choose([pt('5 N MAIN ST', 'MAIN', 'ST', 'N', 'Dallas', 32.8, -96.7), pt('5 S MAIN ST', 'MAIN', 'ST', 'S', 'Dallas', 32.801, -96.7)], '5 South Main Street', spot).lat, 32.801);
  assert.equal(P.choose([pt('5 LAKE RIDGE RD', 'LAKE RIDGE', 'RD', null, 'Waco', 31.5, -97.1), pt('5 LAKE RIDGE RD', 'LAKE RIDGE', 'RD', null, 'Dallas', 32.9, -96.8)], '5 Lake Ridge Rd, Dallas, TX', null).lat, 32.9); assert.equal(P.choose([{}, { attributes: {}, geometry: { x: 1, y: 2 } }], '5 A St', spot), null);
});
const rd = (pre, name, town, zip, lat) => ({ attributes: { full_addr: 'A', st_pretyp: pre, st_name: name, post_comm: town, post_code: zip }, geometry: { y: lat, x: -96 } });
ok('country roads that go by a number, however the county writes them', () => {
  const L = [rd('COUNTY ROAD', '3300', 'MARFA', '79843', 1), rd('AB COUNTY ROAD', '3300', 'ALPINE', '79830', 2), rd('FM', '3300', 'ALPINE', '79830', 3), rd('PRIVATE ROAD', '3300', 'ALPINE', '79830', 4), rd(null, 'CR 4604', 'DALHART', '79022', 5), rd('Highway', '110', 'Laredo', '78040', 6), rd('County Road', '0185', 'Pecos', '79772', 7), rd('County Road', '3300', null, null, 8)];
  [['12 County Rd 3300, Alpine, TX 79830', 2], ['12 cr 3300 alpine tx', 2], ['12 Co. Road 3300, TX 79830', 2], ['12 ABCR 3300, Marfa, TX', 1], ['12 Farm to Market Road 3300, Alpine', 3], ['12 FM 3300 Alpine', 3], ['12 Private Rd 3300, Alpine', 4], ['12 County Road 4604, Dalhart, TX', 5], ['12 State Hwy 110, Laredo, TX', 6], ['12 County Rd 185, Pecos, TX', 7]].forEach(q => assert.equal((P.choose(L, q[0], null) || {}).lat, q[1], q[0]));
  assert.equal(P.choose(L, '12 County Rd 3301, Alpine, TX', null), null); assert.equal(P.choose(L, '12 County Rd 3300, Waco, TX 76701', null), null); assert.equal(P.choose([rd('FM', '3300', 'ALPINE', '79830', 3)], '12 County Rd 3300, Alpine', null), null);
  assert.equal(P.choose([rd(null, 'COUNTY LINE', 'ALPINE', '79830', 9)], '12 County Line Rd, Alpine, TX', null).lat, 9);
});
ok('asks for a town only when there is none', () => {
  ['100 Oak Lane', '100 oak ln', '5 N Main Street', '12 Court St', '100 Oak Ave NW', '1200 Highway 80', '12 County Rd 3300', '12 CR 3300 E'].forEach(t => assert.equal(P.noTown(t), true, t));
  ['100 Oak Lane, Dallas', '100 oak ln dallas', '100 Oak Ln 75218', '500 Broadway', '1200 Highway 80, Odessa', '12 County Rd 3300 Alpine', '12 CR 3300 79830', '32.8, -96.7', '-32.8 96.7', 'White Rock Lake', '5 Lake Dr Waco TX', '8 St Marys'].forEach(t => assert.equal(P.noTown(t), false, t));
});
ok('census answer', () => { assert.equal(P.readCensus({ result: { addressMatches: [] } }), null); assert.equal(P.readCensus({ result: { addressMatches: [{ coordinates: { x: -96.7, y: 32.8 }, addressComponents: { zip: '75218' }, matchedAddress: 'A' }] } }).zip, '75218'); });
ok('the right state, where the region map names the wrong one', () => {
  [['Houston', 29.7604, -95.3698, 'LA', 'TX201', 'TX'], ['Beaumont', 30.0802, -94.1266, 'LA', '', 'TX'], ['Marshall', 32.5449, -94.3674, 'LA', '', 'TX'], ['Fort Worth', 32.7555, -97.3308, 'OK', '', 'TX'], ['Wichita Falls', 33.9137, -98.4934, 'OK', '', 'TX'], ['Denison', 33.7557, -96.5367, 'OK', '', 'TX'], ['El Paso', 31.7619, -106.485, 'TX', '', 'TX'], ['Brownsville', 25.9017, -97.4975, 'TX', '', 'TX'], ['Texarkana, Arkansas', 33.4418, -94.0377, 'LA', 'AR670', 'AR'], ['Lake Charles', 30.2266, -93.2174, 'LA', '', 'LA'], ['Hobbs', 32.7026, -103.136, 'TX', 'NM025', 'NM'], ['Hobbs, no survey', 32.7026, -103.136, 'TX', '', '']].forEach(t => assert.equal(P.stateOf([t[1], t[2]], t[4].slice(0, 2), t[3]), t[5], t[0]));
  const old = P.clean({ at: [29.7604, -95.3698], region: { l3: '34', state: 'LA' } }); assert.equal(old.region.state, 'TX'); assert.equal(P.native({ tx: ['34'] }, old).is, 'yes');
  const sure = P.clean({ at: [33.4418, -94.0377], region: { l3: '35', state: 'AR', sure: true } }); assert(sure.region.state === 'AR' && sure.region.sure);
});
