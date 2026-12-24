// Earlier copies of each yard, kept in this browser's larger storage (IndexedDB). Nothing here throws: with no storage, put says false and list is empty.
(function (g) {
  'use strict';
  var NAME = 'yardCopies';
  function open() {
    return new Promise(function (yes, no) {
      var r = g.indexedDB.open(NAME, 1); r.onupgradeneeded = function () { r.result.createObjectStore('copies', { keyPath: 'id', autoIncrement: true }); };
      r.onsuccess = function () { var d = r.result; d.onversionchange = function () { d.close(); }; yes(d); }; r.onerror = r.onblocked = function () { no(r.error || new Error('blocked')); };
    });
  }
  async function use(mode, fn) { // one transaction, settled only once the browser says it's written
    var d = await open(); try { return await new Promise(function (yes, no) { var t = d.transaction('copies', mode), out; t.oncomplete = function () { yes(out && 'result' in out ? out.result : out); }; t.onerror = t.onabort = function () { no(t.error); }; out = fn(t.objectStore('copies')); }); } finally { d.close(); }
  }
  // Which to let go: for each yard keep the newest three, then the newest from each of the last seven days it has. Damaged ones: the newest two.
  function extra(L) {
    var by = {}, out = []; L = L.slice().sort(function (a, b) { return b.when - a.when || b.id - a.id; });
    L.forEach(function (c) { var k = c.broken ? '\0' : 'y' + c.name, S = by[k] || (by[k] = { n: 0, days: [] }), day = new Date(c.when).toDateString(), first = S.days.indexOf(day) < 0; S.n++; if (first) S.days.push(day); if (c.broken ? S.n > 2 : S.n > 3 && !(first && S.days.length <= 7)) out.push(c.id); });
    var left = L.filter(function (c) { return out.indexOf(c.id) < 0; }); return out.concat(left.slice(40).map(function (c) { return c.id; }));
  }
  async function list() { try { return (await use('readonly', function (s) { return s.getAll(); })).sort(function (a, b) { return b.when - a.when || b.id - a.id; }); } catch (e) { return []; } }
  // c: { name, text, broken, photo, homes }
  async function put(c) {
    try {
      var L = await list(), last = L.find(function (o) { return o.name === c.name && !!o.broken === !!c.broken; }); if (last && last.text === c.text) return true;
      var n = Object.assign({ when: Date.now() }, c); n.id = await use('readwrite', function (s) { return s.add(n); });
      var X = extra(L.concat(n)); if (X.length) await use('readwrite', function (s) { X.forEach(function (id) { s.delete(id); }); }); return true;
    } catch (e) { return false; }
  }
  async function wipe() { try { await use('readwrite', function (s) { return s.clear(); }); return true; } catch (e) { return false; } }
  g.YardCopies = { put: put, list: list, wipe: wipe, extra: extra };
})(typeof window !== 'undefined' ? window : globalThis);
