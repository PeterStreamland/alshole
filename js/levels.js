// Turns "level 37" into an actual round: what is on the map, what she has to do, how long she has.
import { WORLDS, TWISTS, BANNED } from './worlds.js';
import { OBJ } from './objects.js';
import { rng } from './game.js';
import { RIVALS, RIMS } from './lines.js';
export const N = WORLDS.length * 10;
const sh = (a, r) => { a = [...a]; for (let i = a.length; --i > 0;) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const rims = r => sh(RIMS.slice(1, 20), r);

export function campaign(L) {
  const lap = Math.floor(L / N), i = L % N, wi = Math.floor(i / 10), sub = i % 10, w = WORLDS[wi], [type, title] = w.levels[sub], r = rng(L * 7919 + 13), hard = wi + lap * 5;
  let tw = []; if (lap > 0 || (wi >= 2 && [3, 5, 7].includes(sub) && r() < .75)) tw.push(sh(Object.keys(TWISTS), r)[0]); if (lap > 1) tw.push(sh(Object.keys(TWISTS), r)[0]);
  tw = tw.filter((t, k) => tw.indexOf(t) === k && !(type === 'dark' && t === 'dark') && !(['quick', 'boss'].includes(type) && t === 'express') && !(type === 'boss' && t === 'giant') && !(type === 'size' && t === 'giant'));
  return round({ mode: 'campaign', L, w, type, title, q: Math.min(1, .5 + sub * .035 + wi * .02), seed: L * 101 + 7, hard, tw, corks: wi >= 1 && type !== 'boss' ? 1 + (hard > 5 ? 1 : 0) + (hard > 10 ? 1 : 0) : 0 });
}
export function round(o) {
  const { w, type, q, hard = 3, tw = [] } = o, r = rng(o.seed + 5), T = t => w.items.filter(i => OBJ[i][1] === t), n = t => Math.max(1, Math.round([0, 150, 105, 78, 48, 26, 11, 5][t] * q / (T(t).length || 1)));
  const twist = Object.assign({}, ...tw.map(t => TWISTS[t])), G = { type, items: [], pct: 0 }, ex = { mystery: r() < .75 ? 1 : 0, treat: 2 + (r() * 2 | 0) }; if (o.corks) ex.cork = o.corks;
  const cfg = { ...o, world: w, twist, goal: G, extras: ex }; const ez = 1 - Math.min(.32, hard * .022), tm = s => Math.round(s * ez * (twist.time || 1));
  const need = (id, f) => ({ id, n: Math.max(1, Math.round(f)), got: 0 }), ban = BANNED[w.id];
  const list = big => { const a = []; const one = (t, f) => { const c = sh(T(t).filter(x => !(type === 'avoid' && x === ban)), r)[0]; if (c) a.push(need(c, n(t) * f)); }; one(1, .5); one(2, .5); one(3, .55); one(4, .6); one(5, .55); if (big) one(6, .5); return a.slice(o.L != null && o.L < 1 ? 0 : 0, o.L === 0 ? 3 : 9); };
  const eatList = (g, ob) => { const it = G.items.find(i => i.id === ob.id && i.got < i.n); if (it) { it.got++; return it; } };
  const listDone = () => G.items.every(i => i.got >= i.n);
  cfg.want = ob => G.items.some(i => i.id === ob.id && i.got < i.n);
  switch (type) {
    case 'collect': case 'dark': G.items = list(q > .7); cfg.time = tm(o.L === 0 ? 110 : type === 'dark' ? 165 : 150); cfg.onEat = eatList; cfg.check = listDone; cfg.dark = type === 'dark'; break;
    case 'avoid': G.items = list(q > .7); cfg.ban = G.ban = ban; cfg.time = tm(165); cfg.onEat = (g, ob) => { if (ob.id === ban) { g.time = Math.max(1, g.time - 8); g.n.banned++; g.combo = 0; g.emit('banned', ob); } else eatList(g, ob); }; cfg.check = listDone; break;
    case 'order': { const seq = [1, 2, 1, 3, 2, 3, 4, ...(q > .65 ? [3, 5] : [4])]; G.items = seq.map(t => need(sh(T(t), r)[0], 1)).filter((x, i, a) => !i || a[i - 1].id !== x.id); const cur = () => G.items.find(i => !i.got); G.cur = cur; cfg.want = ob => cur()?.id === ob.id; cfg.onEat = (g, ob) => { const c = cur(); if (c?.id === ob.id) c.got = 1; }; cfg.check = listDone; cfg.respawn = true; cfg.time = tm(135); break; }
    case 'seek': G.items = ['remote', 'keys', 'scissors'].map(i => need(i, 1)); for (const i of G.items) ex[i.id] = 1; cfg.onEat = eatList; cfg.check = listDone; cfg.noArrow = true; cfg.time = tm(150); break;
    case 'treats': G.items = [need('treat', 9)]; ex.treat = 11; cfg.onEat = eatList; cfg.check = listDone; cfg.time = tm(125); break;
    case 'herd': { const m = sh(w.items.filter(i => OBJ[i][5]?.mv), r); G.items = m.map(id => need(id, n(OBJ[id][1]) * .85)); cfg.onEat = eatList; cfg.check = listDone; cfg.time = tm(150); break; }
    case 'size': G.size = 9 + (q > .65 ? 1 : 0) + (q > .85 ? 1 : 0); cfg.check = g => g.me.n >= G.size; cfg.time = tm(130); break;
    case 'clear': G.pct = q > .8 ? .65 : .7; cfg.check = g => g.n.ate / g.n.total >= G.pct; cfg.time = tm(150); break;
    case 'combo': G.combo = 28 + Math.min(18, hard); G.hits = 0; G.want = 3; cfg.onEat = g => { if (g.combo >= G.combo) { G.hits++; g.emit('comboHit', G); g.combo = 0; } }; cfg.check = () => G.hits >= G.want; cfg.time = tm(120); break;
    case 'ration': G.left = 75; G.pts = Math.round(1150 * Math.max(.6, q)); G.got = 0; cfg.onEat = (g, ob) => { if (!ob.spec) { G.left--; G.got += ob.pts; } }; cfg.check = () => G.got >= G.pts ? true : G.left <= 0 ? 'fail' : null; cfg.time = tm(130); break;
    case 'exact': G.lo = 1500 * q; G.hi = 1640 * q; G.got = 0; G.t = 0; cfg.onEat = (g, ob) => { if (ob.spec) return; G.got += ob.pts; G.t = 0; if (G.got > G.hi) { G.got *= .72; g.emit('burp'); } }; cfg.check = (g, dt) => { if (G.got >= G.lo && G.got <= G.hi) { G.t += dt; return G.t >= 2 ? true : null; } G.t = 0; return null; }; cfg.time = tm(130); break;
    case 'rival': cfg.rivals = [{ name: { pub: 'Debbie From Darts', street: 'Pothole on the A38', seaside: 'Moist Margaret', fete: 'The WI', london: 'Sinkhole Sharon', canyon: 'The Other Hole', space: 'An Actual Black Hole', galaxy: 'A Black Hole' }[w.id] || RIVALS[0], skill: Math.min(1.25, .55 + hard * .035), rim: rims(r)[0] }]; cfg.time = 80; cfg.respawn = true; cfg.timeUp = g => g.me.pts > g.holes[1].pts; break;
    case 'quick': G.n = Math.round(170 + 80 * q); cfg.check = g => g.n.ate >= G.n; cfg.time = 16; cfg.onEat = (g, ob) => { g.time = Math.min(20, g.time + (.17 + ob.tier * .11) * (1 - Math.min(.3, hard * .02))); }; break;
    case 'boss': cfg.boss = w.boss; cfg.butter = 7; ex.butter = 11; cfg.want = (ob) => ob.id === 'butter'; cfg.onEat = () => {}; cfg.time = tm(160); break;
  }
  cfg.time0 = cfg.time; return cfg;
}
export const arena = (seed, wi, hard) => { const r = rng(seed); const nm = sh(RIVALS, r), rm = rims(r); return { mode: 'arena', world: WORLDS[wi], seed, q: 1, time: 120, time0: 120, respawn: true, growK: .8, extras: { mystery: 1, treat: 2, cork: 3 }, twist: {}, goal: { type: 'arena' }, rivals: nm.slice(0, 6).map((name, i) => ({ name, skill: .45 + i * .09 + hard * .06, rim: rm[i] })), timeUp: g => g.rank()[0] === g.me }; };
export const zen = (seed, wi) => ({ mode: 'zen', world: WORLDS[wi], seed, q: .85, gm: 1.2, time: null, extras: { mystery: 1, treat: 3 }, twist: {}, goal: { type: 'zen' }, check: g => g.n.ate >= g.n.total, want: null });
export const runs = (seed, depth, perks) => { const r = rng(seed + depth), wi = depth % WORLDS.length, tw = depth >= 3 ? [sh(Object.keys(TWISTS).filter(k => k !== 'express'), r)[0]] : []; const cfg = { mode: 'runs', world: WORLDS[wi], seed: seed + depth, depth, q: .85, respawn: true, growK: .6 + Math.min(.5, depth * .04), extras: { mystery: 1, treat: 2, cork: 1 + Math.min(4, depth) }, tw, twist: Object.assign({}, ...tw.map(t => TWISTS[t])), goal: { type: 'runs', size: 11 } };
  cfg.onEat = (g, ob) => { const s = g.st; let t = (.12 + Math.pow(ob.tier, 1.3) * .1) * Math.pow(.86, depth); if (ob.tier >= 4) t *= 1 + (s.bigT || 0); if (ob.tier <= 2) t *= 1 + (s.smallT || 0); g.time = Math.min(60, g.time + t); }; cfg.check = g => g.me.n >= cfg.goal.size; return cfg; };
export const daily = day => { let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) | 0; h = Math.abs(h); const r = rng(h), tw = sh(Object.keys(TWISTS), r).slice(0, 2); return { mode: 'daily', world: WORLDS[h % WORLDS.length], seed: h, q: 1, time: 75, time0: 75, respawn: true, extras: { mystery: 1, treat: 2, cork: 2 }, tw, twist: Object.assign({}, ...tw.map(t => TWISTS[t]), { time: 1 }), goal: { type: 'daily', medals: [1500, 3500, 7000] }, timeUp: g => g.n.pts >= 1500 }; };
