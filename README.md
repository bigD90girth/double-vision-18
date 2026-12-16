# Double Vision

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![current rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bigD90girth/double-vision-18/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bigD90girth/double-vision-18/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

Eighteen famous places, photographed for real, then quietly tampered
with. Every postcard turns up twice and eight things have changed
between the two prints. A canal house in Amsterdam gets repainted.
Something vanishes from the Hong Kong skyline. A bird shows up over
Fuji that nobody invited.

The stages run easiest first, and that is not just a label. Machu
Picchu opens with edits you could spot from across the room; by stage
18, Times Square at night, the changes are small, dim, and buried in
a wall of lit signs. In between: the Golden Gate, Paris, the Taj,
Sydney at dusk, Westminster, Borobudur, Venice, Santorini, Kyoto's
torii tunnel, Burano from the air, Shibuya, the Colosseum, Chureito
Pagoda under Fuji, Hallstatt, Amsterdam's Damrak, and Hong Kong
Harbour after dark. Edit strength and hotspot size shrink at every
single stage — the logic test asserts the ramp is monotonic all the
way to 18, because "harder later" should be a fact, not a vibe.

## What's in it

- **18 real landmark photos, 144 differences** (8 a scene), printed
  at 1600×1200 so leaning in shows flags, rigging and window frames
  instead of enlarged blur.
- **Zoom and pan, both prints together.** Scroll, pinch, double-click
  or use the + / − buttons: 100% to 400%, the twin always showing the
  same corner at the same size. Dragging to pan never spends a heart,
  and a tap lands true at any zoom.
- **Blitz 60s.** One minute a scene, timer and combo multiplier on
  the HUD where you can see them sweat. Chained finds raise the
  multiplier up to x4. A wrong tap costs a heart and five seconds,
  which hurts exactly as much as it should. Prefer no clock? Relaxed
  mode is one button away.
- **Five hearts, five hints.** Wrong taps lose hearts; three finds in
  a row earn one back. Hints come in three strengths — a warm glow,
  the lit quadrant, then a dashed circle — counted down on the
  lightbulb badge. Stars fill in under the level banner as you go.
- **A magnifier that mirrors on both prints**, sampling the
  full-resolution photograph, so you compare the same corner side by
  side instead of flicking your eyes back and forth.
- Day, sepia and night lighting, a scene menu with thumbnails and
  difficulty dots, small synthesised sounds, and full keyboard play
  (arrows + Enter, `H` hint, `L` lens, `M` scenes, `N` lighting,
  `R` restart, `0` reset view).

## Playing it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then visit the printed local address
```

No build step, no network. The photographs ship in `game/photos/`
next to the code that hunts through them.

## How it's put together

`game/src/scene-data.js` lists the eighteen scenes in stage order
with their credits, edit strength and the eight hotspot coordinates
each. `state.js` holds the rules (hearts, hints, combo, the Blitz
clock), `viewport.js` the shared zoom-and-pan maths, `render.js`
draws the panels, markers and lens, `audio.js` the sounds, and
`main.js` wires input to all of it. Screenshot states live behind
`?shot=cover|menu|blitz|zoom`.

The twins were composited offline by `tools/build-photos.py`, which
downloads each source photograph from Wikimedia Commons, crops it to
4:3, prints it at 1600×1200, and applies the eight edits — repaints,
clone-stamp vanishings, lit and darkened patches, the occasional
bird. `node tools/logic-test.mjs` checks that every scene is
clearable 8/8 through the real hit-test, that the difficulty ramp
never goes backwards, and that the Blitz clock, combo and zoom maths
behave.

## Photograph credits

All photographs via Wikimedia Commons, under the licences shown; the
tampered twin of each print is ours.

1. Machu Picchu, Peru — Pedro Szekely (CC BY-SA 2.0)
2. Golden Gate, San Francisco — Basham85 (CC BY-SA 3.0)
3. Eiffel Tower, Paris — missbossy (CC BY 2.0)
4. Taj Mahal, Agra — Yann; edited by Jim Carter (CC BY-SA 4.0)
5. Sydney Harbour — Benh LIEU SONG (CC BY-SA 4.0)
6. Westminster, London — Diliff (CC BY-SA 2.5)
7. Borobudur, Java — CEphoto, Uwe Aranas (CC BY-SA 3.0)
8. Grand Canal, Venice — Paul Berzinn (CC BY-SA 3.0)
9. Oia, Santorini — Danbu14 (CC BY-SA 3.0)
10. Fushimi Inari, Kyoto — Kovacs Bela-Hungary (CC BY 3.0)
11. Burano from above — Kasa Fue (CC BY-SA 4.0)
12. Shibuya Crossing, Tokyo — Benh LIEU SONG (CC BY-SA 2.0)
13. Colosseum, Rome — Diliff (CC BY-SA 2.5)
14. Chureito Pagoda, Mount Fuji — Supanut Arunoprayote (CC BY 4.0)
15. Hallstatt, Austria — Gopavasanth (CC BY 4.0)
16. Damrak canal houses, Amsterdam — Basile Morin (CC BY-SA 4.0)
17. Hong Kong Harbour — Benh LIEU SONG (CC BY-SA 4.0)
18. Times Square, New York — Suicasmo (CC BY-SA 4.0)
