// Saving: on the device straight away, and to Claude's private per-person storage when the game runs as an artifact.
import { CONFIG } from './config.js';
const KEY = 'alshole.save.v1';
export const fresh = () => ({ v: 1, t: 0, coins: 100, next: 0, stars: {}, up: {}, inv: { lube: 2, suckp: 2, wide: 1, hold: 1, queef: 2 }, rims: ['plain'], rim: 'plain', topis: [], topi: 'none', jewels: [], jewel: 'none', trails: ['none'], trail: 'none', treats: 0, catLvl: [0, 0], kinds: {}, rares: [], stats: {}, ach: [], pts: 0, set: { cv: 1, music: true, sfx: true, voice: null, ads: true, events: true, news: true, texts: true, her: CONFIG.her, him: CONFIG.him, c: CONFIG.cats.map(c => ({ ...c })) }, daily: { last: '', streak: 0, best: 0 }, tasks: null, adIn: 6, evIn: 3, odd: {}, cap: { in: 4, st: 2, met: 0, n: 0, ch: 0, post: 0 }, pv: 0, seenEnd: 0, rung: 0 });
export let S = fresh(); let cloud = null, dirtyT = 0;
// saves from before the cats had their portraits done still have the old stand-in colours
const merge = d => { const f = fresh(); if (d.set?.c && !d.set.cv) d.set.c.forEach((c, i) => { if (c.coat === ['tuxedo', 'ginger'][i]) c.coat = ['simon', 'ted'][i]; }); return { ...f, ...d, inv: { ...f.inv, ...d.inv }, set: { ...f.set, ...d.set, cv: 1 }, daily: { ...f.daily, ...d.daily }, cap: { ...f.cap, ...d.cap } }; };
export function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v) S = merge(d); } catch {} return S; }
export const where = { device: true, cloud: false };
export function save() { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); where.device = true; } catch { where.device = false; } if (cloud) { clearTimeout(dirtyT); dirtyT = setTimeout(push, 2500); } }
let busy = false; async function push() { if (busy) { dirtyT = setTimeout(push, 2000); return; } busy = true; try { await cloud.set({ data: JSON.stringify(S), pts: S.pts }); where.cloud = true; } catch { where.cloud = false; clearTimeout(dirtyT); dirtyT = setTimeout(push, 20000); } busy = false; }
// Resolves once her saved game has been looked for. A failed look is tried again later, and nothing is written until one has worked.
export async function connectCloud(onNewer, tries = 0) {
  if (!window.claude?.use || cloud) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = await user?.id?.(); if (!db || !id) return;
    const ref = db.doc('data/users/' + id + '/save'), snap = await ref.get(); if (snap.metadata?.fromCache && !snap.exists) throw 0;
    if (snap.exists) { const d = JSON.parse(snap.data().data); if (d.pts > S.pts || (d.pts === S.pts && d.t > S.t)) { S = merge(d); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} onNewer(); } }
    cloud = ref; where.cloud = true; if (S.pts) push();
  } catch { if (tries < 8) setTimeout(() => connectCloud(onNewer, tries + 1), 4000 + tries * 5000); }
}
export const code = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function restore(c) { const d = JSON.parse(decodeURIComponent(escape(atob(c.trim())))); if (!d.v) throw 0; S = merge(d); save(); }
export function wipe() { S = fresh(); save(); }
