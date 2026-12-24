// Checks every plant record: needed facts, citations that point somewhere, links to plants we have. Usage: node scripts/check_plants.js [key]
const fs = require('fs'), path = require('path'), vm = require('vm'), web = path.join(__dirname, '..', 'web'), g = {}; g.window = g; vm.createContext(g);
for (const f of ['plant-data.js', 'plant-ground.js', 'pot-data.js', 'plant-more.js', 'plant-photos.js', 'plant-spot.js', 'plants.js']) vm.runInContext(fs.readFileSync(path.join(web, f), 'utf8'), g, { filename: f });
const all = g.PlantData, keys = new Set(all.map(p => p.key)), only = process.argv[2], bad = [], note = [];
const seen = new Set();
for (const p of all) {
  if (only && p.key !== only) continue; const no = m => bad.push(p.key + ': ' + m), text = JSON.stringify(p) + JSON.stringify(g.PlantMore[p.key] || {});
  if (seen.has(p.key)) no('this key is used twice'); seen.add(p.key);
  for (const f of ['key', 'name', 'sci', 'kind', 'tall', 'sun', 'bloom', 'needs', 'line', 'size', 'light', 'water', 'soil', 'life', 'native', 'src']) if (p[f] == null || p[f] === '') no('missing ' + f);
  if (!/^[a-z]+$/.test(p.key)) no('the key should be lowercase letters only'); if (!(p.tall > 0) || !p.tree && !(p.gap > 0)) no('tall and gap should be feet, above 0');
  if (p.sun && !(p.sun[0] < p.sun[1])) no('sun should be [fewest, most] hours'); if (p.bloom && p.bloom.some(m => m < 1 || m > 12)) no('bloom should be months 1 to 12');
  if (!p.adapted && !['yes', 'near', 'no'].includes(p.ntx)) no('ntx should be yes, near or no');
  const main = JSON.stringify(p), n = (p.src || []).length; for (const m of main.matchAll(/\{([\d,]+)\}/g)) for (const k of m[1].split(',')) if (!(+k >= 1 && +k <= n)) no('cites source ' + k + ', but there are ' + n);
  for (const s of p.src || []) { if (!/^https?:\/\//.test(s[1])) no('a source needs a full link: ' + s[0]); if (/wildflower\.org\/plants/.test(s[1])) no('wildflower.org can\'t be a source, only a link'); }
  if (!p.src || p.src.length < 2) note.push(p.key + ': only one source');
  if (p.tox && !p.warn) no('it\'s marked toxic but has no warning'); if (p.tox && !['people', 'pets', 'cats', 'livestock', 'both'].includes(p.tox)) no('tox should be people, pets, cats, livestock or both');
  if (/\u2014|\u2013/.test(text)) no('has a long dash'); if (/\b(non-?toxic|safe for (pets|dogs|cats|kids|children))\b/i.test(text.replace(/https?:[^"\\]*/g, ''))) note.push(p.key + ': says it\'s safe. Is that sourced?');
  for (const q of (p.pairs || []).concat(p.swap || [])) { const k = Array.isArray(q) ? q[0] : q; if (typeof k === 'string' && /^[a-z]+$/.test(k) && !keys.has(k)) no('points to a plant we don\'t have: ' + k); }
  if (!g.PlantPhotos[p.key]) note.push(p.key + ': no photos'); if (!p.adapted && !g.PlantSpot[p.key]) note.push(p.key + ': no quiz clue');
  try { if (!g.YardPlants.any(p.key)) no('has no drawing'); } catch (e) { no('drawing: ' + e.message); }
}
if (only && !keys.has(only)) bad.push('no plant has the key ' + only);
note.forEach(s => console.log('look at  ' + s)); bad.forEach(s => console.log('FIX      ' + s)); console.log((only ? 1 : all.length) + ' checked, ' + bad.length + ' to fix'); process.exit(bad.length ? 1 : 0);
