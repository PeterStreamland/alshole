// Turns "level 37" into an actual round: what is on the map, what she has to do, how long she has.
import { WORLDS, TWISTS, BANNED, PAINT, areas, opens } from './worlds.js';
import { OBJ } from './objects.js';
import { rng, need as xpNeed } from './game.js';
import { RIVALS, RIMS } from './lines.js';
export const N = WORLDS.length * 10;
const sh = (a, r) => { a = [...a]; for (let i = a.length; --i > 0;) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const rims = r => sh(RIMS.slice(1, 20), r);

// The great big stuff is held back. The kitchen starts with things you could lift, and each level lets something bigger through the door.
const maxT = L => L < 2 ? [4, 5, 5, 5] : L < 5 ? [4, 5, 6, 6] : L < 9 ? [5, 5, 6, 6] : L < 15 ? [5, 6, 6, 7] : L < 23 ? [6, 6, 7, 7] : L < 33 ? [6, 7, 7, 7] : null;

export function campaign(L) {
  const lap = Math.floor(L / N), i = L % N, wi = Math.floor(i / 10), sub = i % 10, w = WORLDS[wi], [type, title] = w.levels[sub], r = rng(L * 7919 + 13), hard = wi + lap * 5;
  let tw = []; if (lap > 0 || (wi >= 2 && [3, 5, 7].includes(sub) && r() < .75)) tw.push(sh(Object.keys(TWISTS), r)[0]); if (lap > 1) tw.push(sh(Object.keys(TWISTS), r)[0]);
  tw = tw.filter((t, k) => tw.indexOf(t) === k && !(type === 'dark' && t === 'dark') && !(['quick', 'boss', 'ration'].includes(type) && t === 'express') && !(type === 'boss' && t === 'giant') && !(type === 'size' && t === 'giant') && !(['rival', 'ration', 'exact', 'quick'].includes(type) && ['fire', 'slippery', 'bouncy'].includes(t)));
  const r3 = rng(L * 31 + 99); if (wi + lap > 0 && [1, 2, 4, 6, 8].includes(sub) && !['ration', 'exact', 'quick', 'rival'].includes(type) && !tw.includes('dark') && r3() < .55) tw = ['fire'];
  // how far out it goes: the further through the game, the bigger the map
  const rings = L === 0 ? 2 : wi + lap >= 3 && type !== 'boss' ? 4 : 3, k0 = opens(w, sub), nx = WORLDS[(wi + 1) % 14], pv = WORLDS[(wi + 13) % 14];
  // Every area is a different set of things, so nothing turns up again blown up to a bigger size. Two from here, then two from next door. A boss is always met on its own ground. Past the end of everything, it's somebody's kitchen.
  return round({ mode: 'campaign', maxT: maxT(L), rings, ringWorlds: areas(type !== 'boss' ? [[w, k0], [w, k0 + 1], [nx, sub], [nx, sub + 1]] : wi ? [[pv, 0], [w, k0 + 1], [w, k0]] : [[w, 0], [w, 1], [w, 2]]), next: nextPart, per: wi + lap ? 2 : 1, L, w, type, title, q: Math.min(1, .5 + sub * .035 + wi * .02), seed: L * 101 + 7, hard, tw, corks: wi >= 1 && type !== 'boss' ? 1 + (hard > 5 ? 1 : 0) + (hard > 10 ? 1 : 0) : 0 });
}
// the most of any one thing she's ever asked for, by how big it is
const CAP = [0, 18, 13, 11, 9, 6, 4, 3];
export function round(o) {
  const { w, type, q, hard = 3, tw = [] } = o, r = rng(o.seed + 5), iw = o.ringWorlds?.[0] || w, T = t => t > (o.maxT?.[0] || 7) ? [] : iw.items.filter(i => OBJ[i][1] === t), n = t => Math.max(1, Math.round([0, 150, 105, 78, 48, 26, 11, 5][t] * q / (T(t).length || 1)));
  const twist = Object.assign({}, ...tw.map(t => TWISTS[t])), G = { type, items: [], pct: 0 }, ex = { mystery: r() < .75 ? 1 : 0, treat: 2 + (r() * 2 | 0) }; if (o.corks) ex.cork = o.corks;
  const cfg = { ...o, world: w, twist, goal: G, extras: ex, type }; if (type === 'boss') { G.type = 'collect'; cfg.boss = w.boss; cfg.needAll = true; cfg.butter = 7; cfg.ringExtras = { [o.rings - 1]: { butter: 11 } }; } else cfg.ringExtras = { [1 + (o.seed % Math.max(1, o.rings - 1))]: { treat: 11 } }; const ez = 1 - Math.min(.22, hard * .015), tm = s => Math.round(s * 1.9 * ez * (twist.time || 1));
  const need = (id, f) => ({ id, n: Math.max(1, Math.round(Math.min(f, CAP[OBJ[id][1]]))), got: 0 }), ban = BANNED[w.id];
  const list = big => { const a = []; const one = (t, f) => { const c = sh(T(t).filter(x => !(type === 'avoid' && x === ban)), r)[0]; if (c) a.push(need(c, n(t) * f)); }; one(1, .5); one(2, .5); one(3, .55); one(4, .6); one(5, .55); if (big) one(6, .5); return a.slice(o.L != null && o.L < 1 ? 0 : 0, o.L === 0 ? 3 : 9); };
  const eatList = (g, ob) => { const it = G.items.find(i => i.id === ob.id && i.got < i.n); if (it) { it.got++; return it; } };
  const listDone = () => G.items.every(i => i.got >= i.n);
  cfg.want = ob => G.items.some(i => i.id === ob.id && i.got < i.n);
  switch (type) {
    case 'boss': case 'collect': case 'dark': G.items = list(q > .7); cfg.time = tm(o.L === 0 ? 130 : type === 'dark' ? 200 : 170); cfg.onEat = eatList; cfg.check = listDone; cfg.dark = type === 'dark'; break;
    case 'avoid': G.items = list(q > .7); for (const i of G.items) i.n = Math.ceil(i.n * .6); cfg.ban = G.ban = ban; cfg.time = tm(205); cfg.onEat = (g, ob) => { if (ob.id === ban) { g.time = Math.max(1, g.time - 5); g.n.banned++; g.combo = 0; g.emit('banned', ob); } else eatList(g, ob); }; cfg.check = listDone; break;
    case 'order': { const seq = [1, 2, 1, 3, 2, 3, 4, ...(q > .65 ? [3, 5] : [4])]; G.items = seq.filter(t => T(t).length).map(t => need(sh(T(t), r)[0], 1)).filter((x, i, a) => !i || a[i - 1].id !== x.id); const cur = () => G.items.find(i => !i.got); G.cur = cur; cfg.want = ob => cur()?.id === ob.id; cfg.onEat = (g, ob) => { const c = cur(); if (c?.id === ob.id) c.got = 1; }; cfg.check = listDone; cfg.time = tm(135); break; }
    case 'seek': G.items = ['remote', 'keys', 'scissors'].map(i => need(i, 1)); for (const i of G.items) ex[i.id] = 1; cfg.onEat = eatList; cfg.check = listDone; cfg.noArrow = true; cfg.time = tm(150); break;
    case 'treats': G.items = [need('treat', 9)]; ex.treat = 11; cfg.onEat = eatList; cfg.check = listDone; cfg.time = tm(125); break;
    case 'herd': { const m = sh(iw.items.filter(i => OBJ[i][5]?.mv && OBJ[i][1] <= (o.maxT?.[0] || 7)), r); G.items = m.map(id => need(id, n(OBJ[id][1]) * .85)); cfg.onEat = eatList; cfg.check = listDone; cfg.time = tm(150); break; }
    case 'size': G.size = 7 + (q > .65 ? 1 : 0) + (q > .85 ? 1 : 0); cfg.check = g => g.me.n >= G.size; cfg.time = tm(130); break;
    case 'clear': G.pct = q > .8 ? .65 : .7; cfg.check = g => g.n.ate / g.n.total >= G.pct; cfg.time = tm(150); break;
    case 'combo': G.combo = 45 + Math.min(25, hard); G.hits = 0; G.want = 3; cfg.onEat = g => { if (g.combo >= G.combo) { G.hits++; g.emit('comboHit', G); g.combo = 0; } }; cfg.check = g => { spare(g, G); return G.hits >= G.want; }; cfg.time = tm(140); break;
    case 'ration': G.left = 50; G.pts = Math.round(450 * Math.max(.6, q)); G.got = 0; cfg.want = G.counts = ob => !ob.spec && !ob.bit && ob.tier > 2; cfg.onEat = (g, ob) => { if (G.counts(ob)) { G.left--; G.got += ob.pts; } }; cfg.check = () => G.got >= G.pts ? true : G.left <= 0 ? 'fail' : null; cfg.time = tm(130); break;
    case 'exact': G.lo = 1500 * q; G.hi = 1640 * q; G.got = 0; G.t = 0; cfg.onEat = (g, ob) => { if (ob.spec) return; G.got += ob.pts; G.t = 0; if (G.got > G.hi) { G.got *= .72; g.emit('burp'); } }; cfg.check = (g, dt) => { if (G.got >= G.lo && G.got <= G.hi) { G.t += dt; return G.t >= 2 ? true : null; } G.t = 0; return null; }; cfg.time = tm(130); break;
    case 'rival': cfg.rivals = [{ name: { pub: 'Debbie From Darts', street: 'Pothole on the A38', seaside: 'Moist Margaret', fete: 'The WI', london: 'Sinkhole Sharon', canyon: 'The Other Hole', space: 'An Actual Black Hole', galaxy: 'A Black Hole' }[w.id] || RIVALS[0], skill: Math.min(.6, .42 + hard * .01), rim: rims(r)[0] }]; cfg.time = 80; cfg.timeUp = g => g.me.pts > g.holes[1].pts; break;
    case 'quick': G.n = Math.round(250 + 120 * q); cfg.check = g => g.n.ate >= G.n; cfg.time = 20; cfg.onEat = (g, ob) => { g.time = Math.min(24, g.time + (.17 + ob.tier * .11) * (1 - Math.min(.2, hard * .012))); }; break;
  }
  cfg.time0 = cfg.time; return cfg;
}
// Nothing comes back once it's gone, so when there isn't much left on the floor, ask for shorter runs.
const spare = (g, G) => { if (g.few > 0 && g.few < G.combo * 1.3) G.combo = Math.max(8, Math.floor(g.few * .6)); };
// The wall's come down and there's another, bigger ring. Look at what is really out there and set her something she can definitely do with it.
export function nextPart(g, i) {
  const c = g.cfg, hard = c.hard ?? 3, r = rng((c.seed || 1) * 7 + i * 131), ez = (c.boss ? 1.75 : 1.6) * (1 - Math.min(.25, hard * .015)), G = { type: '', items: [], pct: 0, part: i }, last = i === g.halfs.length - 1, out = g.rings[i].filter(o => !o.spec && o.st < 2); c.goal = G;
  if (c.mode === 'zen') { G.type = 'zen'; c.check = g => g.n.ate >= g.n.total; g.n.total = g.n.ate + g.objs.filter(o => !o.spec && o.st < 2).length; return 0; }
  const by = {}; for (const o of out) if (!o.bit) { by[o.id] ??= { id: o.id, n: 0, t: o.tier, s: o.s, f: 1e9 }; by[o.id].n++; by[o.id].f = Math.min(by[o.id].f, o.fit); }
  // how wide she could sensibly get on what's lying about. Nothing wider than that goes on the list.
  let gn = g.me.n; const food = g.objs.reduce((a, o) => a + (o.spec || o.st > 1 ? 0 : o.pts), 0); while (gn < 24 && g.me.xp + food * .4 > xpNeed(gn + 1) * g.k) gn++; const lim = g.wideAt(gn), fits = Object.values(by).filter(x => x.f <= lim), ids = sh(fits.length > 2 ? fits : Object.values(by), r), it = (x, f) => ({ id: x.id, n: Math.max(1, Math.round(Math.min(x.n * f, CAP[x.t] * 1.15))), got: 0 });
  const eat = (g, ob) => { const x = G.items.find(q => q.id === ob.id && q.got < q.n); if (x) x.got++; }, done = () => G.items.every(x => x.got >= x.n), want = ob => G.items.some(x => x.id === ob.id && x.got < x.n);
  if (last && c.boss) { G.type = 'boss'; G.boss = 1; g.addBoss(c.boss); c.want = o => o.id === 'butter'; return Math.round(190 * ez); }
  const used = g.usedParts ??= [c.type]; if (used.length > 7) used.splice(0, 5); const treats = g.rings[i].filter(o => o.id === 'treat').length, pool = ['collect', 'collect', 'clear', ...(out.filter(o => o.tier >= 5 && o.fit <= lim).length > 4 ? ['big'] : []), 'combo', 'hunt', 'order', 'size', ...(treats > 8 ? ['treats', 'treats'] : [])]  .filter(t => !used.includes(t) && (c.L !== 0 || t === 'clear')), type = pool[r() * pool.length | 0] || (used.at(-1) === 'clear' ? 'collect' : 'clear'); used.push(type); G.type = type;
  switch (type) {
    case 'treats': G.items = [{ id: 'treat', n: Math.min(treats, 11), got: 0 }]; c.onEat = eat; c.check = done; c.want = want; return Math.round(120 * ez);
    case 'clear': { G.from = g.n.ate; G.tot = g.objs.filter(o => !o.spec && o.st < 2).length; G.pct = .5; c.check = g => (g.n.ate - G.from) / G.tot >= G.pct; return Math.round(165 * ez); }
    case 'big': { const w = o => o.tier >= 5 && o.s >= g.rs[i] * .7 && o.fit <= lim; G.n = Math.max(3, Math.round(out.filter(w).length * .75)); G.got = 0; G.pic = ids.filter(x => x.t >= 5).sort((a, b) => b.t - a.t)[0]?.id; c.want = o => !o.spec && w(o) && o.fit <= g.me.r * 1.3; c.onEat = (g, o) => { if (!o.spec && w(o)) G.got++; }; c.check = () => G.got >= G.n; return Math.round(165 * ez); }
    case 'combo': G.combo = 60 + Math.min(30, hard); G.hits = 0; G.want = 3; c.onEat = g => { if (g.combo >= G.combo) { G.hits++; g.emit('comboHit', G); g.combo = 0; } }; c.check = g => { spare(g, G); return G.hits >= G.want; }; return Math.round(120 * ez);
    case 'hunt': { const nm = sh(RIVALS, r)[0], H = g.half * .72, a = r() * 6.28, h = g.addHole({ name: nm, skill: .5 + Math.min(.4, hard * .02), rim: rims(r)[0], x: Math.cos(a) * H, z: Math.sin(a) * H }); h.n = h.cap = Math.max(1, g.me.n); h.xp = xpNeed(h.n) * g.k; h.pts = g.me.pts; h.safe = g.t + 4; G.name = nm; G.n = 3; G.got = 0; G.was = g.n.eatRival; c.target = 1; c.check = g => { const k = g.holes.find(x => !x.me && !x.cappy); if (k?.dead > 0 && !G.dn) { G.dn = 1; G.got++; } else if (!k?.dead) G.dn = 0; return G.got >= G.n; }; return Math.round(175 * ez); }
    case 'order': { const p = ids.filter(x => x.n >= 3).sort((a, b) => a.t - b.t), seq = [0, .15, .1, .35, .2, .5, .4, .6, .3, .7, .8, .5].map(f => p[Math.min(p.length - 1, Math.floor(f * p.length))]).filter((x, k, a) => x && (!k || a[k - 1] !== x)); G.items = seq.map(x => ({ id: x.id, n: 1, got: 0 })); const cur = () => G.items.find(x => !x.got); G.cur = cur; c.want = o => cur()?.id === o.id; c.onEat = (g, o) => { const x = cur(); if (x?.id === o.id) x.got = 1; }; c.check = done; return Math.round(130 * ez); }
    case 'size': { let n = g.me.n + 1; const all = g.objs.reduce((a, o) => a + (o.spec || o.st > 1 ? 0 : o.pts), 0); while (n < g.me.n + 4 && n < 21 && g.me.xp + all * .3 > xpNeed(n + 1) * g.k) n++; G.size = n; c.check = g => g.me.n >= G.size; return Math.round(140 * ez); }
    default: { const pickT = (a, b) => ids.filter(x => x.t >= a && x.t <= b); G.items = [...pickT(1, 2).slice(0, 1).map(x => it(x, .5)), ...pickT(3, 3).slice(0, 2).map(x => it(x, .7)), ...pickT(4, 4).slice(0, 2).map(x => it(x, .75)), ...pickT(5, 5).slice(0, 1).map(x => it(x, .8)), ...pickT(6, 7).slice(0, 1).map(x => it(x, .75))]; c.onEat = eat; c.check = done; c.want = want; return Math.round(165 * ez); }
  }
}
export const arena = (seed, wi, hard) => { const r = rng(seed); const nm = sh(RIVALS, r), rm = rims(r); return { mode: 'arena', world: WORLDS[wi], ringWorlds: areas([[WORLDS[wi], seed & 1]]), seed, q: 2.1, time: 180, time0: 180, respawn: true, growK: 1.5, extras: { mystery: 1, treat: 2, cork: 3 }, twist: {}, goal: { type: 'arena' }, rivals: nm.slice(0, 6).map((name, i) => ({ name, skill: .45 + i * .09 + hard * .06, rim: rm[i] })), timeUp: g => g.rank()[0] === g.me }; };     // the only two that refill are this one, with six others eating, and the bottomless runs
export const zen = (seed, wi) => ({ mode: 'zen', rings: 3, ringWorlds: areas([[WORLDS[wi], seed & 1], [WORLDS[wi], (seed & 1) + 1], [WORLDS[(wi + 1) % 14], seed & 1]]), next: nextPart, world: WORLDS[wi], seed, q: .85, gm: 1.2, time: null, extras: { mystery: 1, treat: 3 }, twist: {}, goal: { type: 'zen' }, check: g => g.n.ate >= g.n.total, want: null });
export const runs = (seed, depth, perks) => { const r = rng(seed + depth), wi = depth % WORLDS.length, tw = depth >= 3 ? [sh(Object.keys(TWISTS).filter(k => k !== 'express'), r)[0]] : []; const cfg = { mode: 'runs', world: WORLDS[wi], ringWorlds: areas([[WORLDS[wi], seed + depth & 1]]), seed: seed + depth, depth, q: 1.25, respawn: true, growK: .6 + Math.min(.5, depth * .04), extras: { mystery: 1, treat: 2, cork: 1 + Math.min(4, depth) }, tw, twist: Object.assign({}, ...tw.map(t => TWISTS[t])), goal: { type: 'runs', size: 11 } };
  cfg.onEat = (g, ob) => { const s = g.st; let t = (.12 + Math.pow(ob.tier, 1.3) * .1) * Math.pow(.86, depth); if (ob.tier >= 4) t *= 1 + (s.bigT || 0); if (ob.tier <= 2) t *= 1 + (s.smallT || 0); g.time = Math.min(60, g.time + t); }; cfg.check = g => g.me.n >= cfg.goal.size; return cfg; };
export const paint = (seed, k, after) => ({ mode: 'paint', paint: 1, after, world: PAINT[k % PAINT.length], seed, q: .78, time: 100, time0: 100, extras: {}, twist: {}, goal: { type: 'paint', marks: [.33, .5, .68] }, timeUp: g => g.P.cov >= .33, check: g => g.P.cov >= .97, want: null });
export const daily = day => { let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) | 0; h = Math.abs(h); const r = rng(h), tw = sh(Object.keys(TWISTS).filter(k => k !== 'giant'), r).slice(0, 2); return { mode: 'daily', world: WORLDS[h % WORLDS.length], ringWorlds: areas([[WORLDS[h % WORLDS.length], h >> 5 & 1]]), seed: h, q: 1, gm: .7, time: 75, time0: 75, extras: { mystery: 1, treat: 2, cork: 2 }, tw, twist: Object.assign({}, ...tw.map(t => TWISTS[t]), { time: 1 }), goal: { type: 'daily', medals: [3000, 8000, 16000] }, timeUp: g => g.n.pts >= 3000 }; };
