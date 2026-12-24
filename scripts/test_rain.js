// node scripts/test_rain.js : the water model, on made-up ground and on real heights from a public park.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), R = require('../web/rain.js'), IN = 0.0254, W = 50, cell = 1.2;
const grid = f => Float64Array.from({ length: W * W }, (_, i) => f(i % W, (i / W) | 0));
function run(name, o, check) {
  const t = Date.now(), r = R.simulate(Object.assign({ w: W, h: W, cell, rain: 3 * IN, duration: 3600, after: 3600, soak: 0.2 * IN / 3600 }, o)), err = Math.abs(r.rain - r.stored - r.soaked - r.left) / r.rain;
  assert(err < 1e-6, name + ' loses water ' + err); assert(r.depth.every(v => v >= 0 && isFinite(v)), name + ' depth'); if (check) check(r); console.log('ok   ' + name + ' (' + (Date.now() - t) + ' ms)'); return r;
}
run('flat ground stays level', { z: grid(() => 0), closed: true, soak: 0 }, r => assert(Math.max(...r.depth) - Math.min(...r.depth) < 1e-9));
run('a bowl fills in the middle', { z: grid((x, y) => 0.002 * ((x - 24.5) ** 2 + (y - 24.5) ** 2)) }, r => assert(r.depth[24 * W + 24] > 0.25 && r.left === 0));
run('a slope sheds most of it, downhill', { z: grid(x => -0.02 * cell * x) }, r => { assert(r.left > 0.4 * r.rain); assert(r.fx.reduce((a, b) => a + b, 0) > 0); assert(Math.abs(r.fy.reduce((a, b) => a + b, 0)) < 1e-6); });
let frames = 0; run('frames arrive one at a time', { z: grid(() => 0), every: 600, onFrame: () => frames++ }); assert.strictEqual(frames, 13);
// a yard: 100 x 100 ft, sloping gently east, with a house, a patio, a raised bed and a wet spot
const Y = { inside(q, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > q[1]) !== (p[j][1] > q[1]) && q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }, mid: p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], seg(q, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); } };
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], lot = box(0, 0, 100, 100), house = { type: 'house', pts: box(30, 40, 40, 30) };
function yard(objs, storm, dry, soil, z) {
  const Q = R.reach(lot), g = z ? { z } : { z: Float64Array.from({ length: Q.n * Q.n }, (_, i) => -0.01 * (i % Q.n) * Q.cell * 0.3048) }, set = R.setup({ ground: g, R: Q, objs, storm, dry, soil, inside: Y.inside, mid: Y.mid });
  const res = R.simulate(set); return { Q, set, res, say: R.tell({ R: Q, res, set, objs, inside: Y.inside, mid: Y.mid, seg: Y.seg, home: house, lot }) };
}
const wet = { type: 'bed', name: 'Low', pts: box(75, 10, 20, 20), ground: { wet: 'days', dip: 6 } }, full = { type: 'bed', name: 'Low', pts: wet.pts, ground: { wet: 'days', dip: 6, fix: 'fill' } }, high = { type: 'bed', kind: 'raised', high: 18, name: 'High', pts: box(5, 5, 12, 6) };
let a = yard([house, wet, high], 'heavy', false, 'clay'); assert.strictEqual(a.say.way, 'east'); assert.deepStrictEqual(a.say.sit.map(o => o.name), ['Low']); console.log('ok   water heads downhill and sits in the marked spot');
a = yard([house, full], 'heavy', false, 'clay'); assert.strictEqual(a.say.sit.length, 0); console.log('ok   filling it in clears it');
const stored = (s, d, k) => yard([house], s, d, k).res.left; assert(stored('heavy', true, 'clay') < stored('heavy', false, 'clay') && stored('heavy', false, 'sand') < stored('heavy', false, 'clay') && stored('light', false, 'clay') < stored('huge', false, 'clay')); console.log('ok   dry ground, sand and smaller storms shed less');
const rgb = [[1, 1, 1], [2, 2, 2], [3, 3, 3]]; assert(R.arrows(a.res, a.Q, a.set.building).length > 20); assert.deepStrictEqual([0, 0.5, 2, 5].map(i => R.level(i * IN)), [0, 1, 2, 3]);
const tif = path.join(__dirname, 'fixtures', 'park-heights.tif'), b = fs.readFileSync(tif), d = R.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); assert(d.w === 60 && d.h === 60 && d.z.every(v => v > 100 && v < 300)); console.log('ok   real heights read, ' + ((Math.max(...d.z) - Math.min(...d.z)) / 0.3048).toFixed(1) + ' ft of drop');
a = yard([house], 'big', false, 'clay', d.z); console.log('     on that park:', JSON.stringify(Object.assign({}, a.say, { sit: a.say.sit.length })));
assert(/bbox=-?\d/.test(R.url(33, -97, 60, 60)));
