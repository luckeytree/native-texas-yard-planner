// The care calendar: spring jobs move with the last freeze, oaks never do, and every plant gets the right kind of care. node scripts/test_care_shift.js
const fs = require('fs'), vm = require('vm'), path = require('path'), W = path.join(__dirname, '../web'), c = { window: {} }; c.window.window = c.window; vm.createContext(c);
for (const f of ['plant-data.js', 'care.js']) vm.runInContext(fs.readFileSync(path.join(W, f), 'utf8'), c);
const C = c.window.YardCare, D = c.window.PlantData; let bad = 0; const check = (n, ok, why = '') => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n, ok ? '' : JSON.stringify(why)); };
const months = (keys, title, by) => C.calendar(keys.map(k => D.find(p => p.key === k)), by).filter(m => m.jobs.some(j => j.title.startsWith(title))).map(m => m.m);
check('North Texas stays put', C.shift({ last: 250 }) === 0 && C.shift(null) === 0 && C.shift({ last: null }) === 0);
check('Gulf Coast goes a month earlier', C.shift({ last: 215 }) === -1 && '' + months(['bluestem'], 'Cut grasses', -1) === '1');
check('the Panhandle goes a month later', C.shift({ last: 290 }) === 1 && '' + months(['bluestem'], 'Cut grasses', 1) === '3' && '' + months(['susan'], 'Cut old stems', 1) === '4');
check('oaks keep the statewide months', '' + months(['liveoak'], 'Don', 1) === '2,3,4,5,6' && '' + months(['liveoak'], 'Prune oaks', -1) === '1');
const oaks = D.filter(p => /^Quercus/.test(p.sci)); check('every oak gets the oak wilt advice', oaks.length > 3 && oaks.every(p => C.kind(p) === 'oak'), oaks.filter(p => C.kind(p) !== 'oak').map(p => p.key));
const spiky = D.filter(p => /^(Yucca|Hesperaloe|Agave|Dasylirion|Nolina|Opuntia|Echinocereus|Sabal)/.test(p.sci)); check('nobody is told to cut back a yucca or cactus', spiky.length > 8 && spiky.every(p => C.kind(p) === 'nocut'), spiky.filter(p => C.kind(p) !== 'nocut').map(p => p.key));
const sedges = D.filter(p => /^(Carex|Rhynchospora)/.test(p.sci)); check('sedges are sedges', sedges.every(p => C.kind(p) === 'sedge'), sedges.map(p => p.key));
process.exit(bad ? 1 : 0);
