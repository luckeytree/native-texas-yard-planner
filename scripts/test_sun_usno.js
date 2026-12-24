// Our sun math against positions published by the US Naval Observatory for five Texas places. node scripts/test_sun_usno.js
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const h = fs.readFileSync(root + '/web/sky-reader.html', 'utf8'), a = h.indexOf('<script id="sky-math">'), g = { Date, Math, console }; g.window = g; g.globalThis = g; vm.createContext(g);
vm.runInContext(h.slice(h.indexOf('>', a) + 1, h.indexOf('</script>', a)), g);
const R = JSON.parse(fs.readFileSync(root + '/research/facts/sun-usno.json', 'utf8')).rows; let worst = 0, sum = 0, up = 0, at = '';
for (const [n, la, lo, t, alt, az] of R) { const p = g.SkyMath.solarPosition(new Date(t), la, lo), D = Math.PI / 180, dot = Math.sin(p.altitude * D) * Math.sin(alt * D) + Math.cos(p.altitude * D) * Math.cos(alt * D) * Math.cos((p.azimuth - az) * D), e = Math.acos(Math.min(1, dot)) / D; sum += e; up = Math.max(up, Math.abs(p.altitude - alt)); if (e > worst) { worst = e; at = n + ' ' + t; } }
const ok = R.length > 150 && worst < 0.5; console.log((ok ? 'PASS' : 'FAIL') + ` ${R.length} published positions: average ${(sum / R.length).toFixed(3)} degrees off, worst ${worst.toFixed(3)} (${at}), height off by at most ${up.toFixed(3)}`); process.exit(ok ? 0 : 1);
