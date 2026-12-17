// The atlas itself: fourteen wings of fifteen plates, generated once
// from their seeds. The counts the cover advertises are read off this
// catalog, never typed by hand — if generation ever produced fewer
// plates or fewer differences, the title would say so.

import { WINGS, PLATES_PER_WING } from "./wings.js";
import { generatePlate } from "./scene-gen.js";

export const PLATES = [];
for (let w = 0; w < WINGS.length; w++)
  for (let p = 0; p < PLATES_PER_WING; p++) PLATES.push(generatePlate(w, p));

export const TOTAL_PLATES = PLATES.length;
export const TOTAL_DIFFS = PLATES.reduce((sum, plate) => sum + plate.diffs.length, 0);

export function plateByNumber(number) {
  return PLATES[Math.min(TOTAL_PLATES, Math.max(1, number)) - 1];
}
