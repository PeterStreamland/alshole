// The engine. One Game = one round. It knows nothing about menus: it shouts events and the UI listens.
import { THREE, TIER_R, objGeo, buildGeo, clipHoles, haloTex, holeU, makeHole, sizeHole, dress, paintGround, skyTex, blobTex, makeCat, makeCappy } from './gfx.js';
import { OBJ } from './objects.js';
import { RIMS } from './lines.js';

export const PTS = [0, 1, 3, 8, 22, 60, 160, 420];
const BASE_N = [0, 190, 165, 120, 66, 30, 11, 5], BITS = 1300, BASE_TOTAL = 7300, SLOW = 2.6;   // SLOW: bigger means she widens more slowly
const WATER = new Set(['wpool', 'hydrant', 'fireman', 'wbucket', 'spaceice']), SPECIAL = new Set(['cork', 'treat', 'mystery', 'butter', 'remote', 'scissors', 'keys', ...WATER]);
// The map is a set of square rings, one round the other. Each is bigger than the last and so is everything in it.
const RS = [1, 1.7, 2.6, 4], RH = [1, 1.7, 2.8, 4.5], RQ = [1, .85, .95, 1], NMAX = 22;
export const R0 = .78, STEP = 1.17;
// How far back the camera sits. It always pulls back by less than she grows, so every size up makes the hole take up more of the screen.
export const camD = r => 13.4 * Math.pow(r / R0, .55);
const VIS = [0, .85, .75, .45, .2];
export const need = n => 11 * (Math.pow(1.52, n) - 1) / .52 + 10 * n;     // growth points needed for size n
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ax = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _c = new THREE.Color(), _fr = new THREE.Frustum(), _sph = new THREE.Sphere();

export class Stage {     // renderer shared by every round
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.cam = new THREE.PerspectiveCamera(42, 1, .8, 900);
    this.resize(); addEventListener('resize', () => this.resize()); if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
  }
  resize() {
    // Phones hide a slice of the page behind their own bars. h is what she can see, H is right to the bottom edge: draw all of it, but keep the hole in the middle of what she can see.
    const w = innerWidth, h = innerHeight, H = Math.max(h, this.r.domElement.clientHeight || 0); this.r.setSize(w, H, false); if (H > h) this.cam.setViewOffset(w, h, 0, 0, w, H); else this.cam.clearViewOffset(); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; this.H = H;
    this.phone = w < 600 || h < 500; document.body.classList.toggle('phone', this.phone); }     // no iPad is ever that small, whichever way up
}

export class Game {
  constructor(stage, cfg, emit) {
    this.stage = stage; this.cfg = cfg; this.emit = emit || (() => {});
    this.rnd = rng(cfg.seed || (Math.random() * 1e9 | 0)); this.t = 0; this.over = false; this.paused = false;
    this.st = Object.assign({ width: 0, suck: 0, speed: 0, grow: 0, time: 0, block: 0, luck: 0, coin: 0, fit: 0, wide: 0, combo: 0, dbl: 0, slow: 0 }, cfg.stats);
    this.tw = cfg.twist || {}; this.w = cfg.world; this.input = { x: 0, y: 0 }; this.pow = {}; this.freeze = 0; this.shake = 0; this.combo = 0; this.comboT = 0; this.idle = 0;
    this.time = cfg.time ?? null; this.n = { ate: 0, pts: 0, kg: 0, big: 0, banned: 0, best: 0, total: 0, clearable: 0, eatRival: 0 };
    this.vis = []; this.recent = []; this.ev = {}; this.objs = []; this.types = {}; this.scene = new THREE.Scene();
    this.build();
  }
  /* ---------- building the level ---------- */
  build() {
    const c = this.cfg, w = this.w, q = c.q ?? 1, rnd = this.rnd, sc = this.scene, os = this.tw.objScale || 1;
    const H0 = clamp(37 * Math.sqrt(q) * Math.sqrt(os), 22, 62), nr = c.rings || 1, ws = c.ringWorlds || [w, w, w, w]; this.halfs = RH.slice(0, nr).map(k => k * H0); this.half = H0; this.ring = 0; this.done = 0; this.rs = RS; this.part = 0; this.dark = !!(c.dark || this.tw.dark);
    sc.background = skyTex(w.sky, this.dark);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xc9a0b0, this.dark ? .22 : 1.7); this.sun = new THREE.DirectionalLight(0xfff4e0, this.dark ? .05 : 1.75); this.sun.position.set(-6, 14, 9); sc.add(this.hemi, this.sun);
    if (this.dark) { this.lamp = new THREE.PointLight(0xffe0b0, 90, 0, 1.6); sc.add(this.lamp); }
    const H = H0; this.gtex = this.halfs.map((h, i) => { const t = paintGround(ws[i], h / RS[i], rnd), m = new THREE.Mesh(new THREE.PlaneGeometry(h * 2, h * 2).rotateX(-Math.PI / 2), clipHoles(new THREE.MeshLambertMaterial({ map: t }))); m.position.y = -.06 * i; sc.add(m); return t; });
    const OH = this.halfs[nr - 1], sm = new THREE.MeshLambertMaterial({ color: ws[nr - 1].edge }), ed = 5 * RS[nr - 1];
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(OH * 2, ed), sm); m.position.set(Math.sin(i * Math.PI / 2) * OH, -ed / 2 - .06 * nr, Math.cos(i * Math.PI / 2) * OH); m.rotation.y = i * Math.PI / 2; sc.add(m); }
    // hoardings between rings, until she's earned the next one
    this.fences = this.halfs.slice(0, -1).map((h, i) => { const s = RS[i], per = Math.round(h / s / 1.6), f = new THREE.InstancedMesh(new THREE.BoxGeometry(h * 2 / per, 1.5 * s, .3 * s), new THREE.MeshLambertMaterial(), per * 4); for (let k = 0; k < per * 4; k++) { const sd = k / per | 0, u = ((k % per) + .5) / per * 2 * h - h, a = sd * Math.PI / 2; _m.compose(_p.set(Math.cos(a) * u + Math.sin(a) * h, .75 * s, -Math.sin(a) * u + Math.cos(a) * h), _q.setFromEuler(_e.set(0, a, 0)), _s.set(1, 1, 1)); f.setMatrixAt(k, _m); f.setColorAt(k, _c.set(k % 2 ? '#ffffff' : w.accent)); } f.frustumCulled = false; sc.add(f); return f; });
    holeU.value.forEach(v => v.set(0, 0, 0));

    // what goes in it
    const lays = ['scatter', 'streets', 'rings', 'spiral', 'islands', 'aisles', 'river', 'squares', 'plaza'].sort(() => rnd() - .5); this.lays = []; this.rings = [];
    for (let ri = 0; ri < nr; ri++) {
      const rw = ws[ri], s = RS[ri], qq = q * RQ[ri], list = [], byT = {}; this.objs = []; for (const id of rw.items) (byT[OBJ[id][1]] ??= []).push(id);
      const top = c.maxT?.[ri] || 7, bits = c.paint ? [] : rw.bits || [];
      // gap: if this set has nothing of a size, she gets more of the next size down
      let gap = 0; for (let t = 7; t >= 1; t--) {
        const ids = byT[t] || []; if (t > top) continue; if (!ids.length) { if (t < 5) gap += BASE_N[t] * qq; continue; } const T0 = ri && t < 3 ? .6 : 1;
        const n = Math.max(t === 7 && qq < .7 ? 2 : ids.length, Math.round(BASE_N[t] * qq * T0 + gap)); gap = 0; let b = 0; for (let i = 0; i < n; i++) { let id = ids[i % ids.length]; if (id === c.ban && ++b % 5 > 1) id = ids[(i + 1) % ids.length]; list.push(id); }
      }
      this.grid = new Map(); const lay = c.L === 0 && !ri ? 'scatter' : lays[ri]; this.lays.push(lay); this.pl = { s, H: this.halfs[ri], inner: ri ? this.halfs[ri - 1] + .6 * s : 0, ok: this.layout(lay, this.halfs[ri], s, rnd) };
      // big things and people first, then everything else in trails that wind between them
      const small = id => OBJ[id][1] <= 4 && !OBJ[id][5]?.mv, nb = bits.length ? Math.round(BITS * qq * (this.tw.objScale > 1 ? .5 : 1)) : 0; if (c.paint) this.place(list, rnd); else { this.place(list.filter(i => !small(i)), rnd); if (nb) this.litter(bits, Math.round(nb * .22), rnd); this.snake(list.filter(small), bits, Math.round(nb * .78), rnd, ri); if (ri) this.leftovers(ri, ws, qq, rnd); }
      const ex = ri ? { treat: 2, mystery: rnd() < .5 ? 1 : 0, ...(c.ringExtras?.[ri] || {}) } : c.extras || {}; for (const [id, n] of Object.entries(ex)) for (let i = 0; i < n; i++) this.scatter(id, rnd);
      if (this.tw.corks) for (let i = 0; i < this.tw.corks; i++) this.scatter('cork', rnd);
      if (this.tw.fire) { const W = rw.dark || ['space', 'galaxy', 'universe'].includes(rw.id) ? ['spaceice', 'fireman'] : ['wpool', 'hydrant', 'fireman', 'wbucket']; for (let i = 0; i < 6; i++) this.scatter(W[i % W.length], rnd); let k = 0; for (const o of this.objs) if (!o.spec && !o.sup && o.y === 0 && o.tier >= 2 && o.tier <= 5 && k < 16 && rnd() < .12) { o.hot = 1; k++; } }
      this.rings.push(this.objs);
    }
    const boss = c.boss; this.objs = this.rings[0]; this.all = this.rings.flat(); this.pl = null;
    const food = this.objs.reduce((a, o) => a + (SPECIAL.has(o.id) ? 0 : o.pts), 0); this.k = SLOW * (c.growK || (c.gm || 1.4) * Math.max(.35, food / BASE_TOTAL));
    // slow, but never so slow that there isn't enough lying about to get wide enough for what's on her list
    const most = Math.max(0, ...(c.goal?.items || []).map(i => OBJ[i.id]?.[1] || 0)); if (most && !c.growK) this.k = Math.min(this.k, .55 * food / need(Math.max(8, Math.log(TIER_R[most] * .92 * (this.tw.objScale || 1) / R0) / Math.log(STEP) + 1.2)));
    this.n.total = this.objs.filter(o => !SPECIAL.has(o.id)).length;

    // one instanced mesh per kind of thing
    const cnt = {}; for (const o of this.all) cnt[o.id] = (cnt[o.id] || 0) + 1;
    this.mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x2a2a2a });
    for (const id in cnt) { const m = new THREE.InstancedMesh(objGeo(id), this.mat, cnt[id]); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.types[id] = { m, n: 0, a: m.instanceMatrix.array }; sc.add(m); if (c.paint) { m.setColorAt(0, _c.set(0xffffff)); this.types[id].c = m.instanceColor.array; } }
    this.shT = blobTex(); this.sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), clipHoles(new THREE.MeshBasicMaterial({ map: this.shT, transparent: true, depthWrite: false })), this.all.length); this.sh.frustumCulled = false; this.sh.instanceMatrix.array.fill(0); this.sh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (this.tw.fire) { this.fl = new THREE.InstancedMesh(buildGeo('k ff6a00 0 .7 0 1 1.4 1;k ff6a00 .4 .45 .1 .6 .9 .6 0 0 -14;k ff6a00 -.4 .5 -.1 .6 1 .6 0 0 14;k ffd23f 0 .5 .22 .6 .9 .5', true), new THREE.MeshBasicMaterial({ vertexColors: true }), 70); this.fl.frustumCulled = false; sc.add(this.fl); }
    this.sh.renderOrder = 1; sc.add(this.sh);
    // a glowing ring on the floor under whatever she's after: gold for yes, red for don't you dare
    this.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), clipHoles(new THREE.MeshBasicMaterial({ map: this.haT = haloTex(), transparent: true, depthWrite: false })), 500); this.halo.frustumCulled = false; this.halo.renderOrder = 2; for (let i = 0; i < 500; i++) this.halo.setColorAt(i, _c.set(0xffffff)); sc.add(this.halo);
    this.all.forEach((o, i) => { o.si = i; o.m = new Float32Array(16); o.pop = 1; this.mat4(o); }); this.objs.forEach(o => { o.pop = -Math.hypot(o.x, o.z) / H * .5 - rnd() * .15; });

    // holes
    this.holes = [];
    const rim = c.rim || RIMS[0]; this.me = this.addHole({ me: true, name: 'Al', rim, x: 0, z: 0 });
    (c.rivals || []).forEach((r, i) => { const a = i / c.rivals.length * TAU + .6; this.addHole({ name: r.name, skill: r.skill, rim: r.rim, x: Math.cos(a) * H * .65, z: Math.sin(a) * H * .65 }); });
    if (c.demo) this.me.ai = true;

    if (boss && nr === 1) this.addBoss(boss);
    this.cats = (c.cats || []).map((k, i) => { const g = makeCat(k.coat); sc.add(g); const a = i * 2.6 + 1; return { ...k, g, x: Math.cos(a) * 6, z: Math.sin(a) * 6, a: 0, st: 'sit', t: 2 + i * 1.7, cd: 5 + i * 3, ab: 6 + i * 4, tx: 0, tz: 0, hop: 0 }; });
    // floating power-ups
    this.picks = []; const np = c.noPicks ? 0 : Math.round((2.2 + q * 2) * (1 + this.st.luck)); const kinds = ['lube', 'suckp', 'wide', 'hold', 'queef'];
    for (let i = 0; i < np; i++) this.addPick(kinds[rnd() * (this.time == null ? 3 : 5) | 0]);
    this.initParticles(); if (c.paint) this.initPaint();
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(.32, .75, 4).rotateX(Math.PI / 2).scale(1, .3, 1), new THREE.MeshBasicMaterial({ color: 0xffe14d })); this.arrow.visible = false; sc.add(this.arrow);
    this.corkM = new THREE.Mesh(objGeo('cork'), this.mat); this.corkM.visible = false; sc.add(this.corkM);
    this.pulse = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false })); this.pulse.renderOrder = 3; this.pulse.t = 0; this.pulse.visible = false; sc.add(this.pulse);
    this.camR = this.me.r; this.dirty();
  }
  cellFree(x, z, R) { const k = 3 * this.pl.s, P = 5 * this.pl.s; for (let i = Math.floor((x - R - P) / k); i <= (x + R + P) / k; i++) for (let j = Math.floor((z - R - P) / k); j <= (z + R + P) / k; j++) { const a = this.grid.get(i * 1000 + j); if (a) for (const b of a) if (Math.hypot(b[0] - x, b[1] - z) < b[2] + R) return false; } return true; }
  occupy(x, z, R) { const c = 3 * this.pl.s, k = Math.floor(x / c) * 1000 + Math.floor(z / c); (this.grid.get(k) || this.grid.set(k, []).get(k)).push([x, z, R]); }
  // further out she's bigger and further away, so the little things are drawn bigger too, or she'd never see what they were
  fat(id) { const t = OBJ[id][1]; return t > 2 ? 1 : (this.pl.inner ? 1.45 : 1) * (t < 2 ? 1.2 : 1); }
  mk(id, x, y, z, ry, sup) {
    const g = objGeo(id).userData; if (!g.long) ry = Math.sin(ry) * .3; const op = OBJ[id][5] || {}, s = this.pl.s * (SPECIAL.has(id) ? 1 : (this.tw.objScale || 1) * this.fat(id)), P = Math.pow(this.pl.s, 1.5), mv = op.mv || (this.tw.lively && this.rnd() < .3 ? .9 : 0);
    const o = { id, tier: g.tier, R: g.R * s, H: g.H * s, fit: g.fit * s, s, x, y, z, ry, rx: 0, rz: 0, st: 0, vx: 0, vy: 0, vz: 0, sp: 0, sup: sup || null, mv: y > 0 ? 0 : mv * (1 + (this.pl.s - 1) * .6), dir: this.rnd() * TAU, bp: SPECIAL.has(id) ? 1 : PTS[g.tier], pts: SPECIAL.has(id) ? 1 : PTS[g.tier] * P, wat: WATER.has(id), spec: SPECIAL.has(id), bob: id === 'treat' || id === 'mystery' || id === 'butter', born: 0 };
    this.objs.push(o); return o;
  }
  place(list, rnd) {
    const { s: ps, inner, ok } = this.pl, H = this.pl.H - 1.4 * ps, os = (this.tw.objScale || 1) * ps, rem = {}; for (const id of list) rem[id] = (rem[id] || 0) + 1;
    const spot = (R, min) => { for (let t = 0; t < 70; t++) { const x = (rnd() * 2 - 1) * (H - R), z = (rnd() * 2 - 1) * (H - R); if ((inner ? Math.max(Math.abs(x), Math.abs(z)) > inner + R : Math.hypot(x, z) > min + R) && (t > 45 || ok(x, z)) && this.cellFree(x, z, R)) return [x, z]; } return null; };
    const order = Object.keys(rem).sort((a, b) => OBJ[b][1] - OBJ[a][1]);
    for (const id of order) {
      const u = objGeo(id).userData, R = u.R * os * this.fat(id), Hh = u.H * os * this.fat(id), t = u.tier, mover = OBJ[id][5]?.mv; let n = rem[id];
      const min = t >= 6 ? 11 : t >= 4 ? 5 : 1.7;
      while (n > 0) {
        const form = t <= 3 && !mover ? ['grid', 'ring', 'line', 'pile', 'one', 'pile', 'tower'][rnd() * 7 | 0] : t <= 5 && !mover && rnd() < .5 ? 'line' : 'one';
        const g = R * 2.12; let pts = [], big = R;
        if (form === 'pile' && n >= 5 && t <= 3) { const m = n >= 14 ? 3 : 2; big = g * m * .75; }
        else if (form === 'grid') { big = g * 1.6; } else if (form === 'ring') { big = Math.max(g * 1.3, 1.6 * ps) + R; } else if (form === 'line') { big = g * 1.2; }
        let p = spot(big, min) || spot(R, min); if (!p) { n--; continue; }
        const free = big > R && this.cellFree(p[0], p[1], big), a = rnd() * TAU, rot = rnd() * TAU;
        if (!free) { this.mk(id, p[0], 0, p[1], rot); this.occupy(p[0], p[1], R); n--; continue; }
        const add = (dx, dz) => { if (n <= 0) return null; n--; const c = Math.cos(a), s = Math.sin(a); if (Math.max(Math.abs(p[0] + dx * c - dz * s), Math.abs(p[1] + dx * s + dz * c)) > H - R * .8) return null; return this.mk(id, p[0] + dx * c - dz * s, 0, p[1] + dx * s + dz * c, form === 'ring' ? rnd() * TAU : rot); };
        if (form === 'pile' && n >= 5) {
          const m = n >= 14 ? 3 : 2; let prev = null, y = 0;
          for (let L = m; L >= 1; L--) { const cur = []; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) { const o = add((i - (L - 1) / 2) * g, (j - (L - 1) / 2) * g); if (!o) continue; o.y = y; if (prev) { const w = L + 1; o.sup = [prev[i * w + j], prev[i * w + j + 1], prev[(i + 1) * w + j], prev[(i + 1) * w + j + 1]].filter(Boolean); } cur.push(o); } prev = cur; y += Hh * .92; }
        } else if (form === 'tower') { let prev = null, y = 0; const m = Math.min(n, 3 + (rnd() * 3 | 0)); for (let i = 0; i < m; i++) { const o = add(0, 0); o.y = y; if (prev) o.sup = [prev]; prev = o; y += Hh * .92; }
        } else if (form === 'grid') { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) add((i - 1) * g, (j - 1) * g); }
        else if (form === 'ring') { const k = Math.min(n, Math.max(5, Math.floor(TAU * (big - R) / g))); for (let i = 0; i < k; i++) add(Math.cos(i / k * TAU) * (big - R), Math.sin(i / k * TAU) * (big - R)); }
        else { for (let i = -1; i <= 1; i++) add(i * g * .95, 0); }
        this.occupy(p[0], p[1], big);
      }
    }
  }
  // Loads of little bits, on nobody's list, laid out in beds, trails, hearts and swirls, plus a good few just dropped
  litter(ids, n, rnd) {
    const { s, inner, ok } = this.pl, H = this.pl.H - 1.2 * s, os = (this.tw.objScale || 1) * s, free = (x, z, R) => Math.abs(x) < H - R && Math.abs(z) < H - R && (inner ? Math.max(Math.abs(x), Math.abs(z)) > inner + R : Math.hypot(x, z) > 1.5 + R) && this.cellFree(x, z, R);
    const put = (id, x, z, R) => { if (n <= 0 || !free(x, z, R * .9)) return; n--; this.mk(id, x, 0, z, rnd() * TAU).bit = 1; this.occupy(x, z, R); };
    for (let go = 0; n > 0 && go < 300; go++) {
      const id = ids[go % ids.length], R = objGeo(id).userData.R * os * this.fat(id), g = R * 2.8, a = rnd() * TAU, ca = Math.cos(a), sa = Math.sin(a), k = rnd() * 4 | 0; let x = 0, z = 0; for (let t = 0; t < 12; t++) { x = (rnd() * 2 - 1) * H; z = (rnd() * 2 - 1) * H; if (ok(x, z) && free(x, z, R)) break; } const at = (u, v) => put(id, x + u * ca - v * sa, z + u * sa + v * ca, R);
      if (k === 0) { const m = 3 + (rnd() * 3 | 0); for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) at((i - (m - 1) / 2) * g, (j - (m - 1) / 2) * g); }
      else if (k === 1) { const f = rnd() * 6, w = 1 + rnd() * 1.6; for (let i = 0; i < 16; i++) at((i - 8) * g, Math.sin(i * .45 + f) * w * g); }
      else if (k === 2) for (let i = 0; i < 18; i++) { const t = i / 18 * TAU, q = g * .2; at(q * 16 * Math.pow(Math.sin(t), 3), -q * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))); }
      else if (k === 3) for (let i = 0, t = 0; i < 20; i++) { const r = g * (.5 + t * .19); at(Math.cos(t) * r, Math.sin(t) * r); t += g / r; }
      else for (let i = 0; i < 7; i++) at((rnd() - .5) * g * 7, (rnd() - .5) * g * 7);
    }
  }
  // The trails: one long winding path per area, with a run of one thing, then a run of the next, so she can snake along it
  snake(list, bits, nb, rnd, ri) {
    const { s, inner } = this.pl, H = this.pl.H - 1.3 * s, os = (this.tw.objScale || 1) * s, L = 4.3 * Math.max(s, os * .8), left = {}, isBit = new Set(bits); for (const id of list) left[id] = (left[id] || 0) + 1; bits.forEach((id, i) => { left[id] = (left[id] || 0) + Math.floor((nb + i) / bits.length); });
    const kinds = ['spiral', 'bends', 'loops', 'slant', 'petals', 'waves'], first = this.cfg.L === 0 && !ri ? 0 : rnd() * kinds.length | 0;
    for (let pass = 0; pass < 3 && Object.values(left).some(n => n > 0); pass++) {
      const path = this.path(kinds[(first + pass * 2 + ri) % kinds.length], H, L, pass * L * .5, rnd, inner); let u = L * .25, last = null, i = 0, acc = 0, q = path[0]; if (!q) continue;
      // walk to the next point a given distance along
      const step = d => { while (i < path.length - 1) { const a = path[i], b = path[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + d <= len) { acc += d; const k = acc / (len || 1); q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; return true; } d -= len - acc; acc = 0; i++; } return false; };
      if (!step(u)) continue;
      for (let g = 0; g < 4000; g++) {
        const far = ri ? 1 : Math.hypot(q[0], q[1]) / H, top = far < .3 ? 1 : far < .5 ? 2 : far < .7 ? 3 : 4; let c = Object.keys(left).filter(id => left[id] > 0 && id !== last && OBJ[id][1] <= top); if (!c.length) c = Object.keys(left).filter(id => left[id] > 0 && (id !== last || !ri)); if (!c.length) { c = Object.keys(left).filter(id => left[id] > 0); if (!c.length) break; }
        let w = 0; for (const id of c) w += left[id]; let r = rnd() * w, id = c[0]; for (const x of c) { r -= left[x]; if (r <= 0) { id = x; break; } } last = id;
        const o = objGeo(id).userData, t = o.tier, R = o.R * os * this.fat(id), gap = R * (t < 2 ? 3 : t < 3 ? 2.7 : 2.3), style = t < 3 ? rnd() * 5 | 0 : 0, m = Math.min(left[id], isBit.has(id) ? 14 + (rnd() * 10 | 0) : [0, 11, 9, 7, 4][t] + (rnd() * 5 | 0)), wide = style === 1 || style === 2 ? 2 : style === 3 && isBit.has(id) ? 3 : 1; let end = false;
        if (!step(R)) break;
        for (let k = 0, bad = 0; k < m && bad < 14;) {
          let hit = false; for (let j = 0; j < wide && k < m; j++) {
            const v = style === 4 ? Math.sin(k * .8) * R * 1.3 : (j - (wide - 1) / 2) * R * (t < 3 ? 2.8 : 2.3), x = q[0] - Math.sin(q[2]) * v, z = q[1] + Math.cos(q[2]) * v; if (Math.max(Math.abs(x), Math.abs(z)) > H - R * .5 || (inner ? Math.max(Math.abs(x), Math.abs(z)) < inner + R : Math.hypot(x, z) < 1.6 + R) || !this.cellFree(x, z, R * .92)) continue;
            const b = this.mk(id, x, 0, z, -q[2]); if (isBit.has(id)) b.bit = 1; this.occupy(x, z, R * .92); left[id]--; k++; hit = true;
            if (wide === 1 && t < 4 && style === 0 && t > 1 && k < m && left[id] > 0 && rnd() < .16) { const y = this.mk(id, x, b.H * .92, z, -q[2] + .3); y.sup = [b]; left[id]--; k++; }
          }
          if (!hit) bad++; if (!step(hit ? gap : R)) { end = true; break; }
        }
        if (end || !step(R + .35 * s)) break;
      }
    }
  }
  path(kind, H, L, off, rnd, inner) {
    const P = [], ph = rnd() * TAU, out = H * 1.42, flip = rnd() < .5 ? 1 : -1, push = (x, z) => P.push([x * flip, z]);
    if (kind === 'spiral' || kind === 'petals') { const n = kind === 'petals' ? 5 + (rnd() * 3 | 0) : 0; let a = 0; for (let r = 1.6 + off + (inner ? inner * .95 : 0); r < out; ) { const q = n ? r * (1 + .1 * Math.sin(a * n)) : r; push(Math.cos(a + ph) * q, Math.sin(a + ph) * q); const da = Math.min(.25, L * .22 / r); a += da; r += L * da / TAU; } }
    else if (kind === 'loops') for (let k = 0, e = (inner || 1.4) + L * .45 + off; e < H; e += L, k++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [a, b] = c[(i + k) % 4], [d, f] = c[(i + k + 1) % 4]; for (let t = 0; t < 1; t += .05) { const x = a + (d - a) * t, z = b + (f - b) * t, cut = 1 - .22 * Math.pow(Math.abs(x * z), 3); push(x * e * cut, z * e * cut); } } }
    else { const rot = kind === 'slant' ? Math.PI / 4 : rnd() < .5 ? 0 : Math.PI / 2, amp = kind === 'waves' ? L * .75 : kind === 'bends' ? L * .22 : L * .3, wl = kind === 'waves' ? 5 : 9, c = Math.cos(rot), s = Math.sin(rot), M = kind === 'slant' ? out : H; for (let v = -M + L * .4 + off, d = 1; v < M; v += L, d = -d) for (let u = -M; u <= M; u += L * .2) { const x = u * d, z = v + Math.sin(x / (L * wl / TAU / 1.6)) * amp; push(x * c - z * s, x * s + z * c); } }
    if (kind !== 'spiral' && kind !== 'petals' && kind !== 'loops' && !inner) { // start in the middle, where she is
      let b = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p[0], p[1]); if (d < bd) { bd = d; b = i; } }); return P.slice(b).concat(P.slice(0, b).reverse()); }
    return P;
  }
  // each part of a map is laid out to a different plan
  layout(k, H, s, rnd) {
    const a = rnd() * TAU, c = Math.cos(a), sn = Math.sin(a), f = rnd() * 50, md = (v, m) => ((v % m) + m) % m; let P = [];
    if (k === 'islands' || k === 'plaza') for (let i = 0, n = Math.round(H * H / (s * s) / (k === 'plaza' ? 260 : 125)); i < n; i++) P.push([(rnd() * 2 - 1) * H, (rnd() * 2 - 1) * H, (5 + rnd() * 5) * s]);
    return { scatter: () => true, streets: (x, z) => md(x + f, 14 * s) > 4 * s && md(z + f, 14 * s) > 4 * s, rings: (x, z) => Math.sin(Math.hypot(x, z) / (1.9 * s)) > -.3, spiral: (x, z) => Math.sin(Math.atan2(z, x) * 3 + Math.hypot(x, z) / (3.4 * s)) > -.25, islands: (x, z) => P.some(p => Math.hypot(x - p[0], z - p[1]) < p[2]),
      aisles: (x, z) => md(x * c + z * sn + f, 8 * s) > 3.2 * s, river: (x, z) => { const u = x * c + z * sn, v = z * c - x * sn; return Math.abs(v - Math.sin(u / (8 * s)) * 9 * s) > 4 * s && Math.abs(v + 24 * s - Math.cos(u / (7 * s)) * 6 * s) > 3 * s; }, squares: (x, z) => (Math.floor((x + f) / (9 * s)) + Math.floor((z + f) / (9 * s))) % 2 === 0, plaza: (x, z) => !P.some(p => Math.hypot(x - p[0], z - p[1]) < p[2]) }[k];
  }
  // Things from the smaller bits she's already done, at the size they were then. What wouldn't fit before is now a crumb.
  leftovers(ri, ws, qq, rnd) {
    const pl = this.pl, H = pl.H - 2 * pl.s, os = this.tw.objScale || 1, kind = {};
    for (let g = 0, G = Math.round(13 * qq); g < G; g++) {
      const j = g % 3 ? ri - 1 : 0, s = RS[j], ids = ws[j].items.filter(i => { const t = OBJ[i][1]; return t >= 3 && t <= 6 && t <= (this.cfg.maxT?.[j] || 7) && !OBJ[i][5]?.mv && i !== this.cfg.ban; }); if (!ids.length) continue; kind[j] ??= [ids[rnd() * ids.length | 0], ids[rnd() * ids.length | 0]];
      const id = kind[j][g & 1], R = objGeo(id).userData.R * s * os, a = rnd() * TAU, n = OBJ[id][1] > 4 ? 3 : 5, sp = R * 2.5;
      for (let t = 0; t < 30; t++) {
        const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H, at = k => [x + Math.cos(a) * sp * k, z + Math.sin(a) * sp * k], P = Array.from({ length: n }, (_, k) => at(k));
        if (!P.every(([u, v]) => Math.abs(u) < H - R && Math.abs(v) < H - R && Math.max(Math.abs(u), Math.abs(v)) > pl.inner + R && this.cellFree(u, v, R))) continue;
        for (const [u, v] of P) { this.pl = { ...pl, s, inner: 0 }; this.mk(id, u, 0, v, rnd() * TAU).bit = 1; this.pl = pl; this.occupy(u, v, R); } break;
      }
    }
  }
  scatter(id, rnd) { const { s, inner } = this.pl, H = this.pl.H - 2 * s; for (let t = 0; t < 400; t++) { const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H, R = objGeo(id).userData.R * s; if ((inner ? Math.max(Math.abs(x), Math.abs(z)) > inner + R : Math.hypot(x, z) > 5) && (t > 70 || this.cellFree(x, z, R))) { this.occupy(x, z, R); return this.mk(id, x, 0, z, rnd() * TAU); } } }
  addHole(h) {
    const rim = h.rim || RIMS[0], g = makeHole(rim); if (h.me && this.cfg.deco) dress(g, ...this.cfg.deco); this.scene.add(g);
    Object.assign(h, { g, xp: 0, n: 0, pts: 0, r: R0, vx: 0, vz: 0, plug: 0, gulp: 0, dead: 0, dir: 0, rt: 0, tgt: null, by: null });
    if (h.me) h.r = this.rOf(h); this.holes.push(h); return h;
  }
  wideAt(n) { return R0 * Math.pow(STEP, n) * (1 + this.st.width) * (1 + this.st.wide); }     // her usual size, ignoring anything temporary
  rOf(h) { let r = R0 * Math.pow(STEP, h.n); if (h.me) r *= (1 + this.st.width) * (1 + this.st.wide) * (this.pow.wide > 0 ? 1.4 : 1) * (this.ev.tar > 0 ? .78 : 1) * (this.ev.pop > 0 ? 1 + Math.sin(this.ev.pop * 12) * .16 : 1); return r; }
  prog(h = this.me) { const a = need(h.n) * this.k, b = need(h.n + 1) * this.k; return clamp((h.xp - a) / (b - a), 0, 1); }
  addBoss(id) {
    const m = new THREE.Mesh(objGeo(id), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x333333 })), u = objGeo(id).userData, a = this.rnd() * TAU, d = this.half * .55;
    const n = this.me.n, bs = Math.min(RS[this.ring], .96 * R0 * Math.pow(STEP, Math.max(n + 1, Math.min(n + 2, 14))) / 2.85); this.boss = { id, m, bs, base: u.R, R: 8 * bs, need: this.cfg.butter || 7, got: 0, x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0, vy: 0, t: 2.5, sx: 0, sz: 0, st: 'sit', tilt: 0 }; this.scene.add(m);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), clipHoles(new THREE.MeshBasicMaterial({ map: this.shT, transparent: true, depthWrite: false }))); s.position.y = .05; s.renderOrder = 1; this.boss.s = s; this.scene.add(s);
  }
  addPick(kind) {
    const col = { lube: 0x38bdf8, suckp: 0xa855f7, wide: 0xef4444, hold: 0x22c55e, queef: 0xf59e0b }[kind], g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.62, 1), new THREE.MeshPhongMaterial({ color: col, emissive: col, emissiveIntensity: .35, shininess: 90, flatShading: true })));
    const t = new THREE.Mesh(new THREE.TorusGeometry(.95, .09, 6, 24), new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x555555 })); g.add(t);
    const H = this.half - 4; let x, z; do { x = (this.rnd() * 2 - 1) * H; z = (this.rnd() * 2 - 1) * H; } while (Math.hypot(x, z) < 6);
    g.position.set(x, 1.4, z); this.scene.add(g); this.picks.push({ kind, g, x, z });
  }
  initParticles() {
    const N = 260; this.pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 0), new THREE.MeshBasicMaterial(), N); this.pm.frustumCulled = false; this.ps = Array.from({ length: N }, () => ({ l: 0 })); this.pi = 0;
    for (let i = 0; i < N; i++) { this.pm.setMatrixAt(i, ZERO); this.pm.setColorAt(i, _c.set(0xffffff)); } this.scene.add(this.pm);
  }
  puff(x, y, z, n, cols, spd = 4, size = .3, up = 5) {
    for (let i = 0; i < n; i++) { const p = this.ps[this.pi], a = Math.random() * TAU, v = spd * (.4 + Math.random() * .8); Object.assign(p, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (.4 + Math.random()), l: 1, d: 1 + Math.random(), s: size * (.5 + Math.random()) }); this.pm.setColorAt(this.pi, _c.set(cols[Math.random() * cols.length | 0])); this.pi = (this.pi + 1) % this.ps.length; }
    this.pm.instanceColor.needsUpdate = true;
  }
  /* ---------- running ---------- */
  mult(h) { return h.me ? this.pow.lube > 0 ? 1.65 : 1 : 1; }
  update(dt) {
    if (this.paused) return; dt = Math.min(dt, .05); this.t += dt;
    if (this.slow > 0) { this.slow -= dt; dt *= .35; }
    for (const k in this.pow) if (this.pow[k] > 0) { this.pow[k] -= dt; if (this.pow[k] <= 0) this.emit('powEnd', k); }
    if (this.time != null && !this.over && !this.cfg.demo) {
      if (!(this.pow.hold > 0) && this.t > .8) this.time -= dt * (1 - this.st.slow);
      if (this.time <= 10 && !this.lowSaid) { this.lowSaid = 1; this.emit('low'); } if (this.time > 14) this.lowSaid = 0;
      if (this.time <= 0) { this.time = 0; if (this.st.life) { this.st.life = 0; this.time = 20; this.emit('life'); } else if (this.boss && this.cfg.rings > 1 && !this.extra) { this.extra = 1; this.time = 60; this.emit('extra'); } else if (this.cfg.timeUp ? this.cfg.timeUp(this) : false) this.win('time'); else this.end(this.done > 0 && !this.cfg.needAll, 'time'); }
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { if (this.combo > 4) this.emit('comboEnd', this.combo); this.combo = 0; } }
    if (!this.cfg.demo && !this.over) { this.idle += dt; if (this.idle > 9) { this.idle = 0; this.puff(this.me.x, .4, this.me.z, 26, ['#d9b38c', '#c9a077', '#efd9bd'], 3, .5 * this.me.r, 4); this.emit('dusty'); } }
    for (let i = this.holes.length; i--;) { const h = this.holes[i]; if (h.gone && !h.cappy) { this.scene.remove(h.g); this.holes.splice(i, 1); holeU.value[this.holes.length].set(0, 0, 0); this.emit('cappyGone'); } }
    if (this.falling) this.wall(dt); this.moveFire(dt); if (this.cap) this.moveCappy(dt); this.moveEvents(dt); this.moveHoles(dt); this.unstick(dt); this.moveObjs(dt); if (this.boss) this.moveBoss(dt); this.moveCats(dt); this.movePicks(dt); this.moveParts(dt); this.objective(dt);
    if (this.st.autoq) { this.aq = (this.aq || this.st.autoq) - dt; if (this.aq <= 0) { this.aq = this.st.autoq; this.queef(true); } }
  }
  steer(h, dt) {
    let x = 0, z = 0;
    if (h.me && !h.ai) {
      x = this.input.x; z = this.input.y; if (this.tw.mirror) { x = -x; z = -z; }
      const m = Math.hypot(x, z);
      if (m > .02 && (this.tw.drunk || this.st.drunk)) { const a = Math.sin(this.t * 1.9) * .55 + Math.sin(this.t * .7) * .4, c = Math.cos(a), s = Math.sin(a);[x, z] = [x * c - z * s, x * s + z * c]; }
    } else {
      h.rt -= dt;
      if (h.rt <= 0 || !h.tgt || (h.tgt.st >= 2 && !h.tgt.lean)) {
        h.rt = .5 + Math.random() * .5; let best = 0, b = null; const sk = h.skill || 1;
        for (const o of this.objs) { if (o.st >= 2 || o.id === 'cork' || o.fit > h.r || o.y > .1 || (h.cappy && !h.ally && !this.fair(o))) continue; const d = Math.hypot(o.x - h.x, o.z - h.z); let v = Math.pow(o.pts, .85) / (d + 1.5 + h.r); if ((h.me || h.ally) && this.cfg.want?.(o)) v *= h.me ? 60 : 6; if (h.ally && (o.spec || o.fit > this.me.r || o.id === this.cfg.ban)) v = 0; if (h.cappy) v /= 7 + this.me.r * 2 + Math.hypot(o.x - this.me.x, o.z - this.me.z); if (h.me && this.cfg.ban === o.id) v = 0; if (v > best) { best = v; b = o; } }
        for (const o of this.holes) if (o !== h && !o.dead) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (o.cappy ? h.me && h.ai && h.r > o.r * 1.14 && d < 10 && !o.ally : !h.cappy && h.r > o.r * 1.14 && d < 14 && Math.random() < .5 * sk) b = o; else if (!o.cappy && !h.ally && o.r > h.r * 1.14 && d < o.r + 5) { if (h.cappy) this.emit('cappyFlee', h); b = { x: clamp(h.x * 2 - o.x, -this.half, this.half), z: clamp(h.z * 2 - o.z, -this.half, this.half) }; break; } }
        if (h.me && this.burn > 0) { let bd = 1e9; for (const o of this.objs) if (o.wat && o.st < 2) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (d < bd) { bd = d; b = o; } } }
        if (h.me && this.boss && this.boss.got >= this.boss.need && h.r > this.boss.R * .8) b = this.boss; if (h.me && this.cfg.target && !(this.burn > 0)) { const t = this.holes.find(o => !o.me && !o.cappy && !o.dead); if (t && h.r > t.r * 1.13) b = t; }
        h.tgt = b;
      }
      if (h.tgt) { x = h.tgt.x - h.x; z = h.tgt.z - h.z; const m = Math.hypot(x, z) || 1, f = Math.min(1, m / (h.r * .5)); x = x / m * f; z = z / m * f; const s = h.me ? 1 : .55 + .35 * (h.skill || 1); x *= s; z *= s; }
    }
    return [x, z];
  }
  moveHoles(dt) {
    let i = 0;
    for (const h of this.holes) {
      if (h.dead > 0) { h.dead -= dt; h.g.visible = false; if (h.dead <= 0) this.revive(h); holeU.value[i++].set(0, 0, 0); continue; }
      h.g.visible = true;
      let [x, z] = this.steer(h, dt); const sp = (4.6 + h.r * 1.6) * (h.me ? (1 + this.st.speed) * (this.tw.speed || 1) : 1) * this.mult(h) * (h.plug > 0 ? .45 : 1);
      if (h.me && h.plug > 0) { const a = Math.atan2(z, x); if (Math.hypot(x, z) > .3) { const d = Math.abs(((a - h.la) % TAU + TAU + Math.PI) % TAU - Math.PI); if (d > 1.2) { h.plug -= .45; h.wob = 1; this.emit('wiggle'); h.la = a; } } }
      else h.la = Math.atan2(z, x);
      if (this.over && !this.cfg.demo) x = z = 0;
      const slip = h.me && this.tw.slip ? 1.6 : 11; h.vx += (x * sp - h.vx) * Math.min(1, slip * dt); h.vz += (z * sp - h.vz) * Math.min(1, slip * dt);
      if (this.tw.wind && h.me) { h.x += Math.sin(this.t * .5) * 1.5 * dt; h.z += Math.cos(this.t * .37) * 1.5 * dt; }
      const lim = this.half - h.r * .55 - .6; h.x = clamp(h.x + h.vx * dt, -lim, lim); h.z = clamp(h.z + h.vz * dt, -lim, lim);
      const R = this.rOf(h); h.r += (R - h.r) * Math.min(1, 7 * dt); h.gulp = Math.max(0, h.gulp - dt * 5); h.pop = Math.max(0, (h.pop || 0) - dt * 1.8); h.wob = Math.max(0, (h.wob || 0) - dt * 3);
      if (h.plug) { h.plug -= dt; if (h.plug <= 0) this.unplug(h); }     // a last wiggle can take it below nothing, and it still has to pop
      const vr = h.r * (1 + Math.sin(h.gulp * Math.PI) * .07 + Math.sin((h.pop || 0) * Math.PI) * .13); h.g.position.set(h.x + Math.sin(this.t * 40) * h.wob * .15, 0, h.z); sizeHole(h.g, vr, this.t); holeU.value[i++].set(h.x, h.z, vr);
      if (h.me && this.cfg.trail && Math.hypot(x, z) > .3 && Math.random() < dt * 26) { const a = Math.random() * TAU; this.puff(h.x + Math.cos(a) * h.r, .15, h.z + Math.sin(a) * h.r, 1, this.cfg.trail, .6, .16 * (1 + h.r), 1.6); }
    }
    // hole on hole
    for (const a of this.holes) for (const b of this.holes) if (a !== b && !a.dead && !b.dead && a.r > b.r * 1.12 && !a.cappy && (!b.cappy || a.me) && !(b.safe > this.t) && Math.hypot(a.x - b.x, a.z - b.z) < a.r - b.r * .3) {
      if (b.cappy) { this.eatCappy(b); continue; }
      b.dead = 2.4; a.gulp = 1; const gain = Math.max(12, b.xp * .35); this.grow(a, gain, 0); a.pts += Math.round(Math.min(b.pts * .15, 400)) + 40; this.puff(b.x, .5, b.z, 24, ['#fff', b.rim[4], b.rim[5]], 6, .4 * b.r);
      if (a.me) { this.n.eatRival++; this.bump(3); this.emit('eatRival', b); } if (b.me) { this.emit('eaten', a); this.combo = 0; }
    }
  }
  revive(h) { h.dead = 0; h.xp *= .75; h.n = 0; while (h.xp >= need(h.n + 1) * this.k) h.n++; let t = 0; do { h.x = (Math.random() * 2 - 1) * this.half * .8; h.z = (Math.random() * 2 - 1) * this.half * .8; } while (t++ < 20 && this.holes.some(o => o !== h && !o.dead && Math.hypot(o.x - h.x, o.z - h.z) < o.r + 7)); h.r = .2; h.safe = this.t + 2.5; h.tgt = null; }
  unplug(h) { h.plug = 0; if (h.me && this.corked) { this.corked = 0; this.corkUp = .001; this.puff(h.x, 1, h.z, 24, ['#d9a066', '#fff', '#ffe08a'], 7, .3 * h.r, 11); this.shake = .5; this.emit('unplug'); } }
  plug(h, s) { h.plug = Math.max(.6, s * (h.me ? 1 - this.st.block : 1)); }
  dirty() { for (const o of this.objs) o.d = 1; }
  // How much bigger than life the small stuff is drawn, so it stays easy to see as the camera pulls back. It's only looks: what fits, and how much she grows, never changes.
  drawSize(o) { const p = VIS[o.tier] || 0; return p && this.zm && !o.spec ? clamp(Math.pow(this.zm / o.s, p), 1, 2.1) : 1; }
  mat4(o) { if (o.st < 2) o.vs = this.drawSize(o); const vs = o.vs || 1, e = o.pop >= 1 ? 1 : o.pop <= 0 ? 0 : 1 + 2.7 * Math.pow(o.pop - 1, 3) + 1.7 * Math.pow(o.pop - 1, 2), s = o.s * (o.heat || 1) * e * vs, by = o.bob && o.st === 0 ? (.35 + Math.sin(this.t * 4 + o.si) * .2) * o.s : 0; _q.setFromEuler(_e.set(o.rx, o.ry, o.rz)); if (o.tp) _q.premultiply(_q2.setFromAxisAngle(_ax.set(o.tx, 0, o.tz), o.tp)); _m.compose(_p.set(o.x, (o.sup ? o.y * vs : o.y) + by, o.z), _q, _s.set(s, s, s)).toArray(o.m); o.sr = o.y < -.1 ? 0 : o.R * vs * 1.3 * e / (1 + o.y * .12); }
  // only what the camera can see goes to the graphics chip, so a map can be as big as it likes
  flush() {
    const c = this.stage.cam; c.updateMatrixWorld(); _fr.setFromProjectionMatrix(_m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const k in this.types) this.types[k].n = 0; let sn = 0, fn = 0, hn = 0; const cf = this.cfg, want = !cf.noArrow && !cf.demo && !this.over && !this.P && cf.want, near = c.position.y * .021, beat = 1 + Math.sin(this.t * 5) * .09, ha = this.halo.instanceMatrix.array, hc = this.halo.instanceColor.array; const sa = this.sh.instanceMatrix.array; this.drawn = 0;
    for (const o of this.all) {
      if (o.st === 4 || o.pop <= 0) continue; _sph.center.set(o.x, o.y + o.H * .5, o.z); _sph.radius = (o.R * 1.5 + o.H * .6) * (o.vs || 1); if (!_fr.intersectsSphere(_sph)) continue; const t = this.types[o.id]; if (t.c) { const i = t.n * 3; t.c[i] = 1; t.c[i + 1] = t.c[i + 2] = o.red ? .1 + Math.max(0, .9 - (this.t - o.red) * 6) : 1; if (o.red) t.c[i] = .88; } t.a.set(o.m, t.n++ * 16); this.drawn++;
      if (o.sr) { const i = sn++ * 16; sa[i] = sa[i + 10] = o.sr; sa[i + 5] = sa[i + 15] = 1; sa[i + 12] = o.x + o.H * .1; sa[i + 13] = .03; sa[i + 14] = o.z - o.H * .08; }
      if ((want || o.snf) && o.st === 0 && hn < 500 && o.y < .5 * o.s) { const no = o.id === cf.ban; if (no || o.snf || want(o)) { const i = hn * 16, r = Math.max(o.R * (o.vs || 1) * 1.38, near) * beat, k = hn++ * 3; ha.fill(0, i, i + 16); ha[i] = ha[i + 10] = r; ha[i + 5] = ha[i + 15] = 1; ha[i + 12] = o.tee ? o.gx : o.x; ha[i + 13] = .05; ha[i + 14] = o.tee ? o.gz : o.z; hc[k] = 1; hc[k + 1] = no ? .08 : 1; hc[k + 2] = no ? .12 : 1; } }
      if (o.hot && this.fl && fn < 70) { const s = (o.R * .75 + .2 * o.s) * (1 + Math.sin(this.t * 13 + o.si) * .12); _m.compose(_p.set(o.x, o.y + o.H * .55, o.z), _q.setFromEuler(_e.set(0, this.t * 3 + o.si, Math.sin(this.t * 9 + o.si) * .12)), _s.set(s, s * (1.15 + Math.sin(this.t * 17 + o.si * 2) * .25), s)); this.fl.setMatrixAt(fn++, _m); }
    }
    const up = (m, n) => { m.count = n; m.visible = n > 0; const A = m.instanceMatrix; A.clearUpdateRanges(); A.addUpdateRange(0, n * 16); A.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }; for (const k in this.types) up(this.types[k].m, this.types[k].n); up(this.sh, sn); up(this.halo, hn); if (this.fl) up(this.fl, fn);
  }
  /* ---------- Paint the Town Red ---------- */
  initPaint() {
    const H = this.half, cs = .75, N = Math.ceil(H * 2 / cs); this.P = { cs, N, g: new Uint8Array(N * N), n: 0, tot: N * N, cov: 0, press: 0, a: 0, sn: 0, drops: Array.from({ length: 260 }, () => ({ on: 0 })), di: 0 };
    const pos = [], add = (x, z, r, k) => { for (let i = 0; i < k; i++) { const a = i / k * TAU, b = (i + 1) / k * TAU; pos.push(x, 0, z, x + Math.cos(b) * r, 0, z + Math.sin(b) * r, x + Math.cos(a) * r, 0, z + Math.sin(a) * r); } }; add(0, 0, .82, 16); for (const [a, d, r] of [[.3, .78, .34], [1.4, .8, .27], [2.3, .74, .4], [3.4, .84, .25], [4.4, .76, .36], [5.5, .8, .3], [.9, 1.28, .13], [2.9, 1.34, .16], [4.9, 1.3, .1]]) add(Math.cos(a) * d, Math.sin(a) * d, r, 9);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.spl = new THREE.InstancedMesh(g, clipHoles(new THREE.MeshBasicMaterial({ color: 0xd3102b })), 2600); this.spl.frustumCulled = false; this.spl.count = 0; this.spl.position.y = .025; this.scene.add(this.spl);
    this.drp = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshPhongMaterial({ color: 0xe01531, shininess: 100, specular: 0xffaaaa }), 260); this.drp.frustumCulled = false; for (let i = 0; i < 260; i++) this.drp.setMatrixAt(i, ZERO); this.scene.add(this.drp); this.me.n = 4;
  }
  squirt(n, pow, dir) { const P = this.P, h = this.me; for (let i = 0; i < n; i++) { const p = P.drops[P.di]; P.di = (P.di + 1) % 260; const a = dir != null ? dir + (Math.random() - .5) * 1.1 : Math.random() * TAU, v = (3 + Math.random() * (7 + h.r * 2.2)) * pow; Object.assign(p, { on: 1, x: h.x + Math.cos(a) * h.r * .7, y: .2, z: h.z + Math.sin(a) * h.r * .7, vx: Math.cos(a) * v + h.vx * .3, vz: Math.sin(a) * v + h.vz * .3, vy: 7 + Math.random() * 7 * pow, s: (.35 + Math.random() * .5) * (1 + h.r * .16) * (this.pow.wide > 0 ? 1.4 : 1) }); } }
  gush(k = 1) { this.squirt(Math.round(40 + 70 * k), 1 + k * .55); this.shake = .5 + k * .6; this.ev.pop = .4; this.emit('gush', k); }
  splat(x, z, r) {
    const P = this.P, H = this.half, i0 = Math.max(0, Math.floor((x - r + H) / P.cs)), i1 = Math.min(P.N - 1, Math.floor((x + r + H) / P.cs)), j0 = Math.max(0, Math.floor((z - r + H) / P.cs)), j1 = Math.min(P.N - 1, Math.floor((z + r + H) / P.cs)); let nw = 0;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (!P.g[i * P.N + j] && Math.hypot((i + .5) * P.cs - H - x, (j + .5) * P.cs - H - z) < r) { P.g[i * P.N + j] = 1; nw++; } P.n += nw; P.cov = P.n / P.tot; this.n.pts += nw * 3; this.me.pts = this.n.pts;
    if (nw && P.sn < 2600) { const a = Math.random() * TAU; _m.compose(_p.set(x, 0, z), _q.setFromEuler(_e.set(0, a, 0)), _s.set(r, 1, r)); this.spl.setMatrixAt(P.sn++, _m); this.spl.count = P.sn; this.spl.instanceMatrix.needsUpdate = true; }
    for (const o of this.objs) if (!o.red && !o.bob && Math.hypot(o.x - x, o.z - z) < o.R + r * .7) { o.red = this.t; o.pop = .8; this.n.ate++; this.n.kg += OBJ[o.id][2]; this.n.pts += o.bp * 2; if (o.tier >= 5) this.n.big++; if (o.mv) { o.mv *= 2.4; } this.bump(); this.emit('ruined', o); }
  }
  // The end of every Paint the Town Red: he turns up, winds up like a darts player and plugs her.
  startPlug(win, why) {
    const mt = new THREE.MeshLambertMaterial({ vertexColors: true }), h = this.me, S = .75 + h.r * .5, L = this.cfg.himLook || {}, sk = L.skin || 'f0b592', hr = L.hair || '5b3a21', tp = L.top || '2a7de1', g = new THREE.Group(), arm = new THREE.Group(), mk = (s, p) => { const m = new THREE.Mesh(buildGeo(s), mt); p.add(m); return m; };
    mk(`c 8d95a3 -.24 .65 0 .42 1.3 .44;c 8d95a3 .24 .65 0 .42 1.3 .44;s c97b4a -.24 .12 .14 .5 .3 .85;s c97b4a .24 .12 .14 .5 .3 .85;b ${tp} 0 1.8 0 1.15 1.2 .72;s ${tp} 0 1.55 .22 1.1 .85 .75;b fff 0 1.95 .37 .6 .3 .04;s ${sk} 0 2.75 0 .74 .8 .72;s ${hr} 0 2.98 -.08 .8 .55 .76;s fff .15 2.82 .32 .2 .22 .12;s fff -.15 2.82 .32 .2 .22 .12;s 111 .15 2.82 .38 .09 .1 .06;s 111 -.15 2.82 .38 .09 .1 .06;b ${hr} .16 2.99 .36 .2 .05 .05 0 0 -14;b ${hr} -.16 2.99 .36 .2 .05 .05 0 0 14;s d88 0 2.7 .38 .15 .14 .15;s 722 0 2.52 .34 .3 .13 .08;c ${sk} -.72 1.75 .1 .24 1 .24 0 0 -22`, g); mk(`c ${tp} 0 .25 0 .32 .5 .32;c ${sk} 0 .75 0 .24 .8 .24;s ${sk} 0 1.2 0 .32 .32 .32`, arm); arm.position.set(.66, 2.2, 0); g.add(arm); g.scale.setScalar(S); this.scene.add(g);
    const T = new THREE.Group(); mk('c fffdf8 0 1.55 0 1.7 2.7 1.7;s fffdf8 0 .3 0 1.7 1.3 1.7;s fffdf8 0 2.85 0 1.7 .7 1.7;b e9e2d6 .84 1.6 0 .06 2.5 .1;b e9e2d6 -.84 1.6 0 .06 2.5 .1;b e9e2d6 0 1.6 .84 .1 2.5 .06;b e9e2d6 0 1.6 -.84 .1 2.5 .06;b e9e2d6 .6 1.6 .6 .1 2.5 .1 0 45;b e9e2d6 -.6 1.6 .6 .1 2.5 .1 0 45;c 38bdf8 0 3.5 0 .13 .9 .13;c 38bdf8 .35 3.95 0 .13 .85 .13 0 0 -75;c 38bdf8 .95 3.6 0 .13 1.1 .13 0 0 -160;s 38bdf8 1.15 3.05 0 .3 .3 .3', T); T.scale.setScalar(S * .62); this.scene.add(T);
    const sd = h.x > 0 ? -1 : 1, X = h.x + sd * (h.r + 2.1 * S), Z = h.z + h.r * .35; this.P.fin = { t: 0, win, why, g, arm, T, S, sd, X, Z, k: {} }; this.input = { x: 0, y: 0 }; h.vx = h.vz = 0;
  }
  movePlug(dt) {
    const f = this.P.fin, h = this.me, t = f.t += dt, S = f.S, at = (n, k) => { if (t >= n && !f.k[k]) { f.k[k] = 1; return true; } }, ez = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }; h.vx = h.vz = 0; h.pvx = 0;
    if (at(0, 'in')) this.emit('himIn', { x: f.X, z: f.Z }); if (t < 3.35) { f.ac = (f.ac || 0) + dt * 60; while (f.ac > 1) { f.ac--; this.squirt(1, .8); } }
    const w = ez(t / 1.1), up = ez((t - 1.5) / .8), th = ez((t - 2.55) / .16), hop = t > 3.4 ? Math.abs(Math.sin((t - 3.4) * 7)) * .55 * S : t < 1.1 ? Math.abs(Math.sin(t * 13)) * .3 * S : 0; f.g.position.set(f.X + f.sd * (1 - w) * 9 * S, hop, f.Z); const face = Math.atan2(h.x - f.X, h.z - f.Z); f.g.rotation.set(0, t < 3.3 ? face * .75 : 0, (up * .3 - th * .55) * f.sd * -1 * (t < 3.1 ? 1 : 0)); f.arm.rotation.set(t > 3.3 ? Math.sin(t * 16) * .3 : -.5 * up + th * 1.7, 0, t > 3.3 ? -.3 : -.15);
    for (const o of this.objs) { const dx = o.x - f.g.position.x, dz = o.z - f.g.position.z, d = Math.hypot(dx, dz) + .01, ov = 1.5 * S + o.R * .8 - d; if (ov > 0) { o.x += dx / d * ov * Math.min(1, dt * 14); o.z += dz / d * ov * Math.min(1, dt * 14); o.d = 1; } }
    const hx = f.g.position.x - f.sd * .1 * S, hy = 3.75 * S + hop; if (t < 2.62) { f.T.position.set(hx + f.sd * up * .7 * S, hy, f.Z); f.T.rotation.set(0, t * 2, .35 * f.sd * (1 + up)); f.from = f.T.position.clone(); }
    else if (t < 3.35) { if (at(2.62, 'throw')) this.emit('himThrow'); const k = (t - 2.62) / .73, q = ez(k), sc = S * .62 + (h.r * 1.1 - S * .62) * q; f.T.scale.setScalar(sc); f.T.position.set(f.from.x + (h.x - f.from.x) * k, f.from.y * (1 - k) + Math.sin(k * Math.PI) * (5 + h.r * 2.6) - h.r * 1.3 * k * k, f.from.z + (h.z - f.from.z) * k); f.T.rotation.set(0, 0, -f.sd * Math.PI * 4 * q); }
    else { if (at(3.35, 'thunk')) { this.shake = 2.2; h.wob = 1; this.ev.pop = .7; this.P.press = 0; this.puff(h.x, .5, h.z, 60, ['#ffffff', '#ffd9e6', '#d3102b'], 8 + h.r * 3, .22 * h.r + .1, 9); for (const o of this.objs) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (d < h.r * 5) o.pop = .55; } this.emit('plugged', { x: h.x, z: h.z }); }
      const u = t - 3.35, b = Math.exp(-u * 4) * Math.cos(u * 22) * .22, strain = t > 4.3 && t < 5.2 ? Math.sin(t * 60) * .035 : 0, R = h.r * 1.1; f.T.position.set(h.x + strain * R, -R * (1.75 - (t > 4.3 && t < 5.2 ? .18 * Math.sin((t - 4.3) / .9 * Math.PI) : 0)), h.z); f.T.rotation.set(0, 0, strain); f.T.scale.set(R * (1 + b), R * (1 - b), R * (1 + b)); if (at(4.3, 'strain')) this.emit('plugStrain'); }
    if (at(6.7, 'end')) this.emit('end', f.win, f.why);
  }
  movePaint(dt) {
    if (this.P.fin) this.movePlug(dt);
    const P = this.P, h = this.me, mv = Math.hypot(h.vx, h.vz) > 1.2; this.idle = 0; P.a += dt * 4.6; if (!this.over) {
      if (mv) { if (P.press > .45) this.gush(P.press); P.press = 0; P.acc = (P.acc || 0) + dt * (this.pow.suckp > 0 ? 95 : 48); } else { const was = P.press; P.press = Math.min(1, P.press + dt * .55); if (was < .5 && P.press >= .5) this.emit('brew'); P.acc = (P.acc || 0) + dt * 12; }
      while (P.acc > 1) { P.acc--; this.squirt(1, 1, Math.random() < .55 ? P.a + (Math.random() < .5 ? Math.PI : 0) : null); } h.wob = Math.max(h.wob || 0, P.press * .9);
      const sz = 4 + Math.floor(P.cov * 7.5); if (sz > h.n) { h.n = sz; this.emit('grow', h.n); } const m = [.33, .5, .68, .9].filter(x => P.cov >= x).length; if (m > (P.m || 0)) { P.m = m; this.emit('covered', m); }
    }
    P.drops.forEach((p, i) => { if (!p.on) return; p.vy -= 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y <= 0 && p.vy < 0) { p.on = 0; this.drp.setMatrixAt(i, ZERO); if (Math.max(Math.abs(p.x), Math.abs(p.z)) < this.half) this.splat(p.x, p.z, p.s * 1.75); } else { const s = p.s; _m.makeScale(s, s * 1.25, s).setPosition(p.x, p.y, p.z); this.drp.setMatrixAt(i, _m); } }); this.drp.instanceMatrix.needsUpdate = true;
    const L = this.half - 1; for (const o of this.objs) { let ch = o.d; o.d = 0; if (o.pop < 1) { o.pop = Math.min(1, o.pop + dt * 2.6); ch = 1; } if (o.sup) { o.sup = null; } if (o.mv) { this.wander(o, dt); ch = 1; } const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz) + .01, ov = h.r + o.R * .8 - d; if (ov > 0 && o.y < h.r * 2) { const k = Math.min(1, 12 * dt) * ov; o.x = clamp(o.x + dx / d * k, -L, L); o.z = clamp(o.z + dz / d * k, -L, L); ch = 1; } if (ch) this.mat4(o); }
  }
  moveObjs(dt) {
    if (this.P) return this.movePaint(dt);
    const g = 30 + this.me.r * 8, fitB = 1.06 + this.st.fit;   // a snug one will squeeze in
    const sK = h => h.cappy ? 1.1 : h.me && this.pow.suckp > 0 ? 1.7 + this.st.suck * .5 : 0;
    for (const o of this.objs) {
      if (o.st === 4) { if (o.back != null && (o.back -= dt) <= 0) this.respawn(o); continue; }
      let ch = o.d; o.d = 0; if (o.tee && o.st) o.tee = o.tp = 0;
      if (o.pop < 1) { o.pop = Math.min(1, o.pop + dt * 2.6); ch = 1; }
      if (o.st === 0) {
        if (o.sup) { for (const s of o.sup) if (s.st || Math.abs(s.y + s.H * .92 - o.y) > .12 * s.H + .05) { o.st = 1; o.sup = null; o.vx = (Math.random() - .5) * 2; o.vz = (Math.random() - .5) * 2; break; } }
        if (o.mv) { this.wander(o, dt); ch = 1; }
        if (o.bob) { o.ry += dt * 2; ch = 1; }
        if (this.tw.bouncy && !o.sup && o.tier < 5 && Math.random() < dt * .25) { o.st = 1; o.vy = 5 + Math.random() * 4; o.sup = null; }
        let near = false;
        for (const h of this.holes) {
          if (h.dead || (h.cappy && !this.fair(o, h.ally))) continue; const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz), s = sK(h); if (d > h.r * (1.25 + s) + o.R) continue;
          const fits = o.fit * (o.heat || 1) <= h.r * (h.me ? fitB : 1) && !(h.plug > 0);
          if (fits) {
            if (o.sup) continue; const e = h.r - d; if (e > this.lip(o, h)) { this.tip(o, h); near = true; break; }
            if (h.me && s && o.tee) { o.tee = o.tp = o.y = 0; } else if (h.me && d < h.r + o.R * .8) { near = true; ch = 1; this.teeter(o, h, d, dt); }
            if (!s) continue;
            const over = h.r + o.R * .55 - d; near = true; ch = 1;
            const pull = s * 3.2 * (1 + h.r * .35); o.x -= dx / (d + .01) * pull * dt; o.z -= dz / (d + .01) * pull * dt;
            if (over > 0) { const t = clamp(over / (o.R + .2), 0, .6) * .9; o.rx += ((-dz / d) * t - o.rx) * Math.min(1, 9 * dt); o.rz += ((dx / d) * t - o.rz) * Math.min(1, 9 * dt); }
            if (h.me && this.st.heat) o.heat = Math.max(.7, (o.heat || 1) - dt * .1);
          } else if (h.me && d < h.r + o.R) {
            near = true; ch = 1; this.teeter(o, h, d, dt);
            if (this.st.heat) { o.heat = Math.max(.7, (o.heat || 1) - dt * .12); }
            if (d < h.r * .8 && !(h.plug > 0) && !(this.tbT > this.t)) { this.tbT = this.t + 5; this.emit('toobig', o); }
          }
        }
        if (o.tee && !near) { this.settle(o, dt); ch = 1; }
        if (!near && (o.rx || o.rz) && !o.mv) { o.rx *= 1 - Math.min(1, 8 * dt); o.rz *= 1 - Math.min(1, 8 * dt); if (Math.abs(o.rx) + Math.abs(o.rz) < .01) o.rx = o.rz = 0; ch = 1; }
      } else if (o.st === 1) {     // tumbling
        ch = 1; o.vy -= 30 * dt; o.y += o.vy * dt; o.x = clamp(o.x + o.vx * dt, -this.half + 1, this.half - 1); o.z = clamp(o.z + o.vz * dt, -this.half + 1, this.half - 1); o.rx += o.vz * dt * .6; o.rz -= o.vx * dt * .6;
        if (o.y <= 0) {
          let hit = null; for (const h of this.holes) if (!h.dead && !(h.plug > 0) && o.fit * (o.heat || 1) <= h.r * (h.me ? fitB : 1) && Math.hypot(o.x - h.x, o.z - h.z) < h.r - o.fit * .2) hit = h;
          if (hit) { this.drop(o, hit); o.vy = -4; } else { o.y = 0; if (o.vy < -4) { o.vy *= -.32; o.vx *= .6; o.vz *= .6; } else { o.st = 0; o.vy = o.vx = o.vz = 0; } }
        }
      } else if (o.st === 2) {     // on its way in
        ch = 1; const h = o.h; if (o.lean) { this.leaning(o, h, dt); if (o.st !== 2) { this.mat4(o); continue; } } else this.falls(o, h, dt, g);
        if (!o.done && o.y < -o.H * .35) { o.done = 1; this.swallow(h, o); }
        if (o.st === 2 && o.y < -(h.r * 2.4 + 2 + o.H)) { o.st = 4; o.tp = 0; ch = 2; o.back = o.wat ? 5 : this.cfg.respawn && !o.spec && !o.bag ? 4 + Math.random() * 8 : null; }
      } else if (o.st === 3) {     // batted by a cat
        ch = 1; o.ft += dt / .65; if (o.ft < 0) { o.y = 0; continue; } const h = this.me; o.x += (h.x - o.x) * Math.min(1, dt * 6); o.z += (h.z - o.z) * Math.min(1, dt * 6); o.y = Math.sin(Math.min(1, o.ft) * Math.PI) * (3 + h.r); o.rx += 9 * dt; if (o.edge) { const e = h.r + o.R * 1.08 + .15, H = this.half - 1 - o.R, w = Math.min(1, dt * 9); o.x += (clamp(h.x + o.edge[0] * e, -H, H) - h.x) * w; o.z += (clamp(h.z + o.edge[1] * e, -H, H) - h.z) * w; if (o.ft >= 1) { o.edge = null; o.y = 0; o.st = 0; o.rx = o.rz = 0; this.shake = Math.min(.5, .1 * o.tier); this.puff(o.x, .2, o.z, 10, ['#d9c7a5', '#fff'], 4, .2 * o.R, 3); } } else if (o.ft >= 1) { if (o.fit <= h.r * fitB && !(h.plug > 0) && !h.dead) { this.drop(o, h); o.vy = -6; } else { o.y = 0; o.st = 0; o.rx = 0; } }
      }
      if (ch) {
        if (o.st !== 4) this.mat4(o);
      }
    }
  }
// How far in from the rim the middle of a thing has to be before it goes. Little things go as soon as their middle is over the edge; a tight fit has to be lined up.
  lip(o, h) { return o.fit * (.04 + .22 * Math.pow(Math.min(1, o.fit / h.r), 3) - (h.me ? Math.min(.35, this.st.suck * .3) : 0)); }
  // It has lost its footing: it tips over the rim and slides in. If the hole moves off again in time, it rocks back upright.
  tip(o, h) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (o.tee) { o.x = o.gx; o.z = o.gz; } o.tee = 0; o.st = 2; o.h = h; o.done = 0; o.lean = 1; o.tv = 1.7; o.tp = Math.max(o.tp || 0, .01); o.gx = o.x; o.gz = o.z; o.rx = o.rz = 0; o.vx = o.vz = o.vy = 0; if (d > .01) { o.tx = -(o.z - h.z) / d; o.tz = (o.x - h.x) / d; } else { const a = Math.random() * TAU; o.tx = Math.cos(a); o.tz = Math.sin(a); } }
  // Part of it is over the hole but it can't go in, or not yet. That part sags, and the whole thing rocks on the edge like a badly parked car.
  // A thing sits level if the floor still holds it on both sides; the less floor there is, the further it drops in and wedges.
  teeter(o, h, d, dt) {
    if (!o.tee) { o.tee = 1; o.tv = 0; o.tp = o.tp || 0; o.gx = o.x; o.gz = o.z; o.rx = o.rz = 0; o.ax = null; } if (o.mv) { o.gx = o.x; o.gz = o.z; }
    d = Math.hypot(o.gx - h.x, o.gz - h.z); const over = clamp((h.r + o.R - d) / (2 * o.R), 0, 1), gap = clamp((h.r + d - o.R) / o.R, 0, 1), past = clamp((h.r - d) / (o.R * .5) + .15, 0, 1), aim = .05 * over + .42 * past * gap;
    if (d > h.r * .12) { const nx = (o.gx - h.x) / d, nz = (o.gz - h.z) / d, k = o.ax == null ? 1 : Math.min(1, 7 * dt); o.ax = (o.ax || 0) + (nx - (o.ax || 0)) * k; o.az = (o.az || 0) + (nz - (o.az || 0)) * k; } else if (o.ax == null) { o.ax = 1; o.az = 0; }
    const mv = Math.hypot(h.vx, h.vz) / (3 + h.r * 3); o.tv += (Math.random() - .5) * (.5 + mv * 2.2) * over * Math.min(1, dt * 60) * .5; this.rock(o, aim, dt); this.pose(o, clamp(h.r - d, -o.R, o.R * .8));
  }
  settle(o, dt) { this.rock(o, 0, dt); this.pose(o, -o.R * .9); if (o.tp < .006 && Math.abs(o.tv) < .05) { o.tee = 0; o.tp = o.tv = 0; o.x = o.gx; o.z = o.gz; o.y = 0; } }
  rock(o, aim, dt) { const w = 11 / Math.sqrt(.6 + o.R * .45); o.tv += ((aim - o.tp) * w * w - o.tv * w * .28) * dt; o.tp += o.tv * dt; if (o.tp < 0) { o.tp = 0; o.tv *= -.45; } if (o.tp > .55) { o.tp = .55; o.tv *= -.3; } }
  // turn it about the bit of rim it is resting on
  pose(o, e) { const m = Math.hypot(o.ax, o.az) || 1, nx = o.ax / m, nz = o.az / m, c = e * (1 - Math.cos(o.tp)); o.tx = -nz; o.tz = nx; o.y = -e * Math.sin(o.tp); o.x = o.gx + nx * c; o.z = o.gz + nz * c; }
  leaning(o, h, dt) {
    const nxz = (d, v, k) => d > .01 ? v / d : k, dx = o.gx - h.x, dz = o.gz - h.z, d = Math.hypot(dx, dz), e = h.r - d, back = h.dead || h.plug > 0 || e < 0;
    if (back && o.tp < .3) { o.st = 0; o.lean = 0; o.tee = 1; o.ax = nxz(d, dx, o.tz); o.az = nxz(d, dz, -o.tx); o.x = o.gx; o.z = o.gz; o.y = 0; return; }
    o.tv += (7 + 34 * Math.sin(o.tp)) / (.55 + o.R * .3) * dt; o.tp += o.tv * dt; const nx = d > .01 ? dx / d : o.tz, nz = d > .01 ? dz / d : -o.tx; if (d > .01) { o.tx = -nz; o.tz = nx; }
    if (e > o.R * .8 || o.tp > 1) { o.lean = 0; o.vy = -Math.min(6, Math.max(0, e) * Math.cos(o.tp) * o.tv); o.vx = -nx * Math.min(3, Math.max(0, e) * Math.sin(o.tp) * o.tv); o.vz = -nz * Math.min(3, Math.max(0, e) * Math.sin(o.tp) * o.tv); o.tv = Math.min(4.5, o.tv * .8); return; }
    const E = Math.max(0, e), c = Math.cos(o.tp); o.x = h.x + nx * (h.r - E * c); o.z = h.z + nz * (h.r - E * c); o.y = -E * Math.sin(o.tp);
  }
  // Nothing underneath it now. Straight down, and it knocks against the sides if there isn't much room.
  falls(o, h, dt, g) {
    o.vy -= g * dt; o.y += o.vy * dt; o.x += (o.vx || 0) * dt; o.z += (o.vz || 0) * dt; o.tp += (o.tv || 0) * dt;
    const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz), lim = Math.max(0, h.r * .97 - o.fit * .78); if (d > lim && d > .01) { const k = Math.min(1, (o.y < -o.H * .4 ? 22 : 11) * dt) * (d - lim) / d; o.x -= dx * k; o.z -= dz * k; const v = (o.vx * dx + o.vz * dz) / d; if (v > 0) { o.vx -= dx / d * v * 1.4; o.vz -= dz / d * v * 1.4; o.tv *= -.6; } }
  }
  drop(o, h) { const a = Math.random() * TAU; o.st = 2; o.h = h; o.lean = 0; o.vy = Math.min(0, o.vy); o.vx = (o.vx || 0) * .3; o.vz = (o.vz || 0) * .3; if (!o.tp) { o.tp = .01; o.tx = Math.cos(a); o.tz = Math.sin(a); } o.tv = 1 + Math.random() * 2; o.done = 0; }
  // is this bit of floor on screen, give or take m?
  seen(x, z, m) { const h = this.me, D = Math.max(this.D || 0, camD(h.r) * 1.1 + (this.up || 0)), dx = Math.abs(x - (this.cx ?? h.x)), dz = z - (this.cz ?? h.z), asp = this.stage?.w ? this.stage.w / this.stage.h : 1.44; return dx < .52 * Math.max(asp, 1) * D + m && dz > -.56 * D - m && dz < .4 * D + m; }
  // Refills turn up where she isn't looking. If she can see the whole floor there's nowhere to hide, so after a wait they drop in from above.
  respawn(o) { let t = 0; const H = this.half - 2 - o.R, sky = (o.wait || 0) > 7; do { o.x = (Math.random() * 2 - 1) * H; o.z = (Math.random() * 2 - 1) * H; } while (t++ < 25 && ((!sky && this.seen(o.x, o.z, o.R * 2)) || this.holes.some(h => Math.hypot(h.x - o.x, h.z - o.z) < h.r + o.R + 5) || (o.tier > 3 && this.objs.some(p => p !== o && p.st === 0 && p.tier > 3 && Math.hypot(p.x - o.x, p.z - o.z) < p.R + o.R)))); if (!sky && this.seen(o.x, o.z, o.R * 2)) { o.back = 1 + Math.random(); o.wait = (o.wait || 0) + 1; return; } Object.assign(o, { y: 0, st: 0, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, pop: 1, sup: null, back: null, bag: 0, heat: 1, done: 0, d: 1 }); if (sky) Object.assign(o, { st: 1, y: 9 + this.me.r * 4, pop: .01 }); o.wait = 0; }
  wander(o, dt) {
    o.wt = (o.wt || 0) - dt; let sp = o.mv; const h = this.me, dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz);
    if (d < h.r + 3.5 + o.R && o.fit < h.r * 1.2) { o.dir = Math.atan2(dz, dx) + Math.sin(this.t * 3 + o.si) * .5; sp *= 2.1 + h.r * .3; if (!o.scr) { o.scr = 1; this.emit('scream', o); } } else if (o.wt <= 0) { o.wt = 1.5 + Math.random() * 3; o.dir += (Math.random() - .5) * 2.4; }
    const H = this.half - 2; o.x += Math.cos(o.dir) * sp * dt; o.z += Math.sin(o.dir) * sp * dt; if (Math.abs(o.x) > H || Math.abs(o.z) > H) { o.x = clamp(o.x, -H, H); o.z = clamp(o.z, -H, H); o.dir = Math.atan2(-o.z, -o.x) + (Math.random() - .5); }
    o.ry = Math.PI / 2 - o.dir; o.rz = Math.sin(this.t * 9 * Math.min(2, sp) + o.si) * .1;
  }
  // nothing left out there that fits, and something that does not: give her a size rather than leave her stuck. The boss is exempt, it has butter.
  unstick(dt) { this.ust = (this.ust || 0) - dt; if (this.ust > 0 || this.over || this.P) return; this.ust = 1.5; const h = this.me; if (h.dead || h.n >= NMAX || this.burn > 0) return; let big = 0; for (const o of this.objs) { if (o.id === 'cork' || o.id === this.cfg.ban) continue; if (o.st === 1 || o.st === 2 || o.st === 3) return; if (o.st) continue; if (o.fit <= h.r * (1 + this.st.fit) * .97) return; if (!o.spec) big++; } if (big || (this.boss && this.boss.got >= this.boss.need && !this.boss.can)) this.grow(h, Math.max(0, need(h.n + 1) * this.k - h.xp) + .01); }
  grow(h, xp) { h.xp += xp * (h.me ? (1 + this.st.grow) * (this.rich || 1) : 1); let up = 0; while (h.n < (h.cap ?? NMAX) && h.xp >= need(h.n + 1) * this.k) { h.n++; up++; } if (up && h.me) { h.pop = 1; this.pulse.t = 1; this.emit('grow', h.n); this.puff(h.x, .3, h.z, 22, ['#ffd23f', '#ff5fa2', '#fff', '#5cf2ff'], 5 + h.r * 2, .22 * h.r, 6); } }
  bump(n = 1) { this.combo += n; this.comboT = 1.7 * (1 + this.st.combo); if (this.combo > this.n.best) this.n.best = this.combo; }
  swallow(h, o) {
    h.gulp = 1;
    if (h.cappy) { h.got++; if (h.ally) { o.st = 3; o.tp = 0; o.ft = 0; o.y = 0; } else { o.bag = 1; h.bag.push(o); } this.emit('cappyCount', h, o); return; }
    if (!h.me) { if (!o.spec) { const band = clamp((this.me.pts + 150) / (h.pts + 1) * (.55 + .5 * (h.skill || .7)), .2, 1.1); this.grow(h, o.pts * band); h.pts += Math.max(1, Math.round(o.bp * band)); } else o.back = 5; return; }
    this.idle = 0;
    if (o.id === 'cork') { this.n.corks = (this.n.corks || 0) + 1; if (this.st.nocork) { this.emit('nocork'); return; } this.plug(h, 5); this.corked = h.plug; this.corkUp = 0; this.emit('plug'); return; }
    if (o.wat) { this.douse(o); o.back = 5; } else if (o.hot) this.ignite(o);
    let mul = 1; if (this.st.dbl && Math.random() < this.st.dbl) mul = 2;
    this.recent.push(o); if (this.recent.length > 40) this.recent.shift();
    this.bump(); if (!o.spec) { this.n.ate++; this.n.kg += OBJ[o.id][2] * Math.round(Math.pow(o.s, 3)); if (o.tier >= 5) this.n.big++; }
    const pts = Math.round(o.bp * mul * (1 + Math.min(this.combo, 60) * .02)); this.n.pts += pts; h.pts += o.bp * mul; if (!this.over) this.grow(h, o.pts * mul);
    if (o.tier >= 5) this.shake = Math.min(1, .25 * (o.tier - 3)); if (o.tier >= 3) this.puff(o.x, .3, o.z, 5 + o.tier * 2, ['#fff', '#ffe08a', '#ffc2d9'], 3 + h.r, .14 * h.r, 5);
    if (this.boss && o.id === 'butter' && this.boss.got < this.boss.need) { this.boss.got++; this.emit('butter', this.boss); }
    this.emit('swallow', o, pts); this.cfg.onEat?.(this, o, pts);
  }
  moveBoss(dt) {
    const b = this.boss, h = this.me; if (b.st === 'gone') return;
    const bs = b.bs, target = (8 - (8 - 3.1) * b.got / b.need) * bs; b.R += (target - b.R) * Math.min(1, 3 * dt); const fit = b.R * .92, d = Math.hypot(b.x - h.x, b.z - h.z), can = b.got >= b.need && h.r >= fit; b.can = can; b.fit = fit;
    if (b.st === 'fall') { b.vy -= (18 + h.r * 5) * dt; b.y += b.vy * dt; b.x += (h.x - b.x) * Math.min(1, 5 * dt); b.z += (h.z - b.z) * Math.min(1, 5 * dt); b.tilt += dt * .9; this.shake = .4; if (b.y < -h.r * 2.4 - 12 * bs) { b.st = 'gone'; b.m.visible = false; this.n.boss = 1; this.done++; this.emit('bossDown', b); this.end(true, 'boss'); } }
    else if (can && d < h.r * .6 && b.y <= 0) { b.st = 'fall'; b.vy = 0; this.slow = 1.6; b.s.visible = false; this.emit('bossFall', b); }
    else {
      b.t -= dt;
      if (b.st === 'sit' && b.t <= 0) { b.st = 'hop'; const a = Math.atan2(h.z - b.z, h.x - b.x) + (Math.random() - .5) * 1.4 + (b.got >= b.need ? Math.PI : 0), L = (5 + Math.random() * 4) * bs, H = this.half - b.R * .7; b.sx = (clamp(b.x + Math.cos(a) * L, -H, H) - b.x) / .8; b.sz = (clamp(b.z + Math.sin(a) * L, -H, H) - b.z) / .8; b.vy = 12; }
      if (b.st === 'hop') { b.vy -= 30 * dt; b.y += b.vy * dt; b.x += b.sx * dt; b.z += b.sz * dt; if (b.y <= 0) { b.y = 0; b.st = 'sit'; b.t = 1.8 + Math.random() * 1.6; this.shake = .7; this.puff(b.x, .3, b.z, 22, ['#d9c7a5', '#fff'], 9, .6, 4); this.emit('stomp'); if (d < h.r * .5 + b.R * .7 && !can) { this.plug(h, 1.3); const a = Math.atan2(h.z - b.z, h.x - b.x); h.vx = Math.cos(a) * 26; h.vz = Math.sin(a) * 26; this.emit('squash', b); } } }
    }
    const s = b.R / b.base, sq = b.st === 'sit' ? 1 + Math.sin(this.t * 3) * .015 : 1; b.m.scale.set(s, s * sq, s); b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.tilt, Math.atan2(h.x - b.x, h.z - b.z) * .35, b.st === 'hop' ? Math.sin(this.t * 14) * .06 : 0); b.s.position.x = b.x; b.s.position.z = b.z; b.s.scale.setScalar(b.R * 1.25); b.m.material.emissive.setRGB(.25 * b.got / b.need, .18 * b.got / b.need, 0);
  }
  moveCats(dt) {
    const h = this.me;
    for (const c of this.cats) {
      if (this.ev.zoom > 0 && !c.job && c.st !== 'plug' && c.st !== 'nap') { this.zoom(c, dt); continue; }
      const S = .9 * Math.pow(h.r / R0, .6), u = c.g.userData, d = Math.hypot(c.x - h.x, c.z - h.z), pal = c.lvl > 0; c.t -= dt; c.cd -= dt; let sit = c.st === 'sit' || c.st === 'plug' || c.st === 'nap', walk = 0;
      if (c.st === 'plug') { c.x = h.x; c.z = h.z; if (!(h.plug > 0)) { c.st = 'go'; c.t = 2.2; c.a = Math.random() * TAU; c.hop = 1; c.cd = 12 + Math.random() * 10; this.emit('catOff', c); } }
      else if (c.st === 'nap' || c.job) { const w = this.catJob(c, dt, d, S); sit = !w; walk = w ? 1 : 0; }
      else if (c.st === 'go' || c.st === 'walk') {
        if (c.st === 'walk') c.a = Math.atan2(c.tz - c.z, c.tx - c.x); const sp = (c.st === 'go' ? 9 : 2.6) * (.6 + h.r * .35); c.x += Math.cos(c.a) * sp * dt; c.z += Math.sin(c.a) * sp * dt; walk = 1;
        if (c.t <= 0 || (c.st === 'walk' && Math.hypot(c.tx - c.x, c.tz - c.z) < .5)) { c.st = 'sit'; c.t = 3 + Math.random() * 4; if (Math.random() < .5 && d < 5 + h.r * 4) this.emit('catIdle', c); }
      } else if (c.t <= 0) { c.st = 'walk'; c.t = 6; const a = Math.random() * TAU, r = (3 + Math.random() * 5) * (1 + h.r * .5); c.tx = h.x + Math.cos(a) * r; c.tz = h.z + Math.sin(a) * r; }
      const H = this.half - 1; c.x = clamp(c.x, -H, H); c.z = clamp(c.z, -H, H);
      if (c.st !== 'plug' && c.st !== 'nap' && !c.job && !this.over && !this.st.nocat && !this.cfg.demo && c.st !== 'go' && d < h.r * .75 && !(h.plug > 0) && !h.dead) {
        if (c.cd <= 0 && (!pal || Math.random() < .15)) { c.st = 'plug'; this.plug(h, 2.1); this.emit('catPlug', c); } else { c.st = 'go'; c.t = 1; c.hop = 1; c.a = Math.atan2(c.z - h.z, c.x - h.x); }
      }
      c.hop = Math.max(0, c.hop - dt * 1.7); const y = Math.sin(c.hop * Math.PI) * 2.2 * S + (c.st === 'plug' ? .1 : 0);
      u.pose(sit, this.t + c.i * 2, c.st === 'nap');
      c.g.scale.setScalar(c.st === 'plug' ? h.r * .85 : S); c.g.position.set(c.x, y + (walk ? Math.abs(Math.sin(this.t * 11)) * .12 * S : 0), c.z); c.g.rotation.x = 0; c.g.rotation.y = sit ? Math.sin(this.t * .6 + c.t * 0) * .3 : Math.PI / 2 - c.a; c.g.rotation.z = walk ? Math.sin(this.t * 11) * .07 : 0;
    }
  }
  // The cats only help when she asks, one job at a time, and then they need a lie down. Bribes buy shorter naps, not more help.
  napFor(c) { return 66 - c.lvl * 6; }
  callCat(i) {
    const c = this.cats[i], h = this.me; if (!c?.lvl || c.st === 'nap' || c.st === 'plug' || c.job || this.over || h.dead) return false;
    const ok = o => o.st === 0 && !o.sup && o.id !== 'cork' && o.id !== this.cfg.ban, dist = o => Math.hypot(o.x - h.x, o.z - h.z), top = (a, f) => a.reduce((m, o) => !m || f(o) > f(m) ? o : m, null); let o;
    if (i === 0) { const near = this.objs.filter(o => ok(o) && !o.spec && dist(o) > h.r + o.R && dist(o) < 14 + h.r * 4), fits = near.filter(o => o.fit <= h.r); o = top(fits, o => o.pts) || top(near, o => -o.fit); }
    else { const w = this.cfg.want, all = this.objs.filter(ok), l = w ? all.filter(o => w(o)) : []; o = top(l, o => -dist(o) * (o.fit > h.r ? 3 : 1)) || top(all.filter(o => o.id === 'mystery' || o.id === 'treat'), o => -dist(o)) || top(all.filter(o => o.fit <= h.r), o => o.pts / (4 + dist(o))); }
    if (!o) { this.emit('catJob', c, 'none'); return false; }
    c.job = o; c.st = i ? 'lead' : 'dash'; c.t = i ? 30 : 2; c.there = 0; if (i) o.snf = 1; this.emit('catJob', c, i ? 'lead' : 'dash'); return true;
  }
  catDone(c) { if (c.job) c.job.snf = 0; c.job = null; c.st = 'nap'; c.nap = this.napFor(c); }
  // returns true while he's on the move
  catJob(c, dt, d, S) {
    const h = this.me, o = c.job, run = (x, z, sp) => { c.a = Math.atan2(z - c.z, x - c.x); const m = Math.min(sp * dt, Math.hypot(x - c.x, z - c.z)); c.x += Math.cos(c.a) * m; c.z += Math.sin(c.a) * m; };
    if (c.st === 'nap') {
      if (d < h.r + S) { const a = d > .01 ? Math.atan2(c.z - h.z, c.x - h.x) : 0; c.x = h.x + Math.cos(a) * (h.r + S); c.z = h.z + Math.sin(a) * (h.r + S); }     // shuffles over without waking up
      if ((c.nap -= dt) > 0) return false; if (d > 8 + h.r * 5) { const a = Math.random() * TAU, r = camD(h.r) * .95; c.x = h.x + Math.cos(a) * r; c.z = h.z + Math.sin(a) * r; }
      c.nap = 0; c.st = 'walk'; c.t = 6; c.tx = h.x + h.r * 2 + 2; c.tz = h.z + 2; c.cd = Math.max(c.cd, 6); this.emit('catJob', c, 'wake'); return false;
    }
    const gone = o.st >= 2 || !this.objs.includes(o);
    if (c.st === 'dash') {
      if (gone) { c.job = null; c.st = 'sit'; c.t = 1; if (!this.callCat(c.i)) c.t = 1; return false; }
      run(o.x, o.z, 15 + h.r * 7); if (Math.hypot(o.x - c.x, o.z - c.z) > o.R + S * .7 && c.t > 0) return true;
      const a = Math.atan2(o.z - h.z, o.x - h.x); o.edge = [Math.cos(a), Math.sin(a)]; o.st = 3; o.ft = 0; o.lean = 0; c.hop = 1; this.emit('catJob', c, o.fit <= h.r ? 'bat' : 'big'); this.catDone(c); return false;
    }
    if (gone || c.t <= 0) { this.emit('catJob', c, gone ? 'got' : 'bored'); this.catDone(c); return false; }
    const R = o.R + S * .9, a = Math.atan2(c.z - o.z, c.x - o.x), x = o.x + Math.cos(a) * R, z = o.z + Math.sin(a) * R, far = Math.hypot(x - c.x, z - c.z);
    if (far > .15) { if (!c.there && d > 5 + h.r * 3.2 && Math.hypot(o.x - c.x, o.z - c.z) < Math.hypot(o.x - h.x, o.z - h.z)) return false; run(x, z, (4.6 + h.r * 1.6) * 1.7); return true; }     // waits for her to catch up
    if (!c.there) { c.there = 1; this.emit('catJob', c, 'there'); } return false;
  }
  movePicks(dt) {
    const h = this.me;
    for (let i = this.picks.length; i--;) { const p = this.picks[i]; p.g.rotation.y += dt * 2; p.g.position.y = 1.3 + Math.sin(this.t * 3 + i) * .25; const s = 1 + h.r * .22; p.g.scale.setScalar(s); if (!h.dead && !this.cfg.demo && Math.hypot(p.x - h.x, p.z - h.z) < h.r + .8 * s) { this.scene.remove(p.g); this.picks.splice(i, 1); this.puff(p.x, 1, p.z, 16, ['#fff', '#ffd23f'], 6, .3); this.power(p.kind); } }
  }
  power(k) { this.emit('power', k); if (k === 'queef') return this.queef(); this.pow[k] = 8; }
  queef(auto) {
    if (this.P) { this.emit('queef', auto); return this.gush(1.4); }
    const h = this.me; this.shake = .9; this.puff(h.x, .5, h.z, 60, ['#f3f0d7', '#dfe8b0', '#fff', '#cfe3a0'], 13 + h.r * 3, .35 + .3 * h.r, 7); this.emit('queef', auto);
    for (const o of this.objs) if (o.st === 0) { const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz), R = 6 + h.r * 3.2; if (d < R) { o.sup = null; if (o.id === 'cork' || o.id === this.cfg.ban) { o.st = 1; o.vy = 8; o.vx = dx / (d + .1) * 9; o.vz = dz / (d + .1) * 9; } else if (o.fit <= h.r) { o.st = 3; o.ft = -d / R * .5; } else { o.st = 1; o.vy = 6; } } }
    if (h.plug > 0) h.plug = .01; for (const r of this.holes) if (r !== h && !r.dead) { const dx = r.x - h.x, dz = r.z - h.z, d = Math.hypot(dx, dz); if (d < 14) { r.vx += dx / d * 30; r.vz += dz / d * 30; } }
  }
  /* ---------- Count Cappy ---------- */
  fair(o, ally) { return !o.spec && o.id !== this.cfg.ban && (ally ? o.fit <= this.me.r : !this.cfg.want?.(o)); }     // he never nicks what she needs
  summon(ally, rim) {
    if (this.cap || this.over || this.holes.length > 7) return false; const m = this.me, a = Math.random() * TAU, H = this.half * .8; let x = m.x + Math.cos(a) * (13 + m.r * 2.5), z = m.z + Math.sin(a) * (13 + m.r * 2.5); if (Math.abs(x) > H) x = 2 * m.x - x; if (Math.abs(z) > H) z = 2 * m.z - z;
    const h = this.cap = this.addHole({ name: 'Count Cappy', cappy: 1, ally, skill: .75, rim, x: clamp(x, -H, H), z: clamp(z, -H, H) }); h.n = clamp(m.n, 1, NMAX - 1); h.r = .1; h.safe = this.t + (ally ? 1e9 : 5); h.bag = []; h.got = 0; h.life = ally ? 26 : 38; h.cm = makeCappy(); h.a = 0; this.scene.add(h.cm); this.emit('cappyIn', h); return true;
  }
  moveCappy(dt) {
    const h = this.cap; if (h.gone) { this.scene.remove(h.g, h.cm); this.holes.splice(this.holes.indexOf(h), 1); holeU.value[this.holes.length].set(0, 0, 0); this.cap = null; this.emit('cappyGone'); return; }
    if (!this.over) h.life -= dt; if (h.life <= 0 && !h.bye) { h.bye = 1; this.emit('cappyOut', h); }
    if (h.bye) { h.bye += dt; if (h.bye > 2) { this.puff(h.x, 1, h.z, 34, ['#6a2c8e', '#1d1424', '#c21f3a', '#fff'], 7, .5 * h.r, 8); this.spill(h.bag, h.x, h.z, h.r); h.gone = 1; } }
    const v = Math.hypot(h.vx, h.vz), s = h.r * .5; if (v > .4) { let d = Math.atan2(h.vx, h.vz) - h.a; d = Math.atan2(Math.sin(d), Math.cos(d)); h.a += d * Math.min(1, 6 * dt); }
    h.cm.position.set(h.x + Math.sin(this.t * 47) * .03 * s, h.r * .12 + Math.abs(Math.sin(this.t * 5)) * .16 * s, h.z); h.cm.rotation.set(Math.min(.16, v * .015), h.a, Math.sin(this.t * 6) * .05); h.cm.scale.setScalar(s * (1 + h.gulp * .1)); h.cm.userData.flap(this.t, Math.min(1, v / 8));
    if (v > 1 && Math.random() < dt * 9) this.puff(h.x - Math.sin(h.a) * h.r, .3, h.z - Math.cos(h.a) * h.r, 1, ['#d9c7a5', '#b7a8c9'], 1, .25 * h.r, 2);
  }
  spill(list, x, z, r) { for (const o of list) { const a = Math.random() * TAU, v = r * .7 + 2 + Math.random() * 7; o.bag = 0; Object.assign(o, { st: 1, tp: 0, x, z, y: .4, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 13 + Math.random() * 6, back: null, done: 0, sup: null, pop: 1, rx: 0, rz: 0 }); } }
  eatCappy(h) {     // she gets him, and everything he had up him
    const m = this.me; h.gone = 1; h.dead = 9; m.gulp = 1; h.cm.visible = false; this.n.eatRival++; this.bump(5); this.grow(m, 20 + h.got * 2, 0); this.puff(h.x, 1, h.z, 60, ['#6a2c8e', '#c21f3a', '#ffd23f', '#f58a1f'], 10, .4 * h.r, 10); this.shake = 1; this.slow = 1;
    const fit = h.bag.filter(o => o.fit <= m.r * (1 + this.st.fit)), rest = h.bag.filter(o => !fit.includes(o)); fit.forEach((o, i) => { o.bag = 0; Object.assign(o, { st: 3, tp: 0, ft: -Math.min(3, i * .07), x: h.x, z: h.z, y: 0, back: null, done: 0, pop: 1 }); }); this.spill(rest, h.x, h.z, h.r); this.emit('cappyEaten', h);
  }
  /* ---------- rare peculiar events ---------- */
  happen(k) {
    const m = this.me, e = this.ev; if (this.over || m.dead) return false; const at = (d, a = Math.random() * TAU) => { const H = this.half - 2; let x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (Math.abs(x) > H) x = 2 * m.x - x; if (Math.abs(z) > H) z = 2 * m.z - z; return [clamp(x, -H, H), clamp(z, -H, H)]; };
    switch (k) {
      case 'sneeze': { const L = this.recent.filter((o, i, a) => o.st === 4 && a.indexOf(o) === i).slice(-9); if (L.length < 3) return false; this.spill(L, m.x, m.z, m.r + 2); for (const o of L) if (!o.spec) this.n.ate--; this.recent = []; this.shake = 1.2; this.puff(m.x, .6, m.z, 70, ['#d7f3c0', '#fff', '#c8ecb0'], 15 + m.r * 3, .3 + .25 * m.r, 9); e.pop = .5; break; }
      case 'hiccups': e.hic = 6; e.ht = 0; break;
      case 'burp': this.shake = 1.4; e.pop = .8; this.puff(m.x, .5, m.z, 80, ['#c9e07a', '#e9f5b5', '#fff'], 17 + m.r * 4, .4 + .3 * m.r, 4); for (const o of this.objs) if (o.st === 0 && !o.spec) { const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz) + .1, R = 10 + m.r * 4; if (d < R) { o.st = 1; o.sup = null; const f = 1 - d / R; o.vy = 4 + f * 8; o.vx = dx / d * (2 + f * 5); o.vz = dz / d * (2 + f * 5); } } break;
      case 'flush': e.flush = 5; break;
      case 'council': case 'potholer': { const g = new THREE.Mesh(objGeo(k), this.mat); this.scene.add(g); const [x, z] = k === 'council' ? at(9 + m.r * 3) : [m.x, m.z]; this.vis.push({ k, g, x, z, y: k === 'council' ? 0 : -3, t: 0, a: Math.random() * TAU, s: .55 + m.r * .5, up: k === 'council' ? 0 : 1 }); break; }
      case 'zoomies': if (!this.cats.length) return false; e.zoom = 7; break;
      case 'powercut': e.dimT = 9; e.dim = 0; break;
      case 'rumble': e.rum = 4; e.rt = 0; break;
    }
    return true;
  }
  moveEvents(dt) {
    const e = this.ev, m = this.me; for (const k of ['pop', 'zoom']) if (e[k] > 0) e[k] -= dt;
    if (e.tar > 0) { e.tar -= dt; if (e.tar <= 0) { this.shake = .6; this.puff(m.x, .5, m.z, 40, ['#222', '#444', '#777'], 9, .3 * m.r, 9); this.emit('untar'); } }
    if (e.hic > 0 && (e.ht -= dt) <= 0) { e.hic--; e.ht = 1.1 + Math.random() * .7; e.pop = .26; const a = Math.random() * TAU; m.vx += Math.cos(a) * (15 + m.r * 5); m.vz += Math.sin(a) * (15 + m.r * 5); this.shake = .5; this.puff(m.x, .4, m.z, 10, ['#fff', '#ffd9e6'], 5, .2 * m.r, 6); this.emit('hic', e.hic); }
    if (e.flush > 0) { e.flush -= dt; for (const o of this.objs) if (o.st < 2 && o.id !== 'cork') { o.heat = Math.max(.76, (o.heat || 1) - dt * .06); o.d = 1; } if (e.flush <= 0) this.emit('unflush'); }
    if (e.dimT > 0) { e.dimT -= dt; e.dim = clamp(Math.min((9 - e.dimT) * 6, e.dimT * 2), 0, 1); if (e.dimT <= 0) this.emit('lights'); }
    if (e.rum > 0 && (e.rt -= dt) <= 0) { e.rum--; e.rt = .75; this.shake = .8; this.emit('rumbled'); for (const o of this.objs) if (o.st === 0 && o.tier < 6 && !o.spec && o.id !== this.cfg.ban) { const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz) + .1; if (d < 9 + m.r * 4) { o.st = 1; o.sup = null; o.vy = 5; o.vx = dx / d * 5; o.vz = dz / d * 5; } } }
    for (let i = this.vis.length; i--;) {
      const v = this.vis[i], dx = m.x - v.x, dz = m.z - v.z, d = Math.hypot(dx, dz), R = .7 * v.s; v.t += dt; let sp = 0, gone = false;
      if (v.fall) { v.y -= (9 + v.t * 20) * dt; v.x += dx * Math.min(1, 6 * dt); v.z += dz * Math.min(1, 6 * dt); gone = v.y < -m.r * 2.4 - 4; }
      else if (v.up) { v.up -= dt * .7; v.a += dt * 2; v.y = v.up > 0 ? -3 * v.up * v.s : 0; v.x = m.x + Math.cos(v.a) * (m.r + R + .3) * (1 - Math.max(0, v.up)); v.z = m.z + Math.sin(v.a) * (m.r + R + .3) * (1 - Math.max(0, v.up)); if (v.up <= 0) { v.up = 0; v.t = 0; v.w = 1; this.emit('potholerOut', v); } }
      else if (v.k === 'potholer') { if (v.t > 3) { sp = 3 + m.r; v.a = Math.atan2(-dz, -dx); } gone = v.t > 9; }
      else if (!v.done) {     // council: walks up, pours, unless she has him first
        v.a = Math.atan2(dz, dx); if (d < m.r * .85) { v.fall = 1; v.t = 0; this.emit('councilEaten', v); } else if (d > m.r + R + .5) { sp = 2.6 + m.r * .7; v.pour = 0; } else { v.pour = (v.pour || 0) + dt; if (Math.random() < dt * 20) this.puff(v.x + dx * .5, .8, v.z + dz * .5, 1, ['#222', '#333'], 1.5, .25 * v.s, 2); if (v.pour > 1.8) { v.done = 1; v.t = 0; e.tar = 9; this.emit('tarred', v); } } if (v.t > 25) { v.done = 1; v.t = 0; }
      } else { sp = 4 + m.r; v.a = Math.atan2(-dz, -dx); gone = v.t > 6; }
      v.x = clamp(v.x + Math.cos(v.a) * sp * dt, -this.half + 1, this.half - 1); v.z = clamp(v.z + Math.sin(v.a) * sp * dt, -this.half + 1, this.half - 1); v.g.scale.setScalar(v.s * Math.min(1, v.fall ? 1 : v.t * 3 + (v.w ? 1 : .01))); v.g.position.set(v.x, v.y + (sp ? Math.abs(Math.sin(this.t * 10)) * .15 * v.s : 0), v.z); v.g.rotation.set(v.fall ? v.t * 5 : 0, sp || v.pour ? Math.PI / 2 - v.a : .2, sp ? Math.sin(this.t * 10) * .09 : 0);
      if (gone) { if (!v.fall) this.puff(v.x, 1, v.z, 10, ['#fff', '#d9c7a5'], 3, .3); this.scene.remove(v.g); this.vis.splice(i, 1); }
    }
  }
  zoom(c, dt) {
    const m = this.me, S = .9 * Math.pow(m.r / R0, .6), u = c.g.userData, H = this.half - 2; c.zt = (c.zt || 0) - dt; if (c.zt <= 0) { c.zt = .5 + Math.random() * .6; const d = 5 + m.r * 5; c.a = Math.atan2(clamp(m.z + (Math.random() * 2 - 1) * d, -H, H) - c.z, clamp(m.x + (Math.random() * 2 - 1) * d, -H, H) - c.x); }
    const sp = 17 + m.r * 5; c.x = clamp(c.x + Math.cos(c.a) * sp * dt, -H, H); c.z = clamp(c.z + Math.sin(c.a) * sp * dt, -H, H); c.st = 'sit'; c.t = 2; c.cd = Math.max(c.cd, 4);
    for (const o of this.objs) if (o.st === 0 && o.tier < 6 && !o.spec && Math.abs(o.x - c.x) < o.R + S && Math.abs(o.z - c.z) < o.R + S) { o.st = 1; o.sup = null; o.vy = 5 + Math.random() * 5; o.vx = Math.cos(c.a) * 6; o.vz = Math.sin(c.a) * 6; }
    u.pose(false, this.t * 5); c.g.scale.setScalar(S); c.g.position.set(c.x, Math.abs(Math.sin(this.t * 16)) * .7 * S, c.z); c.g.rotation.set(Math.sin(this.t * 32) * .2, Math.PI / 2 - c.a, 0); if (Math.random() < dt * 20) this.puff(c.x, .2, c.z, 1, ['#fff', '#d9c7a5'], 2, .3 * S, 2);
  }
  moveParts(dt) { this.ps.forEach((p, i) => { if (p.l <= 0) return; p.l -= dt * p.d; p.vy -= 11 * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += p.vz * dt; if (p.l <= 0) this.pm.setMatrixAt(i, ZERO); else { const s = p.s * Math.min(1, p.l * 2); this.pm.setMatrixAt(i, _m.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); } }); this.pm.instanceMatrix.needsUpdate = true; }
  objective(dt) { if (this.over || this.cfg.demo) return; const r = this.cfg.check?.(this, dt); if (r === 'fail') this.end(false, 'fail'); else if (r) this.win('goal'); else if ((this.et = (this.et || 0) - dt) <= 0) { this.et = .5; if (['campaign', 'zen', 'daily'].includes(this.cfg.mode)) { this.few = this.left(); this.roomy(); this.strike(); if (!this.few && !this.cfg.goal.boss && !this.boss) this.win('empty'); } } }
  // Nothing comes back, so what's on the floor has to be enough to grow on. If it won't get her wide enough for the biggest thing left, each bit counts for more.
  // And if there's nothing left that fits at all, she just has to breathe out and stretch.
  roomy() {
    const h = this.me; this.rich = 1; if (h.dead || h.cap || this.cfg.respawn) return; const l = this.objs.filter(o => o.st < 2 && !o.spec && o.id !== this.cfg.ban); if (!l.length && !this.boss) return;
    const wants = f => { let n = h.n; while (n < NMAX && this.wideAt(n) < f) n++; return n; }, b = this.boss;
    // Buttered the boss up but still too narrow for it? Then every crumb counts, and after fifteen seconds of it, or with no crumbs left, she stretches.
    if (b) { if (b.got < b.need || !(b.fit > this.wideAt(h.n))) return; const n = wants(b.fit), short = need(n) * this.k - h.xp, crumbs = l.reduce((a, o) => a + (o.fit <= h.r ? o.pts : 0), 0); this.rich = clamp(short / (crumbs * .15 + 1), 2, 8); if (!crumbs || (b.wait = (b.wait || 0) + 1) > 30) { b.wait = 0; this.emit('stretch', n); this.grow(h, need(n) * this.k - h.xp + .01); } return; }
    let top = 0, min = 1e9; for (const o of l) { top = Math.max(top, o.fit); min = Math.min(min, o.fit); } const n = wants(top); if (n <= h.n) { this.bare = 0; return; }
    let food = 0; for (const o of l) if (o.fit < top * .999) food += o.pts; const short = need(n) * this.k - h.xp; if (this.roomR !== this.ring) { this.roomR = this.ring; this.roomN = 0; } this.roomN = Math.max(this.roomN || 0, l.length); const bare = clamp((1 - l.length / this.roomN - .45) / .45, 0, 1);     // only once the floor is getting bare, or she'd balloon from the off
    if (food > 0) this.rich = 1 + (clamp(short / (food * .6), 1, 6) - 1) * bare;
    const m = wants(min), wide = Math.max(h.r, this.wideAt(h.n)); if (min > wide * 1.001 && !this.objs.some(o => o.st > 1 && o.st < 4)) { if ((this.bare = (this.bare || 0) + 1) > 3) { this.bare = 0; this.emit('stretch', m); this.grow(h, Math.max(1, need(m) * this.k - h.xp + .01)); } } else this.bare = 0;
  }
  // anything on the list that has gone for good (pinched by the Count, sat on by a cat) gets crossed off
  strike() { const I = this.cfg.goal.items; if (!I?.length || this.cfg.respawn) return; const c = {}; for (const o of this.objs) if (o.st < 4 || o.back > 0 || o.bag) c[o.id] = (c[o.id] || 0) + 1; for (const x of I) if (x.got < x.n && x.got + (c[x.id] || 0) < x.n && !(c[x.id] > 0)) x.got = x.n; }
  // things still out there, or on their way back. When there are none, whatever the job was, it is done: nobody can swallow what is not there.
  left() { let n = 0; for (const o of this.objs) if (!o.spec && (o.st < 4 || o.back > 0 || o.bag)) n++; return n; }
  // A part of the level is done. Knock the wall down if there's another one behind it.
  win(why) {
    const per = this.ring && this.cfg.next ? this.cfg.per || 1 : 1; this.part = (this.part || 0) + 1; for (const h of this.holes) if (!h.me && !h.cappy) h.gone = 1;
    if (this.part < per && !this.cfg.goal.boss && this.left() > 40) { this.job(this.ring); this.emit('stage', this.ring, true); return; }
    this.part = 0; this.done++; const i = this.done; if (i >= this.halfs.length || !this.cfg.next) return this.end(true, why); this.ring = i; this.half = this.halfs[i]; for (const o of this.rings[i]) this.objs.push(o); this.falling = { f: this.fences[i - 1], t: 0, h: this.halfs[i - 1], s: RS[i - 1] }; this.shake = 1.4; this.slow = .9;
    if (this.cfg.type === 'dark' && this.dark && !this.tw.dark) { this.dark = false; this.hemi.intensity = 1.7; this.sun.intensity = 1.75; if (this.lamp) this.lamp.visible = false; this.scene.background.dispose(); this.scene.background = skyTex(this.w.sky, false); }
    this.job(i);
    for (let k = 0; k < 3; k++) this.addPick(['lube', 'suckp', 'wide', 'hold', 'queef'][Math.random() * (this.time == null ? 3 : 5) | 0]); this.emit('stage', i);
  }
  job(i) { Object.assign(this.cfg, { respawn: false, timeUp: null, noArrow: false, ban: null, want: null, onEat: null, check: null, target: null }); const T = Math.round(this.cfg.next(this, i) * 1.9); if (this.time != null) { this.time = clamp(this.time, 5, 60) + T; this.cfg.time0 = this.time; this.lowSaid = 0; } }
  wall(dt) { const w = this.falling; w.t += dt; const k = Math.max(0, 1 - w.t / .7); w.f.scale.set(1, Math.max(.001, k), 1); if (Math.random() < dt * 60) for (let i = 0; i < 4; i++) { const u = (Math.random() * 2 - 1) * w.h, v = Math.random() < .5 ? w.h : -w.h, z = Math.random() < .5; this.puff(z ? u : v, .5, z ? v : u, 3, ['#fff', this.w.accent, '#d9c7a5'], 4 * w.s, .5 * w.s, 6); } if (!k) { this.scene.remove(w.f); this.falling = null; } }
  /* ---------- on fire ---------- */
  ignite(o) { if (this.t < (this.cool || 0)) return; if (this.wet > 0) { this.wet = 0; this.emit('fizzle', o); return; } if (this.burn > 0) { this.burn = Math.max(4, this.burn - 2); return; } this.burn = this.burn0 = 15; this.emit('burn', o); }
  douse(o) { this.puff(this.me.x, .6, this.me.z, 46, ['#fff', '#bfe9ff', '#dff4ff'], 7 + this.me.r * 2, .3 * this.me.r + .2, 12); if (this.burn > 0) { this.burn = 0; this.cool = this.t + 4; this.emit('quench', o); } else { this.wet = 1; this.emit('soaked', o); } }
  moveFire(dt) {
    const m = this.me; if (!(this.burn > 0) || this.over) return; if (!(this.pow.hold > 0)) this.burn -= dt; if (Math.random() < dt * 34) { const a = Math.random() * TAU; this.puff(m.x + Math.cos(a) * m.r * .8, .1, m.z + Math.sin(a) * m.r * .8, 1, ['#ff6a00', '#ffd23f', '#ff3b00', '#333'], 1.5, .26 * m.r + .1, 9); }
    if (this.burn > 0) return; this.burn = 0; const L = this.recent.filter((o, i, a) => o.st === 4 && !o.wat && a.indexOf(o) === i).slice(-16); this.cool = this.t + 7; for (const o of L) { if (!o.spec) this.n.ate--; o.hot = 0; } this.spill(L, m.x, m.z, m.r + 3); this.recent = []; this.combo = 0; m.xp = Math.max(need(m.n) * this.k, m.xp * .97); this.shake = 1.6; this.ev.pop = .7; this.puff(m.x, .6, m.z, 110, ['#ff6a00', '#ffd23f', '#ff3b00', '#555'], 17 + m.r * 4, .4 + .3 * m.r, 15); this.emit('spray', L.length);
  }
  end(win, why) { if (this.over) return; this.over = true; if (this.P && !this.P.fin) { this.startPlug(win, why); return; } this.emit('end', win, why); }
  render(dt) {
    const h = this.me, c = this.stage.cam, asp = this.stage.w / this.stage.h; this.camR += (h.r - this.camR) * Math.min(1, .7 * dt); this.pulseFx(dt); this.shake = Math.max(0, this.shake - dt * 1.8);
    let tall = 0; const z = (this.cfg.demo ? 1.25 : 1) * (asp < 1 ? 1.32 : asp < 1.4 ? 1.1 : 1), D0 = Math.max(camD(this.camR) * z, 2 * this.camR / (.836 * Math.min(.5, .6 * asp))) * (this.stage.phone && !this.cfg.demo ? 1.14 : 1); if (!this.cfg.demo) for (const o of this.all) if (o.H > D0 * .45 && o.st < 2 && Math.abs(o.x - h.x) < o.R + D0 * .3 && o.z > h.z - o.R && o.z < h.z + D0 * .5 + o.R) tall = Math.max(tall, o.H); this.up = (this.up || 0) + (Math.max(0, tall * 1.5 - D0) - (this.up || 0)) * Math.min(1, 1.6 * dt); const D = this.D = D0 + this.up, s = this.shake * this.shake * .5 * (1 + this.camR * .3), zm = D0 / 14.87; if (!(Math.abs(zm / this.zm - 1) < .012)) { this.zm = zm; if (!this.P) for (const o of this.all) if (o.st < 2 && VIS[o.tier]) this.mat4(o); } const tx = h.x + (this.cfg.offX || 0) * D, tz = h.z + (this.cfg.offZ || 0) * D;
    this.cx = this.cx == null ? tx : this.cx + (tx - this.cx) * Math.min(1, 9 * dt); this.cz = this.cz == null ? tz : this.cz + (tz - this.cz) * Math.min(1, 9 * dt);
    c.position.set(this.cx + (Math.random() - .5) * s, D * 1.0, this.cz + D * .43 + (Math.random() - .5) * s); c.lookAt(this.cx, 0, this.cz); this.flush();
    if (this.ev.dim != null) { const k = 1 - this.ev.dim * .84; this.hemi.intensity = (this.dark ? .22 : 1.7) * k; this.sun.intensity = (this.dark ? .05 : 1.75) * k; }
    if (this.lamp) { this.lamp.position.set(h.x, 2.5 + h.r * 1.4, h.z); this.lamp.intensity = 26 + h.r * h.r * 22; }
    // wedged in up to its fat top, creeping out as she wiggles, then off like Prosecco
    const cm = this.corkM; if (this.corked) { const b = cm.geometry.boundingBox, k = h.r * .97 / b.max.x, out = 1 - clamp(h.plug / this.corked, 0, 1); cm.visible = !h.dead; cm.scale.setScalar(k); cm.position.set(h.x + Math.sin(this.t * 40) * h.wob * .1 * h.r, (-.62 + out * .3) * b.max.y * k, h.z); cm.rotation.set(.12, 0, Math.sin(this.t * 22) * .1 * (.3 + h.wob)); this.cork0 = [cm.position.x, cm.position.y, h.z, k]; }
    else if (this.corkUp && this.cork0) { const u = this.corkUp += dt / .75, [x, y, z, k] = this.cork0, r = k * cm.geometry.boundingBox.max.x; cm.visible = u < 1; cm.position.set(x + u * r * 5, y + Math.sin(Math.min(1, u) * 2.2) * r * 5, z - u * r * 7); cm.rotation.set(u * 9, 0, u * 7); cm.scale.setScalar(k * (1 - .5 * u)); if (u >= 1) this.corkUp = 0; } else cm.visible = false;
    // arrow round the rim pointing at the next thing she needs
    let best = null, bd = 1e9; const wet = this.burn > 0, led = this.cats.find(c => c.st === 'lead')?.job; if (wet) { for (const o of this.objs) if (o.wat && o.st < 2) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (d < bd) { bd = d; best = o; } } } else if (led) best = led; else if (this.cfg.target) best = this.holes.find(o => !o.me && !o.cappy && !o.dead); else if (this.cfg.want && !this.over && !h.dead) { for (const o of this.objs) if (o.st < 2 && this.cfg.want(o)) { const d = Math.hypot(o.x - h.x, o.z - h.z) * (o.fit > h.r ? 3 : 1); if (d < bd) { bd = d; best = o; } } if (!best && this.boss?.got >= this.boss?.need) best = this.boss; } else if (this.few > 0 && this.few <= 15 && !this.over && !h.dead) for (const o of this.objs) if (!o.spec && o.st < 2) { const d = Math.hypot(o.x - h.x, o.z - h.z) * (o.fit > h.r ? 3 : 1); if (d < bd) { bd = d; best = o; } }
    this.arrow.visible = !!best && (wet || !!led || !this.cfg.noArrow); this.arrow.material.color.set(wet ? 0x38bdf8 : 0xffe14d); if (this.arrow.visible) { const a = Math.atan2(best.z - h.z, best.x - h.x), r = h.r * 1.35 + .5 + Math.sin(this.t * 6) * .1; this.arrow.position.set(h.x + Math.cos(a) * r, .35, h.z + Math.sin(a) * r); this.arrow.rotation.y = Math.PI / 2 - a; this.arrow.scale.setScalar(.6 + h.r * .45); }
    this.stage.r.render(this.scene, c);
  }
  // each time she goes up a size, a ring bursts out of the rim
  pulseFx(dt) { const p = this.pulse, h = this.me; p.visible = p.t > 0; if (!p.visible) return; p.t -= dt * 1.5; const k = 1 - Math.max(0, p.t); p.position.set(h.x, .12, h.z); p.scale.setScalar(h.r * (1.1 + k * 1.5)); p.material.opacity = (1 - k) * .9; }
  screen(x, y, z) { _p.set(x, y, z).project(this.stage.cam); return [(_p.x + 1) / 2 * this.stage.w, (1 - _p.y) / 2 * this.stage.H]; }
  rank() { return this.holes.filter(h => !h.cappy).sort((a, b) => b.pts - a.pts); }
  dispose() { this.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material?.map) o.material.map.dispose(); if (o.material) o.material.dispose(); if (o.geometry && !o.geometry.userData?.tier) o.geometry.dispose(); }); this.shT.dispose(); this.haT.dispose(); this.scene.background?.dispose?.(); }
}
