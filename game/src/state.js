// The rules of one hunt: hearts, hints, streaks, score, and the
// 60-second Blitz clock. Pure logic, no DOM, so the test suite can
// clear every scene through the same hit-test the game uses.

export const HEARTS_PER_LEVEL = 5;
export const HINTS_PER_LEVEL = 5;
export const BLITZ_SECONDS = 60;
export const WRONG_TAP_SECONDS = 5;
export const HIT_SLACK = 1.7; // tap tolerance, as a multiple of the radius

export class Hunt {
  constructor(scene, mode = "relaxed") {
    this.scene = scene;
    this.mode = mode; // "relaxed" | "blitz"
    this.found = new Set();
    this.hearts = HEARTS_PER_LEVEL;
    this.hintsLeft = HINTS_PER_LEVEL;
    this.hintTarget = -1;
    this.hintLevel = 0; // 1 glow, 2 quadrant, 3 dashed circle
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.timeLeft = BLITZ_SECONDS;
    this.over = false;
    this.won = false;
    this.wrongTaps = 0;
  }

  get total() {
    return this.scene.spots.length;
  }

  get remaining() {
    return this.total - this.found.size;
  }

  get comboMultiplier() {
    // Blitz combo: each chained find raises the multiplier, capped at x4.
    return Math.min(4, 1 + this.streak * 0.5);
  }

  get stars() {
    const f = this.found.size;
    if (f >= this.total) return 3;
    if (f >= 5) return 2;
    if (f >= 2) return 1;
    return 0;
  }

  // Nearest unfound difference within tap tolerance, or -1.
  hitTest(x, y) {
    let best = -1;
    let bestDist = Infinity;
    this.scene.spots.forEach((spot, i) => {
      if (this.found.has(i)) return;
      const d = Math.hypot(x - spot.x, y - spot.y);
      if (d <= spot.r * HIT_SLACK && d < bestDist) {
        best = i;
        bestDist = d;
      }
    });
    return best;
  }

  // A tap in print coordinates. Returns what happened for the UI/audio.
  tap(x, y) {
    if (this.over) return { kind: "over" };
    const hit = this.hitTest(x, y);
    if (hit >= 0) {
      this.found.add(hit);
      const gained = Math.round(100 * (this.mode === "blitz" ? this.comboMultiplier : 1));
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.score += gained;
      let heartBack = false;
      if (this.streak % 3 === 0 && this.hearts < HEARTS_PER_LEVEL) {
        this.hearts += 1;
        heartBack = true;
      }
      if (this.hintTarget === hit) {
        this.hintTarget = -1;
        this.hintLevel = 0;
      }
      if (this.remaining === 0) {
        this.over = true;
        this.won = true;
        if (this.mode === "blitz") this.score += Math.round(this.timeLeft) * 10;
        if (this.hearts === HEARTS_PER_LEVEL) this.score += 250;
      }
      return { kind: "found", index: hit, gained, heartBack, won: this.won };
    }
    this.wrongTaps += 1;
    this.streak = 0;
    this.hearts -= 1;
    if (this.mode === "blitz") this.timeLeft = Math.max(0, this.timeLeft - WRONG_TAP_SECONDS);
    if (this.hearts <= 0 || (this.mode === "blitz" && this.timeLeft <= 0)) {
      this.over = true;
      this.won = false;
    }
    return { kind: "wrong", hearts: this.hearts, over: this.over };
  }

  // Three-strength hints on one target: glow, quadrant, dashed circle.
  useHint() {
    if (this.over || this.hintsLeft <= 0 || this.remaining === 0) return null;
    if (this.hintTarget < 0 || this.found.has(this.hintTarget) || this.hintLevel >= 3) {
      const open = this.scene.spots
        .map((_, i) => i)
        .filter((i) => !this.found.has(i) && i !== this.hintTarget);
      if (!open.length) return null;
      this.hintTarget = open[Math.floor(Math.random() * open.length)];
      this.hintLevel = 0;
    }
    this.hintLevel += 1;
    this.hintsLeft -= 1;
    this.score = Math.max(0, this.score - 25);
    return { index: this.hintTarget, level: this.hintLevel, left: this.hintsLeft };
  }

  // Advance the Blitz clock; returns true when time runs out.
  tick(dtSeconds) {
    if (this.mode !== "blitz" || this.over) return false;
    this.timeLeft -= dtSeconds;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.over = true;
      this.won = false;
      return true;
    }
    return false;
  }

  difficultyLabel() {
    const stage = this.scene.stage;
    if (stage <= 3) return "Warm-up";
    if (stage <= 6) return "Easy";
    if (stage <= 9) return "Tricky";
    if (stage <= 12) return "Hard";
    if (stage <= 15) return "Expert";
    return "Brutal";
  }

  difficultyDots() {
    return Math.min(6, Math.ceil(this.scene.stage / 3));
  }
}
