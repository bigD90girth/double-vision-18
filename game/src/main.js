// The Folded Atlas — wiring. Catalog, hunt rules, viewport and
// painting live in their own modules; this file owns the DOM, the
// pointer, and the frame loop that keeps both plates in step.

import { PLATES, TOTAL_PLATES, TOTAL_DIFFS, plateByNumber } from "./catalog.js";
import { WINGS, PLATES_PER_WING } from "./wings.js";
import { CODEX } from "./tamper.js";
import { PLATE_W, PLATE_H } from "./scene-gen.js";
import { Hunt } from "./state.js";
import { plateVerdict, missAutopsy } from "./verdict.js";
import { Viewport } from "./viewport.js";
import { drawPlate } from "./render.js";
import { sounds } from "./audio.js";

const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("en-US");

$("codexBtn").textContent = `📖 Codex of ${CODEX.length}`;
$("countsLine").innerHTML =
  `<b>${TOTAL_PLATES}</b> plates · <b>${fmt(TOTAL_DIFFS)}</b> differences · ` +
  `<b>${CODEX.length}</b> kinds of tampering · zoom <b>100–400%</b> · <b>Blitz 60s</b>`;

// ---- progress that survives a visit ------------------------------------
const store = {
  load() {
    try { return JSON.parse(localStorage.getItem("folded-atlas")) || {}; }
    catch { return {}; }
  },
  save(data) {
    try { localStorage.setItem("folded-atlas", JSON.stringify(data)); } catch { /* private mode */ }
  },
};
const progress = Object.assign({ done: {}, codexFound: {}, plate: 1 }, store.load());

// ---- hunt state ---------------------------------------------------------
let mode = "relaxed";
let plate = plateByNumber(progress.plate || 1);
let hunt = new Hunt(plate, mode);
const viewport = new Viewport();
let loupeOn = false;
let mouse = null; // {panel:'A'|'B', x, y} in panel pixels
let crosshair = null; // plate coordinates, keyboard play
let endShownFor = null;

const panels = { A: $("panelA"), B: $("panelB") };

function startPlate(number, keepMode = true) {
  plate = plateByNumber(number);
  if (!keepMode) mode = "relaxed";
  hunt = new Hunt(plate, mode);
  viewport.reset();
  crosshair = null;
  endShownFor = null;
  $("endOverlay").classList.remove("show");
  progress.plate = plate.number;
  store.save(progress);
  updateHud();
}

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2100);
}

// ---- HUD ----------------------------------------------------------------
function updateHud() {
  const wing = plate.wing;
  $("stageLabel").textContent = `Wing ${wing.numeral} · ${wing.name}`;
  $("stagePlace").textContent =
    `Plate ${plate.number} of ${TOTAL_PLATES} — “${plate.title}” · ${wing.mood} · ${plate.density} things drawn, 9 redrawn`;
  const dots = Math.round(((plate.wingIndex + 1) / WINGS.length) * 10);
  $("diffDots").innerHTML = "●".repeat(dots) + `<span class="off">${"●".repeat(10 - dots)}</span>`;
  const litStars = Math.round((hunt.found.size / 9) * 3);
  $("stars").innerHTML = "★".repeat(litStars) + `<span class="off">${"★".repeat(3 - litStars)}</span>`;
  $("hearts").innerHTML = "♥".repeat(hunt.hearts) + `<span class="off">${"♥".repeat(5 - hunt.hearts)}</span>`;
  $("left").textContent = hunt.status === "lost"
    ? `MISS AUTOPSY · ${hunt.left} MISSED, ALL NAMED`
    : hunt.status === "won"
      ? "PLATE CLEARED · 9 OF 9 NAMED"
      : hunt.left === 1 ? "1 DIFFERENCE LEFT" : `${hunt.left} DIFFERENCES LEFT`;
  $("giveUpBtn").disabled = hunt.status !== "playing";
  $("score").textContent = `Score ${fmt(hunt.score)}`;
  $("combo").style.display = hunt.streak >= 2 ? "inline-block" : "none";
  $("combo").textContent = `streak ${hunt.streak} · ×${hunt.multiplier}`;
  $("timer").style.display = mode === "blitz" ? "inline-block" : "none";
  if (mode === "blitz") $("timer").textContent = `⏱ ${hunt.timeLeft.toFixed(1)}`;
  $("hintBadge").textContent = hunt.hints;
  $("lampBadge").textContent = hunt.lampCharges;
  $("lampBtn").disabled = hunt.lampCharges <= 0;
  $("hintBtn").disabled = hunt.hints <= 0;
  $("modeBtn").classList.toggle("on", mode === "blitz");
  $("loupeBtn").classList.toggle("on", loupeOn);
  $("zoomLabel").textContent = `Zoom ${Math.round(viewport.zoom * 100)}%`;

  const chips = [`<span class="logTitle">TAMPER LOG</span>`];
  hunt.order.forEach((diffIndex, n) => {
    chips.push(`<span class="chip found"><b>${n + 1}</b> · ${plate.diffs[diffIndex].log}</span>`);
  });
  if (hunt.status === "lost") {
    // The Miss Autopsy in the log itself: every change that got away,
    // named, numbered to match its teal marker on both plates.
    chips.push(`<span class="logTitle">MISS AUTOPSY</span>`);
    for (const miss of missAutopsy(hunt, plate))
      chips.push(`<span class="chip missed"><b>${miss.n}</b> · ${miss.log}</span>`);
  } else {
    for (let i = hunt.order.length; i < 9; i++) chips.push(`<span class="chip">? · not found yet</span>`);
  }
  $("logStrip").innerHTML = chips.join("");
}

// ---- painting -----------------------------------------------------------
function sizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(50, Math.round(rect.width * dpr));
  const h = Math.max(50, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return { w: rect.width, h: rect.height, dpr };
}

function paintPanel(side, now) {
  const canvas = panels[side];
  const { w, h, dpr } = sizeCanvas(canvas);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#241f4a";
  ctx.fillRect(0, 0, w, h);
  const o = viewport.origin(w, h);
  const opts = {
    found: hunt.found, order: hunt.order,
    lamp: hunt.lampGlow(now), hint: hunt.hintIndex, now,
    wrong: hunt.wrong ? { x: hunt.wrong.x, y: hunt.wrong.y, age: now - hunt.wrong.at } : null,
    autopsy: hunt.status === "lost" ? missAutopsy(hunt, plate) : [],
  };
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(o.s, o.s);
  drawPlate(ctx, plate, side, opts);
  ctx.restore();

  if (crosshair) {
    const p = viewport.plateToScreen(crosshair.x, crosshair.y, w, h);
    ctx.strokeStyle = "#d93a2b"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p.x - 16, p.y); ctx.lineTo(p.x + 16, p.y);
    ctx.moveTo(p.x, p.y - 16); ctx.lineTo(p.x, p.y + 16);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.stroke();
  }

  if (loupeOn && mouse) {
    const platePoint = viewport.screenToPlate(mouse.x, mouse.y,
      panels[mouse.panel].getBoundingClientRect().width,
      panels[mouse.panel].getBoundingClientRect().height);
    const centre = viewport.plateToScreen(platePoint.x, platePoint.y, w, h);
    const R = 88, MAG = 2.2;
    ctx.save();
    ctx.beginPath(); ctx.arc(centre.x, centre.y, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#241f4a"; ctx.fillRect(centre.x - R, centre.y - R, R * 2, R * 2);
    ctx.translate(centre.x, centre.y);
    ctx.scale(MAG, MAG);
    ctx.translate(-centre.x, -centre.y);
    ctx.translate(o.x, o.y);
    ctx.scale(o.s, o.s);
    drawPlate(ctx, plate, side, opts);
    ctx.restore();
    ctx.beginPath(); ctx.arc(centre.x, centre.y, R, 0, Math.PI * 2);
    ctx.strokeStyle = "#1d1830"; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(centre.x, centre.y, R - 4, 0, Math.PI * 2);
    ctx.strokeStyle = "#e9a13b"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centre.x + R * 0.72, centre.y + R * 0.72);
    ctx.lineTo(centre.x + R * 1.25, centre.y + R * 1.25);
    ctx.strokeStyle = "#1d1830"; ctx.lineWidth = 11; ctx.lineCap = "round"; ctx.stroke();
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (hunt.status === "playing") {
    hunt.tick(dt);
    if (mode === "blitz") {
      $("timer").textContent = `⏱ ${hunt.timeLeft.toFixed(1)}`;
      $("timer").classList.toggle("low", hunt.timeLeft <= 10);
      if (hunt.status === "lost") onHuntEnd();
    }
  }
  paintPanel("A", now);
  paintPanel("B", now);
  requestAnimationFrame(frame);
}

// ---- finding things ------------------------------------------------------
function onTapPlate(x, y) {
  const before = hunt.hearts;
  const result = hunt.tap(x, y, performance.now());
  if (result.result === "found") {
    sounds.found(hunt.streak);
    if (hunt.hearts > before) sounds.heartBack();
    progress.codexFound[result.diff.kindId] = (progress.codexFound[result.diff.kindId] || 0) + 1;
    store.save(progress);
    toast(`${result.diff.log}  (+${result.gained})`);
  } else if (result.result === "wrong") {
    sounds.wrong();
    if (hunt.hearts > 0 && hunt.status === "playing") toast("Nothing changed there — a heart for the guess");
  }
  updateHud();
  if (hunt.status !== "playing") onHuntEnd();
}

const wingPlates = () =>
  PLATES.slice(plate.wingIndex * PLATES_PER_WING, (plate.wingIndex + 1) * PLATES_PER_WING);

// The Surveyor's Verdict sheet: stars, clock, hearts, the score taken
// apart, the Miss Autopsy list when the hunt failed, and the wing.
function showVerdict() {
  const v = plateVerdict(hunt, plate, progress.done, wingPlates());
  $("endTitle").textContent = v.title;
  $("endStars").innerHTML = "★".repeat(v.stars) + `<span class="off">${"★".repeat(3 - v.stars)}</span>`;
  const why = {
    cleared: "all nine changes named",
    hearts: "the hearts ran out",
    time: "the minute ran out",
    "gave-up": "given up — every miss named below",
  }[v.reason];
  $("endMeta").textContent =
    `“${v.plateTitle}” · ${v.found} of ${v.total} found · ${why} · ` +
    `clock ${v.clock} · ${v.hearts} heart${v.hearts === 1 ? "" : "s"} left · ` +
    `best streak ${v.bestStreak} · ${v.wrongTaps} wrong tap${v.wrongTaps === 1 ? "" : "s"}`;
  $("verdictRows").innerHTML =
    v.rows.map((r) =>
      `<div class="vrow"><span>${r.label}</span>` +
      `<span class="${r.value < 0 ? "neg" : ""}">${r.value < 0 ? "−" : "+"}${fmt(Math.abs(r.value))}</span></div>`,
    ).join("") +
    `<div class="vrow total"><span>Score</span><span>${fmt(v.score)}</span></div>`;
  const list = $("autopsyList");
  if (v.autopsy.length) {
    list.style.display = "block";
    list.innerHTML =
      `<div class="ahead">MISS AUTOPSY — ${v.autopsy.length} CHANGE${v.autopsy.length === 1 ? "" : "S"} THAT GOT AWAY, MARKED TEAL ON BOTH PLATES</div>` +
      v.autopsy.map((m) =>
        `<div class="miss"><span class="no">${m.n}</span><span>${m.log}</span>` +
        `<span class="kind">${m.kindName}</span></div>`,
      ).join("");
  } else {
    list.style.display = "none";
    list.innerHTML = "";
  }
  const w = v.wing;
  $("wingVerdict").innerHTML =
    (w.complete
      ? `Wing ${w.numeral} · ${w.name} — wing complete, all ${w.total} plates cleared`
      : `Wing ${w.numeral} · ${w.name} — ${w.cleared} of ${w.total} plates cleared`) +
    `<small>${w.stars} of ${w.maxStars} wing stars · ${w.kindsCaught} of ${CODEX.length} Codex kinds caught in this wing · ` +
    `${Object.keys(progress.done).length} of ${TOTAL_PLATES} plates cleared in the atlas</small>`;
  $("endOverlay").classList.add("show");
}

function onHuntEnd() {
  if (endShownFor === hunt) return;
  endShownFor = hunt;
  if (hunt.status === "won") {
    sounds.win();
    progress.done[plate.number] = Math.max(progress.done[plate.number] || 0, hunt.stars());
    store.save(progress);
  } else sounds.lose();
  setTimeout(showVerdict, 650);
  updateHud();
}

// ---- pointer: tap, drag-pan, pinch, wheel -------------------------------
for (const side of ["A", "B"]) {
  const canvas = panels[side];
  const pointers = new Map();
  let downAt = 0, downPos = null, dragged = 0, pinchDist = 0;

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (pointers.size === 1) { downAt = performance.now(); downPos = { x: e.offsetX, y: e.offsetY }; dragged = 0; }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    mouse = { panel: side, x: e.offsetX, y: e.offsetY };
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const rect = canvas.getBoundingClientRect();
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) viewport.zoomAt(dist / pinchDist, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, rect.width, rect.height);
      pinchDist = dist;
      dragged = 99;
    } else if (downPos) {
      const dx = e.offsetX - prev.x, dy = e.offsetY - prev.y;
      dragged += Math.abs(dx) + Math.abs(dy);
      if (dragged > 7) { viewport.panBy(dx, dy, rect.width, rect.height); updateHud(); }
    }
  });
  const release = (e) => {
    const wasTap = pointers.size === 1 && dragged <= 7 && performance.now() - downAt < 450;
    pointers.delete(e.pointerId);
    if (wasTap && e.type === "pointerup") {
      const rect = canvas.getBoundingClientRect();
      const p = viewport.screenToPlate(e.offsetX, e.offsetY, rect.width, rect.height);
      if (p.x >= 0 && p.x <= PLATE_W && p.y >= 0 && p.y <= PLATE_H) onTapPlate(p.x, p.y);
    }
    if (!pointers.size) downPos = null;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => { if (mouse?.panel === side) mouse = null; });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    viewport.zoomAt(e.deltaY < 0 ? 1.16 : 1 / 1.16, { x: e.offsetX, y: e.offsetY }, rect.width, rect.height);
    updateHud();
  }, { passive: false });
  canvas.addEventListener("dblclick", (e) => {
    const rect = canvas.getBoundingClientRect();
    if (viewport.zoom > 1.05) viewport.reset();
    else viewport.zoomAt(2.4, { x: e.offsetX, y: e.offsetY }, rect.width, rect.height);
    updateHud();
  });
}

// ---- buttons & keys -------------------------------------------------------
const zoomStep = (factor) => {
  const rect = panels.A.getBoundingClientRect();
  viewport.zoomAt(factor, { x: rect.width / 2, y: rect.height / 2 }, rect.width, rect.height);
  updateHud();
};
$("zoomIn").onclick = () => zoomStep(1.35);
$("zoomOut").onclick = () => zoomStep(1 / 1.35);
$("zoomReset").onclick = () => { viewport.reset(); updateHud(); };
$("restartBtn").onclick = () => startPlate(plate.number);
$("giveUpBtn").onclick = () => {
  if (hunt.giveUp()) { updateHud(); onHuntEnd(); }
};
$("nextBtn").onclick = () => startPlate(plate.number >= TOTAL_PLATES ? 1 : plate.number + 1);
$("endRetry").onclick = () => startPlate(plate.number);
$("endNext").onclick = () => startPlate(plate.number >= TOTAL_PLATES ? 1 : plate.number + 1);
$("modeBtn").onclick = () => {
  mode = mode === "blitz" ? "relaxed" : "blitz";
  startPlate(plate.number);
  toast(mode === "blitz" ? "Blitz: 60 seconds, streaks multiply, wrong taps cost 5s" : "Relaxed: no clock");
};
$("hintBtn").onclick = () => {
  if (hunt.useHint() >= 0) { sounds.hint(); updateHud(); }
};
$("lampBtn").onclick = () => {
  if (hunt.useLamp(performance.now())) { sounds.hint(); toast("The lamp shows every unfound change — briefly"); updateHud(); }
};
$("loupeBtn").onclick = () => { loupeOn = !loupeOn; updateHud(); };

function buildMenu() {
  const grid = $("wingGrid");
  grid.innerHTML = "";
  WINGS.forEach((wing, w) => {
    const card = document.createElement("div");
    card.className = "wingCard";
    const thumb = document.createElement("canvas");
    thumb.width = 464; thumb.height = 208;
    const ctx = thumb.getContext("2d");
    const first = PLATES[w * PLATES_PER_WING];
    const s = 464 / PLATE_W;
    ctx.scale(s, s);
    ctx.translate(0, -(PLATE_H - 208 / s) / 2);
    drawPlate(ctx, first, "A", {});
    const cleared = PLATES.slice(w * PLATES_PER_WING, (w + 1) * PLATES_PER_WING)
      .filter((p) => progress.done[p.number]).length;
    const cap = document.createElement("div");
    cap.className = "cap";
    cap.innerHTML = `Wing ${wing.numeral} · ${wing.name}` +
      `<small>${wing.mood} · ${first.density} things a plate · ${cleared}/15 cleared</small>`;
    const btns = document.createElement("div");
    btns.className = "plateBtns";
    for (let i = 0; i < PLATES_PER_WING; i++) {
      const p = PLATES[w * PLATES_PER_WING + i];
      const b = document.createElement("button");
      b.textContent = p.number;
      b.title = p.title;
      if (progress.done[p.number]) b.className = "done";
      if (p.number === plate.number) b.classList.add("current");
      b.onclick = () => { $("menuOverlay").classList.remove("show"); startPlate(p.number); };
      btns.appendChild(b);
    }
    card.append(thumb, cap, btns);
    grid.appendChild(card);
  });
}
function buildCodex() {
  $("codexGrid").innerHTML = CODEX.map((kind, i) => `
    <div class="codexCard">
      <h3><span class="no">${i + 1}.</span> ${kind.name}</h3>
      <p>${kind.blurb}</p>
      <div class="foundCount">${progress.codexFound[kind.id] || 0} found so far</div>
    </div>`).join("");
}
$("menuBtn").onclick = () => { buildMenu(); $("menuOverlay").classList.add("show"); };
$("menuClose").onclick = () => $("menuOverlay").classList.remove("show");
$("codexBtn").onclick = () => { buildCodex(); $("codexOverlay").classList.add("show"); };
$("codexClose").onclick = () => $("codexOverlay").classList.remove("show");
$("helpBtn").onclick = () => $("helpOverlay").classList.add("show");
$("helpClose").onclick = () => $("helpOverlay").classList.remove("show");
for (const id of ["menuOverlay", "codexOverlay", "helpOverlay"])
  $(id).addEventListener("click", (e) => { if (e.target === $(id)) $(id).classList.remove("show"); });

window.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 42 : 16;
  if (!crosshair && e.key.startsWith("Arrow")) crosshair = { x: PLATE_W / 2, y: PLATE_H / 2 };
  switch (e.key) {
    case "ArrowLeft": crosshair.x -= step; e.preventDefault(); break;
    case "ArrowRight": crosshair.x += step; e.preventDefault(); break;
    case "ArrowUp": crosshair.y -= step; e.preventDefault(); break;
    case "ArrowDown": crosshair.y += step; e.preventDefault(); break;
    case "Enter": if (crosshair) onTapPlate(crosshair.x, crosshair.y); break;
    case "+": case "=": zoomStep(1.3); break;
    case "-": zoomStep(1 / 1.3); break;
    case "0": viewport.reset(); updateHud(); break;
    case "h": case "H": $("hintBtn").click(); break;
    case "f": case "F": $("lampBtn").click(); break;
    case "l": case "L": $("loupeBtn").click(); break;
    case "m": case "M": $("menuBtn").click(); break;
    case "c": case "C": $("codexBtn").click(); break;
    case "r": case "R": startPlate(plate.number); break;
    case "g": case "G": $("giveUpBtn").click(); break;
    case "Escape":
      for (const id of ["menuOverlay", "codexOverlay", "helpOverlay", "endOverlay"])
        $(id).classList.remove("show");
      break;
  }
  if (crosshair) {
    crosshair.x = Math.min(PLATE_W, Math.max(0, crosshair.x));
    crosshair.y = Math.min(PLATE_H, Math.max(0, crosshair.y));
  }
});

// ---- screenshot staging (?shot=cover|verdict|codex|autopsy) -------------
// The four screenshots are real renders of the real game, staged in
// states a player could reach: a mid-hunt cover, the Surveyor's
// Verdict sheet, the Codex, and a Miss Autopsy with every missed
// change marked and named.
function stageShot(kind) {
  if (kind === "cover") {
    mode = "blitz";
    startPlate(198);
    hunt.timeLeft = 47.3;
    for (const i of [0, 2, 4, 6]) { hunt.found.add(i); hunt.order.push(i); }
    hunt.streak = 3; hunt.bestStreak = 3; hunt.score = 800;
    progress.codexFound = Object.fromEntries(CODEX.map((k, i) => [k.id, 3 + (i % 5)]));
  } else if (kind === "verdict") {
    mode = "blitz";
    startPlate(198);
    hunt.elapsed = 38; hunt.timeLeft = 22;
    hunt.hearts = 4; hunt.ledger.wrongTaps = 1;
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      const d = plate.diffs[i];
      hunt.tap(d.x, d.y, performance.now());
    }
    // One hint and one lamp along the way, charged honestly; the
    // wrong tap's heart never came back, so four stand at the end.
    hunt.ledger.hintsUsed = 1; hunt.ledger.hintCost = 50;
    hunt.ledger.lampsUsed = 1; hunt.ledger.lampCost = 150;
    hunt.score -= 200; hunt.hints = 4; hunt.lampCharges = 2;
    hunt.hearts = 4; hunt.ledger.heartsBonus = 200; hunt.score -= 50;
    progress.done = { 1: 3, 2: 2, 16: 3, 31: 2, 196: 3, 197: 2, 198: hunt.stars() };
    progress.codexFound = Object.fromEntries(CODEX.map((k, i) => [k.id, 3 + (i % 5)]));
    showVerdict();
  } else if (kind === "autopsy") {
    startPlate(183);
    hunt.elapsed = 96;
    for (const i of [0, 2, 4, 6]) { hunt.found.add(i); hunt.order.push(i); }
    hunt.streak = 0; hunt.bestStreak = 3; hunt.score = 650; hunt.hearts = 2;
    hunt.ledger.base = 400; hunt.ledger.streakBonus = 250; hunt.ledger.wrongTaps = 3;
    hunt.giveUp();
  } else if (kind === "menu") {
    startPlate(94);
    progress.done = { 1: 3, 2: 2, 3: 3, 16: 2, 31: 3, 46: 1 };
    buildMenu();
    $("menuOverlay").classList.add("show");
  } else if (kind === "codex") {
    startPlate(94);
    progress.codexFound = Object.fromEntries(CODEX.map((k, i) => [k.id, 2 + ((i * 3) % 9)]));
    buildCodex();
    $("codexOverlay").classList.add("show");
  } else if (kind === "zoom") {
    startPlate(127);
    for (const i of [1, 3]) { hunt.found.add(i); hunt.order.push(i); }
    hunt.streak = 2; hunt.score = 300;
    const target = plate.diffs.find((d) => d.y > 460 && d.y < 720 && d.x > 380 && d.x < 1020)
      || plate.diffs[0];
    viewport.zoom = 2.3; viewport.cx = target.x; viewport.cy = Math.min(620, target.y + 60);
    loupeOn = true;
    requestAnimationFrame(() => {
      const rect = panels.A.getBoundingClientRect();
      mouse = { panel: "A", x: rect.width * 0.62, y: rect.height * 0.44 };
    });
  }
  updateHud();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot); else updateHud();
requestAnimationFrame(frame);
