// Bundles view.js. ez-tree carries four pictures for every bark, but View draws only the color one, so the other three become one clear dot, and the color ones are swapped for the smaller copies in pics/ (named by a hash of the original). Usage: node build.mjs OUTFILE
import { build } from 'esbuild'; import { readFile } from 'node:fs/promises'; import { createHash } from 'node:crypto';
const DOT = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const slim = { name: 'slim', setup(b) { b.onLoad({ filter: /ez-tree[\\/]build[\\/]ez-tree\.es\.js$/ }, async a => {
  let s = await readFile(a.path, 'utf8'), n = 0;
  for (const [, id] of [...s.matchAll(/\b(?:ao|normal|roughness): j\(([\w$]+), !1\)/g)]) { const k = id.replace(/\$/g, '\\$&'), before = s.length; s = s.replace(new RegExp('([\\s,])' + k + ' = "data:[^"]+"'), (m, lead) => lead + id + ' = "' + DOT + '"'); if (s.length < before) n++; }
  if (n !== 12) throw new Error('ez-tree changed: expected 12 spare pictures, found ' + n); // a new version may name things differently
  let small = 0; for (const [, url] of [...s.matchAll(/"(data:image\/[^"]{1000,})"/g)]) { const id = createHash('sha256').update(url).digest('hex').slice(0, 12), pic = await readFile('pics/' + id + '.webp'); s = s.replace(url, () => 'data:image/webp;base64,' + pic.toString('base64')); small++; }
  if (small !== 8) throw new Error('ez-tree changed: expected 8 color pictures, found ' + small);
  return { contents: s, loader: 'js' }; }); } };
await build({ entryPoints: ['view.js'], bundle: true, minify: true, format: 'iife', globalName: 'YardView', legalComments: 'eof', logLevel: 'error', outfile: process.argv[2], plugins: [slim] });
