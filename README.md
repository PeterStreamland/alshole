# Al's Hole

A very rude 18+ game about a hole that keeps getting bigger. Drag it about, swallow everything, start with a frozen pea and finish with the universe. No real adverts, ever.

## What's in it

- **Campaign:** 14 worlds, 140 levels, 17 kinds of objective, a boss per world. Every map opens outward: finish a job, a wall comes down, and there is a bigger ring with a new job in it. Up to four rings, usually five to ten minutes a level. Then it loops, harder and ruder.
- **Fire:** some levels are partly alight. Swallow something burning and there are 15 seconds to find water before dinner comes back up.
- **Paint the Town Red:** the hole gushes, everything is white, cover as much as possible. A bonus round after every fourth win, or from the front page. He turns up at the end with a giant tampon.
- **Hole Lotta Rivals** (arena), **Bottomless** (endless run with perks), **Take It Slow** (no clock), **Today's Quickie** (daily, with a streak).
- 240-odd things to swallow or ruin, 30 rare finds, upgrades, rims, trails, certificates, daily chores.
- Simon and Ted, who work when called (one job, then a nap) and still sit on the hole when they feel like it.
- **Count Cappy**, a caped capybara with a hoover, and his twelve-part life story.
- Ten rare peculiar events, breaking news, and texts from a husband who is not getting any.
- Twenty joke adverts, all beatable. Each shows a way out after 40 seconds, and Settings has an off switch.

The panic button (triangle, top right) turns the screen into a knitting pattern. Double-tap to come back.

## Make it personal

Open `js/config.js`. Names, cat colours, what he looks like (`himLook`), your own narrator lines and your own texts all live there. Names and cat colours can also be changed in the game's Settings.

Other words: `js/lines.js` (narrator, texts), `js/news.js`, `js/ads.js`, `js/cappy.js` (the Count and the events), `js/objects.js` (what each object says), `js/worlds.js` (level titles).

## Run it

It is plain HTML and JavaScript with nothing to build, but it needs a web server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. If you change any file after putting it online, bump `V` in `sw.js` so devices fetch the new version.

Progress saves on the device. Settings can copy it to another device as a code.

## Borrowed bits

three.js (MIT, licence in `vendor/`). Music by Kevin MacLeod, incompetech.com (CC BY 4.0, see `music/CREDITS.md`; the credit in Settings has to stay). Fonts: Chango and Grandstander (SIL Open Font License).
