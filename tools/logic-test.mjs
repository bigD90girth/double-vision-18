// Logic test: every scene clearable 8/8 through the real hit-test,
// difficulty ramp strictly monotonic to stage 18, Blitz 60s rules,
// zoom/pan maths, and photo prints present at 1600x1200 WebP.
import { SCENES } from "../game/src/scene-data.js";
import { Hunt, BLITZ_SECONDS } from "../game/src/state.js";
import { Viewport, PRINT_W, PRINT_H } from "../game/src/viewport.js";
import { readFileSync, existsSync } from "node:fs";

let failures = 0;
const check = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures += 1;
};

check("18 scenes", SCENES.length === 18);
check("144 differences", SCENES.reduce((n, s) => n + s.spots.length, 0) === 144);
check("stages 1..18 in order", SCENES.every((s, i) => s.stage === i + 1));
check("8 spots per scene", SCENES.every((s) => s.spots.length === 8));
check("spots inside print", SCENES.every((s) =>
  s.spots.every((p) => p.x > 0 && p.x < PRINT_W && p.y > 0 && p.y < PRINT_H)));
check("credits on every scene", SCENES.every((s) => /CC BY/.test(s.credit)));

// Ramp: strength and mean radius strictly decrease every stage.
let rampOk = true;
for (let i = 1; i < SCENES.length; i++) {
  if (!(SCENES[i].strength < SCENES[i - 1].strength)) rampOk = false;
  if (!(SCENES[i].avgRadius < SCENES[i - 1].avgRadius)) rampOk = false;
  const mean = SCENES[i].spots.reduce((n, p) => n + p.r, 0) / 8;
  if (Math.abs(mean - SCENES[i].avgRadius) > 0.6) rampOk = false;
}
check("ramp monotonic: strength + avg radius shrink to stage 18", rampOk);
check("stage 18 strength 0.25 / avg radius 18.3",
  SCENES[17].strength === 0.25 && SCENES[17].avgRadius === 18.3);

// Every scene clearable 8/8 via the real tap path, no hearts lost.
let clearOk = true;
for (const s of SCENES) {
  const hunt = new Hunt(s, "relaxed");
  for (const spot of s.spots) {
    const r = hunt.tap(spot.x, spot.y);
    if (r.kind !== "found") clearOk = false;
  }
  if (!hunt.won || hunt.remaining !== 0 || hunt.hearts !== 5) clearOk = false;
}
check("all 18 scenes clearable 8/8, hearts intact", clearOk);

// Wrong taps, hearts, game over.
{
  const hunt = new Hunt(SCENES[0], "relaxed");
  // a point far from every spot
  let far = { x: 30, y: 30 };
  outer: for (let x = 30; x < PRINT_W; x += 60) {
    for (let y = 30; y < PRINT_H; y += 60) {
      if (hunt.hitTest(x, y) === -1) { far = { x, y }; break outer; }
    }
  }
  for (let i = 0; i < 5; i++) hunt.tap(far.x, far.y);
  check("5 wrong taps = game over", hunt.over && !hunt.won && hunt.hearts === 0);
}

// Hints: three strengths, badge counts down from 5.
{
  const hunt = new Hunt(SCENES[5], "relaxed");
  const levels = [hunt.useHint(), hunt.useHint(), hunt.useHint()];
  check("hint levels 1-2-3 on one target",
    levels.every((h, i) => h && h.level === i + 1 && h.index === levels[0].index));
  check("hint badge 5 -> 2", hunt.hintsLeft === 2);
}

// Blitz 60s: clock, combo multiplier, wrong tap costs 5s + heart.
{
  check("blitz is 60 seconds", BLITZ_SECONDS === 60);
  const hunt = new Hunt(SCENES[17], "blitz");
  check("blitz starts at 60.0", hunt.timeLeft === 60);
  hunt.tick(10);
  check("blitz clock ticks", Math.abs(hunt.timeLeft - 50) < 1e-9);
  const s0 = SCENES[17].spots[0];
  const first = hunt.tap(s0.x, s0.y);
  const s1 = SCENES[17].spots[1];
  const second = hunt.tap(s1.x, s1.y);
  check("combo multiplier grows (100 then 150)",
    first.gained === 100 && second.gained === 150);
  const before = hunt.timeLeft;
  let far = { x: 20, y: 1180 };
  if (hunt.hitTest(far.x, far.y) !== -1) far = { x: 1580, y: 20 };
  hunt.tap(far.x, far.y);
  check("wrong tap: -5s and -1 heart, streak broken",
    Math.abs(before - hunt.timeLeft - 5) < 1e-9 && hunt.hearts === 4 && hunt.streak === 0);
  hunt.tick(999);
  check("blitz timeout ends hunt", hunt.over && !hunt.won && hunt.timeLeft === 0);
}

// Zoom/pan: 100-400%, synced maths, tap lands true at 400%.
{
  const view = new Viewport();
  const spot = SCENES[15].spots[3];
  view.zoomAt(10, spot, 620, 520);
  check("zoom caps at 400%", view.zoom === 4 && view.percent === 400);
  const screen = view.imageToScreen(spot.x, spot.y, 620, 520);
  const back = view.screenToImage(screen.x, screen.y, 620, 520);
  check("screen<->print round trip at 400%",
    Math.hypot(back.x - spot.x, back.y - spot.y) < 0.01);
  const hunt = new Hunt(SCENES[15], "relaxed");
  check("tap at 400% still hits", hunt.tap(back.x, back.y).kind === "found");
  view.zoomAt(0.01, spot, 620, 520);
  check("zoom floors at 100% and recentres",
    view.zoom === 1 && view.cx === PRINT_W / 2 && view.cy === PRINT_H / 2);
}

// Photo prints: both twins exist, WebP, 1600x1200 (VP8L/VP8X header).
function webpSize(path) {
  const buf = readFileSync(path);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") {
    return null;
  }
  const kind = buf.toString("ascii", 12, 16);
  if (kind === "VP8X") {
    return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  }
  if (kind === "VP8L") {
    const b = buf.readUInt32LE(21);
    return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8 ") {
    return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  }
  return null;
}
let photosOk = true;
for (const s of SCENES) {
  for (const side of ["a", "b"]) {
    const path = new URL(`../game/photos/${s.slug}-${side}.webp`, import.meta.url);
    if (!existsSync(path)) { photosOk = false; continue; }
    const size = webpSize(path);
    if (!size || size.w !== 1600 || size.h !== 1200) photosOk = false;
  }
}
check("36 prints present, all 1600x1200 WebP", photosOk);

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
