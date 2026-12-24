// A design as a short piece of text for a link. The photo, scans, notes and exact coordinates stay behind. The shapes don't change, so an outline can still be matched to a public map.
(function (g) {
  'use strict';
  function slim(d) {
    var o = { objs: d.objs.filter(function (q) { return q.type !== 'scan'; }).map(function (q) { var n = Object.assign({}, q); delete n.id; delete n.locked; delete n.grow; ['pts', 'own'].forEach(function (k) { if (Array.isArray(n[k])) n[k] = n[k].map(function (p) { return Array.isArray(p) ? p.map(near) : Object.assign({}, p, { x: near(p.x), y: near(p.y) }); }); }); ['x', 'y'].forEach(function (k) { if (typeof n[k] === 'number') n[k] = near(n[k]); }); return n; }) };
    ['turn', 'lawn', 'sunOn', 'sunWhen'].forEach(function (k) { if (d[k] != null) o[k] = d[k]; });
    if (d.origin) o.origin = { lat: rough(d.origin.lat), lon: rough(d.origin.lon) }; // about half a mile: close enough for the sun, not for finding the house
    if (d.place) { o.place = JSON.parse(JSON.stringify(d.place)); o.place.at = d.place.at.map(rough); }
    return o;
  }
  function near(n) { return Math.round(n * 10) / 10; }
  function rough(n) { return Math.round(n * 100) / 100; }
  function through(bytes, S) { return new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer(); }
  async function pack(d) {
    var b = new Uint8Array(await through(new TextEncoder().encode(JSON.stringify(slim(d))), new CompressionStream('deflate-raw'))), t = '';
    for (var i = 0; i < b.length; i++) t += String.fromCharCode(b[i]);
    return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function unpack(t) {
    if (t.length > 60000) throw new Error('too long');
    var s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    var R = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), L = [], n = 0, c;
    while (!(c = await R.read()).done) { n += c.value.length; if (n > 5e6) { R.cancel(); throw new Error('too big'); } L.push(c.value); } // stop early, so a tiny link can't unpack into something huge
    return JSON.parse(await new Blob(L).text());
  }
  g.YardShare = { slim: slim, pack: pack, unpack: unpack };
})(typeof window !== 'undefined' ? window : globalThis);
