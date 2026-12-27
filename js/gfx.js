// Drawing: turns the text models into meshes, paints the floors, builds holes and cats, makes thumbnails.
import * as THREE from '../vendor/three.module.min.js';
import { OBJ } from './objects.js';
import { model } from './decor.js';
export { THREE };

export const TIER_R = [0, .36, .6, .95, 1.5, 2.3, 3.5, 5.2];
const D = Math.PI / 180;
const base = {};
function prim(k, lo) {
  const key = k + (lo ? 1 : 0);
  if (base[key]) return base[key];
  const n = lo ? 10 : 18; let g;
  switch (k) {
    case 'b': g = new THREE.BoxGeometry(1, 1, 1); break;
    case 'c': g = new THREE.CylinderGeometry(.5, .5, 1, n); break;
    case 'k': g = new THREE.ConeGeometry(.5, 1, n); break;
    case 's': g = new THREE.SphereGeometry(.5, lo ? 10 : 18, lo ? 7 : 12); break;
    case 'h': g = new THREE.SphereGeometry(.5, n, 6, 0, 7, 0, Math.PI / 2); break;
    case 't': g = new THREE.TorusGeometry(.39, .11, 6, n + 4).rotateX(Math.PI / 2); g.scale(1, 1 / .22, 1); break;
    case 'u': g = new THREE.TorusGeometry(.44, .06, 6, n + 4); g.scale(1, 1, 1 / .24); break;
    case 'T': g = new THREE.CylinderGeometry(.36, .5, 1, n); break;
    case 'V': g = new THREE.CylinderGeometry(.5, .36, 1, n); break;
    case 'y': g = new THREE.ConeGeometry(.7071, 1, 4).rotateY(Math.PI / 4); break;
    case 'r': g = new THREE.CylinderGeometry(.5774, .5774, 1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
      g.computeBoundingBox(); { const b = g.boundingBox; g.translate(0, -(b.max.y + b.min.y) / 2, 0); g.scale(1, 1 / (b.max.y - b.min.y), 1 / (b.max.z - b.min.z)); } break;
    case 'w': g = new THREE.CylinderGeometry(.5, .5, 1, n).rotateX(Math.PI / 2); break;
    case 'x': g = new THREE.CylinderGeometry(.5, .5, 1, n).rotateZ(Math.PI / 2); break;
  }
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals && (k === 'b' || k === 'y' || k === 'r') && g.computeVertexNormals();
  return base[key] = g;
}
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
// Build one merged, vertex-coloured geometry from a model string.
export function buildGeo(str, lo = false, recolour) {
  const parts = str.split(';').map(s => s.trim().split(/\s+/)), geos = [];
  let total = 0;
  for (const t of parts) { const g = prim(t[0], lo); geos.push(g); total += g.attributes.position.count; }
  const P = new Float32Array(total * 3), N = new Float32Array(total * 3), C = new Float32Array(total * 3);
  let o = 0; const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  parts.forEach((t, i) => {
    const g = geos[i], n = t.slice(2).map(Number), p = g.attributes.position, nn = g.attributes.normal;
    _q.setFromEuler(_e.set((n[6] || 0) * D, (n[7] || 0) * D, (n[8] || 0) * D));
    _m.compose(new THREE.Vector3(n[0], n[1], n[2]), _q, new THREE.Vector3(n[3], n[4], n[5]));
    nm.getNormalMatrix(_m);
    _c.set('#' + t[1]); if (recolour) recolour(_c);
    for (let j = 0; j < p.count; j++, o += 3) {
      v.fromBufferAttribute(p, j).applyMatrix4(_m); P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z;
      v.fromBufferAttribute(nn, j).applyMatrix3(nm).normalize(); N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z;
      C[o] = _c.r; C[o + 1] = _c.g; C[o + 2] = _c.b;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  // sit it on the floor and darken towards the bottom so it looks grounded
  g.computeBoundingBox(); let b = g.boundingBox; const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  g.userData.off = [-cx, -b.min.y, -cz]; g.translate(-cx, -b.min.y, -cz); g.computeBoundingBox(); b = g.boundingBox;
  for (let j = 0; j < total; j++) { const k = .72 + .28 * Math.min(1, P[j * 3 + 1] / (b.max.y * .6 + .001)); C[j * 3] *= k; C[j * 3 + 1] *= k; C[j * 3 + 2] *= k; }
  return g;
}
const geoCache = {};
// Geometry scaled so the thing is as big as its tier says it is.
// She looks down from above, so anything whose face is on its front is laid on its back, or all she'd ever see is its lid.
const LIE = new Set(['microwave', 'washer', 'fridge', 'wardrobe', 'portaloo', 'phone', 'postbox', 'fruit', 'wetfloor', 'ladder', 'eye', 'time', 'wine', 'rocket', 'busstop']), TURN = { tent: -90 };
export function objGeo(id) {
  if (geoCache[id]) return geoCache[id];
  const o = OBJ[id], g = buildGeo(o[4], o[1] <= 2); if (TURN[id]) g.rotateY(TURN[id] * D); if (LIE.has(id)) g.rotateX(-90 * D);
  // measured from its true middle, or a hot tub with a step on one side counts as wider than it looks
  g.computeBoundingBox(); const q = g.boundingBox; g.translate(-(q.max.x + q.min.x) / 2, LIE.has(id) ? -q.min.y : 0, -(q.max.z + q.min.z) / 2); g.computeBoundingBox();
  const b = g.boundingBox, w = b.max.x - b.min.x, l = b.max.z - b.min.z, op = o[5] || {};
  const rx = Math.max(b.max.x, b.max.z), h = b.max.y, s = TIER_R[o[1]] * (op.v || 1) / Math.max(rx, h / 2.1);
  g.scale(s, s, s); g.computeBoundingBox();
  g.userData = { R: rx * s, H: h * s, tier: o[1], fit: TIER_R[o[1]] * .92, long: o[1] <= 3 && Math.max(w, l) > 1.7 * Math.min(w, l) && h < 1.2 * Math.min(w, l) };   // long: a sausage reads the same from any side, so it can point anywhere
  return geoCache[id] = g;
}

/* ---------- holes cut in the floor ---------- */
export const holeU = { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) };
export function clipHoles(mat) {
  mat.onBeforeCompile = s => {
    s.uniforms.uH = holeU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      hp=instanceMatrix*hp;
      #endif
      vHP=(modelMatrix*hp).xz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHP;uniform vec3 uH[8];')
      .replace('void main() {', 'void main() {\nfor(int i=0;i<8;i++){vec2 d=vHP-uH[i].xy;if(dot(d,d)<uH[i].z*uH[i].z)discard;}');
  };
  return mat;
}


const hexMix = (a, b, t) => '#' + _c.set(a).lerp(new THREE.Color(b), t).getHexString();
export function makeHole(rim) {
  const [, , , , A, B, inside, style] = rim, grp = new THREE.Group();
  // rim
  let g = new THREE.TorusGeometry(1.05, .085, 8, 96).rotateX(Math.PI / 2).toNonIndexed();
  const p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(A), b = new THREE.Color(B), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 6) {
    let x = 0, z = 0, y = 0; for (let j = 0; j < 6; j++) { x += p.getX(i + j); z += p.getZ(i + j); y += p.getY(i + j); }
    const ang = (Math.atan2(z, x) / Math.PI / 2 + 1) % 1, rad = Math.hypot(x, z) / 6, k = i / 6;
    let t = 0;
    if (style === 'stripe') t = Math.floor(ang * 24) % 2; else if (style === 'quarter') t = Math.floor(ang * 8) % 2;
    else if (style === 'spots') t = (k * 7919 % 11) < 4 ? 1 : 0; else if (style === 'sprinkle') t = (k * 104729 % 13) < 2 ? 1 : 0;
    else if (style === 'sparkle') t = ((k * 7907 % 17) / 17); else if (style === 'strata') t = rad > 1.05 ? .8 : .1;
    else if (style === 'glow') t = .5 + .5 * Math.sin(ang * Math.PI * 12); else t = rad < 1.05 ? .7 : 0;
    if (style === 'rainbow') c.setHSL(Math.floor(ang * 14) / 14, .85, .6); else c.copy(a).lerp(b, t);
    for (let j = 0; j < 6; j++) { col[(i + j) * 3] = c.r; col[(i + j) * 3 + 1] = c.g; col[(i + j) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ring = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x444444 }));
  ring.position.y = .02; ring.renderOrder = 2; grp.add(ring);
  // when something solid is standing in front, a thin line still shows where the hole is
  const ghost = new THREE.Mesh(new THREE.TorusGeometry(1.05, .022, 4, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthFunc: THREE.GreaterDepth, depthWrite: false, transparent: true, opacity: .85 })); ghost.position.y = .1; ghost.renderOrder = 5; ring.add(ghost);
  // the drop
  const w = new THREE.CylinderGeometry(1, .93, 1, 48, 10, true).toNonIndexed(); w.translate(0, -.5, 0);
  const wp = w.attributes.position, wc = new Float32Array(wp.count * 3), top = new THREE.Color(inside), blk = new THREE.Color('#050208');
  for (let i = 0; i < wp.count; i += 6) {
    let y = 0; for (let j = 0; j < 6; j++) y += wp.getY(i + j) / 6;
    const lvl = Math.floor(-y * 10), t = Math.min(1, Math.pow(lvl / 7, .8));
    c.copy(top).lerp(blk, t); if (lvl % 2) c.multiplyScalar(.82);
    for (let j = 0; j < 6; j++) { wc[(i + j) * 3] = c.r; wc[(i + j) * 3 + 1] = c.g; wc[(i + j) * 3 + 2] = c.b; }
  }
  w.setAttribute('color', new THREE.BufferAttribute(wc, 3));
  const wall = new THREE.Mesh(w, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050208 }));
  grp.add(wall, floor); grp.userData = { ring, wall, floor, style };
  return grp;
}
// topiary and jewellery sit round the rim and grow with it
const decoC = {}, decoM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x333333 });
function decoGeo(kind, id) { const k = kind + id; if (!(k in decoC)) { const m = model(kind, id); if (m) { const g = buildGeo(m, true), o = g.userData.off; g.translate(-o[0], -o[1], -o[2]); g.userData.tier = 1; decoC[k] = g; } else decoC[k] = null; } return decoC[k]; }
export function dress(grp, topi, jewel) { const d = grp.userData.deco = new THREE.Group(); for (const [k, id] of [['topi', topi], ['jewel', jewel]]) { const g = id && decoGeo(k, id); if (g) d.add(new THREE.Mesh(g, decoM.clone())); } grp.add(d); return grp; }
export function sizeHole(grp, r, t) {
  grp.userData.deco?.scale.setScalar(r);
  const { ring, wall, floor, style } = grp.userData, dep = r * 2.4 + 2;
  ring.scale.set(r, r, r); wall.scale.set(r, dep, r); floor.scale.set(r, 1, r); floor.position.y = -dep + .01;
  if (style === 'sparkle' || style === 'rainbow' || style === 'stripe') ring.rotation.y = t * .25;
  if (style === 'glow') ring.material.emissive.setRGB(.35 + .25 * Math.sin(t * 4), .1, .05);
}

/* ---------- floors ---------- */
export function paintGround(world, half, rnd) {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), u = S / (half * 2), [A, B] = world.c, R = (a, b) => a + rnd() * (b - a);
  g.fillStyle = A; g.fillRect(0, 0, S, S);
  const dots = (n, cols, a, b, al = 1) => { g.globalAlpha = al; for (let i = 0; i < n; i++) { g.fillStyle = cols[rnd() * cols.length | 0]; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, R(a, b) * u, R(a, b) * u, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const line = (x, y, x2, y2, w, c, dash) => { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash(dash ? dash.map(d => d * u) : []); g.beginPath(); g.moveTo(x * u, y * u); g.lineTo(x2 * u, y2 * u); g.stroke(); g.setLineDash([]); };
  const W = half * 2;
  switch (world.ground) {
    case 'tiles': { const t = world.id === 'market' ? 5 : 4; for (let i = 0; i < W / t; i++) for (let j = 0; j < W / t; j++) { g.fillStyle = (i + j) % 2 ? B : A; g.fillRect(i * t * u, j * t * u, t * u, t * u); g.globalAlpha = rnd() * .07; g.fillStyle = '#000'; g.fillRect(i * t * u, j * t * u, t * u, t * u); g.globalAlpha = .18; g.strokeStyle = '#fff'; g.lineWidth = .12 * u; g.strokeRect(i * t * u + 3, j * t * u + 3, t * u - 6, t * u - 6); g.globalAlpha = 1; }
      dots(26, ['#c94b3b', '#8a5a34', '#e8c45a'], .15, .8, .35); break; }
    case 'grass': for (let i = 0; i < W / 5; i++) { g.fillStyle = i % 2 ? B : A; g.fillRect(i * 5 * u, 0, 5 * u, S); }
      dots(40, ['#6aa83c', '#9ddb6b'], 1, 3.4, .25);
      g.lineWidth = .1 * u; for (let i = 0; i < 2600; i++) { g.strokeStyle = rnd() < .5 ? '#5d9e36' : '#b5e683'; g.globalAlpha = .55; const x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-.2, .2) * u, y - R(.25, .6) * u); g.stroke(); } g.globalAlpha = 1;
      for (let i = 0; i < 130; i++) { const x = rnd() * S, y = rnd() * S; g.fillStyle = ['#fff', '#ffd23f', '#ff8fc0'][rnd() * 3 | 0]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * .16 * u, y + Math.sin(k * 1.257) * .16 * u, .11 * u, 0, 7); g.fill(); } g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(x, y, .09 * u, 0, 7); g.fill(); } break;
    case 'carpet': { const t = 3.4; for (let i = -1; i < W / t + 1; i++) for (let j = -1; j < W / t + 1; j++) { const x = (i + (j % 2) / 2) * t * u, y = j * t * u; g.fillStyle = B; g.globalAlpha = .8; g.beginPath(); g.moveTo(x, y - 1.1 * u); g.lineTo(x + 1.1 * u, y); g.lineTo(x, y + 1.1 * u); g.lineTo(x - 1.1 * u, y); g.fill(); g.globalAlpha = 1; g.fillStyle = '#2f5d50'; g.beginPath(); g.arc(x, y, .5 * u, 0, 7); g.fill(); g.fillStyle = A; g.beginPath(); g.arc(x, y, .2 * u, 0, 7); g.fill(); }
      dots(30, ['#3b0d16'], .4, 1.8, .3); break; }
    case 'concrete': dots(500, [B, '#d6d3ca', '#aaa69b'], .1, .9, .35); for (let i = 0; i < W; i += 8) { line(i, 0, i, W, .08, '#a19d92'); line(0, i, W, i, .08, '#a19d92'); }
      for (let i = 4; i < W - 6; i += 16) { line(i, 5, i, W - 5, .35, '#f2b705', [3, 1.5]); } dots(14, ['#6d6a63'], .5, 1.6, .3); break;
    case 'road': { const p = 17, w = 6; g.fillStyle = B; g.fillRect(0, 0, S, S); dots(300, ['#fff', '#000'], .1, .5, .05);
      g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = .06 * u; for (let i = 0; i < W; i += 1.7) { line(i, 0, i, W, .06, 'rgba(0,0,0,.09)'); line(0, i, W, i, .06, 'rgba(0,0,0,.09)'); }
      const o = (W / 2) % p; for (let i = o; i < W + p; i += p) { g.fillStyle = '#e8e2d2'; g.fillRect((i - w / 2 - .4) * u, 0, (w + .8) * u, S); g.fillRect(0, (i - w / 2 - .4) * u, S, (w + .8) * u); }
      for (let i = o; i < W + p; i += p) { g.fillStyle = A; g.fillRect((i - w / 2) * u, 0, w * u, S); g.fillRect(0, (i - w / 2) * u, S, w * u); }
      for (let i = o; i < W + p; i += p) { line(i, 0, i, W, .18, '#fff', [1.4, 1.2]); line(0, i, W, i, .18, '#fff', [1.4, 1.2]); }
      for (let i = o; i < W + p; i += p) for (let j = o; j < W + p; j += p) { g.fillStyle = A; g.fillRect((i - w / 2) * u, (j - w / 2) * u, w * u, w * u); g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { g.fillRect((i - w / 2 + .4 + k * 1.15) * u, (j + w / 2 + .3) * u, .6 * u, 1.8 * u); g.fillRect((i + w / 2 + .3) * u, (j - w / 2 + .4 + k * 1.15) * u, 1.8 * u, .6 * u); } }
      break; }
    case 'sand': dots(240, [B, '#fbe7b2'], .4, 2.4, .35); g.lineWidth = .14 * u; g.strokeStyle = '#dcb970'; g.globalAlpha = .5; for (let i = 0; i < 90; i++) { const x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + u * 2, y - u, x + u * 4, y + u, x + u * 6, y); g.stroke(); } g.globalAlpha = 1;
      g.fillStyle = '#fdf6e0'; g.fillRect(0, 0, S, 6.6 * u); g.fillStyle = '#49c0dc'; g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(S, 5 * u); for (let x = S; x >= 0; x -= 20) g.lineTo(x, (5 + Math.sin(x / u * .7) * .8) * u); g.fill();
      for (let i = 0; i < 16; i++) { const x = R(3, W - 6), y = R(9, W - 6); g.save(); g.translate(x * u, y * u); g.rotate(rnd() * 3); const c = ['#ff5a5f', '#38bdf8', '#ffd23f'][i % 3]; for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : c; g.fillRect(0, k * .6 * u, 2.2 * u, .6 * u); } g.restore(); } break;
    case 'dirt': dots(420, [B, '#d6ac74', '#a87b48'], .2, 2.2, .35); for (let i = 0; i < 7; i++) { const y = R(3, W - 3), k = R(-6, 6); for (const o of [0, 1.6]) { g.strokeStyle = '#8a6138'; g.globalAlpha = .5; g.lineWidth = .7 * u; g.setLineDash([.35 * u, .2 * u]); g.beginPath(); g.moveTo(0, (y + o) * u); g.quadraticCurveTo(S / 2, (y + o + k) * u, S, (y + o) * u); g.stroke(); } } g.setLineDash([]); g.globalAlpha = 1; dots(12, ['#7d9aa8'], .8, 2.4, .6); break;
    case 'canyon': for (let i = 26; i > 0; i--) { g.fillStyle = hexMix(A, i % 3 ? B : '#f0b27a', i % 2 ? .75 : .2); g.beginPath(); for (let a = 0; a <= 6.3; a += .08) { const r = i * half * 1.5 / 26 * (1 + .09 * Math.sin(a * 3 + i * .15) + .05 * Math.sin(a * 7 + 2 + i * .1)); g.lineTo((half + Math.cos(a) * r) * u, (half + Math.sin(a) * r) * u); } g.fill(); } dots(260, ['#8f4526', '#f7c793'], .06, .5, .4); break;
    case 'space': { for (let i = 0; i < 26; i++) { const x = rnd() * S, y = rnd() * S, r = R(6, 18) * u, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, ['#7c3aed88', '#db277777', '#2563eb77'][i % 3]); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, S, S); } dots(700, ['#fff', '#ffe9a8', '#a8d8ff'], .04, .13, .9); g.globalAlpha = .16; for (let i = 0; i < W; i += 6) { line(i, 0, i, W, .06, '#c4b5fd'); line(0, i, W, i, .06, '#c4b5fd'); } g.globalAlpha = 1; break; }
  }
  // worn border
  g.strokeStyle = world.accent; g.lineWidth = 1.1 * u; g.strokeRect(.2 * u, .2 * u, S - .4 * u, S - .4 * u);
  g.strokeStyle = '#fff'; g.lineWidth = .28 * u; g.strokeRect(1 * u, 1 * u, S - 2 * u, S - 2 * u);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.onUpdate = () => { t.onUpdate = null; cv.width = cv.height = 1; }; return t;
}
export function skyTex([a, b], dark) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256);
  if (dark) { a = hexMix(a, '#06060f', .9); b = hexMix(b, '#020208', .92); }
  q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 6, 32, 32, 31);
  q.addColorStop(0, 'rgba(20,8,24,.5)'); q.addColorStop(.6, 'rgba(20,8,24,.32)'); q.addColorStop(1, 'rgba(20,8,24,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function haloTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 63);
  q.addColorStop(0, 'rgba(255,214,10,.85)'); q.addColorStop(.6, 'rgba(255,196,0,.8)'); q.addColorStop(1, 'rgba(255,170,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.arc(64, 64, 47, 0, 7); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- cats ---------- */
export const COATS = { tuxedo: ['23252d', 'fff', '7d4'], ginger: ['e88b32', 'ffe3c2', 'fc3'], tabby: ['8a7558', 'd9c7a5', 'ad5'], black: ['1d1d22', '2a2a31', 'fd3'], white: ['f7f5f0', 'fff', '6bf'], grey: ['8b93a0', 'c9ced6', 'fc6'], tortie: ['4a3428', 'e0903f', 'bd5'] };
export function makeCat(coat) {
  const [m, w, e] = COATS[coat] || COATS.tabby, h = c => c;
  const fix = s => s.replace(/\bM\b/g, 'aaa').replace(/\bW\b/g, 'bbb').replace(/\bE\b/g, 'ccc');
  const col = new Map([['aaaaaa', m], ['bbbbbb', w], ['cccccc', e]]);
  const rc = c => { const k = col.get(c.getHexString()); if (k) c.set('#' + k); };
  const stripes = coat === 'tabby' || coat === 'ginger' ? ';b 742 0 1.27 -.2 .7 .04 .12;b 742 0 1.27 .15 .7 .04 .12;b 742 0 1.27 -.55 .7 .04 .12' : coat === 'tortie' ? ';s bbb .3 1.1 -.2 .4 .4 .6' : '';
  const head = y => `s M 0 ${y} .85 .95 .85 .8;k M .28 ${y + .5} .8 .34 .5 .22 0 0 -10;k M -.28 ${y + .5} .8 .34 .5 .22 0 0 10;s W 0 ${y - .16} 1.2 .5 .34 .28;s f8a 0 ${y - .06} 1.34 .12 .09 .08;s E .22 ${y + .1} 1.2 .2 .22 .12;s E -.22 ${y + .1} 1.2 .2 .22 .12;s 111 .22 ${y + .1} 1.255 .07 .19 .06;s 111 -.22 ${y + .1} 1.255 .07 .19 .06;b 333 .22 ${y + .26} 1.22 .28 .06 .06 0 0 -14;b 333 -.22 ${y + .26} 1.22 .28 .06 .06 0 0 14`;
  const walk = buildGeo(fix(`s M 0 .85 0 .9 .85 1.9;s W 0 .7 .55 .6 .6 .6;c M .27 .3 .55 .24 .6 .24;c M -.27 .3 .55 .24 .6 .24;c M .27 .3 -.55 .24 .6 .24;c M -.27 .3 -.55 .24 .6 .24;s W .27 .08 .6 .3 .18 .36;s W -.27 .08 .6 .3 .18 .36;s W .27 .08 -.5 .3 .18 .36;s W -.27 .08 -.5 .3 .18 .36;${head(1.35)}${stripes}`), true, rc);
  const sit = buildGeo(fix(`s M 0 .6 -.1 1.5 1.3 1.5;s M 0 1.05 .2 1 1.2 .95;s W 0 .95 .55 .6 .8 .4;s W .3 .12 .7 .36 .22 .5;s W -.3 .12 .7 .36 .22 .5;${head(1.75).replace(/ \.85 \.95/g, ' .5 .95')}`.replace(/(s|k|b) (\S+) (\S+) (\S+) (\.8|1\.2|1\.34|1\.255|1\.22) /g, (_, a, b, c, d, z) => `${a} ${b} ${c} ${d} ${(+z - .35).toFixed(3)} `)), true, rc);
  const tail = buildGeo(fix('c M 0 .35 0 .18 .7 .18;c M 0 .95 .08 .17 .6 .17 14;s W 0 1.25 .16 .2 .3 .2'), true, rc);
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x222222 });
  const G = new THREE.Group(), W = new THREE.Mesh(walk, mat), S = new THREE.Mesh(sit, mat), T = new THREE.Mesh(tail, mat);
  T.position.set(0, .9, -.85); T.rotation.x = -.5; G.add(W, S, T); G.userData = { W, S, T }; S.visible = false; return G;
}

/* ---------- Count Cappy: rides a hoover, wears the curtains ---------- */
export function makeCappy() {
  const G = new THREE.Group(), str = OBJ.cappy[4], body = buildGeo(str.slice(0, str.lastIndexOf(';')), true), o = body.userData.off;
  G.add(new THREE.Mesh(body, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x222222 })));
  const cg = new THREE.PlaneGeometry(1, 1, 6, 7), base = cg.attributes.position.array.slice(), cape = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ color: 0x1d1424, side: THREE.BackSide })), lin = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ color: 0xc21f3a, side: THREE.FrontSide }));
  cape.position.set(o[0], 3.3 + o[1], -.8 + o[2]); lin.position.copy(cape.position); G.add(cape, lin);
  G.userData.flap = (t, k) => { const p = cg.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const u = .5 - base[i + 1], x = base[i]; p[i] = x * (1.5 + u * 2.1); p[i + 1] = -u * (2.5 - k * .9) + Math.sin(t * 9 - u * 4 + x * 3) * .1 * u; p[i + 2] = -u * (.7 + k * 1.9) - Math.cos(x * 7 + t * 5) * .22 * u + Math.sin(t * 11 - u * 5) * .16 * u; } cg.attributes.position.needsUpdate = true; cg.computeVertexNormals(); };
  G.userData.flap(0, 0); return G;
}

/* ---------- thumbnails ---------- */
let tr, ts, tc; const tcache = {};
export function decoThumb(topi, jewel, rim) {
  const key = 'd*' + topi + jewel + rim[0]; if (tcache[key]) return tcache[key]; thumb('pea');
  try { const g = dress(makeHole(rim), topi, jewel); sizeHole(g, 1, 0); g.userData.ring.children[0].visible = false; g.add(new THREE.Mesh(new THREE.RingGeometry(1, 2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: jewel === 'none' ? 0xd9c9a8 : 0x2f6f8f }))); ts.add(g); tr.setSize(260, 260, false); tc.position.set(0, 9.9, 4.2); tc.lookAt(0, 0, -.12); tr.render(ts, tc); tcache[key] = tr.domElement.toDataURL(); tr.setSize(160, 160, false); ts.remove(g); g.traverse(o => { o.material?.dispose?.(); if (o.geometry && !o.geometry.userData.tier) o.geometry.dispose(); }); } catch { tcache[key] = ''; }
  return tcache[key];
}
export function thumb(id, gold) {
  const key = id + (gold ? '*' : ''); if (tcache[key]) return tcache[key];
  try {
    if (!tr) {
      tr = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); tr.setSize(160, 160, false);
      ts = new THREE.Scene(); ts.add(new THREE.HemisphereLight(0xffffff, 0xb08fa0, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(3, 6, 5); ts.add(d); tc = new THREE.PerspectiveCamera(26, 1, .1, 100);
    }
    const g = gold ? buildGeo(OBJ[id][4], false, c => { const l = c.r * .3 + c.g * .6 + c.b * .1; c.setRGB(.55 + l * .5, .33 + l * .5, .02 + l * .25); }) : buildGeo(OBJ[id][4], false);
    const m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: gold ? 120 : 40, specular: gold ? 0xaa8844 : 0x222222 }));
    g.computeBoundingSphere(); const s = g.boundingSphere, b = g.boundingBox; m.rotation.y = .55; ts.add(m);
    const d = s.radius / Math.sin(13 * D) * .95, y = b.max.y / 2; tc.position.set(0, y + d * .42, d * .9); tc.lookAt(0, y, 0);
    tr.render(ts, tc); tcache[key] = tr.domElement.toDataURL(); ts.remove(m); g.dispose(); m.material.dispose();
  } catch (e) { tcache[key] = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'; }
  return tcache[key];
}
