// When the map decides someone's stuck, and when it leaves them alone. node scripts/test_stuck.js
require('../web/stuck.js'); let t = 0, bad = 0; const check = (n, g) => { bad += !g; console.log((g ? 'ok   ' : 'FAIL ') + n); };
const fresh = () => { t = 0; return YardStuck(() => t); }, run = (n, gap, f) => { let r = null; for (let i = 0; i < n && !r; i++) { t += gap; r = f(i); } return r; };
let w = fresh(); check('three quick undos is normal', !run(3, 1000, () => w.undo())); check('a fourth is a sign', run(1, 1000, () => w.undo()) === 'undo');
w = fresh(); check('undo now and then is normal', !run(20, 11000, () => w.undo()));
w = fresh(); check('four taps on nothing is a sign', run(4, 2000, () => w.nothing()) === 'tap');
w = fresh(); check('slow taps on nothing are not', !run(20, 6000, () => w.nothing()));
w = fresh(); run(3, 1000, () => w.nothing()); w.moved(); check('drawing something clears the taps', !run(3, 1000, () => w.nothing()));
w = fresh(); check('busy for a minute and a half with nothing to show is a sign', run(40, 5000, () => w.act()) === 'step' && t >= 90e3);
w = fresh(); check('busy, but the yard keeps changing', !run(60, 5000, i => { if (i % 6 === 5) w.moved(); return w.act(); }));
w = fresh(); check('reading: a tap every 40 seconds is left alone', !run(60, 40000, () => w.act()));
w = fresh(); run(11, 5000, () => w.act()); t += 6e5; check('coming back from a break starts over', !run(11, 5000, () => w.act()));
w = fresh(); run(3, 500, () => w.undo()); w.reset(); check('reset forgets the undos', !w.undo());
console.log(bad + ' problems'); process.exit(bad ? 1 : 0);
