// Noises are made on the spot. The tunes are real ones, in music/ (see music/CREDITS.md). If a tune will not load, a made-up pub piano takes over.
let ac, master, music, timer, step = 0, on = { sfx: true, music: true, voice: false }, tune = 0;
export const setAudio = o => { Object.assign(on, o); if (music) music.gain.value = on.music ? .16 : 0; sync(); if (!on.voice) try { speechSynthesis.cancel(); } catch {} };
export function unlock() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = .7; master.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = on.music ? .16 : 0; music.connect(master); startPlayer(); }
    if (ac.state !== 'running') ac.resume(); sync();
  } catch {}
}
function tone(f, d, { type = 'sine', to, v = .3, at = 0, out = master, a = .005 } = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); return o; }
let nb; function noise(d, { f = 800, to, q = 1, v = .3, at = 0, type = 'bandpass' } = {}) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + d); }
let lastGulp = 0;
export function sfx(n, x = 1) {
  if (!ac || !on.sfx || ac.state !== 'running') return;
  try {
    switch (n) {
      case 'gulp': { if (ac.currentTime - lastGulp < .035) return; lastGulp = ac.currentTime; const c = Math.min(24, (arguments[2] || 0)), f = 620 / (x * .55 + .6) * Math.pow(1.03, c); tone(f, .09 + x * .02, { to: f * .45, v: .2 + x * .03 }); tone(f * .5, .08, { to: f * 1.5, v: .12, at: .06 }); if (x >= 4) { tone(90, .3 + x * .05, { to: 32, v: .5 }); noise(.25, { f: 300, to: 90, v: .25 }); } break; }
      case 'grow': [0, 4, 7, 12].forEach((s, i) => tone(330 * Math.pow(2, s / 12), .16, { type: 'triangle', v: .22, at: i * .055 })); break;
      case 'tick': tone(900, .05, { type: 'square', v: .06 }); break;
      case 'coin': tone(990, .07, { type: 'square', v: .07 }); tone(1320, .16, { type: 'square', v: .07, at: .07 }); break;
      case 'bad': tone(190, .22, { type: 'sawtooth', to: 110, v: .16 }); tone(140, .26, { type: 'sawtooth', to: 80, v: .16, at: .1 }); break;
      case 'plug': noise(.12, { f: 200, v: .5 }); tone(150, .2, { to: 60, v: .5 }); break;
      case 'pop': tone(240, .1, { to: 1300, v: .5 }); noise(.08, { f: 1800, v: .4 }); noise(.7, { f: 3500, to: 900, v: .1, at: .06 }); break;
      case 'queef': { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(105, t); o.frequency.linearRampToValueAtTime(150, t + .25); o.frequency.linearRampToValueAtTime(62, t + 1.25); l.type = 'square'; l.frequency.setValueAtTime(34, t); l.frequency.linearRampToValueAtTime(15, t + 1.2); lg.gain.value = .5; f.type = 'lowpass'; f.frequency.value = 760; f.Q.value = 5; g.gain.setValueAtTime(.42, t); g.gain.linearRampToValueAtTime(.32, t + .9); g.gain.linearRampToValueAtTime(0, t + 1.3); l.connect(lg).connect(g.gain); o.connect(f).connect(g).connect(master); o.start(t); l.start(t); o.stop(t + 1.3); l.stop(t + 1.3); noise(1.1, { f: 500, to: 160, v: .22 }); break; }
      case 'burp': tone(120, .6, { type: 'sawtooth', to: 70, v: .3 }); tone(63, .6, { type: 'square', to: 48, v: .2 }); break;
      case 'stomp': tone(70, .4, { to: 28, v: .8 }); noise(.3, { f: 160, v: .4 }); break;
      case 'slap': noise(.07, { f: 1500, v: .8, q: .6 }); break;
      case 'meow': { const f = 520 + Math.random() * 160; tone(f, .16, { type: 'triangle', to: f * 1.6, v: .16, a: .04 }); tone(f * 1.6, .4, { type: 'triangle', to: f * .8, v: .16, at: .14, a: .03 }); break; }
      case 'scream': { const f = 700 + Math.random() * 500; tone(f, .3, { type: 'sawtooth', to: f * 1.5, v: .05 }); break; }
      case 'text': tone(1175, .09, { v: .16 }); tone(1568, .16, { v: .16, at: .09 }); break;
      case 'ring': for (let i = 0; i < 6; i++) tone(i % 2 ? 480 : 440, .09, { type: 'square', v: .07, at: i * .1 }); break;
      case 'news': [0, 0, 0, 4, 7].forEach((s, i) => tone(392 * Math.pow(2, s / 12), .14, { type: 'sawtooth', v: .07, at: i * .1 })); break;
      case 'low': tone(660, .1, { type: 'square', v: .1 }); tone(660, .1, { type: 'square', v: .1, at: .18 }); break;
      case 'power': [0, 7, 12, 19].forEach((s, i) => tone(440 * Math.pow(2, s / 12), .1, { type: 'square', v: .07, at: i * .04 })); break;
      case 'win': case 'fanfare': [[0, 0], [4, .1], [7, .2], [12, .3], [7, .42], [12, .5]].forEach(([s, t]) => tone(392 * Math.pow(2, s / 12), .22, { type: 'sawtooth', v: .1, at: t })); break;
      case 'lose': [[7, 0], [6, .22], [5, .44], [4, .66]].forEach(([s, t], i) => tone(262 * Math.pow(2, s / 12), i === 3 ? .9 : .22, { type: 'sawtooth', v: .12, at: t })); break;
      case 'fire': noise(1.6, { f: 700, to: 2600, q: .8, v: .4 }); tone(700, .5, { type: 'sawtooth', to: 1400, v: .1 }); break;
      case 'squirt': noise(.5, { f: 900, to: 250, q: 1.2, v: .5 }); tone(170, .35, { to: 60, v: .3 }); break;
      case 'whoosh': noise(.75, { f: 400, to: 3200, q: 1.6, v: .35 }); tone(300, .7, { to: 900, v: .08 }); break;
      case 'plug': tone(110, .35, { to: 38, v: .9 }); tone(420, .09, { to: 90, v: .5 }); noise(.14, { f: 500, to: 120, v: .6 }); noise(.6, { f: 2600, to: 500, v: .12, at: .25 }); break;
      case 'splat': noise(.12, { f: 700, to: 200, q: .8, v: .28 }); break;
      case 'steam': noise(1.8, { f: 5000, to: 1500, q: .6, v: .4 }); break;
      case 'crash': noise(.9, { f: 500, to: 80, q: .6, v: .7 }); [0, .12, .2, .33].forEach(t => tone(160 - t * 200, .16, { type: 'square', to: 50, v: .16, at: t })); break;
      case 'hoover': noise(2.6, { f: 300, to: 1400, q: 3, v: .3 }); tone(88, 2.6, { type: 'sawtooth', to: 128, v: .1, a: .5 }); tone(178, 2.6, { type: 'sawtooth', to: 254, v: .05, a: .5 }); break;
      case 'sup': noise(.13, { f: 500, to: 2600, q: 4, v: .22 }); tone(260, .07, { to: 90, v: .12, at: .1 }); break;
      case 'laugh': [0, .2, .4].forEach((t, i) => tone(196 - i * 18, .15, { type: 'sawtooth', to: 150 - i * 14, v: .13, at: t })); tone(98, 1, { type: 'triangle', to: 65, v: .25, at: .6 }); break;
      case 'sad': [[0, 0], [3, .5], [7, 1], [8, 1.5], [7, 2.2]].forEach(([s, t]) => tone(220 * Math.pow(2, s / 12), .9, { type: 'triangle', v: .1, at: t, a: .08 })); break;
      case 'sneeze': noise(.1, { f: 2500, v: .7, q: .5 }); noise(.7, { f: 1800, to: 300, v: .55, q: .7, at: .05 }); break;
      case 'hic': tone(300, .1, { to: 900, v: .4 }); tone(180, .06, { to: 90, v: .3, at: .1 }); break;
      case 'end': noise(4, { f: 1200, to: 40, v: .5, type: 'lowpass' }); tone(220, 4, { to: 22, v: .5 }); break;
    }
  } catch {}
}
// Pub-piano oompah, made up as it goes along. Each world gets its own key and speed.
const CH = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7]], SC = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
// Tunes are decoded and played through the same mixer as the noises. Not an <audio> element: an iPad stops those whenever it feels nobody is touching the screen.
let tunes, src = null, buf = null, t0 = 0, want = null, live = null, synthOn = false, args = [0, false], duckT; const files = new Map(), pos = {}, LEVEL = .5;
function startPlayer() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  tunes = ac.createGain(); tunes.gain.value = LEVEL; tunes.connect(master); ac.onstatechange = () => { if (ac.state !== 'running') setTimeout(kick, 250); }; setInterval(kick, 2000); if (want) swap(want);
}
// phone calls, Siri and the narrator can all knock the sound out: put it back
function kick() { if (ac && !document.hidden && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); }
const at = () => src ? (ac.currentTime - t0) % buf.duration : pos[live] || 0;
function halt() { if (!src) return; pos[live] = at(); try { src.stop(); } catch {} src.disconnect(); src = null; }
function sync() { if (!ac || !live || !buf) return; if (!on.music) return halt(); if (src) return; src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(tunes); const o = (pos[live] || 0) % buf.duration; t0 = ac.currentTime - o; src.start(0, o); }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else kick(); });
const fade = (v, s) => { const g = tunes.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); };
async function fetchTune(k) {
  let f = files.get(k); if (!f) { const r = await fetch(`music/${k}.mp3`); if (!r.ok) throw 0; f = await r.arrayBuffer(); files.set(k, f); for (const x of files.keys()) if (files.size > 5 && x !== k) files.delete(x); }
  // 32 kHz is plenty for a tuba and keeps the memory down
  try { return await new OfflineAudioContext(2, 1, 32000).decodeAudioData(f.slice(0)); } catch { return await ac.decodeAudioData(f.slice(0)); }
}
async function swap(k) {
  try { const b = await fetchTune(k); if (want !== k || live === k) return; if (src) { fade(0, .35); await new Promise(r => setTimeout(r, 370)); if (want !== k) { if (want === live) fade(LEVEL, .3); return; } }
    halt(); clearInterval(timer); synthOn = false; live = k; buf = b; fade(LEVEL, .5); sync();
  } catch { if (want === k) { halt(); live = buf = null; synth(...args); } }
}
// key is a file in music/. fresh starts it from the top, otherwise it picks up where it left off.
export function playMusic(key, world = 0, calm = false, fresh = false) { args = [world, calm]; if (fresh) pos[key] = 0; if (want === key) return; want = key; if (ac) swap(key); }
export const nowPlaying = () => ({ want, live, playing: !!src && ac.state === 'running', t: src ? at() : 0, synth: synthOn, gain: tunes?.gain.value, ctx: ac?.state });
const duck = ms => { if (!live || !tunes) return; fade(LEVEL * .45, .15); clearTimeout(duckT); duckT = setTimeout(() => { fade(LEVEL, .5); kick(); }, ms); };
function synth(world = 0, calm = false) {
  synthOn = true; clearInterval(timer); tune = world; step = 0; let mel = 4, r = world * 7 + 3; const rnd = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647, root = 130.8 * Math.pow(2, ((world * 5) % 12 - 4) / 12), minor = world >= 10; let phrase = [];
  const ms = calm ? 260 : 172 - (world % 4) * 8;
  timer = setInterval(() => {
    if (!ac || !on.music || ac.state !== 'running' || document.hidden) return; const s = step++ % 64, c = CH[(s >> 3) % 8], n = x => root * Math.pow(2, (minor && x % 12 === 4 ? x - 1 : x) / 12), o = { out: music };
    if (s % 4 === 0) tone(n(c[s % 8 ? 2 : 0]) / 2, .24, { ...o, type: 'triangle', v: .8 }); else if (s % 4 === 2) c.forEach(x => tone(n(x), .1, { ...o, type: 'triangle', v: .28 }));
    if (step <= 32 || rnd() < .1) phrase[s % 32] = s % 2 === 0 || rnd() < .25 ? (rnd() < .8 ? (mel = Math.max(0, Math.min(9, mel + (rnd() * 5 | 0) - 2))) : null) : null;
    const m = phrase[s % 32]; if (m != null) { tone(n(SC[m] + 12), .18, { ...o, type: calm ? 'sine' : 'square', v: calm ? .4 : .17 }); if (!calm) tone(n(SC[m] + 12) * 1.008, .16, { ...o, type: 'triangle', v: .25 }); }
  }, ms);
}
let vo; export function voice(t, force, deep) {
  if (!on.voice || !('speechSynthesis' in window)) return; try {
    const s = speechSynthesis; if (s.speaking && !force) return; if (force) s.cancel(); if (!vo) { const v = s.getVoices(); vo = v.find(x => /en-GB/i.test(x.lang) && /daniel|arthur|male|george/i.test(x.name)) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)); }
    const u = new SpeechSynthesisUtterance(t.replace(/[*_]/g, '')); if (vo) u.voice = vo; u.lang = 'en-GB'; u.rate = deep === 2 ? 1.12 : deep ? .9 : 1.02; u.pitch = deep === 2 ? 1.5 : deep ? .35 : .85; u.onstart = () => duck(9000); u.onend = u.onerror = () => duck(1); s.speak(u);
  } catch {}
}
