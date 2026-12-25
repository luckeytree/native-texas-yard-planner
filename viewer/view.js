// View mode: the yard as a small pixel-art model. Built from the same drawing as the plan. Feet throughout: x right, y up, z toward the viewer.
import * as T from 'three';
import { Tree } from '@dgreenheck/ez-tree';
const ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const D = Math.PI / 180, PX = 1.5;
const rng = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const mat = o => new T.MeshStandardMaterial(Object.assign({ roughness: 1 }, o));
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483000; return h + 1; };

function paint(w, h, ft, f, seed = 5) { // a small tiling texture, ft feet wide, drawn in square pixels
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), rng(seed), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.repeat.set(1 / ft, 1 / (ft * h / w)); return t;
}
const specks = (base, cols, n) => (x, R, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = cols[R() * cols.length | 0]; x.fillRect(R() * w | 0, R() * h | 0, 1 + (R() * 2 | 0), 1); } };
let TEX;
function textures() {
  if (TEX) return TEX;
  TEX = {
    soil: paint(64, 32, 16, specks('#7a5233', ['#6b452a', '#8c6241', '#5c3b24', '#9a7350'], 260)), clay: paint(64, 32, 16, specks('#553923', ['#48301d', '#64452c', '#75563a'], 200)),
    mulch: paint(64, 64, 6, specks('#4a3122', ['#3a2519', '#5d402c', '#6f4e36', '#2f1e14'], 1100)), stone: paint(64, 64, 8, (x, R, w, h) => { specks('#c3bbab', ['#b6ad9c', '#cfc8b9'], 500)(x, R, w, h); x.fillStyle = '#a59c8b'; for (let i = 0; i < w; i += 32) { x.fillRect(i, 0, 1, h); x.fillRect(0, i, w, 1); } }),
    wood: paint(32, 32, 4, (x, R, w, h) => { for (let c = 0; c < 8; c++) { x.fillStyle = ['#a88660', '#9c7a55', '#b3926b', '#947250'][c * 3 % 4]; x.fillRect(c * 4, 0, 4, h); x.fillStyle = '#6e5539'; x.fillRect(c * 4 + 3, 0, 1, h); } })
  };
  return TEX;
}
const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(b => Math.max(0, Math.min(255, Math.round(((n >> b) & 255) * k))).toString(16).padStart(2, '0')).join(''); };
const made = {}, once = (k, f) => made[k] = made[k] || f();
const GRASS = { any: ['#5f8038', '#6f8a48'], bermuda: ['#5f8038', '#b9a56c'], augustine: ['#4c7a38', '#a99a62'], zoysia: ['#5a7c3a', '#bda96f'], buffalo: ['#83965c', '#c0ae7c'], mix: ['#7d9152', '#c4b27e'], meadow: ['#74863f', '#a8935c'], fescue: ['#446e33', '#4c7038'] };
const lawnTex = (kind, cold) => once('lawn' + kind + cold, () => { const c = GRASS[kind][cold ? 1 : 0], wide = kind === 'augustine' ? 2 : 1; return paint(256, 256, 40, (x, R, w, h) => {
  x.fillStyle = c; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { x.fillStyle = mix(c, [1.1, 0.92, 1.05][i % 3]); const a = R() * w, b = R() * h; for (let k = 0; k < 90; k++) x.fillRect((a + (R() + R() - 1) * 26 + w) % w | 0, (b + (R() + R() - 1) * 18 + h) % h | 0, 2, 1); }
  for (let i = 0; i < 2600; i++) { x.fillStyle = mix(c, [1.24, 0.8, 1.36][R() * 3 | 0]); x.fillRect(R() * w | 0, R() * h | 0, wide, 2); } }); });
const wallTex = (kind, c) => once('wall' + kind + c, () => kind === 'siding' ? paint(16, 32, 4, (x, R, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = mix(c, 0.82); for (let r = 0; r < h; r += 5) x.fillRect(0, r, w, 1); })
  : kind === 'stucco' ? paint(64, 64, 8, specks(c, [mix(c, 0.95), mix(c, 1.05), mix(c, 0.9)], 420))
  : kind === 'stone' ? paint(64, 64, 9, (x, R, w, h) => { x.fillStyle = mix(c, 0.62); x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let a = -(R() * 8 | 0); a < w;) { const l = 7 + (R() * 12 | 0); x.fillStyle = mix(c, 0.84 + R() * 0.32); x.fillRect(a, r * 8, l - 1, 7); a += l; } })
  : paint(64, 64, 5.3, (x, R, w, h) => { x.fillStyle = '#c9b8a4'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let a = -1; a < 8; a++) { x.fillStyle = mix(c, [1, 1.1, 0.9, 1.17][R() * 4 | 0]); x.fillRect(a * 8 + (r % 2) * 4, r * 4, 7, 3); } }));
const roofTex = c => once('roof' + c, () => paint(64, 64, 8, (x, R, w, h) => { x.fillStyle = mix(c, 0.92); x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let a = -1; a < 11; a++) { x.fillStyle = mix(c, [1.06, 0.86, 1, 1.14][R() * 4 | 0]); x.fillRect(a * 6 + (r % 2) * 3, r * 4, 5, 3); } }));
const FLOOR = { chips: () => paint(64, 64, 5, (x, R, w, h) => { specks('#a5794c', ['#8a6039'], 300)(x, R, w, h); for (let i = 0; i < 520; i++) { x.fillStyle = ['#c79a68', '#b58655', '#8f653d', '#d8b283', '#76512f'][R() * 5 | 0]; const a = R() < 0.5; x.fillRect(R() * w | 0, R() * h | 0, a ? 4 : 1, a ? 1 : 3); } }), granite: () => paint(64, 64, 6, specks('#c9a27c', ['#b98f68', '#d8b591', '#c08c66', '#e0c4a4'], 1300)), rock: () => paint(64, 64, 7, (x, R, w, h) => { x.fillStyle = '#6f6860'; x.fillRect(0, 0, w, h); for (let i = 0; i < 230; i++) { const a = R() * w | 0, b = R() * h | 0, l = 3 + (R() * 4 | 0), t = 2 + (R() * 3 | 0); x.fillStyle = ['#b9b0a2', '#9c948a', '#cfc6b6', '#a88f7a', '#8b8f92'][R() * 5 | 0]; x.fillRect(a, b + 1, l, t); x.fillRect(a + 1, b, l - 2, t + 2); x.fillStyle = '#e2dccf'; x.fillRect(a + 1, b + 1, 1, 1); } }), compost: () => paint(64, 64, 6, specks('#35261b', ['#2a1d14', '#443223', '#503b29'], 900)), gravel: () => paint(64, 64, 5, specks('#a79f92', ['#8d8578', '#c4bcae', '#b3a999', '#786f63'], 1500)), deck: () => paint(32, 32, 3, (x, R, w, h) => { for (let r = 0; r < 4; r++) { x.fillStyle = ['#a67d55', '#9a734d', '#b1885f', '#94704c'][r]; x.fillRect(0, r * 8, w, 8); x.fillStyle = '#5f4630'; x.fillRect(0, r * 8 + 7, w, 1); } }), bare: () => paint(64, 64, 10, specks('#94724f', ['#82623f', '#a5825c', '#77583a', '#b0906a'], 700)) };

// Biggest rectangles that together cover a building's outline, each with its own hipped roof. They meet in valleys the way real roofs do.
function rects(pts) {
  let L = 0, ang = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > L) { L = d; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  const c = Math.cos(-ang), s = Math.sin(-ang), P = pts.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]);
  const cuts = k => { const v = P.map(p => p[k]).sort((a, b) => a - b), o = [v[0]]; for (const n of v) if (n - o[o.length - 1] > 1.2) o.push(n); o[o.length - 1] = v[v.length - 1]; return o; };
  const X = cuts(0), Z = cuts(1), nx = X.length - 1, nz = Z.length - 1; if (nx < 1 || nz < 1 || nx > 24 || nz > 24) return { ang, list: [] };
  const cell = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) cell.push(window.YardMath.inside([(X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2], P) ? 1 : 0);
  const left = cell.slice(), all = [];
  for (let a = 0; a < nx; a++) for (let b = a; b < nx; b++) for (let e = 0; e < nz; e++) for (let f = e; f < nz; f++) { let ok = true; for (let j = e; j <= f && ok; j++) for (let i = a; i <= b; i++) if (!cell[j * nx + i]) { ok = false; break; } if (!ok) break; if (Math.min(X[b + 1] - X[a], Z[f + 1] - Z[e]) >= 3) all.push([a, b, e, f]); }
  const area = (q, G) => { let n = 0; for (let j = q[2]; j <= q[3]; j++) for (let i = q[0]; i <= q[1]; i++) if (!G || G[j * nx + i]) n += (X[i + 1] - X[i]) * (Z[j + 1] - Z[j]); return n; };
  const list = [];
  for (let n = 0; n < 8; n++) { let best = null, score = 12; for (const q of all) { const v = area(q, left) + area(q) * 0.02; if (area(q, left) > 6 && v > score) { score = v; best = q; } } if (!best) break; for (let j = best[2]; j <= best[3]; j++) for (let i = best[0]; i <= best[1]; i++) left[j * nx + i] = 0; list.push([X[best[0]], Z[best[2]], X[best[1] + 1], Z[best[3] + 1]]); }
  return { ang, list };
}
function hip([x0, z0, x1, z1], y, pitch) {
  const W = x1 - x0, L = z1 - z0, k = Math.min(W, L) / 2, t = y + k * pitch, wide = W > L;
  const a = wide ? [x0 + k, t, (z0 + z1) / 2] : [(x0 + x1) / 2, t, z0 + k], b = wide ? [x1 - k, t, (z0 + z1) / 2] : [(x0 + x1) / 2, t, z1 - k], A = [x0, y, z0], B = [x1, y, z0], E = [x1, y, z1], F = [x0, y, z1];
  const f = wide ? [[A, a, B], [B, a, b], [E, b, F], [F, b, a], [A, F, a], [B, b, E]] : [[A, a, B], [E, b, F], [A, F, a], [F, b, a], [B, a, E], [E, a, b]], v = [], uv = [];
  f.forEach(tri => { const flat = Math.abs(tri[0][2] - tri[1][2]) < 0.01 && Math.abs(tri[1][2] - tri[2][2]) < 0.01; const n = new T.Vector3().subVectors(new T.Vector3(...tri[1]), new T.Vector3(...tri[0])).cross(new T.Vector3().subVectors(new T.Vector3(...tri[2]), new T.Vector3(...tri[0]))); const side = Math.abs(n.x) > Math.abs(n.z); tri.forEach(p => { v.push(...p); uv.push(side ? p[2] : p[0], (p[1] - y) * 1.6); }); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

export function create(canvas, on) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const S = new T.Scene(), C = new T.OrthographicCamera(), sun = new T.DirectionalLight(0xffffff, 4), sky = new T.HemisphereLight(0xd5e6ff, 0x6b6a42, 1.9);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.35; S.add(sun, sun.target, sky);
  const s = { yaw: 35, want: 35, tilt: 32, span: 150, x: 0, z: 0, hour: 10, month: 7 }; let root = null, ground = null, walls = [], box = null, info = null, plants = [], grown = {}, faces = {}, queued = 0, size = 0, picked = null, moving = 0;
  const E = new T.PerspectiveCamera(58, 1, 0.3, 900), W = { on: false, x: 0, z: 0, gx: 0, gz: 0, way: 0, nod: -4 }; let land = null; // standing in the yard: where you are, where you're headed, which way you face
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const free = o => o.traverse(m => { if (m.geometry && !m.userData.keep) m.geometry.dispose(); });

  function face(k, state, v, flip, wall) { const id = k + state + v + flip + (wall ? 'w' : ''); if (faces[id]) return faces[id];
    let c = window.YardPlants.draw(k, state, v, wall); if (flip) { const d = document.createElement('canvas'); d.width = d.height = c.width; const x = d.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); c = d; }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; return faces[id] = t; }
  // A carpet of leaves seen from above, for low plants that spread. Its colors come from the plant's own drawing, so flowers show up in season.
  function carpet(k, state, v) { const id = 'mat' + k + state + v; if (faces[id]) return faces[id];
    const from = window.YardPlants.draw(k, state, v), D = from.getContext('2d').getImageData(0, 0, from.width, from.height).data, hues = [], R = rng(hash(id)), c = document.createElement('canvas'), n = c.width = c.height = 48, x = c.getContext('2d'); for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200 && D[i] + D[i + 1] + D[i + 2] > 190) hues.push(`rgb(${D[i]},${D[i + 1]},${D[i + 2]})`);
    const w = [0, 1, 2].map(() => R() * 6.283), rim = a => n / 2 * (0.8 + 0.09 * Math.sin(a * 3 + w[0]) + 0.07 * Math.sin(a * 5 + w[1]) + 0.04 * Math.sin(a * 9 + w[2]));
    if (hues.length && window.YardPlants.get(k).grass) for (let i = 0; i < 1100; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * n / 2 * (0.74 + R() * 0.26), px = Math.round(n / 2 + Math.cos(a) * r), py = Math.round(n / 2 + Math.sin(a) * r), dx = R() < 0.5 ? 1 : -1, len = 3 + R() * 4 | 0; x.fillStyle = hues[R() * hues.length | 0]; for (let j = 0; j < len; j++) x.fillRect(px + (R() < 0.6 ? 0 : dx * j / 2 | 0), py - j, 1, 1); } // short blades lying every which way
    else if (hues.length) { // dark undergrowth first, then leaves in clumps, with small gaps where the ground shows. One even layer of a silvery plant looks like ice.
      const lum = s => s.match(/\d+/g).reduce((t, q) => t + +q, 0), dim = (s, m) => 'rgb(' + s.match(/\d+/g).map(q => Math.round(q * m)).join() + ')', H = hues.slice().sort((a, b) => lum(a) - lum(b)), clump = (px, py) => Math.sin(px * 0.55 + w[0]) * Math.sin(py * 0.6 + w[1]) + 0.5 * Math.sin((px + py) * 0.33 + w[2]);
      for (let i = 0; i < 1700; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * rim(a), px = n / 2 + Math.cos(a) * r, py = n / 2 + Math.sin(a) * r, q = clump(px, py), low = i < 700; if (q < -0.8 || r > rim(a) * 0.72 && q < -0.3) continue;
        x.fillStyle = low ? dim(H[R() * H.length * 0.5 | 0], 0.62) : q < -0.1 ? dim(H[R() * H.length * 0.7 | 0], 0.84) : hues[R() * hues.length | 0]; x.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2 + (R() < 0.3), low ? 2 : 1 + (R() < 0.6)); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; return faces[id] = t; }
  // Soft edges mix in the empty pixels beside them, which are black. Dividing that back out keeps dark seams from showing where patches meet.
  function carpetMat() { const m = new T.MeshBasicMaterial({ alphaTest: 0.35, toneMapped: false, side: T.DoubleSide }); m.onBeforeCompile = z => { z.fragmentShader = z.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb /= max( diffuseColor.a, .2 );'); }; return m; }
  // The carpet's shape: a square of small tiles, leaving out any that would hang past the bed, the boards or the rim.
  function carpetShape(cx, cz, wide, turn, ok) { const n = 24, pos = [], uv = [], ix = [], ca = Math.cos(turn), sa = Math.sin(turn); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const at = (u, w) => { const a = (u / n - 0.5) * wide, b = (w / n - 0.5) * wide; return [cx + a * ca - b * sa, cz + a * sa + b * ca]; }; if (!ok(at(i + 0.5, j + 0.5))) continue; const q = pos.length / 3; [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach(([u, w]) => { const p = at(u, w); pos.push(p[0], 0, p[1]); uv.push(u / n, 1 - w / n); }); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeBoundingSphere(); return g; }
  // Leaves take their color from the kind of tree and the season, so the leaf picture only supplies light and dark.
  function leafMat(map) { const m = mat({ map, alphaTest: 0.3, side: T.DoubleSide }); m.onBeforeCompile = z => { z.fragmentShader = z.fragmentShader.replace('#include <map_fragment>', 'vec4 lf = texture2D( map, vMapUv ); diffuseColor.rgb *= clamp( dot( lf.rgb, vec3( .3, .6, .1 ) ) * 2.4 + .3, .45, 1.35 ); diffuseColor.a *= lf.a;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * .34;'); }; return m; }
  const SHAPE = { narrowtree: ['Pine Medium', 2.6], conifertree: ['Pine Large', 1.8], shadetree: ['Ash Large', 1.9], bloomtree: ['Ash Small', 2.3], vitex: ['Ash Small', 2.2], hollytree: ['Oak Medium', 2.1], mexbuckeye: ['Ash Small', 4], liveoak: ['Oak Large', 1.9], shumard: ['Oak Large', 1.7], buroak: ['Oak Large', 2.2], cedarelm: ['Ash Medium', 1.8], mexplum: ['Ash Small', 2.3], possumhaw: ['Ash Small', 2.3], oak: ['Oak Large', 1.7], cypress: ['Pine Large', 1.7], crape: ['Ash Small', 2], fruit: ['Ash Small', 2.6], peach: ['Ash Small', 2.6], plum: ['Ash Small', 2.4], apple: ['Oak Small', 2.4], fig: ['Oak Small', 3.4], pear: ['Ash Medium', 1.9], jmaple: ['Ash Small', 1.9], pistache: ['Ash Medium', 2], elm: ['Ash Medium', 1.9], pecan: ['Ash Large', 1.9], redbud: ['Oak Small', 2.2], cedar: ['Pine Medium', 2.6], redcedar: ['Pine Medium', 2.6], desertwillow: ['Ash Small', 2], flamesumac: ['Ash Small', 2.6], persimmon: ['Ash Medium', 2], pine: ['Pine Large', 1.8], magnolia: ['Oak Medium', 2.3], loblolly: ['Pine Large', 1.7], leadtree: ['Ash Small', 2.5], bigtoothmaple: ['Ash Medium', 2], escarpmentoak: ['Oak Medium', 2.1], dogwood: ['Oak Small', 2.3], sweetgum: ['Ash Large', 2], arizonacypress: ['Pine Medium', 2.5], mexicanolive: ['Ash Small', 2.5], huisache: ['Ash Small', 2], smoketree: ['Ash Small', 2.7], texaspersimmon: ['Ash Small', 2.6], mountainlaurel: ['Oak Small', 2.4], waferash: ['Ash Small', 2.6], redbuckeye: ['Ash Small', 3], osageorange: ['Oak Medium', 2], mesquite: ['Ash Small', 1.9], postoak: ['Oak Large', 1.9], cherrylaurel: ['Ash Medium', 2], texasredoak: ['Oak Medium', 1.8] }, BARK = { crape: 0xe6cdb0, cypress: 0xb58f76, liveoak: 0xa99c8c };
  function column(o, h, K) { // an evergreen too narrow for branches to show: a tapered core, thick with small tufts lit by height
    const t = new T.Group(), R = rng(hash(o.id + 'c')), base = new T.Color(K ? K.leaf : '#4d6e4a'), wide = u => o.r * (u < 0.12 ? 0.6 + u * 3.3 : Math.pow(1 - Math.pow((u - 0.12) / 0.88, 2.1), 0.75)), pts = []; for (let i = 0; i <= 14; i++) pts.push(new T.Vector2(Math.max(0.02, wide(i / 14) * 0.82), h * (0.05 + 0.95 * i / 14)));
    const core = new T.Mesh(new T.LatheGeometry(pts, 14), mat({ color: base.clone().multiplyScalar(0.55) })), foot = new T.Mesh(new T.CylinderGeometry(Math.max(0.12, o.r * 0.1), Math.max(0.15, o.r * 0.13), h * 0.1, 7), mat({ color: 0x7a6450 })); foot.position.y = h * 0.05;
    const n = Math.min(2600, Math.round(260 + h * o.r * 24)), im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat({ color: 0xffffff }), n), d = new T.Object3D(), c = new T.Color();
    for (let i = 0; i < n; i++) { const u = 1 - Math.sqrt(R()) * 0.97, a = R() * 6.283, w = wide(u) * (0.8 + R() * 0.2), s = Math.max(0.22, o.r * 0.13) * (0.7 + R() * 0.6); d.position.set(Math.cos(a) * w, h * (0.05 + 0.95 * u), Math.sin(a) * w); d.scale.set(s, s * 1.9, s); d.rotation.set(0, a, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.copy(base).multiplyScalar(0.72 + R() * 0.6)); }
    [core, foot, im].forEach(m => { m.castShadow = m.receiveShadow = true; m.userData.keep = true; t.add(m); }); return t;
  }
  function tree(o, h) { // grown once per kind and size, then kept
    const K = window.YardPlants.treeKind(o), key = K ? K.key : '', shape = SHAPE[key] || (o.r < 7 ? ['Ash Small', 2.4] : o.evergreen ? ['Oak Medium', 1.8] : ['Ash Medium', 1.9]), id = [key, shape[0], o.id, o.r, h, o.flower].join(); if (grown[id]) return grown[id];
    if (key === 'narrowtree' || /^Pine/.test(shape[0]) && o.r < h * 0.13) return grown[id] = column(o, h, K);
    const inner = new T.Group(), R = rng(hash(o.id + 'x' + o.name)), n = key === 'crape' ? 5 : key === 'mexbuckeye' ? 4 : 1, bark = key === 'crape' ? 0xc9ab8c : 0x8d7a66, tips = [];
    for (let i = 0; i < n; i++) { // a crape myrtle is several trunks leaning out from one spot
      const g = new Tree(); g.loadPreset(shape[0]); g.options.seed = hash(o.id + 'y' + i * 13) % 60000; g.options.leaves.size *= shape[1]; if (key === 'mexbuckeye') for (const l in g.options.branch.radius) g.options.branch.radius[l] *= +l ? 3 : 1.5; g.generate();
      if (n > 1) { // each trunk is a smooth curved pole with its own crown on top; the crowns merge into one canopy
        const a = i / n * 6.283 + R() * 0.5, lean = 2.5 + R() * 1.4, up = 8.5 + R() * 2, spot = (l, u) => new T.Vector3(Math.cos(a) * lean * l, up * u, Math.sin(a) * lean * l), path = new T.CatmullRomCurve3([new T.Vector3(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35), spot(0.4, 0.35), spot(0.76, 0.7), spot(1, 1)]), end = path.getPointAt(1);
        const q = new T.Box3().setFromObject(g).getSize(new T.Vector3()), tip = g.options.branch.radius[0] * 12 / Math.max(q.x, q.z) * 0.95, base = Math.max(tip * 1.25, 0.27 + R() * 0.08), rings = 16, sides = 8, tube = new T.TubeGeometry(path, rings, base, sides), V = tube.attributes.position, at = new T.Vector3(), v = new T.Vector3();
        for (let k = 0; k <= rings; k++) { path.getPointAt(k / rings, at); const thin = 1 + (tip / base - 1) * k / rings; for (let j = 0; j <= sides; j++) { const n = k * (sides + 1) + j; v.fromBufferAttribute(V, n).sub(at).multiplyScalar(thin).add(at); V.setXYZ(n, v.x, v.y, v.z); } } tube.computeVertexNormals(); // as thick at the top as the branch it runs into
        const pole = new T.Mesh(tube, mat({ color: bark })); pole.castShadow = pole.receiveShadow = true; pole.userData.keep = true; inner.add(pole);
        const dir = path.getTangentAt(1), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir), wide = 12 / Math.max(q.x, q.z), top = new T.Group(); g.scale.set(wide, 11 / q.y, wide); g.rotation.y = R() * 6; top.add(g); top.quaternion.copy(turn); top.position.copy(end).addScaledVector(dir, -0.35); inner.add(top); // the crown leans the same way as its trunk, so there's no kink
      } else inner.add(g);
      g.traverse(m => { if (!m.isMesh) return; const q = m.material, leaf = q.alphaTest > 0; m.userData.keep = true; m.userData.leaf = leaf; m.castShadow = m.receiveShadow = true; m.material = leaf ? leafMat(q.map) : n > 1 ? mat({ color: bark }) : mat({ map: q.map, color: BARK[key] || 0xc9b8a2 }); /* crape myrtle bark is smooth, and has to match the trunks below */ });
    }
    inner.updateMatrixWorld(true); const b = new T.Box3().setFromObject(inner), z = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), S3 = new T.Vector3(2 * o.r / z.x, h / z.y, 2 * o.r / z.z), t = new T.Group(); inner.scale.copy(S3); if (n > 1) inner.position.set(-c.x * S3.x, 0, -c.z * S3.z); t.add(inner); t.updateMatrixWorld(true);
    inner.traverse(m => { if (!m.isMesh || !m.userData.leaf) return; const P = m.geometry.attributes.position, v = new T.Vector3(); for (let i = 0; i < 700; i++) { v.fromBufferAttribute(P, R() * P.count | 0).applyMatrix4(m.matrixWorld); tips.push(v.clone()); } });
    const twigs = []; if (key === 'mexbuckeye') inner.traverse(m => { if (!m.isMesh || m.userData.leaf || m.geometry.type === 'TubeGeometry') return; const P = m.geometry.attributes.position, v = new T.Vector3(); for (let i = 0; i < 300; i++) { v.fromBufferAttribute(P, R() * P.count | 0).applyMatrix4(m.matrixWorld); if (v.y > h * 0.45) twigs.push(v.clone()); } }); // pods hang right on the wood
    const dots = (list, count, size, color, name) => { if (!list.length) return; const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 1, emissive: color, emissiveIntensity: 0.3 }), count), d = new T.Object3D(), col = new T.Color(); for (let i = 0; i < count; i++) { d.position.copy(list[R() * list.length | 0]); d.position.x += (R() - 0.5) * size; d.position.y += (R() - 0.2) * size; d.position.z += (R() - 0.5) * size; d.scale.setScalar(size * (0.6 + R() * 0.7)); d.rotation.set(R(), R() * 3, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(color).multiplyScalar(0.8 + R() * 0.4)); } im.userData.keep = true; im.userData.show = name; im.castShadow = false; t.add(im); };
    if (K && K.bloom) {
      const rank = p => p.y / h + 0.55 * Math.hypot(p.x, p.z) / o.r, out = tips.slice().sort((a, b) => rank(b) - rank(a)).slice(0, Math.round(tips.length * (key === 'crape' ? 0.42 : 0.75))); let list = out;
      if (key === 'crape') { list = []; for (let i = 0; i < 80; i++) { const c = out[R() * out.length | 0]; for (let q = 0; q < 44; q++) { const f = R(), w = (1 - f) * o.r * 0.075; list.push(new T.Vector3(c.x + (R() - 0.5) * 2 * w, c.y + f * o.r * 0.16, c.z + (R() - 0.5) * 2 * w)); } } } // cone-shaped flower heads at the branch ends
      dots(list, key === 'crape' ? 3600 : key === 'magnolia' ? Math.round(3 * o.r) : Math.min(K.early ? 1500 : 900, Math.round((K.early ? 95 : 45) * Math.max(6, o.r))), key === 'magnolia' ? 0.8 : key === 'crape' ? Math.max(0.18, o.r * 0.021) : 0.34, o.flower || K.bloom[2], 'bloom');
    }
    if (K && K.fruit) dots(twigs.length ? twigs : tips.filter(p => p.y < h * 0.85), Math.round((K.heavy ? 60 : 8) * o.r), K.heavy ? 0.24 : 0.32, K.fruit[2], 'fruit');
    return grown[id] = t;
  }

  const MEADOW = ['bluestem', 'indianblanket', 'sideoats', 'susan', 'mexhat', 'bluestem', 'coneflower', 'sideoats', 'coreopsis', 'beebalm']; let turfs = [];
  let age = 1; // how grown the bed plants look, as a share of full size
  function build(a) { // a: { objs, turn, heights, lat, lon, region }
    info = a; if (root) { S.remove(root); free(root); } root = new T.Group(); S.add(root); plants = []; walls = []; const X = textures(), M = window.SunModel;
    const an = a.turn * D, cs = Math.cos(an), sn = Math.sin(an), sp = p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs];
    const put = (g, m, id, y = 0) => { const k = new T.Mesh(g, m); k.position.y = y; k.castShadow = k.receiveShadow = true; k.userData.id = id; root.add(k); return k; };
    const flat = (pts, h, m, id, y) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return put(g, m, id, y); };
    const top = (k, or) => k === 'mulch' ? X.mulch : FLOOR[k] ? once('floor' + k, FLOOR[k]) : or; // what covers a surface or a bed
    // the block of ground: the yard, the building in it, and any tree close enough to matter
    const own = a.objs.filter(o => o.type === 'house'), yard = a.objs.filter(o => /^(bed|lawn|patio|fence|line)$/.test(o.type)); let P = [];
    yard.forEach(o => o.pts.forEach(p => P.push(p)));
    const main = P.length && M.home(a.objs, P); if (main) main.pts.forEach(p => P.push(p));
    if (!P.length && own.length) own[0].pts.forEach(p => P.push(p)); a.objs.forEach(o => { if (!yard.length && o.type === 'scan' && o.placed) P.push([o.x, o.y]); });
    if (!P.length) a.objs.forEach(o => { if (o.type === 'tree') P.push([o.x, o.y]); });
    const span = q => { const v = q.map(sp); return [Math.min(...v.map(p => p[0])), Math.min(...v.map(p => p[1])), Math.max(...v.map(p => p[0])), Math.max(...v.map(p => p[1]))]; };
    let B = span(P); const inB = (p, m) => { const q = sp(p); return q[0] > B[0] - m && q[0] < B[2] + m && q[1] > B[1] - m && q[1] < B[3] + m; };
    const near = own.filter(o => inB(window.YardMath.mid(o.pts), 6) || o.pts.some(p => inB(p, 3))), trees = a.objs.filter(o => o.type === 'tree' && inB([o.x, o.y], 30));
    near.forEach(o => { P = P.concat(o.pts); }); trees.forEach(o => P.push([o.x - 3, o.y - 3], [o.x + 3, o.y + 3])); B = span(P);
    const small = a.objs.every(o => o.type === 'patio' || o.kind === 'pot' || o.type === 'scan'), aloft = small && a.objs.some(o => o.surface === 'deck'); // just some pots: stand them on a balcony, or a patch of ground
    const e = aloft ? 0.25 : small ? 2 : 8, w = B[2] - B[0] + 2 * e, d = B[3] - B[1] + 2 * e, mx = (B[0] + B[2]) / 2, mz = (B[1] + B[3]) / 2; box = { w, d, x: mx, z: mz, top: small ? 4 : 12, low: small ? -2 : -7 };
    turfs = []; ground = null; const slab = (y, h, tx, top) => { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * dim[i / 4 | 0][0], uv.getY(i) * dim[i / 4 | 0][1]); const k = put(g, mat({ map: tx }), undefined, y - h / 2); k.position.x = mx; k.position.z = mz; k.castShadow = !!top; if (top) ground = k; };
    if (aloft) { slab(0, 0.7, X.stone, 1); ground = null; }
    else if (small) { slab(0, 0.5, X.soil, 1); slab(-0.5, 1.3, X.soil); }
    else { slab(0, 0.8, X.soil, 1); slab(-0.8, 3.6, X.soil); slab(-4.4, 2.6, X.clay); }
    if (aloft) a.objs.filter(o => o.surface === 'deck').forEach(o => { // a slim railing, so it reads as a balcony without hiding the pots
      const q = o.pts.map(sp), rail = mat({ color: 0x3a3f42 }), bar = (x, z, y, L, h, ry) => { const m = put(new T.BoxGeometry(L, h, 0.09), rail, undefined, y); m.position.x = x; m.position.z = z; m.rotation.y = ry; };
      q.forEach((p, i) => { const r = q[(i + 1) % q.length], L = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(2, Math.round(L / 0.9)), ry = -Math.atan2(r[1] - p[1], r[0] - p[0]); bar((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 0.9 + 3.3, L + 0.09, 0.14, ry); for (let k = 0; k < n; k++) bar(p[0] + (r[0] - p[0]) * k / n, p[1] + (r[1] - p[1]) * k / n, 0.9 + 1.65, 0.07, 3.3, ry); }); });
    a.objs.forEach(o => { if (o.type === 'patio') { const f = o.surface; flat(o.pts.map(sp), f === 'deck' ? 0.9 : f === 'bare' ? 0.04 : 0.2, mat({ map: top(f, X.stone) }), o.id); } });
    a.objs.forEach(o => { if (o.type !== 'lawn') return; const k = o.turf || 'mix', bp = o.pts.map(sp), m = flat(bp, k === 'meadow' ? 0.14 : 0.2, mat({ map: lawnTex(k, false) }), o.id); turfs.push({ m, k });
      if (k !== 'meadow') return; const xs = o.pts.map(p => p[0]), ys = o.pts.map(p => p[1]), st = Math.max(1.7, Math.sqrt(window.YardMath.area(o.pts) / 420)), R = rng(hash('meadow' + o.id)); let i = 0;
      for (let y = Math.min(...ys) + st / 2; y < Math.max(...ys); y += st) for (let x = Math.min(...xs) + st / 2; x < Math.max(...xs); x += st) { // a scatter of what's usually in a prairie mix, drifting in patches
        const at = [x + (R() - 0.5) * st * 0.8, y + (R() - 0.5) * st * 0.8], n = Math.sin(at[0] / 7 + 1.3) + Math.cos(at[1] / 6) + (R() - 0.5) * 2.2, f = MEADOW[Math.max(0, Math.min(MEADOW.length - 1, Math.floor((n + 3.1) / 6.2 * MEADOW.length)))]; if (!window.YardMath.inside(at, o.pts)) continue;
        const F = window.YardPlants.get(f), p = sp(at), q = { k: f, x: at[0], y: at[1], v: i % 3, flip: i++ % 2 === 1 }, b = new T.Sprite(new T.SpriteMaterial({ alphaTest: 0.35, toneMapped: false })), z = (F.stalk || F.tall) * (0.8 + R() * 0.25) * 64 / 58 * age; b.center.set(0.5, 0.03); b.scale.set(z, z, 1); b.position.set(p[0], 0.16, p[1]); b.userData = { id: o.id, plant: f, q, at, more: true }; root.add(b); plants.push(b); } });
    near.forEach(o => {
      const H = o.tall || a.heights[o.id] || M.guessHeight(o), pts = o.pts.map(sp), r = rects(pts), shed = H < 13, big = r.list[0] ? Math.min(r.list[0][2] - r.list[0][0], r.list[0][3] - r.list[0][1]) / 2 + 1.2 : 0;
      const rise = Math.min(big * 0.55, H * 0.42), wall = H - rise, pitch = big ? rise / big : 0; box.top = Math.max(box.top, H);
      flat(pts, wall, mat({ map: wallTex(o.wall || (shed ? 'siding' : 'brick'), o.wallColor || window.YardPlants.WALLS[o.wall || (shed ? 'siding' : 'brick')]) }), o.id);
      const g = new T.Group(); g.rotation.y = -r.ang; root.add(g);
      r.list.forEach((q, i) => { const k = new T.Mesh(hip([q[0] - 1.2, q[1] - 1.2, q[2] + 1.2, q[3] + 1.2], wall - 0.2 + i * 0.02, pitch), mat({ map: roofTex(o.roofColor || '#6e665e'), side: T.DoubleSide })); k.castShadow = k.receiveShadow = true; k.userData.id = o.id; g.add(k); });
      if (!shed) { // plain windows, so walls have a sense of size. They don't claim to match the real ones.
        const cw = Math.sign(pts.reduce((n, p, i) => { const q = pts[(i + 1) % pts.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0)), glass = mat({ color: 0x4d6a80, roughness: 0.3, emissive: 0x1d2b38 }), trim = mat({ color: 0xf2ecdf });
        pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(L / 11); if (L < 9) return; const c = Math.max(1, n), nx = (q[1] - p[1]) / L * cw, nz = -(q[0] - p[0]) / L * cw;
          for (let f = 0; f * 9 + 8 < wall; f++) for (let k = 0; k < c; k++) { const t = (k + 0.5) / c; [[4.4, 4.8, 0.3, trim], [3.6, 4, 0.5, glass], [0.35, 4, 0.6, trim]].forEach(z => { const m = new T.Mesh(new T.BoxGeometry(z[0], z[1], z[2]), z[3]); m.position.set(p[0] + (q[0] - p[0]) * t + nx * 0.05, f * 9 + 5, p[1] + (q[1] - p[1]) * t + nz * 0.05); m.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]); m.userData.id = o.id; root.add(m); }); } });
      }
    });
    a.objs.forEach(o => {
      if (o.type !== 'fence' && o.type !== 'line') return; const q = o.pts.map(sp); if (o.loop) q.push(q[0]);
      for (let i = 0; i < q.length - 1; i++) { const p = q[i], r = q[i + 1], L = Math.hypot(r[0] - p[0], r[1] - p[1]), ry = -Math.atan2(r[1] - p[1], r[0] - p[0]); if (L < 0.1) continue;
        if (o.type === 'fence') { if (!o.tall) continue; const g = new T.BoxGeometry(L, o.tall, 0.25), uv = g.attributes.uv; for (let k = 16; k < 24; k++) uv.setXY(k, uv.getX(k) * L, uv.getY(k) * o.tall); const m = put(g, mat({ map: X.wood }), o.id, o.tall / 2); m.position.x = (p[0] + r[0]) / 2; m.position.z = (p[1] + r[1]) / 2; m.rotation.y = ry; m.castShadow = false;
          const cast = m.clone(); cast.material = ghost; cast.castShadow = true; cast.receiveShadow = false; cast.userData = {}; root.add(cast);
          const n = [(r[1] - p[1]) / L, -(r[0] - p[0]) / L], k = (m.position.x - mx) * n[0] + (m.position.z - mz) * n[1] < 0 ? -1 : 1; walls.push({ m, n: [n[0] * k, n[1] * k], tall: o.tall });
          (o.own || []).forEach((v, j) => { // vines hug the fence, leaves on both faces and no edges, and drop with it when it's in the way
            const f = window.YardPlants.get(v.k), c = window.YardPlants.cling(o, [v.x, v.y]); if (!f || !f.vine || !c || c.i !== i) return;
            const wide = Math.min(L, f.gap * 1.1 * (0.35 + 0.65 * age)), high = Math.min(f.climbs || 20, o.tall + 0.5) * (0.3 + 0.7 * age), t = Math.min(L - wide / 2, Math.max(wide / 2, c.along)) / L, b = new T.Mesh(new T.BoxGeometry(wide, high, 0.5), new T.MeshBasicMaterial({ alphaTest: 0.35, toneMapped: false }));
            const uv = b.geometry.attributes.uv, full = uv.array.slice(); b.geometry.setIndex([...b.geometry.index.array].slice(24)); b.geometry.clearGroups(); b.position.set(p[0] + (r[0] - p[0]) * t, high / 2, p[1] + (r[1] - p[1]) * t); b.rotation.y = ry; b.userData = { id: o.id, plant: v.k, wall: true, at: [v.x, v.y], q: { k: v.k, x: v.x, y: v.y, v: j % 3, flip: j % 2 === 1 } }; root.add(b); plants.push(b); walls.push({ m: b, n: [n[0] * k, n[1] * k], tall: high, skin: h => { for (let q = 16; q < 24; q++) uv.setY(q, 1 - (1 - full[q * 2 + 1]) * h); uv.needsUpdate = true; } }); }); }
        else for (let k = 0; k < L; k += 5) { const l = Math.min(3, L - k), m = put(new T.BoxGeometry(l, 0.08, 0.35), mat({ color: 0xf4f1e4 }), o.id, 0.06); m.position.x = p[0] + (r[0] - p[0]) * (k + l / 2) / L; m.position.z = p[1] + (r[1] - p[1]) * (k + l / 2) / L; m.rotation.y = ry; m.castShadow = false; } }
    });
    const spot = new T.CircleGeometry(1, 10); spot.rotateX(-Math.PI / 2); const dark = new T.MeshBasicMaterial({ color: 0x1c140c, transparent: true, opacity: 0.38, depthWrite: false });
    a.objs.forEach(o => { if (o.type !== 'bed') return; const kind = o.kind, bp = o.pts.map(sp), mid = window.YardMath.mid(bp), under = kind === 'pot' ? a.objs.find(f => f.type === 'patio' && window.YardMath.inside(window.YardMath.mid(o.pts), f.pts)) : null, base = !under ? 0 : under.surface === 'deck' ? 0.9 : 0.2, tall = kind ? Math.max(0.3, (o.high || 12) / 12) : 0.35, up = base + tall;
      if (kind === 'pot') { const r = Math.sqrt(window.YardMath.area(o.pts) / Math.PI), p = put(new T.CylinderGeometry(r, r * 0.74, tall, 20), mat({ color: o.wallColor || '#b5673f' }), o.id, base + tall / 2), rim = put(new T.CylinderGeometry(r * 1.08, r * 1.08, tall * 0.14, 20), mat({ color: o.wallColor || '#b5673f' }), o.id, base + tall * 0.94), dirt = put(new T.CylinderGeometry(r * 0.92, r * 0.92, 0.05, 20), mat({ map: top(o.cover, X.mulch) }), o.id, base + tall * 1.01 + 0.02); [p, rim, dirt].forEach(m => { m.position.x = mid[0]; m.position.z = mid[1]; }); }
      else if (kind === 'raised') { flat(bp, up, mat({ map: once('boards', () => paint(32, 32, 3, (x, R, w, h) => { for (let r = 0; r < 4; r++) { x.fillStyle = ['#a07a52', '#94704a', '#ab855c', '#8d6a46'][r]; x.fillRect(0, r * 8, w, 8); x.fillStyle = '#5b432d'; x.fillRect(0, r * 8 + 7, w, 1); } })) }), o.id); const reach = Math.max(...bp.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))), k = Math.max(0.6, 1 - 0.35 / Math.max(1, reach * 0.7)); flat(bp.map(p => [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k]), 0.06, mat({ map: top(o.cover, X.mulch) }), o.id, up); }
      else flat(bp, 0.35 - Math.min(0.2, window.YardMath.area(o.pts) / 1e4), mat({ map: top(o.cover, X.mulch) }), o.id); // a big area sits a touch lower, so a bed drawn inside it shows
      const far = Math.max(...bp.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))), hold = kind === 'pot' ? Math.sqrt(window.YardMath.area(o.pts) / Math.PI) * 0.93 : kind === 'raised' ? Math.max(0.6, 1 - 0.3 / Math.max(1, far * 0.7)) : 1 + 0.3 / far, soil = bp.map(p => [mid[0] + (p[0] - mid[0]) * hold, mid[1] + (p[1] - mid[1]) * hold]), ok = kind === 'pot' ? p => Math.hypot(p[0] - mid[0], p[1] - mid[1]) < hold : p => window.YardMath.inside(p, soil);
      window.YardPlants.layout(o).forEach(q => { const p = sp([q.x, q.y]), f = window.YardPlants.get(q.k), m = new T.Sprite(new T.SpriteMaterial({ alphaTest: 0.35, toneMapped: false })), z = (f.stalk || f.tall) * q.size * 64 / 58 * age; m.center.set(0.5, 0.03); m.scale.set(z, z, 1); m.position.set(p[0], up + 0.02, p[1]); m.userData = { id: o.id, plant: q.k, q, at: [q.x, q.y] }; root.add(m); plants.push(m); const c = new T.Mesh(spot, dark); c.userData.keep = true; c.scale.set(f.gap * 0.42 * age, 1, f.gap * 0.3 * age); c.position.set(p[0], up + 0.08, p[1]); m.userData.shade = kind !== 'pot' ? c : null; c.visible = false; root.add(c);
        if (!window.YardPlants.mat(q.k)) return; const R = rng(hash(q.k + q.x + 'm' + q.y)), off = Math.hypot(p[0] - mid[0], p[1] - mid[1]), wide = Math.max(f.gap * (age < 1 ? 1.4 : 1.8), kind === 'pot' && f.gap > hold ? 2.4 * (off + hold) : 0) * age, u = new T.Mesh(carpetShape(p[0], p[1], wide, R() * 6.283, ok), carpetMat()); m.userData.shade = null; u.position.y = up + 0.09 + R() * 0.03; if (f.grass) m.userData.hide = true; u.userData = { id: o.id, plant: q.k, q, at: [q.x, q.y], more: true, carpet: true }; root.add(u); plants.push(u);
        if (!f.grass) for (let i = 0; i < 4; i++) { const b = new T.Sprite(new T.SpriteMaterial({ alphaTest: 0.35, toneMapped: false })), a = i * 1.571 + R(), d = f.gap * (0.24 + R() * 0.2) * age; b.center.set(0.5, 0.03); b.scale.set(z * 0.9, z * 0.9, 1); b.position.set(p[0] + Math.cos(a) * d, up + 0.02, p[1] + Math.sin(a) * d); if (!ok([b.position.x, b.position.z])) continue; b.userData = { id: o.id, plant: q.k, q: Object.assign({}, q, { v: (q.v + i + 1) % 3, flip: i % 2 === 1 }), at: [q.x, q.y], more: true }; root.add(b); plants.push(b); } }); });
    trees.forEach(o => { const h = o.tall || a.heights[o.id] || M.guessHeight(o), p = sp([o.x, o.y]), t = tree(o, h); t.position.set(p[0], 0, p[1]); t.traverse(m => { m.userData.id = o.id; }); t.userData.green = !!o.evergreen; t.userData.kind = window.YardPlants.treeKind(o); t.userData.isTree = true; t.userData.tid = o.id; t.userData.high = h; root.add(t); box.top = Math.max(box.top, h); });
    a.solids = M.solids(a.objs, a.heights); light(); setTimeout(ask, 300); setTimeout(ask, 1500); // leaf and bark pictures can arrive a moment later
  }

  // water on the ground while the rain card is open. a: { cv: the painted picture, x, y, side (feet), raining }
  let pool = null, drops = null, wetSky = false;
  function water(a) {
    if (pool) { S.remove(pool); pool.geometry.dispose(); pool.material.map.dispose(); pool.material.dispose(); pool = null; }
    const sky0 = wetSky; wetSky = !!(a && a.raining);
    if (a && info && box) {
      const t = new T.CanvasTexture(a.cv); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; const an = info.turn * D, cx = a.x + a.side / 2, cy = a.y + a.side / 2, e = 0.02; R.localClippingEnabled = true;
      pool = new T.Mesh(new T.PlaneGeometry(a.side, a.side).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, clippingPlanes: [new T.Plane(new T.Vector3(1, 0, 0), box.w / 2 - box.x - e), new T.Plane(new T.Vector3(-1, 0, 0), box.w / 2 + box.x - e), new T.Plane(new T.Vector3(0, 0, 1), box.d / 2 - box.z - e), new T.Plane(new T.Vector3(0, 0, -1), box.d / 2 + box.z - e)] }));
      pool.position.set(cx * Math.cos(an) - cy * Math.sin(an), 0.42, cx * Math.sin(an) + cy * Math.cos(an)); pool.rotation.y = -an; pool.renderOrder = 1; S.add(pool);
    }
    if (wetSky && !drops && !calm.matches) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(420 * 6), 3)); drops = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x9cc3e6, transparent: true, opacity: 0.75, toneMapped: false })); drops.frustumCulled = false; const r = rng(77); drops.userData.at = Array.from({ length: 420 }, () => [r(), r(), r()]); S.add(drops); }
    if (drops) drops.visible = wetSky; if (sky0 !== wetSky) light(); ask();
  }
  function fall() { // each streak drops straight down through the block's air, over and over
    const P = drops.geometry.attributes.position, h = Math.max(18, box.top + 8), t = performance.now() / 1000; drops.userData.at.forEach((q, i) => { const x = box.x + (q[0] - 0.5) * box.w, z = box.z + (q[1] - 0.5) * box.d, y = h * (1 - (q[2] + t * 1.5) % 1); P.setXYZ(i * 2, x, y, z); P.setXYZ(i * 2 + 1, x, y + 1.5, z); }); P.needsUpdate = true;
  }

  function light() { // put the sun where it is at this place, month and hour, and color each plant by whether it stands in shade
    if (!root) return; const K = window.SkyMath, M = window.SunModel, a = info, north = a.lat >= 0 ? s.month : (s.month + 5) % 12 + 1;
    a.when = K.dateFromSolarTime(new Date().getFullYear(), s.month, 15, s.hour, a.lon); const p = K.solarPosition(a.when, a.lat, a.lon), up = p.altitude > 0; a.alt = p.altitude; const alt = Math.max(p.altitude, 3), dir = M.toward(alt, p.azimuth), an = a.turn * D, x = dir[0] * Math.cos(an) - dir[1] * Math.sin(an), z = dir[0] * Math.sin(an) + dir[1] * Math.cos(an), far = Math.max(box.w, box.d) + 80;
    const warm = Math.min(1, Math.max(0, p.altitude) / 35); sun.color.set(0xffa860).lerp(new T.Color(0xfff6e6), warm); sun.intensity = up ? 2.2 + 2.2 * warm : 0; sky.intensity = up ? 1.5 + 0.5 * warm : 0.9; if (wetSky) { sun.intensity *= 0.25; sky.intensity *= 1.1; }
    sun.position.set(box.x + x * far, dir[2] * far, box.z + z * far); sun.target.position.set(box.x, 0, box.z); const r = Math.hypot(box.w, box.d) / 2 + 14, c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = far * 2 + 100; c.updateProjectionMatrix();
    const leaves = M.leafOn(s.month, a.lat < 0); root.children.forEach(t => { if (!t.userData.isTree) return; const k = t.userData.kind, on = L => !!L && (L[0] <= L[1] ? north >= L[0] && north <= L[1] : north >= L[0] || north <= L[1]), full = leaves || t.userData.green, tone = !t.userData.green && (north === 10 || north === 11) ? (k ? k.fall : '#c08a3a') : k ? k.leaf : t.userData.green ? '#56743a' : '#668c40';
      t.traverse(m => { if (!m.isMesh) return; if (m.userData.leaf) { m.visible = full && !(k && k.early && north === 3); m.material.color.set(tone || '#668c40'); } else if (m.userData.show) m.visible = on(k[m.userData.show]) && (m.userData.show === 'fruit' || full || k.bloom[0] === 3); }); });
    if (W.on) air();
    turfs.forEach(t => { t.m.material.map = lawnTex(t.k, north === 12 || north <= 2); t.m.material.needsUpdate = true; });
    if (ground) { const L = a.lawn || 'any'; ground.material.map = L === 'none' ? once('floorbare', FLOOR.bare) : lawnTex(GRASS[L] ? L : 'any', north === 12 || north <= 2); ground.material.needsUpdate = true; }
    plants.forEach(m => { const q = m.userData.q, lit = up ? M.pass(a.solids, q.x, q.y, 1.5, M.toward(p.altitude, p.azimuth), leaves) : 0; const st = window.YardPlants.season(q.k, north); m.visible = st !== 'gone' && !m.userData.hide; if (m.userData.shade) m.userData.shade.visible = m.visible; if (!m.visible) return; m.material.map = m.userData.carpet ? carpet(q.k, st, q.v) : face(q.k, st, q.v, q.flip, m.userData.wall); const k = up ? 0.6 + 0.4 * lit : 0.42; m.material.color.setRGB(k * (0.94 + 0.06 * warm), k * (0.86 + 0.14 * warm), k * (up ? 0.72 + 0.28 * Math.max(warm, 1 - lit) : 1.1)); m.material.needsUpdate = true; });
    ask();
  }

  function aim() { const w = canvas.clientWidth, h = canvas.clientHeight, a = w / h, t = s.yaw * D, e = s.tilt * D; C.left = -s.span * a / 2; C.right = s.span * a / 2; C.top = s.span / 2; C.bottom = -s.span / 2; C.near = 1; C.far = 2400; C.position.set(s.x + 900 * Math.cos(e) * Math.sin(t), 900 * Math.sin(e), s.z + 900 * Math.cos(e) * Math.cos(t)); C.lookAt(s.x, 0, s.z); C.updateProjectionMatrix(); C.updateMatrixWorld(); }
  function eye() { const t = W.way * D, n = W.nod * D; E.aspect = canvas.clientWidth / canvas.clientHeight; E.fov = E.aspect < 1 ? 72 : 58; E.position.set(W.x, 5.3, W.z); E.lookAt(W.x + Math.sin(t) * Math.cos(n), 5.3 + Math.sin(n), W.z - Math.cos(t) * Math.cos(n)); E.updateProjectionMatrix(); E.updateMatrixWorld(); }
  const cam = () => W.on ? (eye(), E) : (aim(), C);
  const unturn = (x, z) => { const an = info.turn * D; return [x * Math.cos(an) + z * Math.sin(an), -x * Math.sin(an) + z * Math.cos(an)]; }, turned = (x, y) => { const an = info.turn * D; return [x * Math.cos(an) - y * Math.sin(an), x * Math.sin(an) + y * Math.cos(an)]; };
  function open(x, z) { const p = unturn(x, z), e = 1.5; return Math.abs(x - box.x) < box.w / 2 + 12 && Math.abs(z - box.z) < box.d / 2 + 12 && !info.objs.some(o => o.type === 'house' && (window.YardMath.inside(p, o.pts) || window.YardMath.toPoly(p, o.pts) < e)); } // stay on the lot and out of the house
  function stand(x, y, tx, ty) { // stand at x, y on the map and face tx, ty. Pass nothing to go back up.
    W.on = x != null; if (W.on) { const a = turned(x, y), b = turned(tx, ty); W.x = W.gx = a[0]; W.z = W.gz = a[1]; W.way = Math.atan2(b[0] - a[0], -(b[1] - a[1])) / D; W.nod = -4; }
    if (W.on && !land) { land = new T.Mesh(new T.CircleGeometry(700, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: 1 })); land.position.y = -0.12; S.add(land); }
    if (land) land.visible = W.on; air(); ask();
  }
  function air() { if (!W.on) { S.background = null; S.fog = null; return; } const up = info.alt > 0, c = new T.Color(!up ? 0x26324a : wetSky ? 0xaab6bf : info.alt < 10 ? 0xe9c9a8 : 0xcfe4f0); S.background = c; S.fog = new T.Fog(c, 70, 330); const n = info.lat >= 0 ? s.month : (s.month + 5) % 12 + 1; land.material.color.set(n === 12 || n <= 2 ? 0xa09468 : 0x6c8449); land.position.x = box.x; land.position.z = box.z; }
  function walk(f, r = 0) { const t = W.way * D, x = W.gx + Math.sin(t) * f + Math.cos(t) * r, z = W.gz - Math.cos(t) * f + Math.sin(t) * r, ok = open(x, z); if (ok) { W.gx = x; W.gz = z; } else if (open(x, W.gz)) W.gx = x; else if (open(W.gx, z)) W.gz = z; else return false; if (calm.matches) { W.x = W.gx; W.z = W.gz; } ask(); return true; }
  function look(dx, dy) { W.way -= dx * 0.22; W.nod = Math.min(50, Math.max(-55, W.nod + dy * 0.16)); ask(); }
  function goTo(cx, cy) { // walk toward a tapped spot on the ground, stopping short of the house
    const b = canvas.getBoundingClientRect(), r = new T.Raycaster(), at = new T.Vector3(); r.setFromCamera(new T.Vector2((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), cam()); if (!r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), at)) return; const far = Math.min(60, Math.hypot(at.x - W.x, at.z - W.z)), dx = (at.x - W.x) / (far || 1), dz = (at.z - W.z) / (far || 1); for (let d = 0.5; d <= far; d += 0.5) { const x = W.x + dx * d, z = W.z + dz * d; if (!open(x, z)) break; W.gx = x; W.gz = z; } if (calm.matches) { W.x = W.gx; W.z = W.gz; } ask();
  }
  function draw() { queued = 0; if (!root || !canvas.clientWidth) return;
    if (Math.abs(s.yaw - s.want) > 0.2 && !calm.matches) { s.yaw += (s.want - s.yaw) * 0.22; moving = 1; ask(); } else { s.yaw = s.want = ((s.want % 360) + 360) % 360; moving = 0; }
    const k = (window.devicePixelRatio || 1) / PX, w = Math.max(1, Math.round(canvas.clientWidth * k)), h = Math.max(1, Math.round(canvas.clientHeight * k)); if (size !== w * 1e5 + h) { size = w * 1e5 + h; R.setSize(w, h, false); }
    if (W.on) { const gx = W.gx - W.x, gz = W.gz - W.z; if (Math.hypot(gx, gz) > 0.03) { const k = Math.min(1, Math.max(0.12, 0.3 / Math.hypot(gx, gz))); W.x += gx * k; W.z += gz * k; moving = 1; ask(); } }
    const vx = Math.sin(s.yaw * D), vz = Math.cos(s.yaw * D); walls.forEach(q => { const low = !W.on && q.n[0] * vx + q.n[1] * vz > 0.12, h = low ? Math.min(1, 1 / q.tall) : 1; q.m.scale.y = h; q.m.position.y = q.tall * h / 2; if (q.skin && q.h !== h) q.skin(q.h = h); }); // the fence on the near side drops so it doesn't hide the beds; a vine then shows only its top part, so it isn't squashed
    if (drops && drops.visible) { fall(); ask(); }
    thin(); R.render(S, cam()); if (on.drawn) on.drawn(s.yaw); }
  function ask() { if (!queued) queued = requestAnimationFrame(draw); }
  // Looking at one bed: go to it, turn to a side the house leaves open, and thin out any tree standing in the way.
  let pick = null, thinKey = '';
  const bedPts = () => { const o = pick != null && info && info.objs.find(q => q.id === pick); return o && o.pts ? o.pts.concat(o.pts.map((p, i) => { const q = o.pts[(i + 1) % o.pts.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }), [window.YardMath.mid(o.pts)]).map(p => turned(p[0], p[1])) : null; };
  const behind = (p, yaw, hits) => { const vx = Math.sin(yaw * D), vz = Math.cos(yaw * D), up = Math.tan(s.tilt * D); for (let l = 0; l < 110; l += 1.5) if (hits(p[0] + vx * l, l * up, p[1] + vz * l)) return true; return false; };
  function near(id) {
    pick = id; const P = bedPts(); if (!P) { pick = null; return false; } const m = P[P.length - 1], wide = Math.max(...P.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))) * 2, own = info.objs.filter(o => o.type === 'house').map(o => ({ top: (o.tall || 18) + 3, pts: o.pts })), a = canvas.clientWidth / canvas.clientHeight;
    let best = 0, least = Infinity; for (let i = 0; i < 8; i++) { const k = i % 2 ? -(i + 1) / 2 : i / 2, n = P.filter(p => behind(p, s.want + k * 45, (x, y, z) => own.some(h => y < h.top && window.YardMath.inside(unturn(x, z), h.pts)))).length; if (n < least) { least = n; best = k; } }
    s.yaw = s.want = s.want + best * 45; s.x = m[0]; s.z = m[1]; s.span = Math.max(26, wide * 1.7) / Math.min(1, a); ask(); return true;
  }
  function clear(id) { if (pick !== id) { pick = id; thinKey = ''; ask(); } }
  function thin() { // leaves turn to a light screen of dots, so the bed shows through
    const key = [pick, W.on, s.yaw.toFixed(0), s.tilt, root.id].join(); if (key === thinKey) return; thinKey = key; const P = W.on ? null : bedPts();
    root.children.forEach(t => { if (!t.userData.isTree) return; const o = info.objs.find(q => q.id === t.userData.tid), h = t.userData.high, on = !!(P && o) && P.some(p => behind(p, s.yaw, (x, y, z) => y > h * 0.12 && y < h && Math.hypot(x - t.position.x, z - t.position.z) < o.r * 1.05)); if (!!t.userData.thin === on) return; t.userData.thin = on;
      t.traverse(m => { if (!m.isMesh) return; const q = m.material; if (m.userData.at0 == null) m.userData.at0 = q.alphaTest; q.alphaHash = on; q.opacity = on ? (m.userData.leaf || m.isInstancedMesh ? 0.16 : 0.5) : 1; q.alphaTest = on ? 0.02 : m.userData.at0; q.needsUpdate = true; }); });
  }
  function fit() { s.span = 100; s.x = box.x; s.z = box.z; const y0 = s.yaw; s.yaw = s.want; aim(); let hx = 0, lo = 0, hi = 0; for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [box.low, box.top * 0.8]) { const v = new T.Vector3(box.x + x * box.w / 2, y, box.z + z * box.d / 2).applyMatrix4(C.matrixWorldInverse); hx = Math.max(hx, Math.abs(v.x)); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    const a = canvas.clientWidth / canvas.clientHeight; s.span = Math.max(2 * hx / a, 2 * Math.max(hi, -lo)) * 1.08; s.yaw = y0; ask(); }
  function pan(dx, dy) { const f = s.span / canvas.clientHeight, t = s.yaw * D, r = dx * f, u = dy * f / Math.sin(s.tilt * D); s.x -= r * Math.cos(t) + u * Math.sin(t); s.z -= -r * Math.sin(t) + u * Math.cos(t); s.x = Math.min(box.x + box.w / 2, Math.max(box.x - box.w / 2, s.x)); s.z = Math.min(box.z + box.d / 2, Math.max(box.z - box.d / 2, s.z)); ask(); }
  function zoom(f, cx, cy) { const was = s.span; s.span = Math.min(600, Math.max(box && box.top < 6 ? 5 : 12, s.span / f)); if (cx != null) { const b = canvas.getBoundingClientRect(), k = 1 - was / s.span; pan((cx - b.left - b.width / 2) * -k * -1, (cy - b.top - b.height / 2) * -k * -1); } ask(); }
  function hit(cx, cy) { const b = canvas.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), cam()); for (const h of r.intersectObject(root, true)) { if (h.object.userData.id == null || !h.object.visible) continue; if (h.object.userData.plant && h.uv) { const i = h.object.material.map.image, d = i.getContext('2d').getImageData(Math.floor(h.uv.x * i.width), Math.floor((1 - h.uv.y) * i.height), 1, 1).data; if (d[3] < 40) continue; } return { id: h.object.userData.id, plant: h.object.userData.plant || null }; } return null; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (on.lost) on.lost(); });
  return { stand, walk, look, goTo, free: (x, y) => { const p = turned(x, y); return open(p[0], p[1]); }, me: () => ({ on: W.on, at: unturn(W.gx, W.gz), way: W.way }), build, light, water, fit, near, clear, pan, zoom, hit, ask, state: s, turn: n => { s.want += n; ask(); }, tilt: n => { s.tilt = n; ask(); }, spin: (dx, dy) => { s.yaw = s.want = s.yaw - dx * 0.4; s.tilt = Math.min(65, Math.max(15, s.tilt + dy * 0.2)); ask(); return s.tilt; }, time: (m, h) => { s.month = m; s.hour = h; light(); }, age: n => { age = n; if (info) build(info); }, alt: () => info ? info.alt : 90, clock: () => info && info.when, count: () => plants.filter(m => !m.userData.more).length, still: () => !queued && !moving, screen: (x, y) => { const an = info.turn * D, L = cam(); const v = new T.Vector3(x * Math.cos(an) - y * Math.sin(an), 1, x * Math.sin(an) + y * Math.cos(an)).project(L), b = canvas.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; } };
}
