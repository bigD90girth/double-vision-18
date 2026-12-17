// Logic test for The Folded Atlas. Builds the whole catalog in Node
// and proves the claims the cover makes: 210 plates, 1,890 differences,
// every plate clearable by tapping its own hotspots, all twenty-eight Codex
// kinds in use, and a difficulty ramp that only ever rises wing to
// wing. Run: node tools/logic-test.mjs

import { PLATES, TOTAL_PLATES, TOTAL_DIFFS } from "../game/src/catalog.js";
import { WINGS, PLATES_PER_WING, DIFFS_PER_PLATE, wingRamp } from "../game/src/wings.js";
import { CODEX } from "../game/src/tamper.js";
import { hitTest, PLATE_W, PLATE_H, generatePlate } from "../game/src/scene-gen.js";
import { Hunt } from "../game/src/state.js";
import { plateVerdict, missAutopsy, wingVerdict, scoreRows } from "../game/src/verdict.js";

let failures = 0;
const check = (ok, label) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${label}`);
  if (!ok) failures++;
};

// Counts are the catalog's, and the catalog is the size advertised.
check(TOTAL_PLATES === 210, `210 plates (catalog has ${TOTAL_PLATES})`);
check(TOTAL_DIFFS === 1890, `1,890 differences (catalog has ${TOTAL_DIFFS})`);
check(WINGS.length === 14 && PLATES_PER_WING === 15, "14 wings x 15 plates");
check(PLATES.every((p) => p.diffs.length === DIFFS_PER_PLATE), "9 differences on every plate");

// Every plate clearable: tapping each hotspot centre in turn, through
// the game's own hit test, finds that difference and no other first.
let clearable = 0;
for (const plate of PLATES) {
  const found = new Set();
  let ok = true;
  for (let i = 0; i < plate.diffs.length; i++) {
    const d = plate.diffs[i];
    if (hitTest(plate, d.x, d.y, found) !== i) { ok = false; break; }
    found.add(i);
  }
  if (ok && found.size === DIFFS_PER_PLATE) clearable++;
}
check(clearable === TOTAL_PLATES, `every plate clearable 9/9 via hit test (${clearable}/${TOTAL_PLATES})`);

// Hotspots inside the plate, kinds distinct per plate, logs named.
check(PLATES.every((p) => p.diffs.every((d) =>
  d.x >= 0 && d.x <= PLATE_W && d.y >= 0 && d.y <= PLATE_H && d.r > 0)),
  "all hotspots inside the plate");
check(PLATES.every((p) => new Set(p.diffs.map((d) => d.kindId)).size === DIFFS_PER_PLATE),
  "9 distinct Codex kinds on every plate");
check(PLATES.every((p) => p.diffs.every((d) => typeof d.log === "string" && d.log.length > 12)),
  "every difference has a named log line");

// The whole Codex earns its keep.
const kindCounts = {};
for (const p of PLATES) for (const d of p.diffs) kindCounts[d.kindId] = (kindCounts[d.kindId] || 0) + 1;
const minKind = Math.min(...CODEX.map((k) => kindCounts[k.id] || 0));
check(CODEX.length === 28, "Codex holds 28 kinds");
check(minKind >= 35, `every Codex kind used at least 35 times (rarest: ${minKind})`);
console.log("     kind counts:", CODEX.map((k) => `${k.id}=${kindCounts[k.id] || 0}`).join(" "));

// The eight kinds added for the final wings each turn a real dial:
// apply them to a surveyed object and prove the redrawing differs in
// exactly the field the log line names.
{
  const { applyTamper } = await import("../game/src/tamper.js");
  const { Rng } = await import("../game/src/rng.js");
  const sample = PLATES[209].objectsA.find((o) => o.zone === "town" && o.shadow !== 0);
  const wing = WINGS[13];
  const turns = {
    stretched: (m) => m.scaleX > 1.2, narrowed: (m) => m.scaleX < 0.8,
    taller: (m) => m.scaleY > 1.2, ghosted: (m) => m.alpha < 0.6,
    ringed: (m) => m.halo === true, secondcoat: (m) => m.c2 !== sample.c2,
    unshadowed: (m) => m.shadow === 0 && sample.shadow !== 0,
    toppled: (m) => Math.abs(m.tilt) > 0.35,
  };
  for (const [kindId, turned] of Object.entries(turns)) {
    const { mutated, log } = applyTamper(kindId, sample, new Rng(7), 0.95, wing);
    check(turned(mutated) && log.length > 12, `new kind ${kindId} turns its dial ("${log}")`);
  }
}

// The ramp: subtlety up, hotspot down, density up — every wing, no dips.
let rampOk = true;
for (let w = 1; w < WINGS.length; w++) {
  const a = wingRamp(w - 1), b = wingRamp(w);
  if (!(b.subtlety > a.subtlety && b.radius < a.radius && b.density > a.density)) rampOk = false;
}
check(rampOk, "ramp monotonic across all 14 wings (subtlety up, radius down, density up)");
const wingDensity = WINGS.map((_, w) =>
  PLATES.filter((p) => p.wingIndex === w).reduce((s, p) => s + p.density, 0) / PLATES_PER_WING);
check(wingDensity.every((d, i) => i === 0 || d > wingDensity[i - 1]),
  `plate density rises wing to wing (${wingDensity.map((d) => d.toFixed(0)).join(" -> ")})`);
check(PLATES.every((p) => p.density === wingRamp(p.wingIndex).density),
  "every plate holds exactly its wing's object density");

// Determinism: the same seed redraws the same plate, byte for byte.
const again = generatePlate(13, 14);
const orig = PLATES[PLATES.length - 1];
check(JSON.stringify(again.diffs) === JSON.stringify(orig.diffs) &&
      JSON.stringify(again.objectsB) === JSON.stringify(orig.objectsB),
  "generation is deterministic from seed");

// The two panels really differ by nine objects' worth of dials:
// object counts move only for vanish / intruder / twin.
let surgeryOk = true;
for (const p of PLATES) {
  const delta = p.diffs.reduce((s, d) =>
    s + (d.kindId === "vanished" ? -1 : d.kindId === "appeared" || d.kindId === "twinned" ? 1 : 0), 0);
  if (p.objectsB.length - p.objectsA.length !== delta) surgeryOk = false;
}
check(surgeryOk, "redrawing object count matches vanish/intruder/twin surgery");

// The Surveyor's Verdict: a won hunt's score rows sum to its score,
// with hint and lamp charged in the open, stars and clock decided.
{
  const plate = PLATES[167];
  const hunt = new Hunt(plate, "blitz");
  hunt.elapsed = 38; hunt.timeLeft = 22;
  hunt.useHint(); // at score 0 a hint is free, and the ledger knows it
  for (const d of plate.diffs) hunt.tap(d.x, d.y, 0);
  hunt.useLamp(0); // over: no charge after the verdict
  const wing = PLATES.slice(plate.wingIndex * PLATES_PER_WING, (plate.wingIndex + 1) * PLATES_PER_WING);
  const done = { 166: 3, 167: 2, 168: hunt.stars() };
  const v = plateVerdict(hunt, plate, done, wing);
  check(v.won && v.reason === "cleared" && v.found === 9 && v.autopsy.length === 0,
    "verdict: cleared plate, 9 of 9, no autopsy");
  check(v.rows.reduce((s, r) => s + r.value, 0) === v.score && v.score === hunt.score,
    `verdict: score rows sum to the score (${v.score})`);
  check(hunt.ledger.base === 900 && hunt.ledger.streakBonus > 0 &&
        hunt.ledger.heartsBonus === hunt.hearts * 50 && hunt.ledger.timeBonus === 110,
    "verdict: base + streak + hearts + Blitz time all in the ledger");
  check(v.clock === "0:38" && v.stars === hunt.stars() && v.wing.cleared === 3 &&
        v.wing.stars === 3 + 2 + hunt.stars() && v.wing.kindsCaught > 9,
    `verdict: clock, stars, wing standing (${v.wing.cleared}/15, ${v.wing.kindsCaught} kinds caught)`);
}

// The Miss Autopsy: hearts gone, time gone, and given up — every
// unfound difference listed, named, kinded and marked, none found.
for (const ending of ["hearts", "time", "gave-up"]) {
  const plate = PLATES[126];
  const hunt = new Hunt(plate, ending === "time" ? "blitz" : "relaxed");
  for (const i of [0, 2, 4, 6]) hunt.tap(plate.diffs[i].x, plate.diffs[i].y, 0);
  if (ending === "hearts") { hunt.hearts = 1; hunt.tap(2, 2, 0); }
  if (ending === "time") hunt.tick(61);
  if (ending === "gave-up") hunt.giveUp();
  const autopsy = missAutopsy(hunt, plate);
  const wing = PLATES.slice(plate.wingIndex * PLATES_PER_WING, (plate.wingIndex + 1) * PLATES_PER_WING);
  const v = plateVerdict(hunt, plate, {}, wing);
  check(hunt.status === "lost" && hunt.endReason === ending,
    `autopsy (${ending}): hunt lost for that reason`);
  check(autopsy.length === 5 && autopsy.every((m) =>
          !hunt.found.has(m.index) && m.log === plate.diffs[m.index].log &&
          m.kindName.length > 2 && m.x === plate.diffs[m.index].x),
    `autopsy (${ending}): all 5 misses named with kind and hotspot`);
  check(v.autopsy.length === 5 && v.rows.reduce((s, r) => s + r.value, 0) === v.score,
    `autopsy (${ending}): verdict carries the list, rows still sum`);
}

// Wing verdict: a finished wing reads complete, kinds capped at 28.
{
  const plate = PLATES[0];
  const wing = PLATES.slice(0, PLATES_PER_WING);
  const done = Object.fromEntries(wing.map((p) => [p.number, 3]));
  const w = wingVerdict(plate, done, wing);
  check(w.complete && w.cleared === 15 && w.stars === 45 && w.kindsCaught <= 28,
    `wing verdict: complete wing 15/15, 45 stars, ${w.kindsCaught} kinds`);
  check(scoreRows(new Hunt(plate)).length === 1, "verdict: untouched hunt rows are just the finds line");
}

console.log(failures ? `\n${failures} FAILURE(S)` : "\nall logic checks passed");
process.exit(failures ? 1 : 0);
