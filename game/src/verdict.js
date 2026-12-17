// The Surveyor's Verdict and the Miss Autopsy.
//
// Every hunt ends with a verdict, not a shrug: stars, the clock, the
// hearts left standing, and the score taken apart line by line so the
// player can see exactly what the streak paid and what the lamp cost.
// And when a hunt fails — hearts gone, the minute gone, or the player
// gives the plate up — the autopsy names every change that got away,
// straight from the tamper log, and marks where it was hiding. No
// difference in this atlas is allowed to stay a secret after the hunt:
// fair while you play, auditable once you stop.
//
// Pure logic, no DOM — main.js paints what this module decides, and
// tools/logic-test.mjs proves the arithmetic and the autopsy complete.

import { CODEX_BY_ID } from "./tamper.js";
import { DIFFS_PER_PLATE, PLATES_PER_WING } from "./wings.js";

export function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// The score, taken apart. Rows sum to hunt.score exactly — the ledger
// in state.js records what was actually paid and actually charged
// (a hint at score 0 costs nothing, and the verdict says so).
export function scoreRows(hunt) {
  const L = hunt.ledger;
  const rows = [
    { label: `${hunt.found.size} find${hunt.found.size === 1 ? "" : "s"} × 100`, value: L.base },
  ];
  if (L.streakBonus > 0)
    rows.push({ label: `Streak bonus (best run ${hunt.bestStreak}, up to ×4)`, value: L.streakBonus });
  if (L.heartsBonus > 0)
    rows.push({ label: `${hunt.hearts} heart${hunt.hearts === 1 ? "" : "s"} to spare × 50`, value: L.heartsBonus });
  if (L.timeBonus > 0)
    rows.push({ label: "Blitz time left × 5", value: L.timeBonus });
  if (L.hintsUsed > 0)
    rows.push({
      label: `${L.hintsUsed} hint${L.hintsUsed === 1 ? "" : "s"}${L.hintCost === 0 ? " (free at score 0)" : ""}`,
      value: -L.hintCost,
    });
  if (L.lampsUsed > 0)
    rows.push({
      label: `Surveyor's lamp × ${L.lampsUsed}${L.lampCost === 0 ? " (free at score 0)" : ""}`,
      value: -L.lampCost,
    });
  return rows;
}

// How a wing stands: plates cleared, stars banked, and how many of
// the twenty-eight Codex kinds the cleared plates between them have caught
// (clearing a plate means naming all nine of its kinds, so the count
// is read off the cleared plates themselves, never estimated).
export function wingVerdict(plate, done, wingPlates) {
  const clearedPlates = wingPlates.filter((p) => done[p.number] > 0);
  const kinds = new Set();
  for (const p of clearedPlates) for (const d of p.diffs) kinds.add(d.kindId);
  return {
    numeral: plate.wing.numeral,
    name: plate.wing.name,
    cleared: clearedPlates.length,
    total: PLATES_PER_WING,
    stars: clearedPlates.reduce((s, p) => s + done[p.number], 0),
    maxStars: PLATES_PER_WING * 3,
    kindsCaught: kinds.size,
    complete: clearedPlates.length === PLATES_PER_WING,
  };
}

// The plate verdict: everything the end screen shows, decided here.
export function plateVerdict(hunt, plate, done, wingPlates) {
  const won = hunt.status === "won";
  return {
    won,
    reason: hunt.endReason, // cleared | hearts | time | gave-up
    title: won
      ? `Surveyor's Verdict — Plate ${plate.number} cleared`
      : hunt.endReason === "gave-up"
        ? `Miss Autopsy — Plate ${plate.number} given up`
        : `Miss Autopsy — Plate ${plate.number} got away`,
    plateTitle: plate.title,
    stars: hunt.stars(),
    found: hunt.found.size,
    total: DIFFS_PER_PLATE,
    clock: formatClock(hunt.elapsed),
    hearts: hunt.hearts,
    bestStreak: hunt.bestStreak,
    wrongTaps: hunt.ledger.wrongTaps,
    rows: scoreRows(hunt),
    score: hunt.score,
    wing: wingVerdict(plate, done, wingPlates),
    autopsy: won ? [] : missAutopsy(hunt, plate),
  };
}

// Every unfound difference, named from the tamper log with its Codex
// kind and the hotspot it was hiding in — the markers main.js draws
// on both plates and the list the verdict sheet prints.
export function missAutopsy(hunt, plate) {
  return plate.diffs
    .map((diff, index) => ({ diff, index }))
    .filter(({ index }) => !hunt.found.has(index))
    .map(({ diff, index }, n) => ({
      n: n + 1,
      index,
      log: diff.log,
      kindId: diff.kindId,
      kindName: CODEX_BY_ID[diff.kindId]?.name ?? diff.kindId,
      x: diff.x, y: diff.y, r: diff.r,
      altX: diff.altX, altY: diff.altY,
    }));
}
