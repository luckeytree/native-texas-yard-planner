// The tree finder's math, on a made-up yard: two trees, a house and flat ground. node scripts/test_trees.js
require('../web/trees.js'); let bad = 0, s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, ck = (n, ok, why) => { bad += !ok; console.log((ok ? 'ok   ' : 'FAIL ') + n, ok ? '' : why); };
const X = [], Y = [], Z = [], C = [], N = [], K = [], put = (x, y, z, c, r, k) => { X.push(x); Y.push(y); Z.push(z); C.push(c); N.push(r); K.push(k); }, half = 48;
const T = [[-20, 15, 5, 12], [18, -20, 3, 7]], H = [-6, -6, 8, 6, 5]; // meters: x, y, radius, height; house x0 y0 x1 y1 height
for (let i = 0; i < 60000; i++) { const x = (R() - 0.5) * 2 * half, y = (R() - 0.5) * 2 * half, t = T.find(t => Math.hypot(x - t[0], y - t[1]) < t[2]); if (x > H[0] && x < H[2] && y > H[1] && y < H[3]) put(x, y, 100 + H[4], 6, 1, 1); else if (t && R() < 0.8) { const d = Math.hypot(x - t[0], y - t[1]) / t[2]; put(x, y, 100 + t[3] * (1 - 0.45 * d * d) - R() * 0.8, 5, 1, 2); } else put(x, y, 100 + R() * 0.05, 2, 1, 1); }
const P = { n: X.length, x: X, y: Y, z: Z, c: C, r: N, k: K }, g = YardTrees.find(P, half, null), F = 3.28084;
ck('finds both trees and nothing else', g.trees.length === 2, JSON.stringify(g.trees)); T.forEach((t, i) => { const q = g.trees[i]; ck('tree ' + (i + 1) + ' is in the right place, size and height', q && Math.hypot(q.x - t[0] * F, q.y + t[1] * F) < 4 && Math.abs(q.tall - t[3] * F) < 4 && Math.abs(q.r - t[2] * F) < 5, JSON.stringify(q)); });
ck('measures the house', Math.abs(g.roof([[-6, -6], [8, -6], [8, 6], [-6, 6]]) - 5 * F) <= 1, g.roof([[-6, -6], [8, -6], [8, 6], [-6, 6]])); ck('an empty lot has no height', g.roof([[30, 30], [38, 30], [38, 38], [30, 38]]) === null);
console.log(bad + ' problems'); process.exit(bad ? 1 : 0);
