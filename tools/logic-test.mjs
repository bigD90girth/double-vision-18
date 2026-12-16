// Logic test for The Folded Atlas. Builds the whole catalog in Node
// and proves the claims the cover makes: 180 plates, 1,620 differences,
// every plate clearable by tapping its own hotspots, all twenty Codex
// kinds in use, and a difficulty ramp that only ever rises wing to
// wing. Run: node tools/logic-test.mjs

import { PLATES, TOTAL_PLATES, TOTAL_DIFFS } from "../game/src/catalog.js";
import { WINGS, PLATES_PER_WING, DIFFS_PER_PLATE, wingRamp } from "../game/src/wings.js";
import { CODEX } from "../game/src/tamper.js";
import { hitTest, PLATE_W, PLATE_H, generatePlate } from "../game/src/scene-gen.js";

let failures = 0;
const check = (ok, label) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${label}`);
  if (!ok) failures++;
};

// Counts are the catalog's, and the catalog is the size advertised.
check(TOTAL_PLATES === 180, `180 plates (catalog has ${TOTAL_PLATES})`);
check(TOTAL_DIFFS === 1620, `1,620 differences (catalog has ${TOTAL_DIFFS})`);
check(WINGS.length === 12 && PLATES_PER_WING === 15, "12 wings x 15 plates");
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
check(CODEX.length === 20, "Codex holds 20 kinds");
check(minKind >= 40, `every Codex kind used at least 40 times (rarest: ${minKind})`);
console.log("     kind counts:", CODEX.map((k) => `${k.id}=${kindCounts[k.id] || 0}`).join(" "));

// The ramp: subtlety up, hotspot down, density up — every wing, no dips.
let rampOk = true;
for (let w = 1; w < WINGS.length; w++) {
  const a = wingRamp(w - 1), b = wingRamp(w);
  if (!(b.subtlety > a.subtlety && b.radius < a.radius && b.density > a.density)) rampOk = false;
}
check(rampOk, "ramp monotonic across all 12 wings (subtlety up, radius down, density up)");
const wingDensity = WINGS.map((_, w) =>
  PLATES.filter((p) => p.wingIndex === w).reduce((s, p) => s + p.density, 0) / PLATES_PER_WING);
check(wingDensity.every((d, i) => i === 0 || d > wingDensity[i - 1]),
  `plate density rises wing to wing (${wingDensity.map((d) => d.toFixed(0)).join(" -> ")})`);
check(PLATES.every((p) => p.density === wingRamp(p.wingIndex).density),
  "every plate holds exactly its wing's object density");

// Determinism: the same seed redraws the same plate, byte for byte.
const again = generatePlate(11, 14);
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

console.log(failures ? `\n${failures} FAILURE(S)` : "\nall logic checks passed");
process.exit(failures ? 1 : 0);
