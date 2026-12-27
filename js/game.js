// The engine. One Game = one round. It knows nothing about menus: it shouts events and the UI listens.
import { THREE, TIER_R, objGeo, buildGeo, clipHoles, seeThrough, viewU, holeU, makeHole, sizeHole, paintGround, skyTex, blobTex, makeCat, makeCappy } from './gfx.js';
import { OBJ } from './objects.js';
import { RIMS } from './lines.js';

export const PTS = [0, 1, 3, 8, 22, 60, 160, 420];
const BASE_N = [0, 150, 105, 78, 48, 26, 11, 5], BASE_TOTAL = 7300;
const SPECIAL = new Set(['cork', 'treat', 'mystery', 'butter', 'remote', 'scissors', 'keys']);
export const R0 = .78, STEP = 1.17;
const need = n => 11 * (Math.pow(1.52, n) - 1) / .52;     // growth points needed for size n
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _c = new THREE.Color();

export class Stage {     // renderer shared by every round
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.cam = new THREE.PerspectiveCamera(42, 1, .5, 400);
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; }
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
    this.half = clamp(37 * Math.sqrt(q) * Math.sqrt(os), 22, 44); this.dark = !!(c.dark || this.tw.dark);
    sc.background = skyTex(w.sky, this.dark);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xc9a0b0, this.dark ? .22 : 1.7); this.sun = new THREE.DirectionalLight(0xfff4e0, this.dark ? .05 : 1.75); this.sun.position.set(-6, 14, 9); sc.add(this.hemi, this.sun);
    if (this.dark) { this.lamp = new THREE.PointLight(0xffe0b0, 90, 0, 1.6); sc.add(this.lamp); }
    const tex = this.gtex = paintGround(w, this.half, rnd), H = this.half;
    const gm = clipHoles(new THREE.MeshLambertMaterial({ map: tex })); this.ground = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2).rotateX(-Math.PI / 2), gm); sc.add(this.ground);
    const sm = new THREE.MeshLambertMaterial({ color: w.edge });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, 5), sm); m.position.set(Math.sin(i * Math.PI / 2) * H, -2.5, Math.cos(i * Math.PI / 2) * H); m.rotation.y = i * Math.PI / 2; sc.add(m); }
    holeU.value.forEach(v => v.set(0, 0, 0));

    // what goes in it
    const list = [], byT = {}; for (const id of w.items) (byT[OBJ[id][1]] ??= []).push(id);
    for (let t = 7; t >= 1; t--) {
      const ids = byT[t] || []; if (!ids.length) continue;
      const n = Math.max(t === 7 && q < .7 ? 2 : ids.length, Math.round(BASE_N[t] * q)); let b = 0; for (let i = 0; i < n; i++) { let id = ids[i % ids.length]; if (id === c.ban && ++b % 5 > 1) id = ids[(i + 1) % ids.length]; list.push(id); }
    }
    this.grid = new Map(); const boss = c.boss;
    this.place(list, rnd);
    for (const [id, n] of Object.entries(c.extras || {})) for (let i = 0; i < n; i++) this.scatter(id, rnd);
    if (this.tw.corks) for (let i = 0; i < this.tw.corks; i++) this.scatter('cork', rnd);
    this.k = c.growK || (c.gm || 1.4) * Math.max(.35, this.objs.reduce((a, o) => a + (SPECIAL.has(o.id) ? 0 : o.pts), 0) / BASE_TOTAL);
    this.n.total = this.objs.filter(o => !SPECIAL.has(o.id)).length;

    // one instanced mesh per kind of thing
    const cnt = {}; for (const o of this.objs) cnt[o.id] = (cnt[o.id] || 0) + 1;
    this.mat = seeThrough(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x2a2a2a }));
    for (const id in cnt) { const m = new THREE.InstancedMesh(objGeo(id), this.mat, cnt[id]); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.types[id] = { m, n: 0 }; sc.add(m); }
    this.shT = blobTex(); this.sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), clipHoles(new THREE.MeshBasicMaterial({ map: this.shT, transparent: true, depthWrite: false })), this.objs.length); this.sh.frustumCulled = false; this.sh.renderOrder = 1; sc.add(this.sh);
    this.objs.forEach((o, i) => { o.i = this.types[o.id].n++; o.si = i; o.pop = -Math.hypot(o.x, o.z) / H * .5 - rnd() * .15; });

    // holes
    this.holes = [];
    const rim = c.rim || RIMS[0]; this.me = this.addHole({ me: true, name: 'Al', rim, x: 0, z: 0 });
    (c.rivals || []).forEach((r, i) => { const a = i / c.rivals.length * TAU + .6; this.addHole({ name: r.name, skill: r.skill, rim: r.rim, x: Math.cos(a) * H * .65, z: Math.sin(a) * H * .65 }); });
    if (c.demo) this.me.ai = true;

    if (boss) this.addBoss(boss);
    this.cats = (c.cats || []).map((k, i) => { const g = makeCat(k.coat); sc.add(g); const a = i * 2.6 + 1; return { ...k, g, x: Math.cos(a) * 6, z: Math.sin(a) * 6, a: 0, st: 'sit', t: 2 + i * 1.7, cd: 5 + i * 3, ab: 6 + i * 4, tx: 0, tz: 0, hop: 0 }; });
    // floating power-ups
    this.picks = []; const np = c.noPicks ? 0 : Math.round((2.2 + q * 2) * (1 + this.st.luck)); const kinds = ['lube', 'suckp', 'wide', 'hold', 'queef'];
    for (let i = 0; i < np; i++) this.addPick(kinds[rnd() * (this.time == null ? 3 : 5) | 0]);
    this.initParticles();
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(.32, .75, 4).rotateX(Math.PI / 2).scale(1, .3, 1), new THREE.MeshBasicMaterial({ color: 0xffe14d })); this.arrow.visible = false; sc.add(this.arrow);
    this.corkM = new THREE.Mesh(objGeo('cork'), this.mat); this.corkM.visible = false; sc.add(this.corkM);
    this.camR = this.me.r; this.dirty();
  }
  cellFree(x, z, R) { const k = 3; for (let i = Math.floor((x - R - 5) / k); i <= (x + R + 5) / k; i++) for (let j = Math.floor((z - R - 5) / k); j <= (z + R + 5) / k; j++) { const a = this.grid.get(i * 1000 + j); if (a) for (const b of a) if (Math.hypot(b[0] - x, b[1] - z) < b[2] + R) return false; } return true; }
  occupy(x, z, R) { const k = Math.floor(x / 3) * 1000 + Math.floor(z / 3); (this.grid.get(k) || this.grid.set(k, []).get(k)).push([x, z, R]); }
  mk(id, x, y, z, ry, sup) {
    const g = objGeo(id).userData, op = OBJ[id][5] || {}, s = SPECIAL.has(id) ? 1 : (this.tw.objScale || 1), mv = op.mv || (this.tw.lively && this.rnd() < .3 ? .9 : 0);
    const o = { id, tier: g.tier, R: g.R * s, H: g.H * s, fit: g.fit * s, s, x, y, z, ry, rx: 0, rz: 0, st: 0, vx: 0, vy: 0, vz: 0, sp: 0, sup: sup || null, mv: y > 0 ? 0 : mv, dir: this.rnd() * TAU, pts: SPECIAL.has(id) ? 1 : PTS[g.tier], spec: SPECIAL.has(id), bob: id === 'treat' || id === 'mystery' || id === 'butter', born: 0 };
    this.objs.push(o); return o;
  }
  place(list, rnd) {
    const H = this.half - 1.4, os = this.tw.objScale || 1, rem = {}; for (const id of list) rem[id] = (rem[id] || 0) + 1;
    const spot = (R, min) => { for (let t = 0; t < 70; t++) { const x = (rnd() * 2 - 1) * (H - R), z = (rnd() * 2 - 1) * (H - R); if (Math.hypot(x, z) > min + R && this.cellFree(x, z, R)) return [x, z]; } return null; };
    const order = Object.keys(rem).sort((a, b) => OBJ[b][1] - OBJ[a][1]);
    for (const id of order) {
      const u = objGeo(id).userData, R = u.R * os, Hh = u.H * os, t = u.tier, mover = OBJ[id][5]?.mv; let n = rem[id];
      const min = t >= 6 ? 11 : t >= 4 ? 5 : 1.7;
      while (n > 0) {
        const form = t <= 3 && !mover ? ['grid', 'ring', 'line', 'pile', 'one', 'pile'][rnd() * 6 | 0] : t <= 5 && !mover && rnd() < .5 ? 'line' : 'one';
        const g = R * 2.12; let pts = [], big = R;
        if (form === 'pile' && n >= 5 && t <= 3) { const m = n >= 14 ? 3 : 2; big = g * m * .75; }
        else if (form === 'grid') { big = g * 1.6; } else if (form === 'ring') { big = Math.max(g * 1.3, 1.6) + R; } else if (form === 'line') { big = g * 1.2; }
        let p = spot(big, min) || spot(R, min); if (!p) { n--; continue; }
        const free = big > R && this.cellFree(p[0], p[1], big), a = rnd() * TAU, rot = rnd() * TAU;
        if (!free) { this.mk(id, p[0], 0, p[1], rot); this.occupy(p[0], p[1], R); n--; continue; }
        const add = (dx, dz) => { if (n <= 0) return null; n--; const c = Math.cos(a), s = Math.sin(a); return this.mk(id, p[0] + dx * c - dz * s, 0, p[1] + dx * s + dz * c, form === 'ring' ? rnd() * TAU : rot); };
        if (form === 'pile' && n >= 5) {
          const m = n >= 14 ? 3 : 2; let prev = null, y = 0;
          for (let L = m; L >= 1; L--) { const cur = []; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) { const o = add((i - (L - 1) / 2) * g, (j - (L - 1) / 2) * g); if (!o) continue; o.y = y; if (prev) { const w = L + 1; o.sup = [prev[i * w + j], prev[i * w + j + 1], prev[(i + 1) * w + j], prev[(i + 1) * w + j + 1]].filter(Boolean); } cur.push(o); } prev = cur; y += Hh * .92; }
        } else if (form === 'grid') { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) add((i - 1) * g, (j - 1) * g); }
        else if (form === 'ring') { const k = Math.min(n, Math.max(5, Math.floor(TAU * (big - R) / g))); for (let i = 0; i < k; i++) add(Math.cos(i / k * TAU) * (big - R), Math.sin(i / k * TAU) * (big - R)); }
        else { for (let i = -1; i <= 1; i++) add(i * g * .95, 0); }
        this.occupy(p[0], p[1], big);
      }
    }
  }
  scatter(id, rnd) { const H = this.half - 2; for (let t = 0; t < 90; t++) { const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H, R = objGeo(id).userData.R; if (Math.hypot(x, z) > 5 && (t > 70 || this.cellFree(x, z, R))) { this.occupy(x, z, R); return this.mk(id, x, 0, z, rnd() * TAU); } } }
  addHole(h) {
    const rim = h.rim || RIMS[0], g = makeHole(rim); this.scene.add(g);
    Object.assign(h, { g, xp: 0, n: 0, pts: 0, r: R0, vx: 0, vz: 0, plug: 0, gulp: 0, dead: 0, dir: 0, rt: 0, tgt: null, by: null });
    if (h.me) h.r = this.rOf(h); this.holes.push(h); return h;
  }
  rOf(h) { let r = R0 * Math.pow(STEP, h.n); if (h.me) r *= (1 + this.st.width) * (1 + this.st.wide) * (this.pow.wide > 0 ? 1.4 : 1) * (this.ev.tar > 0 ? .78 : 1) * (this.ev.pop > 0 ? 1 + Math.sin(this.ev.pop * 12) * .16 : 1); return r; }
  prog(h = this.me) { const a = need(h.n) * this.k, b = need(h.n + 1) * this.k; return clamp((h.xp - a) / (b - a), 0, 1); }
  addBoss(id) {
    const m = new THREE.Mesh(objGeo(id), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x333333 })), u = objGeo(id).userData, a = this.rnd() * TAU, d = this.half * .55;
    this.boss = { id, m, base: u.R, R: 8, need: this.cfg.butter || 7, got: 0, x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0, vy: 0, t: 2.5, sx: 0, sz: 0, st: 'sit', tilt: 0 }; this.scene.add(m);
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
      if (this.time <= 0) { this.time = 0; if (this.st.life) { this.st.life = 0; this.time = 20; this.emit('life'); } else this.end(this.cfg.timeUp ? this.cfg.timeUp(this) : false, 'time'); }
    }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { if (this.combo > 4) this.emit('comboEnd', this.combo); this.combo = 0; } }
    if (!this.cfg.demo && !this.over) { this.idle += dt; if (this.idle > 9) { this.idle = 0; this.puff(this.me.x, .4, this.me.z, 26, ['#d9b38c', '#c9a077', '#efd9bd'], 3, .5 * this.me.r, 4); this.emit('dusty'); } }
    if (this.cap) this.moveCappy(dt); this.moveEvents(dt); this.moveHoles(dt); this.moveObjs(dt); if (this.boss) this.moveBoss(dt); this.moveCats(dt); this.movePicks(dt); this.moveParts(dt); this.objective(dt);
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
      if (h.rt <= 0 || !h.tgt || (h.tgt.st >= 2)) {
        h.rt = .5 + Math.random() * .5; let best = 0, b = null; const sk = h.skill || 1;
        for (const o of this.objs) { if (o.st >= 2 || o.id === 'cork' || o.fit > h.r || o.y > .1 || (h.cappy && !h.ally && !this.fair(o))) continue; const d = Math.hypot(o.x - h.x, o.z - h.z); let v = Math.pow(o.pts, .85) / (d + 1.5 + h.r); if ((h.me || h.ally) && this.cfg.want?.(o)) v *= 6; if (h.ally && (o.spec || o.fit > this.me.r || o.id === this.cfg.ban)) v = 0; if (h.cappy) v /= 7 + this.me.r * 2 + Math.hypot(o.x - this.me.x, o.z - this.me.z); if (h.me && this.cfg.ban === o.id) v = 0; if (v > best) { best = v; b = o; } }
        for (const o of this.holes) if (o !== h && !o.dead) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (o.cappy ? h.me && h.ai && h.r > o.r * 1.14 && d < 10 && !o.ally : !h.cappy && h.r > o.r * 1.14 && d < 14 && Math.random() < .5 * sk) b = o; else if (!o.cappy && !h.ally && o.r > h.r * 1.14 && d < o.r + 5) { if (h.cappy) this.emit('cappyFlee', h); b = { x: clamp(h.x * 2 - o.x, -this.half, this.half), z: clamp(h.z * 2 - o.z, -this.half, this.half) }; break; } }
        if (h.me && this.boss && this.boss.got >= this.boss.need && h.r > this.boss.R * .8) b = this.boss;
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
      const R = this.rOf(h); h.r += (R - h.r) * Math.min(1, 7 * dt); h.gulp = Math.max(0, h.gulp - dt * 5); h.wob = Math.max(0, (h.wob || 0) - dt * 3);
      if (h.plug > 0) { h.plug -= dt; if (h.plug <= 0) this.unplug(h); }
      const vr = h.r * (1 + Math.sin(h.gulp * Math.PI) * .07); h.g.position.set(h.x + Math.sin(this.t * 40) * h.wob * .15, 0, h.z); sizeHole(h.g, vr, this.t); holeU.value[i++].set(h.x, h.z, vr);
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
  unplug(h) { h.plug = 0; if (h.me && this.corkM.visible) { this.corkM.visible = false; this.puff(h.x, 1, h.z, 24, ['#d9a066', '#fff', '#ffe08a'], 7, .3 * h.r, 11); this.shake = .5; this.emit('unplug'); } }
  plug(h, s) { h.plug = Math.max(.6, s * (h.me ? 1 - this.st.block : 1)); }
  dirty() { for (const o of this.objs) o.d = 1; }
  moveObjs(dt) {
    const g = 30 + this.me.r * 8, fitB = 1 + this.st.fit, me = this.me, tch = {}; let shD = false;
    const sK = h => h.cappy ? 1.1 : h.me ? this.st.suck + (this.pow.suckp > 0 ? 1.7 : 0) : .1;
    for (const o of this.objs) {
      if (o.st === 4) { if (o.back != null && (o.back -= dt) <= 0) this.respawn(o); continue; }
      let ch = o.d; o.d = 0;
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
            if (d < Math.max(h.r - o.fit * .3, h.r * .45) && !o.sup) { this.drop(o, h); near = true; break; }
            if (o.sup) continue;
            const over = h.r + o.R * .55 - d; near = true; ch = 1;
            const pull = (over > 0 ? 2.2 + over * 2 : 0) + s * 3.2 * (1 + h.r * .35); o.x -= dx / (d + .01) * pull * dt; o.z -= dz / (d + .01) * pull * dt;
            if (over > 0) { const t = clamp(over / (o.R + .2), 0, .6) * .9; o.rx += ((-dz / d) * t - o.rx) * Math.min(1, 9 * dt); o.rz += ((dx / d) * t - o.rz) * Math.min(1, 9 * dt); }
            if (h.me && this.st.heat) o.heat = Math.max(.7, (o.heat || 1) - dt * .1);
          } else if (h.me && d < h.r + o.R * .6) {
            near = true; ch = 1; const w = Math.sin(this.t * 38 + o.si) * .035; o.rx = w; o.rz = w * .8;
            if (this.st.heat) { o.heat = Math.max(.7, (o.heat || 1) - dt * .12); }
            if (d < h.r * .8 && !(h.plug > 0) && !(this.tbT > this.t)) { this.tbT = this.t + 5; this.emit('toobig', o); }
          }
        }
        if (!near && (o.rx || o.rz) && !o.mv) { o.rx *= 1 - Math.min(1, 8 * dt); o.rz *= 1 - Math.min(1, 8 * dt); if (Math.abs(o.rx) + Math.abs(o.rz) < .01) o.rx = o.rz = 0; ch = 1; }
      } else if (o.st === 1) {     // tumbling
        ch = 1; o.vy -= 30 * dt; o.y += o.vy * dt; o.x = clamp(o.x + o.vx * dt, -this.half + 1, this.half - 1); o.z = clamp(o.z + o.vz * dt, -this.half + 1, this.half - 1); o.rx += o.vz * dt * .6; o.rz -= o.vx * dt * .6;
        if (o.y <= 0) {
          let hit = null; for (const h of this.holes) if (!h.dead && !(h.plug > 0) && o.fit * (o.heat || 1) <= h.r * (h.me ? fitB : 1) && Math.hypot(o.x - h.x, o.z - h.z) < h.r - o.fit * .2) hit = h;
          if (hit) { this.drop(o, hit); o.vy = -4; } else { o.y = 0; if (o.vy < -4) { o.vy *= -.32; o.vx *= .6; o.vz *= .6; } else { o.st = 0; o.vy = o.vx = o.vz = 0; } }
        }
      } else if (o.st === 2) {     // on its way in
        ch = 1; const h = o.h; o.vy -= g * dt; o.y += o.vy * dt; const k = Math.min(1, 7 * dt), lim = Math.max(0, h.r - o.fit * .9); o.x += (h.x - o.x) * k * .7; o.z += (h.z - o.z) * k * .7;
        const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz); if (d > lim) { o.x = h.x + dx / d * lim; o.z = h.z + dz / d * lim; }
        o.rx += o.sx * dt; o.rz += o.sz * dt;
        if (!o.done && o.y < -o.H * .35) { o.done = 1; this.swallow(h, o); }
        if (o.st === 2 && o.y < -(h.r * 2.4 + 2 + o.H)) { o.st = 4; ch = 2; o.back = this.cfg.respawn && !o.spec && !o.bag ? 4 + Math.random() * 8 : null; }
      } else if (o.st === 3) {     // batted by a cat
        ch = 1; o.ft += dt / .65; if (o.ft < 0) { o.y = 0; continue; } const h = this.me; o.x += (h.x - o.x) * Math.min(1, dt * 6); o.z += (h.z - o.z) * Math.min(1, dt * 6); o.y = Math.sin(Math.min(1, o.ft) * Math.PI) * (3 + h.r); o.rx += 9 * dt; if (o.ft >= 1) { if (o.fit <= h.r * fitB && !(h.plug > 0) && !h.dead) { this.drop(o, h); o.vy = -6; } else { o.y = 0; o.st = 0; o.rx = 0; } }
      }
      if (ch) {
        const m = this.types[o.id].m; tch[o.id] = 1;
        if (o.st === 4) { m.setMatrixAt(o.i, ZERO); this.sh.setMatrixAt(o.si, ZERO); shD = true; continue; }
        const e = o.pop >= 1 ? 1 : o.pop <= 0 ? 0 : 1 + 2.7 * Math.pow(o.pop - 1, 3) + 1.7 * Math.pow(o.pop - 1, 2), s = o.s * (o.heat || 1) * e;
        const by = o.bob && o.st === 0 ? .35 + Math.sin(this.t * 4 + o.si) * .2 : 0;
        _m.compose(_p.set(o.x, o.y + by, o.z), _q.setFromEuler(_e.set(o.rx, o.ry, o.rz)), _s.set(s, s, s)); m.setMatrixAt(o.i, _m);
        const sr = o.y < -.1 ? 0 : o.R * 1.3 * e / (1 + o.y * .12); _m.compose(_p.set(o.x + o.H * .1, .03, o.z - o.H * .08), _q.identity(), _s.set(sr, 1, sr)); this.sh.setMatrixAt(o.si, _m); shD = true;
      }
    }
    for (const id in tch) this.types[id].m.instanceMatrix.needsUpdate = true; if (shD) this.sh.instanceMatrix.needsUpdate = true;
  }
  drop(o, h) { o.st = 2; o.h = h; o.vy = Math.min(0, o.vy); const a = Math.atan2(o.z - h.z, o.x - h.x), s = 2.6 + Math.random() * 2; o.sx = -Math.sin(a) * s; o.sz = Math.cos(a) * s; o.done = 0; }
  respawn(o) { let t = 0; const H = this.half - 2 - o.R; do { o.x = (Math.random() * 2 - 1) * H; o.z = (Math.random() * 2 - 1) * H; } while (t++ < 25 && (this.holes.some(h => Math.hypot(h.x - o.x, h.z - o.z) < h.r + o.R + 5) || (o.tier > 3 && this.objs.some(p => p !== o && p.st === 0 && p.tier > 3 && Math.hypot(p.x - o.x, p.z - o.z) < p.R + o.R)))); Object.assign(o, { y: 0, st: 0, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, pop: 0, sup: null, back: null, bag: 0, heat: 1, done: 0, d: 1 }); }
  wander(o, dt) {
    o.wt = (o.wt || 0) - dt; let sp = o.mv; const h = this.me, dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz);
    if (d < h.r + 3.5 + o.R && o.fit < h.r * 1.2) { o.dir = Math.atan2(dz, dx) + Math.sin(this.t * 3 + o.si) * .5; sp *= 2.1 + h.r * .3; if (!o.scr) { o.scr = 1; this.emit('scream', o); } } else if (o.wt <= 0) { o.wt = 1.5 + Math.random() * 3; o.dir += (Math.random() - .5) * 2.4; }
    const H = this.half - 2; o.x += Math.cos(o.dir) * sp * dt; o.z += Math.sin(o.dir) * sp * dt; if (Math.abs(o.x) > H || Math.abs(o.z) > H) { o.x = clamp(o.x, -H, H); o.z = clamp(o.z, -H, H); o.dir = Math.atan2(-o.z, -o.x) + (Math.random() - .5); }
    o.ry = Math.PI / 2 - o.dir; o.rz = Math.sin(this.t * 9 * Math.min(2, sp) + o.si) * .1;
  }
  grow(h, xp) { h.xp += xp * (h.me ? 1 + this.st.grow : 1); let up = 0; while (h.n < 15 && h.xp >= need(h.n + 1) * this.k) { h.n++; up++; } if (up && h.me) { this.emit('grow', h.n); this.puff(h.x, .3, h.z, 22, ['#ffd23f', '#ff5fa2', '#fff', '#5cf2ff'], 5 + h.r * 2, .22 * h.r, 6); } }
  bump(n = 1) { this.combo += n; this.comboT = 1.7 * (1 + this.st.combo); if (this.combo > this.n.best) this.n.best = this.combo; }
  swallow(h, o) {
    h.gulp = 1;
    if (h.cappy) { h.got++; if (h.ally) { o.st = 3; o.ft = 0; o.y = 0; } else { o.bag = 1; h.bag.push(o); } this.emit('cappyCount', h, o); return; }
    if (!h.me) { if (!o.spec) { const band = clamp((this.me.pts + 150) / (h.pts + 1) * (.55 + .5 * (h.skill || .7)), .2, 1.1); this.grow(h, o.pts * band); h.pts += Math.max(1, Math.round(o.pts * band)); } else o.back = 5; return; }
    this.idle = 0;
    if (o.id === 'cork') { this.n.corks = (this.n.corks || 0) + 1; this.plug(h, 5); this.corkM.visible = true; this.emit('plug'); return; }
    let mul = 1; if (this.st.dbl && Math.random() < this.st.dbl) mul = 2;
    this.recent.push(o); if (this.recent.length > 40) this.recent.shift();
    this.bump(); if (!o.spec) { this.n.ate++; this.n.kg += OBJ[o.id][2]; if (o.tier >= 5) this.n.big++; }
    const pts = Math.round(o.pts * mul * (1 + Math.min(this.combo, 60) * .02)); this.n.pts += pts; h.pts += o.pts * mul; if (!this.over) this.grow(h, o.pts * mul);
    if (o.tier >= 5) this.shake = Math.min(1, .25 * (o.tier - 3)); if (o.tier >= 3) this.puff(o.x, .3, o.z, 5 + o.tier * 2, ['#fff', '#ffe08a', '#ffc2d9'], 3 + h.r, .14 * h.r, 5);
    if (this.boss && o.id === 'butter' && this.boss.got < this.boss.need) { this.boss.got++; this.emit('butter', this.boss); }
    this.emit('swallow', o, pts); this.cfg.onEat?.(this, o, pts);
  }
  moveBoss(dt) {
    const b = this.boss, h = this.me; if (b.st === 'gone') return;
    const target = 8 - (8 - 3.1) * b.got / b.need; b.R += (target - b.R) * Math.min(1, 3 * dt); const fit = b.R * .92, d = Math.hypot(b.x - h.x, b.z - h.z), can = b.got >= b.need && h.r >= fit; b.can = can; b.fit = fit;
    if (b.st === 'fall') { b.vy -= (18 + h.r * 5) * dt; b.y += b.vy * dt; b.x += (h.x - b.x) * Math.min(1, 5 * dt); b.z += (h.z - b.z) * Math.min(1, 5 * dt); b.tilt += dt * .9; this.shake = .4; if (b.y < -h.r * 2.4 - 12) { b.st = 'gone'; b.m.visible = false; this.n.boss = 1; this.emit('bossDown', b); this.end(true, 'boss'); } }
    else if (can && d < h.r * .6 && b.y <= 0) { b.st = 'fall'; b.vy = 0; this.slow = 1.6; b.s.visible = false; this.emit('bossFall', b); }
    else {
      b.t -= dt;
      if (b.st === 'sit' && b.t <= 0) { b.st = 'hop'; const a = Math.atan2(h.z - b.z, h.x - b.x) + (Math.random() - .5) * 1.4 + (b.got >= b.need ? Math.PI : 0), L = 5 + Math.random() * 4, H = this.half - b.R * .7; b.sx = (clamp(b.x + Math.cos(a) * L, -H, H) - b.x) / .8; b.sz = (clamp(b.z + Math.sin(a) * L, -H, H) - b.z) / .8; b.vy = 12; }
      if (b.st === 'hop') { b.vy -= 30 * dt; b.y += b.vy * dt; b.x += b.sx * dt; b.z += b.sz * dt; if (b.y <= 0) { b.y = 0; b.st = 'sit'; b.t = 1.8 + Math.random() * 1.6; this.shake = .7; this.puff(b.x, .3, b.z, 22, ['#d9c7a5', '#fff'], 9, .6, 4); this.emit('stomp'); if (d < h.r * .5 + b.R * .7 && !can) { this.plug(h, 1.3); const a = Math.atan2(h.z - b.z, h.x - b.x); h.vx = Math.cos(a) * 26; h.vz = Math.sin(a) * 26; this.emit('squash', b); } } }
    }
    const s = b.R / b.base, sq = b.st === 'sit' ? 1 + Math.sin(this.t * 3) * .015 : 1; b.m.scale.set(s, s * sq, s); b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.tilt, Math.atan2(h.x - b.x, h.z - b.z) * .35, b.st === 'hop' ? Math.sin(this.t * 14) * .06 : 0); b.s.position.x = b.x; b.s.position.z = b.z; b.s.scale.setScalar(b.R * 1.25); b.m.material.emissive.setRGB(.25 * b.got / b.need, .18 * b.got / b.need, 0);
  }
  moveCats(dt) {
    const h = this.me;
    for (const c of this.cats) {
      if (this.ev.zoom > 0 && c.st !== 'plug') { this.zoom(c, dt); continue; }
      const S = .62 + h.r * .5, u = c.g.userData, d = Math.hypot(c.x - h.x, c.z - h.z), pal = c.lvl > 0; c.t -= dt; c.cd -= dt; let sit = c.st === 'sit' || c.st === 'plug', walk = 0;
      if (c.st === 'plug') { c.x = h.x; c.z = h.z; if (!(h.plug > 0)) { c.st = 'go'; c.t = 2.2; c.a = Math.random() * TAU; c.hop = 1; c.cd = 12 + Math.random() * 10; this.emit('catOff', c); } }
      else if (c.st === 'go' || c.st === 'walk') {
        if (c.st === 'walk') c.a = Math.atan2(c.tz - c.z, c.tx - c.x); const sp = (c.st === 'go' ? 9 : 2.6) * (.6 + h.r * .35); c.x += Math.cos(c.a) * sp * dt; c.z += Math.sin(c.a) * sp * dt; walk = 1;
        if (c.t <= 0 || (c.st === 'walk' && Math.hypot(c.tx - c.x, c.tz - c.z) < .5)) { c.st = 'sit'; c.t = 2 + Math.random() * 4; if (Math.random() < .3) this.emit('catIdle', c); }
      } else if (c.t <= 0) { c.st = 'walk'; c.t = 6; const a = Math.random() * TAU, r = (3 + Math.random() * 5) * (1 + h.r * .5); c.tx = h.x + Math.cos(a) * r; c.tz = h.z + Math.sin(a) * r; }
      const H = this.half - 1; c.x = clamp(c.x, -H, H); c.z = clamp(c.z, -H, H);
      if (c.st !== 'plug' && !this.over && !this.st.nocat && !this.cfg.demo && c.st !== 'go' && d < h.r * .75 && !(h.plug > 0) && !h.dead) {
        if (c.cd <= 0 && (!pal || Math.random() < .15)) { c.st = 'plug'; this.plug(h, 2.1); this.emit('catPlug', c); } else { c.st = 'go'; c.t = 1; c.hop = 1; c.a = Math.atan2(c.z - h.z, c.x - h.x); }
      }
      if (pal && !this.over) { c.ab -= dt; if (c.ab <= 0) this.catHelp(c); }
      c.hop = Math.max(0, c.hop - dt * 1.7); const y = Math.sin(c.hop * Math.PI) * 2.2 * S + (c.st === 'plug' ? .1 : 0);
      u.W.visible = !sit; u.S.visible = sit; u.T.position.set(0, sit ? .35 : .9, sit ? -.6 : -.85); u.T.rotation.x = sit ? -1.2 : -.45; u.T.rotation.z = Math.sin(this.t * 3 + c.x) * .35;
      c.g.scale.setScalar(c.st === 'plug' ? h.r * .85 : S); c.g.position.set(c.x, y + (walk ? Math.abs(Math.sin(this.t * 11)) * .12 * S : 0), c.z); c.g.rotation.x = 0; c.g.rotation.y = sit ? Math.sin(this.t * .6 + c.t * 0) * .3 : Math.PI / 2 - c.a; c.g.rotation.z = walk ? Math.sin(this.t * 11) * .07 : 0;
    }
  }
  catHelp(c) {
    const h = this.me, near = this.objs.filter(o => o.st === 0 && !o.sup && o.id !== 'cork' && o.id !== this.cfg.ban && o.fit <= h.r * .95 && Math.hypot(o.x - h.x, o.z - h.z) < 16 + h.r * 3); if (!near.length || h.plug > 0 || h.dead) { c.ab = 2; return; }
    if (c.i === 0) { near.sort((a, b) => b.pts - a.pts); near.slice(0, 1 + Math.floor(c.lvl / 2)).forEach(o => { o.st = 3; o.ft = 0; }); c.ab = 11 - c.lvl; this.emit('catHelp', c, 'bat'); }
    else { const w = near.filter(o => this.cfg.want?.(o)), pick = (w.length ? w : near.filter(o => o.spec).concat(near)).slice(0, 1 + Math.floor(c.lvl / 3)); pick.forEach(o => { o.st = 3; o.ft = 0; }); c.ab = 13 - c.lvl; this.emit('catHelp', c, 'fetch'); }
    c.hop = 1; c.st = 'sit'; c.t = 1.5;
  }
  movePicks(dt) {
    const h = this.me;
    for (let i = this.picks.length; i--;) { const p = this.picks[i]; p.g.rotation.y += dt * 2; p.g.position.y = 1.3 + Math.sin(this.t * 3 + i) * .25; const s = 1 + h.r * .22; p.g.scale.setScalar(s); if (!h.dead && !this.cfg.demo && Math.hypot(p.x - h.x, p.z - h.z) < h.r + .8 * s) { this.scene.remove(p.g); this.picks.splice(i, 1); this.puff(p.x, 1, p.z, 16, ['#fff', '#ffd23f'], 6, .3); this.power(p.kind); } }
  }
  power(k) { this.emit('power', k); if (k === 'queef') return this.queef(); this.pow[k] = 8; }
  queef(auto) {
    const h = this.me; this.shake = .9; this.puff(h.x, .5, h.z, 60, ['#f3f0d7', '#dfe8b0', '#fff', '#cfe3a0'], 13 + h.r * 3, .35 + .3 * h.r, 7); this.emit('queef', auto);
    for (const o of this.objs) if (o.st === 0) { const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz), R = 6 + h.r * 3.2; if (d < R) { o.sup = null; if (o.id === 'cork' || o.id === this.cfg.ban) { o.st = 1; o.vy = 8; o.vx = dx / (d + .1) * 9; o.vz = dz / (d + .1) * 9; } else if (o.fit <= h.r) { o.st = 3; o.ft = -d / R * .5; } else { o.st = 1; o.vy = 6; } } }
    if (h.plug > 0) h.plug = .01; for (const r of this.holes) if (r !== h && !r.dead) { const dx = r.x - h.x, dz = r.z - h.z, d = Math.hypot(dx, dz); if (d < 14) { r.vx += dx / d * 30; r.vz += dz / d * 30; } }
  }
  /* ---------- Count Cappy ---------- */
  fair(o, ally) { return !o.spec && o.id !== this.cfg.ban && (ally ? o.fit <= this.me.r : !this.cfg.want?.(o)); }     // he never nicks what she needs
  summon(ally, rim) {
    if (this.cap || this.over || this.holes.length > 7) return false; const m = this.me, a = Math.random() * TAU, H = this.half * .8; let x = m.x + Math.cos(a) * (13 + m.r * 2.5), z = m.z + Math.sin(a) * (13 + m.r * 2.5); if (Math.abs(x) > H) x = 2 * m.x - x; if (Math.abs(z) > H) z = 2 * m.z - z;
    const h = this.cap = this.addHole({ name: 'Count Cappy', cappy: 1, ally, skill: .75, rim, x: clamp(x, -H, H), z: clamp(z, -H, H) }); h.n = clamp(m.n, 1, 13); h.r = .1; h.safe = this.t + (ally ? 1e9 : 5); h.bag = []; h.got = 0; h.life = ally ? 26 : 38; h.cm = makeCappy(); h.a = 0; this.scene.add(h.cm); this.emit('cappyIn', h); return true;
  }
  moveCappy(dt) {
    const h = this.cap; if (h.gone) { this.scene.remove(h.g, h.cm); this.holes.splice(this.holes.indexOf(h), 1); holeU.value[this.holes.length].set(0, 0, 0); this.cap = null; this.emit('cappyGone'); return; }
    if (!this.over) h.life -= dt; if (h.life <= 0 && !h.bye) { h.bye = 1; this.emit('cappyOut', h); }
    if (h.bye) { h.bye += dt; if (h.bye > 2) { this.puff(h.x, 1, h.z, 34, ['#6a2c8e', '#1d1424', '#c21f3a', '#fff'], 7, .5 * h.r, 8); this.spill(h.bag, h.x, h.z, h.r); h.gone = 1; } }
    const v = Math.hypot(h.vx, h.vz), s = h.r * .5; if (v > .4) { let d = Math.atan2(h.vx, h.vz) - h.a; d = Math.atan2(Math.sin(d), Math.cos(d)); h.a += d * Math.min(1, 6 * dt); }
    h.cm.position.set(h.x + Math.sin(this.t * 47) * .03 * s, h.r * .12 + Math.abs(Math.sin(this.t * 5)) * .16 * s, h.z); h.cm.rotation.set(Math.min(.16, v * .015), h.a, Math.sin(this.t * 6) * .05); h.cm.scale.setScalar(s * (1 + h.gulp * .1)); h.cm.userData.flap(this.t, Math.min(1, v / 8));
    if (v > 1 && Math.random() < dt * 9) this.puff(h.x - Math.sin(h.a) * h.r, .3, h.z - Math.cos(h.a) * h.r, 1, ['#d9c7a5', '#b7a8c9'], 1, .25 * h.r, 2);
  }
  spill(list, x, z, r) { for (const o of list) { const a = Math.random() * TAU, v = r * .7 + 2 + Math.random() * 7; o.bag = 0; Object.assign(o, { st: 1, x, z, y: .4, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 13 + Math.random() * 6, back: null, done: 0, sup: null, pop: 1, rx: 0, rz: 0 }); } }
  eatCappy(h) {     // she gets him, and everything he had up him
    const m = this.me; h.gone = 1; h.dead = 9; m.gulp = 1; h.cm.visible = false; this.n.eatRival++; this.bump(5); this.grow(m, 20 + h.got * 2, 0); this.puff(h.x, 1, h.z, 60, ['#6a2c8e', '#c21f3a', '#ffd23f', '#f58a1f'], 10, .4 * h.r, 10); this.shake = 1; this.slow = 1;
    const fit = h.bag.filter(o => o.fit <= m.r * (1 + this.st.fit)), rest = h.bag.filter(o => !fit.includes(o)); fit.forEach((o, i) => { o.bag = 0; Object.assign(o, { st: 3, ft: -Math.min(3, i * .07), x: h.x, z: h.z, y: 0, back: null, done: 0, pop: 1 }); }); this.spill(rest, h.x, h.z, h.r); this.emit('cappyEaten', h);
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
    const m = this.me, S = .62 + m.r * .5, u = c.g.userData, H = this.half - 2; c.zt = (c.zt || 0) - dt; if (c.zt <= 0) { c.zt = .5 + Math.random() * .6; const d = 5 + m.r * 5; c.a = Math.atan2(clamp(m.z + (Math.random() * 2 - 1) * d, -H, H) - c.z, clamp(m.x + (Math.random() * 2 - 1) * d, -H, H) - c.x); }
    const sp = 17 + m.r * 5; c.x = clamp(c.x + Math.cos(c.a) * sp * dt, -H, H); c.z = clamp(c.z + Math.sin(c.a) * sp * dt, -H, H); c.st = 'sit'; c.t = 2; c.cd = Math.max(c.cd, 4);
    for (const o of this.objs) if (o.st === 0 && o.tier < 6 && !o.spec && Math.abs(o.x - c.x) < o.R + S && Math.abs(o.z - c.z) < o.R + S) { o.st = 1; o.sup = null; o.vy = 5 + Math.random() * 5; o.vx = Math.cos(c.a) * 6; o.vz = Math.sin(c.a) * 6; }
    u.W.visible = true; u.S.visible = false; u.T.position.set(0, .9, -.85); u.T.rotation.set(.3, 0, Math.sin(this.t * 20) * .3); c.g.scale.setScalar(S); c.g.position.set(c.x, Math.abs(Math.sin(this.t * 16)) * .7 * S, c.z); c.g.rotation.set(Math.sin(this.t * 32) * .2, Math.PI / 2 - c.a, 0); if (Math.random() < dt * 20) this.puff(c.x, .2, c.z, 1, ['#fff', '#d9c7a5'], 2, .3 * S, 2);
  }
  moveParts(dt) { this.ps.forEach((p, i) => { if (p.l <= 0) return; p.l -= dt * p.d; p.vy -= 11 * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += p.vz * dt; if (p.l <= 0) this.pm.setMatrixAt(i, ZERO); else { const s = p.s * Math.min(1, p.l * 2); this.pm.setMatrixAt(i, _m.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); } }); this.pm.instanceMatrix.needsUpdate = true; }
  objective(dt) { if (this.over || this.cfg.demo) return; const r = this.cfg.check?.(this, dt); if (r === 'fail') this.end(false, 'fail'); else if (r) this.end(true, 'goal'); }
  end(win, why) { if (this.over) return; this.over = true; this.emit('end', win, why); }
  render(dt) {
    const h = this.me, c = this.stage.cam, asp = this.stage.w / this.stage.h; this.camR += (h.r - this.camR) * Math.min(1, 2.2 * dt); this.shake = Math.max(0, this.shake - dt * 1.8);
    const z = (this.cfg.demo ? 1.25 : 1) * (asp < 1 ? 1.32 : asp < 1.4 ? 1.1 : 1), D = (10.5 + this.camR * 6.6) * z, s = this.shake * this.shake * .5 * (1 + this.camR * .3), tx = h.x + (this.cfg.offX || 0) * D, tz = h.z + (this.cfg.offZ || 0) * D;
    this.cx = this.cx == null ? tx : this.cx + (tx - this.cx) * Math.min(1, 9 * dt); this.cz = this.cz == null ? tz : this.cz + (tz - this.cz) * Math.min(1, 9 * dt);
    c.position.set(this.cx + (Math.random() - .5) * s, D * .95, this.cz + D * .56 + (Math.random() - .5) * s); c.lookAt(this.cx, 0, this.cz);
    viewU.uCam.value.copy(c.position); viewU.uTgt.value.set(h.x, 0, h.z); viewU.uRad.value = h.r * 1.5 + 1.4;
    if (this.ev.dim != null) { const k = 1 - this.ev.dim * .84; this.hemi.intensity = (this.dark ? .22 : 1.7) * k; this.sun.intensity = (this.dark ? .05 : 1.75) * k; }
    if (this.lamp) { this.lamp.position.set(h.x, 2.5 + h.r * 1.4, h.z); this.lamp.intensity = 26 + h.r * h.r * 22; }
    if (this.corkM.visible) { const k = h.r / .8 * .95; this.corkM.scale.setScalar(k); this.corkM.position.set(h.x + Math.sin(this.t * 40) * h.wob * .2, -.7 * h.r, h.z); this.corkM.rotation.z = Math.sin(this.t * 22) * .12 * (.4 + h.wob); }
    // arrow round the rim pointing at the next thing she needs
    let best = null, bd = 1e9; if (this.cfg.want && !this.over && !h.dead) { for (const o of this.objs) if (o.st < 2 && this.cfg.want(o)) { const d = Math.hypot(o.x - h.x, o.z - h.z) * (o.fit > h.r ? 3 : 1); if (d < bd) { bd = d; best = o; } } if (!best && this.boss?.got >= this.boss?.need) best = this.boss; }
    this.arrow.visible = !!best && !this.cfg.noArrow; if (this.arrow.visible) { const a = Math.atan2(best.z - h.z, best.x - h.x), r = h.r * 1.35 + .5 + Math.sin(this.t * 6) * .1; this.arrow.position.set(h.x + Math.cos(a) * r, .35, h.z + Math.sin(a) * r); this.arrow.rotation.y = Math.PI / 2 - a; this.arrow.scale.setScalar(.6 + h.r * .45); }
    this.stage.r.render(this.scene, c);
  }
  screen(x, y, z) { _p.set(x, y, z).project(this.stage.cam); return [(_p.x + 1) / 2 * this.stage.w, (1 - _p.y) / 2 * this.stage.h]; }
  rank() { return this.holes.filter(h => !h.cappy).sort((a, b) => b.pts - a.pts); }
  dispose() { this.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material) o.material.dispose(); if (o.geometry && !o.geometry.userData?.tier) o.geometry.dispose(); }); this.gtex.dispose(); this.shT.dispose(); this.scene.background?.dispose?.(); }
}
