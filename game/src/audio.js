// Small synthesised sounds: no audio files, just oscillators.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = "sine", gain = 0.12) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sounds = {
  found(streak = 1) {
    const base = 620 + Math.min(streak, 8) * 45;
    tone(base, 0, 0.16, "triangle", 0.14);
    tone(base * 1.5, 0.07, 0.2, "triangle", 0.12);
  },
  wrong() {
    tone(150, 0, 0.22, "sawtooth", 0.07);
    tone(110, 0.05, 0.26, "sawtooth", 0.06);
  },
  hint() {
    tone(880, 0, 0.14, "sine", 0.1);
    tone(1174, 0.1, 0.18, "sine", 0.09);
  },
  heartBack() {
    tone(523, 0, 0.14, "triangle", 0.12);
    tone(784, 0.09, 0.2, "triangle", 0.12);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle", 0.13));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.34, "triangle", 0.11));
  },
  tick() {
    tone(1200, 0, 0.05, "square", 0.035);
  },
};
