// Notices when someone's working hard and getting nowhere, so the map can offer one small tip.
// It only counts, here in the page. Nothing is sent or kept. Someone who's reading or thinking doesn't tap much, so a quiet screen never counts.
(function (g) {
  var UNDOS = 4, UNDO_IN = 30e3, TAPS = 4, TAP_IN = 15e3, BUSY = 12, IDLE = 90e3, GAP = 30e3;
  g.YardStuck = function (clock) {
    var now = clock || Date.now, undos = [], taps = [], busy = 0, since = now(), last = now();
    function recent(L, ms) { var t = now(); while (L.length && t - L[0] > ms) L.shift(); return L.length; }
    return {
      undo: function () { undos.push(now()); return recent(undos, UNDO_IN) >= UNDOS ? 'undo' : null; },
      nothing: function () { taps.push(now()); return recent(taps, TAP_IN) >= TAPS ? 'tap' : null; }, // a tap on the map that did nothing
      act: function () { // any tap or key. A long break starts the count over.
        var t = now(); if (t - last > GAP) { busy = 0; since = t; } last = t; busy++;
        return busy >= BUSY && t - since >= IDLE ? 'step' : null;
      },
      moved: function () { taps = []; busy = 0; since = last = now(); }, // the yard changed, so they're getting somewhere
      reset: function () { undos = []; this.moved(); }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
