// One plate's hunt: hearts, hints, lamp charges, streak, score and
// the Blitz clock. Pure rules, no DOM — main.js paints what this says.

import { hitTest } from "./scene-gen.js";
import { DIFFS_PER_PLATE } from "./wings.js";

export const BLITZ_SECONDS = 60;

export class Hunt {
  constructor(plate, mode = "relaxed") {
    this.plate = plate;
    this.mode = mode;
    this.found = new Set();
    this.order = [];
    this.hearts = 5;
    this.hints = 5;
    this.lampCharges = 3;
    this.streak = 0;
    this.bestStreak = 0;
    this.score = 0;
    this.timeLeft = mode === "blitz" ? BLITZ_SECONDS : Infinity;
    this.elapsed = 0;
    this.status = "playing"; // playing | won | lost
    this.wrong = null;
    this.hintIndex = -1;
    this.lampUntil = 0;
  }

  get left() { return DIFFS_PER_PLATE - this.found.size; }
  get multiplier() { return Math.min(4, 1 + Math.floor(this.streak / 2)); }

  stars() {
    if (this.status !== "won") return 0;
    if (this.hearts >= 5) return 3;
    if (this.hearts >= 3) return 2;
    return 1;
  }

  tap(x, y, now) {
    if (this.status !== "playing") return { result: "over" };
    const hit = hitTest(this.plate, x, y, this.found);
    if (hit >= 0) {
      this.found.add(hit);
      this.order.push(hit);
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const gained = 100 * this.multiplier;
      this.score += gained;
      if (this.streak % 3 === 0 && this.hearts < 5) this.hearts++;
      this.hintIndex = -1;
      if (this.found.size === DIFFS_PER_PLATE) {
        this.status = "won";
        this.score += this.hearts * 50 + (this.mode === "blitz" ? Math.round(this.timeLeft) * 5 : 0);
      }
      return { result: "found", index: hit, gained, diff: this.plate.diffs[hit] };
    }
    this.hearts--;
    this.streak = 0;
    this.wrong = { x, y, at: now };
    if (this.mode === "blitz") this.timeLeft = Math.max(0, this.timeLeft - 5);
    if (this.hearts <= 0 || this.timeLeft <= 0) this.status = "lost";
    return { result: "wrong" };
  }

  useHint() {
    if (this.status !== "playing" || this.hints <= 0) return -1;
    const unfound = this.plate.diffs.map((_, i) => i).filter((i) => !this.found.has(i));
    if (!unfound.length) return -1;
    this.hints--;
    this.hintIndex = unfound[Math.floor(Math.random() * unfound.length)];
    this.score = Math.max(0, this.score - 50);
    return this.hintIndex;
  }

  useLamp(now) {
    if (this.status !== "playing" || this.lampCharges <= 0) return false;
    this.lampCharges--;
    this.lampUntil = now + 1500;
    this.score = Math.max(0, this.score - 150);
    return true;
  }

  lampGlow(now) {
    if (now >= this.lampUntil) return 0;
    const remaining = this.lampUntil - now;
    return Math.min(1, remaining / 500);
  }

  tick(dtSeconds) {
    if (this.status !== "playing") return;
    this.elapsed += dtSeconds;
    if (this.mode === "blitz") {
      this.timeLeft -= dtSeconds;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.status = "lost"; }
    }
  }
}
