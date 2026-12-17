# The Folded Atlas

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![current rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bigD90girth/double-vision-18/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bigD90girth/double-vision-18/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

Every plate in this atlas was surveyed once, then redrawn by a rival
cartographer who changed nine things and signed nothing. A lighthouse
loses a stripe. A tent gets repainted marigold. The moon turns a
phase, a pine is suddenly hollow, a boat that was never surveyed sits
in the harbour like it owns the place.

There are 210 plates in fourteen wings, 1,890 differences in all, and
the plates are paintings rather than photographs on purpose. A changed
thing here is a whole object with a hard outline — a stripe, a sign,
a shadow falling the wrong way — so it stays findable at thumbnail
size and stays sharp when you lean in to 400%. Nothing hides in
texture. If you missed it, you missed it honestly.

## What's in it

- **210 plates, 1,890 differences, 28 kinds of tampering.** The
  Surveyor's Codex lists all twenty-eight: the Vanishing, the
  Intruder, Fresh Paint, Mirror Hand, the Miscount, Phase Turn,
  Shadow Turned — and, in the last wings, the rival's newer habits:
  things stretched wide or squeezed narrow, drawn taller, faded to
  a ghost, ringed in brass, given a second coat, robbed of their
  shadow, or toppled halfway down. Each plate uses nine different
  kinds, and the rarest kind in the atlas still turns up 37 times.
- **A tamper log that names every find.** Not just a ring and a point:
  "lighthouse stripes: 4 → 3", "the street lamp on the left: star
  sign → diamond sign". Unfound changes sit in the log as ? slots, so
  you always know how much trouble is left.
- **Fourteen wings, easiest first.** First Light Meadows is big and
  obvious — 30 things a plate, changes you could spot from the door.
  The atlas ends past the Night Survey, in the Observatory of the
  Small Hours and finally the Rival's Signature, where there are 54
  things a plate and the same nine
  changes are turned by a fraction as much: a shrink takes a fifth
  instead of half, a repaint moves one colour step instead of three.
  Subtlety rises, hotspot shrinks, density climbs, every wing, no
  dips. The logic test asserts all three.
- **Zoom and pan, both plates together.** Scroll, pinch, double-click
  or the + / − buttons: 100% to 400%, the redrawing always showing
  the same corner as the survey. Dragging to pan never spends a
  heart, and a tap lands true at any zoom.
- **The surveyor's lamp and the loupe.** The lamp makes every unfound
  difference glow for a breath, three charges a plate, and it costs
  score, so it's a confession, not a strategy. The loupe mirrors a
  magnifier on both plates at once.
- **Blitz 60s.** One minute a plate, streak multiplier up to ×4 on
  the HUD. A wrong tap costs a heart and five seconds. Prefer no
  clock? Relaxed mode is one button away. Either way you get five
  hearts, five hints on the lightbulb badge, and stars that fill as
  the log fills.
- **The Surveyor's Verdict closes every plate.** Stars, the clock,
  the hearts still standing, and the score taken apart line by
  line — what the streak paid, what the lamp and the hints cost,
  the hearts and Blitz seconds that paid out — over a wing summary:
  plates cleared, wing stars banked, Codex kinds caught in the
  wing. The rows sum to the score on the HUD; the logic test checks
  that they do.
- **The Miss Autopsy names what got away.** Run out of hearts or
  minute, or give the plate up, and every change you missed is
  marked in teal on both plates and listed by name from the tamper
  log, Codex kind and all — "the moon hollowed out", not a bare ?
  slot. Fair while you hunt, auditable once you stop. Surrender
  teaches the plate instead of just ending it.
- Progress is kept: cleared plates, stars per plate, and a running
  count of how many of each Codex kind you've caught. Keyboard play
  too — arrows and Enter to mark, `H` hint, `F` lamp, `L` loupe,
  `M` plates, `C` codex, `R` restart, `G` give up, `0` reset view.

## How the counts stay honest

No plate is a stored image. Each one is generated from a seed:
`scene-gen.js` arranges 30 to 54 objects in four rows, `tamper.js`
turns nine dials from the Codex, and `catalog.js` builds all 210
plates and counts them. The numbers in the title are read off that
catalog, not typed in. `node tools/logic-test.mjs` rebuilds the whole
atlas in Node and proves every plate clearable by tapping its own
hotspots through the game's hit test, all twenty-eight kinds in use
(each of the eight newest proved to turn its own dial), the
ramp monotonic, generation deterministic. It takes a fifth of a
second.

## Playing it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then visit the printed local address
```

No build step, no network, no image files at all. The whole atlas —
210 paintings and their 210 redrawings — is under 100 KB of JavaScript
that draws itself.
