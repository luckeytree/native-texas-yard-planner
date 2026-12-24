// Reads the part of a public laser survey around one yard and answers with the trees in it. trees.js is joined on above this when the site is built.
// Surveys: USGS 3DEP point clouds on the AWS open data bucket (public domain). Index of what covers where: web/laz/surveys.json.
/* global importScripts, createLazPerf, YardTrees */
'use strict';
importScripts('laz/laz.js');
var BASE = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/', MOST = 1600000; // points
onmessage = async function (e) {
  try { postMessage(await go(e.data)); } catch (x) { postMessage({ done: true, error: x && x.none ? 'none' : 'down', detail: String(x && x.message || x) }); }
};
function say(n, of) { postMessage({ part: n, of: of }); }
async function get(u) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 30000); try { var r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(r.status + ' ' + u); return await r.arrayBuffer(); } finally { clearTimeout(t); } }
async function json(u) { return JSON.parse(new TextDecoder().decode(await get(u))); }
function within(x, y, R) { var inn = false; for (var i = 0, j = R.length - 1; i < R.length; j = i++) { var a = R[j], b = R[i]; if ((b[1] > y) !== (a[1] > y) && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0]) inn = !inn; } return inn; }
async function go(q) {
  var S = (await json('laz/surveys.json')).filter(function (s) { return s[2].some(function (R) { return within(q.lon, q.lat, R); }); }); if (!S.length) throw { none: true };
  var cos = Math.cos(q.lat * Math.PI / 180), cx = q.lon * 20037508.342789244 / 180, cy = Math.log(Math.tan((90 + q.lat) * Math.PI / 360)) * 6378137, half = q.reach + 8, h = half / cos, lp = null, last = null;
  for (var i = 0; i < Math.min(3, S.length); i++) {
    try {
      var P = await points(S[i][0]); if (P.n / (4 * half * half) < 1.5) continue; // too thin to see a tree in
      var got = YardTrees.find(P, half, null); if (got.why) continue;
      if (!got.sorted) got = YardTrees.find(P, half, await roofs());
      return { done: true, year: S[i][1], trees: got.trees, houses: (q.houses || []).map(function (o) { return { id: o.id, tall: got.roof(o.pts.map(function (p) { return [p[0] * 0.3048, -p[1] * 0.3048]; })) }; }).filter(function (o) { return o.tall; }) };
    } catch (x) { last = x; }
  }
  if (last) throw last; throw { none: true };
  async function points(name) {
    var at = BASE + name + '/', B = (await json(at + 'ept.json')).bounds, todo = ['0-0-0-0'], N = [];
    while (todo.length) { var H = await json(at + 'ept-hierarchy/' + todo.pop() + '.json'); Object.keys(H).forEach(function (k) { var p = k.split('-').map(Number), s = (B[3] - B[0]) / Math.pow(2, p[0]), x = B[0] + p[1] * s, y = B[1] + p[2] * s; if (x < cx + h && x + s > cx - h && y < cy + h && y + s > cy - h) { if (H[k] === -1) todo.push(k); else if (H[k] > 0) N.push([k, H[k], p[0]]); } }); }
    N.sort(function (a, b) { return a[2] - b[2]; }); var sum = 0; N = N.filter(function (n) { sum += n[1]; return sum < MOST; });
    var done = 0, F = []; say(0, N.length);
    for (var a = 0; a < N.length; a += 6) F = F.concat(await Promise.all(N.slice(a, a + 6).map(async function (n) { var f = await get(at + 'ept-data/' + n[0] + '.laz'); say(++done, N.length); return f; })));
    if (!lp) lp = await createLazPerf({ locateFile: function () { return 'laz/laz.wasm'; } });
    var X = [], Yy = [], Z = [], C = [], R = [], K = [];
    F.forEach(function (f) {
      var u = new Uint8Array(f), d = new DataView(f), sc = [131, 139, 147].map(function (o) { return d.getFloat64(o, true); }), of = [155, 163, 171].map(function (o) { return d.getFloat64(o, true); }), more = (u[104] & 63) >= 6;
      var z = new lp.LASZip(), fp = lp._malloc(u.length); lp.HEAPU8.set(u, fp); z.open(fp, u.length); var n = z.getCount(), pp = lp._malloc(z.getPointLength());
      for (var i = 0; i < n; i++) { z.getPoint(pp); var v = new DataView(lp.HEAPU8.buffer, pp, 20), x = (v.getInt32(0, true) * sc[0] + of[0] - cx) * cos, y = (v.getInt32(4, true) * sc[1] + of[1] - cy) * cos; if (x < -half || x >= half || y < -half || y >= half) continue; var b = v.getUint8(14); X.push(x); Yy.push(y); Z.push(v.getInt32(8, true) * sc[2] + of[2]); C.push(more ? v.getUint8(16) : v.getUint8(15) & 31); R.push(more ? b & 15 : b & 7); K.push(more ? b >> 4 : b >> 3 & 7); }
      lp._free(pp); lp._free(fp); z.delete();
    });
    return { n: X.length, x: X, y: Yy, z: Z, c: C, r: R, k: K };
  }
  async function roofs() { // the same building outlines the map uses
    try {
      var k = half / 111320, kx = k / cos, j = await json('https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis/rest/services/MSBFP2/FeatureServer/0/query?where=1%3D1&geometry=' + [q.lon - kx, q.lat - k, q.lon + kx, q.lat + k].join(',') + '&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&spatialRel=esriSpatialRelIntersects&outFields=OBJECTID&f=json');
      return (j.features || []).filter(function (f) { return f.geometry && f.geometry.rings; }).map(function (f) { return f.geometry.rings[0].map(function (p) { return [(p[0] - q.lon) * 111320 * cos, (p[1] - q.lat) * 111320]; }); });
    } catch (x) { return []; }
  }
}
