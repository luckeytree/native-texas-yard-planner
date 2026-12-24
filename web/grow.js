// After a bed is planted: when that was, how each plant is doing, dated notes, and a calendar file of the year's jobs.
// Pure rules, no page access. Saved with the map, and left out of shared links.
(function (g) {
  'use strict';
  var HOW = { good: 'Growing well', slow: 'Struggling', died: 'Died' };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTH = /^(20\d\d)-(0[1-9]|1[0-2])$/, DAY = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  // Keep only what we understand, since a saved file could hold anything. known: is this a plant we have?
  function clean(w, known) {
    if (!w || typeof w !== 'object') return null; var out = {};
    if (MONTH.test(w.at)) out.at = w.at;
    if (w.how && typeof w.how === 'object') { var how = {}; Object.keys(w.how).slice(0, 200).forEach(function (k) { if (known(k) && Object.prototype.hasOwnProperty.call(HOW, w.how[k])) how[k] = w.how[k]; }); if (Object.keys(how).length) out.how = how; }
    if (Array.isArray(w.notes)) { var n = w.notes.filter(function (q) { return q && DAY.test(q.d) && typeof q.t === 'string' && q.t.trim(); }).slice(0, 100).map(function (q) { return { d: q.d, t: q.t.trim().slice(0, 500) }; }); if (n.length) out.notes = n; }
    return Object.keys(out).length ? out : null;
  }
  function count(at) { var m = MONTH.exec(at || ''); return m ? +m[1] * 12 + +m[2] - 1 : null; } // months since year 0
  function said(at) { var m = MONTH.exec(at || ''); return m ? MONTHS[+m[2] - 1] + ' ' + m[1] : ''; }
  function day(d) { return MONTHS[+d.slice(5, 7) - 1] + ' ' + +d.slice(8) + ', ' + d.slice(0, 4); }
  // What to check when a plant is struggling or gone. o: { at, now (both in months), resting, why (reasons it doesn't suit the bed) }
  function check(p, how, o) {
    var L = [], age = o.at == null ? null : o.now - o.at, month = o.at == null ? null : o.at % 12 + 1;
    if (o.resting) L.push(p.annual ? 'It lives for one season, so this may be its normal end. Watch for seedlings where it stood.' : 'It normally goes brown or disappears at this time of year. It may only be resting, so look again in late spring before you replace it.');
    if (o.why.length) L.push('It may not suit this bed: ' + o.why.slice(0, 2).map(function (t) { return t.replace(/^it /, ''); }).join(', and ') + '.');
    if (age != null && age >= 0 && age <= 12) L.push(how === 'died' ? 'It was in its first year, when roots are short. New plants need a deep watering once or twice a week in dry spells.' : 'It\'s still in its first year, when roots are short. In dry spells it needs a deep watering once or twice a week. Feel the soil first, and wait if it\'s damp.');
    if (month >= 6 && month <= 8 && !o.south) L.push('You planted in summer, which is hard on new roots. Fall is easier on most plants here.');
    if (how === 'slow') L.push('Look under the leaves for insects. A few chewed leaves are fine, and often mean caterpillars.');
    return L;
  }

  // ---------- a calendar file ----------
  function esc(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function fold(line) { // calendar files allow 75 bytes a line, and a longer one continues after a space
    var out = '', n = 0; Array.from(line).forEach(function (c) { var b = c.charCodeAt(0) < 128 ? 1 : c.length > 1 ? 4 : c.charCodeAt(0) < 2048 ? 2 : 3; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; }); return out;
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  // year: YardCare.calendar(...). first: [[title, text, sources]] watering advice. o: { now: Date, beds: [{ name, at }], names(list) }
  function events(year, o) {
    var Y0 = o.now.getFullYear(), M0 = o.now.getMonth(), L = [];
    year.forEach(function (m) {
      var J = m.jobs.filter(function (j) { return j.first && !j.quiet; }); if (!J.length) return; var y = m.m - 1 > M0 ? Y0 : Y0 + 1; // the next one that hasn't started yet
      L.push({ id: 'month-' + m.m, y: y, m: m.m, every: true, title: J.length === 1 ? 'Yard: ' + J[0].title : 'Yard jobs for ' + m.name, text: J.map(function (j) { return j.title + '. ' + j.text + (j.who.length ? ' For ' + o.names(j.who) + '.' : ''); }).join('\n\n') });
    });
    var now = Y0 * 12 + M0, dry = {}; o.beds.forEach(function (b) { var at = count(b.at); if (at == null) return; for (var k = Math.max(at, now + 1); k <= at + 12; k++) if (k % 12 >= 3 && k % 12 <= 9) (dry[k] = dry[k] || []).push(b.name); });
    Object.keys(dry).forEach(function (k) { L.push({ id: 'water-' + k, y: Math.floor(k / 12), m: k % 12 + 1, title: 'Yard: water new plants in dry spells', text: 'First-year plants in ' + dry[k].join(', ') + '.\n\n' + o.water }); });
    return L;
  }
  function ics(L, o) {
    var t = o.now, stamp = t.getUTCFullYear() + two(t.getUTCMonth() + 1) + two(t.getUTCDate()) + 'T' + two(t.getUTCHours()) + two(t.getUTCMinutes()) + '00Z';
    var out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yard Bed Map//Care calendar//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Yard care'];
    L.forEach(function (e) { out.push('BEGIN:VEVENT', 'UID:' + e.id + '-' + o.id + '@yard-bed-map', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + e.y + two(e.m) + '01', 'DTEND;VALUE=DATE:' + e.y + two(e.m) + '02', 'SUMMARY:' + esc(e.title), 'DESCRIPTION:' + esc(e.text), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'TRIGGER:PT9H', 'END:VALARM'); if (e.every) out.push('RRULE:FREQ=YEARLY'); out.push('END:VEVENT'); });
    out.push('END:VCALENDAR'); return out.map(fold).join('\r\n') + '\r\n';
  }
  g.YardGrow = { HOW: HOW, clean: clean, count: count, said: said, day: day, check: check, events: events, ics: ics };
})(typeof window !== 'undefined' ? window : globalThis);
