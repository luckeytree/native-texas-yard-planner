// Writes web/plant-wild.js: the few wildlife facts the map needs, taken from the full records. node scripts/make_wild.js [--check]
const fs = require('fs'), path = require('path'), web = path.join(__dirname, '..', 'web'); global.window = global; require('../web/plant-data.js'); require('../web/plant-more.js');
const L = { hummingbirds: 'h', bees: 'b', butterflies: 'u', moths: 'm', caterpillars: 'c', birds: 's' }, out = {};
PlantData.forEach(p => { const m = PlantMore[p.key]; if (!m) return; out[p.key] = { w: Object.keys(m.wildlife || {}).map(k => L[k]).join('') + ((p.eats || []).length && !(m.wildlife || {}).caterpillars ? 'c' : ''), d: (m.deer || {}).level || '', n: m.scent ? 1 : 0 }; });
const text = '// Written by scripts/make_wild.js from plant-more.js. w: who it feeds (h hummingbirds, b bees, u butterflies, m moths, c caterpillars, s birds). d: how often deer eat it. n: scented.\nwindow.PlantWild = ' + JSON.stringify(out) + ';\n', f = path.join(web, 'plant-wild.js');
if (process.argv[2] === '--check') { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8').replace(/\r/g, '') !== text) { console.log('FAIL plant-wild.js is out of date: run node scripts/make_wild.js'); process.exit(1); } console.log('ok   plant-wild.js matches the records'); }
else { fs.writeFileSync(f, text); console.log(Object.keys(out).length + ' plants, ' + text.length + ' bytes'); }
