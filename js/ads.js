// Fake adverts. A random product is paired with a random way of being a nightmare to skip.
// Every one of them can be beaten, and after 40 seconds it takes pity.
import { thumb } from './gfx.js';

// [brand, model for the picture, background, ink, slogan, lines, small print]
export const BRANDS = [
["Big Dave's Caulk","caulk","#1d6fa3","#fff","Got a gap? Get Dave's Caulk.",["Thick. White. Goes on smooth.","Sets hard in twenty minutes. That's eighteen longer than {him}.","Works on tiles, baths and women called {al}.","Bigger hole? Bigger caulk. Ask for Dave."],"Do not insert Dave."],
["Canyon Dust-B-Gone","tumble","#c9682f","#fff3d6","When it's been a while. When it's been a REAL while.",["Cobwebs? Bats? Tumbleweed?","One squirt shifts decades of neglect.","As recommended by the Grand Canyon.","Before: arid. After: borderline swampy."],"May disturb nesting birds."],
["WD-69","paint","#0b5fa5","#ffd23f","If it squeaks, get on your knees.",["Loosens nuts. Frees up stiff bits.","Stops that noise the bed makes. Not that {him} gives it much to do.","Now in two-gallon {al} size."],"Not for internal use, {al}. We mean it, {al}."],
["OnlyVans","van","#111827","#5cf2ff","Exclusive pictures of vans.",["Rear doors. WIDE open.","See Gary's Transit with nothing in it.","Long wheel base. High top. No knickers. It's a van.","Subscribe and he'll reverse it slowly."],"All vans over 18 years old."],
["Husband Premium","regular","#7b2d8e","#fff","Upgrade {him} today. £4.99 a month.",["Standard {him}: 2 minutes, with adverts.","Premium {him}: 6 minutes, ad-free, takes his socks off.","Premium Plus finds the scissors.","Family plan: his mother visits less."],"Hair not included. Refunds not given. We've tried."],
["Dick's Van Hire","trolley","#c1272d","#fff","You can't beat a big Dick's.",["Small Dick's, medium Dick's, Dick's with a tail lift.","Get a Dick's by the hour.","'I had a Dick's all weekend and I couldn't walk on Monday.' Moving house is hard work."],"Return Dick's clean and with a full tank."],
["Moist","sponge","#8a4b2a","#ffe9c9","The cake mix that says what it is.",["Moist. Moist. Moist. Moist.","Go on. Say it in front of your mum.","Now moister.","Stick your finger in. If it comes out clean, call a doctor."],"Moist is a trademark of Moist."],
["The Plug Shop","cork","#2f7d5b","#fff","For the woman who's had enough. Has she?",["Corks, bungs, stoppers and wedges.","Custom fitted. We send two men and a tape measure.","For {al}: we have contacted a shipbuilder."],"The shipbuilder has declined."],
["Uncle Roger's Rods","gnome","#355e3b","#ffe14d","Get your tackle out.",["Extendable! Bendy! Comes with a free net!","Stand in the cold for nine hours holding your rod.","Catch nothing. Tell everyone it was THIS big."],"It was not that big."],
["Clive's Marrows","marrow","#3f7d20","#fff","Hand-reared. Every day. Twice on Sundays.",["Feel the weight of that.","Clive talks to them. Clive sings to them. Clive has been asked to stop.","Fits most kitchens. Fits {al}."],"Clive is not allowed within 50 yards of the greengrocer."],
["Hole Insurance","skip","#1b3a5c","#fff","Are you covered? Have you ever BEEN covered?",["Falls, subsidence, lost watches.","Third party, fire and theft. Mostly third party.","{al}, we ran your quote. Then we ran."],"Your premium is £9 million."],
["Flaps","tent","#d96c06","#fff","Britain's favourite tent company.",["Big flaps. Small flaps. Flaps that won't stay shut.","Get your flaps out in the Lake District.","Zip breaks? Use a peg. You'll be fine."],"Keep flaps away from open flame."],
["Hot Tub Barry","hottub","#0e7490","#fff","Barry's coming round.",["Barry fills it. Barry warms it. Barry won't leave.","Six jets. You'll only want the one.","Barry's in it now."],"Hello. It's Barry."],
["SKRÖTUM","wardrobe","#0050a0","#ffda1a","Assemble it yourself.",["Slot A. Peg B. Tears C.","Swedish design. British swearing.","Comes in a flat pack. Sags within a year."],"Matching SKRÖTUM bags sold separately."],
["Screwfast","screw","#083d77","#ff8c00","A quick screw in under five minutes.",["In, screwed, out, and back in the van.","No chat. No foreplay. Bring your order number.","'Best screw I've had since the divorce.' Pauline, Hull."],"Trade counter opens at 6am. So does Pauline."],
["Greasy Joan's","fishchips","#f2b632","#5b1a1a","You know you want it.",["Big sausage in batter. Curry sauce on everything.","Open till late. Opens anything.","'Salt and vinegar, love?' On WHAT, Joan?"],"One star for hygiene. It's pride of place in the window."],
["Rent-A-Bollard","bollard","#333","#ffd23f","Hard. Dependable. Doesn't talk.",["Everything you wanted in a man.","Stands outside in all weathers. Never asks what's for tea.","Hire by the night."],"{him} is currently dressed as our competitor."],
["This Is An Advert","selfco","#e11d48","#fff","An advert. For adverts.",["This is an advert.","You are watching it.","It is still an advert.","You could have been filling your hole.","But here we are. Advert."],"Advert."],
["Vicar's Own Holy Water","vicar","#4c1d95","#fff","Wetter than ordinary water.",["Blessed. Bottled. Slightly fizzy.","Drives out demons. Struggles with {al}.","The vicar has seen your browser history."],"He's not angry. He's jealous."],
["The Scissors Company","scissors","#be123c","#fff","He's lost them again.",["Buy one pair. Buy another pair.","Buy a pair to open the packet of the other pair.","Now chained to {him}."],"{him} not included. Collect him from the shed."],
];

const RUDE = ['arse','tits','bum','knob','fuck','shit','bollock','wank','bugger','willy','fanny','minge','cock','dick','piss','twat','crap','gash','clunge','shag','balls'];
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { a = [...a]; for (let i = a.length; --i > 0;) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

// Each gag: (zone, api). Call api.done() when she's earned it.
export const GAGS = {
runaway(z, a) {     // dodges, sulks when missed
  let n = 0, sulk = 0; const b = el('button', 'skip', 'Skip ad'); z.append(b); z.classList.add('free'); const L = ["Skip ad","Too slow","Nope","Over here","Nearly","You've got to want it","He misses it every time too","Ooh, warm","Left a bit","That's the wrong hole"];
  const move = () => { b.style.left = 8 + Math.random() * 62 + '%'; b.style.top = 6 + Math.random() * 74 + '%'; };
  move(); z.addEventListener('pointerdown', e => { if (e.target === b || sulk) return; if (Math.random() < .3 && n > 1) { sulk = 1; b.textContent = "You missed. I'm upset."; b.classList.add('sad'); a.say("The button is sulking. Give it a second."); a.after(1800, () => { sulk = 0; b.classList.remove('sad'); b.textContent = "Fine. Try again."; }); } });
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (sulk) return a.say("Leave it. It's having a moment."); n++; a.sfx('tick'); if (n >= 8) { b.textContent = "Alright, alright, you've got me"; b.onclick = a.done; n = -99; b.style.left = '20%'; b.style.top = '35%'; return; } if (n < 0) return; b.textContent = pick(L); move(); if (n === 5) b.style.transform = 'scale(.6)'; });
},
password(z, a) {
  const w = String(a.width), mood = pick(['hungry', 'furious', 'smug', 'bored']), clue = { hungry: 'staring at an empty bowl. He is...', furious: "been shut out of the bedroom. He is...", smug: "knocked your tea over and is watching it drip. He is...", bored: "seen it all before and yawned. He is..." }[mood];
  const R = [["Your password must be at least 6 characters. Unlike {him}, length matters here.", v => v.length >= 6], ["It must contain a number.", v => /\d/.test(v)], ["It must contain a rude word. You know loads.", v => RUDE.some(r => v.includes(r))], [`It must contain the width of your hole in centimetres. (It's ${w}. We checked. We needed a rope.)`, v => v.includes(w)], ["It must contain the name of a cat who lives with you.", v => a.cats.some(c => v.includes(c.toLowerCase()))], [`${a.cats[1]} has ${clue} (${mood[0].toUpperCase()}${mood.slice(1, -1).replace(/./g, ' _')} ${mood.slice(-1)}) Put his mood in.`, v => v.includes(mood)], ["It must contain an exclamation mark, because you're a screamer.", v => v.includes('!')], ["The numbers must add up to more than 25.", v => (v.match(/\d/g) || []).reduce((s, d) => s + +d, 0) > 25], ["It must end with 'please'. Beg.", v => v.trim().endsWith('please')]];
  z.append(el('p', 'gt', 'To skip this ad, choose a password')); const i = el('input'); i.type = 'text'; i.autocomplete = 'off'; i.autocapitalize = 'off'; i.spellcheck = false; i.placeholder = 'password123 will not do'; i.setAttribute('aria-label', 'Password'); const ul = el('ul', 'rules'), b = el('button', 'skip', 'Set password'); b.disabled = true; z.append(i, ul, b);
  let shown = 1; const draw = () => { const v = i.value.toLowerCase(); while (shown < R.length && R.slice(0, shown).every(r => r[1](v))) { shown++; a.sfx('tick'); } ul.replaceChildren(...R.slice(0, shown).map(r => el('li', r[1](v) ? 'ok' : 'no', a.fill(r[0]))).reverse()); b.disabled = !(shown === R.length && R.every(r => r[1](v))); }; i.oninput = draw; draw();
  b.onclick = () => { a.say("Password accepted. It was already taken by Pauline in Hull, but we'll allow it."); a.after(1500, a.done); };
},
countup(z, a) {
  let n = 8; const b = el('button', 'skip', ''); b.disabled = true; z.append(b); const d = () => b.textContent = n > 0 ? `Skip in ${n}` : 'Skip. Quickly. Before it changes its mind'; d(); let t = 0;
  a.say("Do not touch the screen.");
  a.every(1000, () => { if (n > 0) { n--; d(); if (n === 3 && !t) { t = 1; n = 6; d(); a.say("Sorry, sneezed. Where was I. Six."); } if (n === 0) b.disabled = false; } });
  a.root.addEventListener('pointerdown', e => { if (n > 0) { n = Math.min(20, n + 2); d(); a.sfx('bad'); a.say(pick(["You touched it. That's two more.", "I heard that sigh.", "Hands OFF, {al}.", "Patience. {him} manages it. For months.", "Keep prodding, I've got all night."])); } }); b.onclick = a.done;
},
manyx(z, a) {
  a.say("Close the ad by pressing the X."); const g = el('div', 'xs'), good = Math.random() * 35 | 0; let n = 0; const L = ["That's a kiss, not a close button.", "That X is just resting.", "That's an ex. Leave him alone.", "Cold.", "Colder.", "That one's decorative.", "X marks the wrong spot. He'd relate."];
  for (let i = 0; i < 35; i++) { const b = el('button', 'x', '×'); b.style.transform = `rotate(${Math.random() * 30 - 15}deg)`; b.onclick = () => { if (i === good || ++n > 11) return a.done(); a.sfx('bad'); b.style.visibility = 'hidden'; a.say(pick(L)); }; g.append(b); } z.append(g);
},
simonsays(z, a) {
  const S = a.cats[0]; let step = 0, lock = 0; const p = el('p', 'gt', ''), b = el('button', 'skip', 'Skip'); z.append(p, b);
  const seq = [[`${S} says press Skip`, 1], [`${S} says press Skip`, 1], ["Press Skip", 0], [`${S} says press Skip`, 1], [`${S} says don't press Skip`, 0], ["Quick! Press Skip NOW", 0], [`${S} says press Skip`, 1]]; let tm;
  const show = () => { if (step >= seq.length) { p.textContent = `${S} says you may go. ${S} says fill the bowl.`; b.textContent = 'Go'; b.onclick = a.done; lock = 1; return; } p.textContent = seq[step][0]; clearTimeout(tm); if (!seq[step][1]) tm = a.after(2200, () => { step++; show(); }); };
  b.onclick = () => { if (lock) return; if (seq[step][1]) { a.sfx('tick'); step++; } else { clearTimeout(tm); step = 0; a.sfx('bad'); a.say(`${S} didn't say that. Start again. He's enjoying this.`); } show(); }; a.say(`It's called ${S} Says. ${S} invented it.`); show();
},
survey(z, a) {
  const Q = ["How much did you enjoy this ad?", "Would you like to enjoy it again?", "Would you let this ad meet your mother?", "Is this ad better than {him}?"]; let q = 0; const p = el('p', 'gt'), w = el('div', 'opts'); z.append(p, w);
  const A = [["Loved it", "Loved it, do it again", "Loved it so much I had to lie down"], ["Yes", "Yes please", "Oh God yes"], ["She'd love it", "They've met", "She's in the ad"], ["Yes", "Obviously", "It lasted longer"]];
  const d = () => { if (q >= Q.length) { p.textContent = "Thank you. Your satisfaction has been noted as 'screaming'."; w.replaceChildren(btn('Leave', a.done)); return; } p.textContent = a.fill(Q[q]); w.replaceChildren(...A[q].map(t => btn(t, () => { q++; a.sfx('tick'); d(); }))); }; const btn = (t, f) => { const b = el('button', 'opt', t); b.onclick = f; return b; }; d();
},
congrats(z, a) {
  let n = 0; const L = [["Skip ad"], ["CONGRATULATIONS! You've skipped the ad!", "Continue"], ["This congratulations was brought to you by {brand}.", "Continue"], ["You're watching the ad about skipping the ad.", "Oh for..."], ["Swearing detected. {brand} loves a dirty mouth.", "LET ME OUT"], ["CONGRATULATIONS! You've skipped the ad about skipping the ad!", "Is it over"], ["Yes.", "Really?"], ["No.", "..."], ["Alright, yes.", "Leave before it changes its mind"]];
  const p = el('p', 'gt', ''), b = el('button', 'skip', 'Skip ad'); z.append(p, b); b.onclick = () => { n++; if (n >= L.length) return a.done(); p.textContent = a.fill(L[n][0]); b.textContent = L[n][1]; if (n === 1 || n === 5) a.confetti(); a.sfx(n === 1 ? 'win' : 'tick'); };
},
battery(z, a) {
  z.append(el('p', 'gt', '')); const box = el('div', 'fakeos'); box.append(el('b', '', 'Low Battery'), el('p', '', '1% remaining. Your hole will close in 10 seconds.')); const b = el('button', 'opt', 'Oh no'); box.append(b); z.append(box); let n = 0; const T = [["Only joking", "Your battery's fine. This is an ad for batteries.", "You utter bastards"], ["Batteries!", "Because some things in the bedside drawer matter more than {him}.", "Fair"], ["Buy 40 batteries?", "We've seen how fast you get through them.", "No"], ["Buy 80 batteries?", "You're right, 40 was optimistic.", "NO"], ["Fine", "They've been added to {him}'s Christmas list. He'll be confused.", "Skip ad"]];
  b.onclick = () => { if (n >= T.length) return a.done(); a.sfx('tick'); box.children[0].textContent = T[n][0]; box.children[1].textContent = a.fill(T[n][1]); b.textContent = T[n][2]; n++; }; a.sfx('low');
},
interrupt(z, a) {
  const b = el('button', 'skip', 'Skip ad'); z.append(b); let n = 0; b.onclick = () => { n++; if (n > 3) return a.done(); a.sfx('fanfare'); a.rebrand(); a.say(["We interrupt this advert to bring you another advert.", "We interrupt THAT advert. This one paid more.", "Sorry, last one. The other two are suing each other."][n - 1]); b.textContent = ["Skip this one as well", "Skip THIS one", "Skip the lot"][n - 1]; b.disabled = true; a.after(1500, () => b.disabled = false); };
},
captcha(z, a) {
  const holes = ['skip', 'bath', 'hottub', 'toilet', 'nut', 'rring', 'drainpipe', 'bucket', 'pot', 'washerm'], not = ['gnome', 'vicar', 'cucumber', 'flamingo', 'marrow', 'bollard', 'hammer', 'trowel', 'dart', 'rock', 'kiwi']; let round = 0; const p = el('p', 'gt'), g = el('div', 'cap'), b = el('button', 'skip', 'Verify'); z.append(p, g, b);
  const d = () => { p.textContent = round ? 'Again. Select everything that is NOT a hole.' : 'Prove you are a hole. Select everything you could fill.'; g.replaceChildren(...shuffle([...shuffle(holes).slice(0, 4), ...shuffle(not).slice(0, 5)]).map(id => { const c = el('button', 'sq'); c.dataset.h = holes.includes(id) ? 1 : 0; const im = el('img'); im.src = thumb(id); im.alt = id; c.append(im); c.onclick = () => { c.classList.toggle('on'); a.sfx('tick'); }; return c; })); }; d(); let bad = 0;
  b.onclick = () => { const ok = [...g.children].every(c => c.classList.contains('on') === ((c.dataset.h === '1') !== !!round)); if (ok || bad > 2) { round++; bad = 0; if (round > 1) { a.say("Verified. You are 100% hole."); return a.after(900, a.done); } a.say("Correct. Suspiciously quick."); d(); } else { bad++; a.sfx('bad'); a.say(pick(["Wrong. You of all people should know.", "Look again. Is it a hole? Could you fill it? Be honest.", "{him} got that one wrong too."])); } };
},
hold(z, a) {
  const b = el('button', 'skip hold', 'Hold to skip'), bar = el('i'); b.append(bar); z.append(b); let h = 0, p = 0; const L = [[8, "That's it. Firm grip."], [22, "Bit tighter."], [38, "Don't stop."], [52, "Is your hand getting tired? {him}'s would be asleep."], [66, "Keep going keep going keep going"], [80, "Nearly there..."], [92, "DON'T LET GO DON'T LET GO"]]; let i = 0;
  const go = v => { if (!v && h && p > 5 && p < 100) { a.say(pick(["You LET GO? We were so close!", "Classic. Stopped just as it was getting good.", "Well, now it's gone down."])); i = 0; } h = v; }; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} go(1); }; b.onpointerup = b.onpointercancel = () => go(0); b.oncontextmenu = e => e.preventDefault();
  a.every(60, () => { p = Math.max(0, Math.min(100, p + (h ? .95 : -2.4))); bar.style.width = p + '%'; if (h && i < L.length && p > L[i][0]) a.say(L[i++][1]); if (p >= 100) a.done(); });
},
terms(z, a) {
  z.append(el('p', 'gt', 'Scroll to the end of the terms to skip')); const t = el('div', 'terms'); const T = ["1. By watching this ad you agree that this is an ad.", "2. You, {al}, hereinafter 'The Hole', accept all liability for sheds.", "3. {him}, hereinafter 'Not Tonight', has no rights under this agreement or under the duvet.", "4. The Hole shall be kept in good order and dusted quarterly.", "5. {simon} owns the sofa. {ted} owns everything else.", "6. If you are reading this, nobody has ever got this far. Hello. My name is Colin. I write these.", "7. My wife left in March. She said I went on a bit.", "8. She had a point.", "9. Do you think it's too late to learn the saxophone?", "10. Anyway. Traffic cones remain the property of the council.", "11. The council has been swallowed. See clause 2.", "12. It was nice talking to you, {al}. People usually just scroll.", "13. You just scrolled, didn't you."]; T.forEach(x => t.append(el('p', '', a.fill(x)))); const l = el('label', 'agree'), c = el('input'); c.type = 'checkbox'; c.id = 'agree'; l.append(c, ' I have read it and I feel bad for Colin'); t.append(l); const b = el('button', 'skip', 'Skip ad'); b.disabled = true; z.append(t, b); c.onchange = () => b.disabled = !c.checked; b.onclick = a.done;
},
slider(z, a) {
  z.append(el('p', 'gt', 'Drag to 100% to skip')); const r = el('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = 0; r.setAttribute('aria-label', 'Skip slider'); z.append(r); let n = 0; const L = ["Oops. Slipped out.", "It's a bit slippery.", "Put it back in.", "Try pushing slower.", "There we go. No. Out again."]; const chk = () => { if (+r.value > 88 && n < 5) { r.value = Math.random() * 30; a.sfx('bad'); a.say(L[n++]); r.disabled = true; a.after(250, () => r.disabled = false); } else if (+r.value >= 98 && n >= 5) { a.say("It's in. It's staying in."); a.after(700, a.done); n = 99; } }; r.oninput = chk; r.onchange = () => { if (n < 5 && r.value < 88) r.value = 0; };
},
sure(z, a) {
  const Q = [["Skip this ad?", "Yes", "No"], ["Are you sure?", "Yes", "No"], ["Are you sure you don't want to not skip it?", "No", "Yes"], ["Would you prefer to watch two?", "No", "Yes"], ["Is your hole empty?", "Never", "A bit"], ["Is {him} stood behind you?", "Yes, sadly", "Look first"], ["Last chance to un-skip the unskipping?", "SKIP IT", "Un-skip"]]; let q = 0; const p = el('p', 'gt'), w = el('div', 'opts'); z.append(p, w);
  const d = () => { if (q >= Q.length) return a.done(); p.textContent = a.fill(Q[q][0]); const y = el('button', 'opt', Q[q][1]), n = el('button', 'opt', Q[q][2]); y.onclick = () => { a.sfx('tick'); q++; d(); }; n.onclick = () => { a.sfx('bad'); a.say("Wrong. Back to the start. That's how the Church does it."); q = 0; d(); }; w.replaceChildren(...(Math.random() < .5 ? [y, n] : [n, y])); }; d();
},
progress(z, a) {
  z.append(el('p', 'gt', 'Skipping your ad...')); const o = el('div', 'prog'), b = el('i'); o.append(b); z.append(o); let p = 0, st = 0; const k = el('button', 'opt', 'Give it a slap'); z.append(k); k.hidden = true;
  a.every(80, () => { if (st === 0) { p += 1.6; if (p >= 99) { p = 99; st = 1; a.say("99%. So close. He knows the feeling."); a.after(2600, () => { k.hidden = false; a.say("It's stuck. Try slapping it."); }); } } else if (st === 2) { p -= 4; if (p < 20) { st = 3; a.say("Ooh, it liked that. Slap it again."); } } else if (st === 4) { p += 3.4; if (p >= 100) { st = 9; a.done(); } } b.style.width = p + '%'; }); k.onclick = () => { a.sfx('slap'); if (st === 1) { st = 2; a.say("Too hard! It's going backwards!"); } else if (st === 3) { st = 4; a.say("YES. That's the spot."); k.hidden = true; } };
},
colder(z, a) {
  z.append(el('p', 'gt', a.fill("Find the Skip button. {him} never could."))); z.classList.add('free', 'field'); const x = .15 + Math.random() * .7, y = .3 + Math.random() * .55; let n = 0, best = 9; const hint = el('span', 'dot'); z.append(hint);
  z.addEventListener('pointerdown', e => { const r = z.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, d = Math.hypot((px - x) * r.width / r.height, py - y); n++; hint.style.cssText = `left:${px * 100}%;top:${py * 100}%`; hint.className = 'dot ' + (d < .25 ? 'hot' : d < .55 ? 'warm' : ''); if (d < .12 || n > 14) { a.say(n > 14 ? "Oh, here, let me do it. That's what she always says." : "THERE. THERE. RIGHT THERE. Don't move."); return a.after(1100, a.done); } a.sfx('tick'); a.say(d < .25 ? pick(["Ooh. Warmer.", "Nearly. Little circles.", "So close it's rude."]) : d < best ? "Getting warmer." : pick(["Colder.", "That's her elbow.", "You're in Wolverhampton.", "That's a thigh, mate.", "No, that's the light switch."])); best = d; });
},
cookies(z, a) {
  let n = 0; const T = [["We value your biscuits. Accept all biscuits?", ["Accept", "Manage biscuits"]], ["Custard cream?", ["Accept", "Reject"]], ["Bourbon?", ["Accept", "Reject"]], ["Ginger nut?", ["Accept", "Reject"]], ["Soggy biscuit?", ["ABSOLUTELY NOT", "Tell me more"]], ["Legitimate interest in your hole?", ["Object", "Flattered"]], ["Share your crumbs with 844 partners?", ["Only the fit ones", "None"]], ["Your biscuit preferences have been saved. Then eaten.", ["Skip ad"]]], p = el('p', 'gt'), w = el('div', 'opts'); z.append(p, w);
  const d = () => { p.textContent = T[n][0]; w.replaceChildren(...T[n][1].map(t => { const b = el('button', 'opt', t); b.onclick = () => { a.sfx('tick'); if (t === 'Tell me more') return a.say("No. There are rules."); n++; if (n >= T.length) return a.done(); d(); }; return b; })); }; d();
},
upsell(z, a) {
  const b = el('button', 'skip', 'Skip ad (£4.99)'); z.append(b); let n = 0; const P = ["Skip ad (£3.99)", "Skip ad (£1.50 and a kiss)", "Skip ad (a chip)", "Skip ad (a look at the chip)", "Skip ad (free, you've broken me)"], M = ["Have you got ANY money? Handbag? Down the sofa?", "I've got kids, {al}. Well. I've got a van.", "My boss is going to go mental.", "You're a hard woman. In a soft dressing gown."]; b.onclick = () => { if (n >= P.length) return a.done(); a.sfx('tick'); b.textContent = P[n]; if (M[n]) a.say(M[n]); a.text(pick(["are you buying premium me", "how much am i worth", "£4.99 is a bargain. i do my own ironing", "is that a no on the premium then", "ill throw in a foot rub"])); n++; };
},
mumcall(z, a) {
  const box = el('div', 'fakeos call'); box.append(el('b', '', 'Mum'), el('p', '', 'Incoming call...')); const no = el('button', 'opt', 'Decline'), yes = el('button', 'opt', 'Answer'); box.append(no, yes); z.append(box); let n = 0; const T = ["She'll only ring again.", "Told you.", "She knows you're there, {al}. She can hear the slurping.", "She says what's all this about a wheelie bin.", "She's on the landline. You haven't GOT a landline."]; a.sfx('ring'); no.onclick = () => { if (n < 4) { a.say(T[n++]); a.sfx('ring'); box.children[1].textContent = `Incoming call... (${n + 1})`; } else a.done(); }; yes.onclick = () => { box.children[1].textContent = "It's not your mum. It's an advert. It's ALWAYS an advert."; no.textContent = 'Hang up on the advert'; yes.remove(); n = 9; };
},
stillwatching(z, a) {
  a.say("This ad pauses if you stop looking at it."); const p = el('p', 'gt', 'Keep tapping to prove you are watching'), b = el('button', 'skip', "I'm watching"), o = el('div', 'prog'), i = el('i'); o.append(i); z.append(p, o, b); let v = 20, t = 0; const L = ["Eyes up here.", "Blink if you love {brand}.", "I saw that. You looked at the cat.", "Lovely. Hold that expression.", "You've got a bit of shed on your chin."]; b.onclick = () => { v = Math.min(100, v + 9); a.sfx('tick'); if (++t % 5 === 0) a.say(pick(L)); if (v >= 100) { a.say("You've been a wonderful audience."); a.after(700, a.done); } }; a.every(100, () => { v = Math.max(0, v - 1.1); i.style.width = v + '%'; });
},
};

let last = [], lastB = [];
export function showAd(ctx, only) {
  return new Promise(res => {
    const keys = Object.keys(GAGS), gag = only || pick(keys.filter(k => !last.includes(k))); last = [gag, ...last].slice(0, 9);
    const root = el('div', 'ad'), timers = [], T0 = Date.now(); let over = false, brand;
    const nextBrand = () => { brand = pick(BRANDS.filter(b => !lastB.includes(b[0]))); lastB = [brand[0], ...lastB].slice(0, 8); };
    nextBrand(); const fill = s => ctx.fill(s).replaceAll('{brand}', brand[0]);
    root.innerHTML = `<div class="adbar"><span>Advert</span><p></p></div><div class="adpic"><div class="burst"></div><img alt=""></div><h2></h2><h3></h3><p class="adline"></p><div class="zone"></div><p class="adsay" role="status"></p><p class="small"></p>`;
    const $ = s => root.querySelector(s), tick = ["You are watching an advert.", "Still an advert.", "This is what you wanted to get away from.", "Remember games? This isn't one. It's an advert.", "Advert in progress. Do not adjust your hole.", "Somewhere, {him} is laughing.", "You could be swallowing a shed right now.", "An advert. In the game with no adverts. Imagine."];
    let li = 0, ti = 0;
    const paint = () => { root.style.setProperty('--bg', brand[2]); root.style.setProperty('--fg', brand[3]); $('.adpic img').src = thumb(brand[1]); $('h2').textContent = fill(brand[0]); $('h3').textContent = fill(brand[4]); $('.small').textContent = fill(brand[6]); li = 0; line(); };
    const line = () => { const L = brand[5]; $('.adline').textContent = fill(L[li++ % L.length]); if (li <= 2) ctx.voice(fill(L[(li - 1) % L.length])); };
    const api = { ...ctx, root, fill, rebrand() { nextBrand(); paint(); }, say(s) { const p = $('.adsay'); p.textContent = fill(s); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }, after(ms, f) { const t = setTimeout(() => !over && f(), ms); timers.push(t); return t; }, every(ms, f) { timers.push(setInterval(() => !over && f(), ms)); }, done() { if (over) return; over = true; timers.forEach(t => { clearTimeout(t); clearInterval(t); }); root.classList.add('bye'); ctx.sfx('win'); setTimeout(() => { root.remove(); res({ secs: Math.round((Date.now() - T0) / 1000), brand: brand[0] }); }, 350); } };
    paint(); $('.adbar p').textContent = fill(tick[0]);
    api.every(3600, () => { line(); $('.adbar p').textContent = fill(tick[++ti % tick.length]); });
    ctx.host.append(root); GAGS[gag]($('.zone'), api);
    api.after(40000, () => { const b = el('button', 'mercy', "Oh, go on then. Take your hole and get out."); b.onclick = api.done; root.append(b); });
    root._done = api.done;
  });
}
