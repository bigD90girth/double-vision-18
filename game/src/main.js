// Double Vision: 18 landmark photographs, 144 differences.
// Wires the scene data, rules, viewport and renderer together, and
// handles mouse, touch and keyboard hunting on both prints.

import { SCENES } from "./scene-data.js";
import { Hunt, BLITZ_SECONDS } from "./state.js";
import { Viewport, PRINT_W, PRINT_H, clamp } from "./viewport.js";
import { drawPanel, LIGHTING } from "./render.js";
import { sounds } from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvasA = $("panelA");
const canvasB = $("panelB");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const view = new Viewport();
let stageIndex = 0;
let mode = "relaxed"; // "relaxed" | "blitz"
let hunt = null;
let imgA = null;
let imgB = null;
let lighting = 0;
let lensOn = false;
let cursor = null; // print coords under the pointer, mirrored on both panels
let flash = null;
let crosshair = { x: PRINT_W / 2, y: PRINT_H / 2 };
let crosshairPanel = 0;
let showCrosshair = false;
let completed = new Set(JSON.parse(localStorage.getItem("dv18-done") || "[]"));
let lastTickSecond = BLITZ_SECONDS;
let toastTimer = 0;

function scene() {
  return SCENES[stageIndex];
}

function loadStage(index, keepMode = true) {
  stageIndex = clamp(index, 0, SCENES.length - 1);
  if (!keepMode) mode = "relaxed";
  hunt = new Hunt(scene(), mode);
  view.reset();
  flash = null;
  lastTickSecond = BLITZ_SECONDS;
  imgA = new Image();
  imgB = new Image();
  imgA.src = `photos/${scene().slug}-a.webp`;
  imgB.src = `photos/${scene().slug}-b.webp`;
  imgA.onload = imgB.onload = () => draw();
  syncHud();
  draw();
}

function toast(text, ms = 2200) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), ms);
}

function syncHud() {
  const s = scene();
  $("stageLabel").textContent =
    `Stage ${s.stage} of 18 · ${s.name} — ${hunt.difficultyLabel()}`;
  $("stagePlace").textContent = ` ${s.place} · photo: ${s.credit}`;
  const dots = hunt.difficultyDots();
  $("diffDots").innerHTML =
    "●".repeat(dots) + `<span class="off">${"●".repeat(6 - dots)}</span>`;
  const stars = hunt.stars;
  $("stars").innerHTML =
    "★".repeat(stars) + `<span class="off">${"★".repeat(3 - stars)}</span>`;
  $("hearts").innerHTML =
    "♥".repeat(hunt.hearts) +
    `<span class="off">${"♥".repeat(Math.max(0, 5 - hunt.hearts))}</span>`;
  $("hintBadge").textContent = hunt.hintsLeft;
  $("left").textContent =
    hunt.remaining === 0 ? "All 8 found!" : `${hunt.remaining} left`;
  $("score").textContent = `Score ${hunt.score}`;
  const timer = $("timer");
  const combo = $("combo");
  if (mode === "blitz") {
    timer.style.display = "inline-block";
    timer.textContent = `⏱ ${hunt.timeLeft.toFixed(1)}s / 60s`;
    timer.classList.toggle("low", hunt.timeLeft <= 10 && !hunt.over);
    combo.style.display = "inline-block";
    combo.textContent =
      hunt.streak > 1
        ? `🔥 Combo x${hunt.comboMultiplier.toFixed(1)} · streak ${hunt.streak}`
        : "🔥 Combo x1.0";
  } else {
    timer.style.display = "none";
    combo.style.display = "none";
  }
  $("modeBtn").classList.toggle("on", mode === "blitz");
  $("modeBtn").textContent = mode === "blitz" ? "⚡ Blitz 60s ON" : "⚡ Blitz 60s";
  $("lensBtn").classList.toggle("on", lensOn);
  $("lightBtn").textContent = LIGHTING[lighting].name;
  $("zoomLabel").textContent = `Zoom ${view.percent}%`;
}

function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(50, Math.round(rect.width));
  const h = Math.max(50, Math.round(rect.height));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function draw() {
  const now = performance.now();
  for (const [canvas, img] of [[canvasA, imgA], [canvasB, imgB]]) {
    const { ctx, w, h } = fitCanvas(canvas);
    drawPanel(ctx, img, view, hunt, {
      w, h, lighting, cursor, lensOn, flash, now,
      crosshair: showCrosshair ? crosshair : null,
    });
  }
}

function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: event.clientX - rect.left,
    py: event.clientY - rect.top,
    w: rect.width,
    h: rect.height,
  };
}

function handleTap(point) {
  if (hunt.over) return;
  if (point.x < 0 || point.x > PRINT_W || point.y < 0 || point.y > PRINT_H) return;
  const result = hunt.tap(point.x, point.y);
  if (result.kind === "found") {
    sounds.found(hunt.streak);
    if (result.heartBack) {
      sounds.heartBack();
      toast("♥ Heart back — three in a row!");
    } else if (mode === "blitz" && hunt.streak > 1) {
      toast(`+${result.gained} · combo x${hunt.comboMultiplier.toFixed(1)}`, 900);
    }
    if (result.won) onWin();
  } else if (result.kind === "wrong") {
    sounds.wrong();
    flash = { x: point.x, y: point.y, at: performance.now() };
    if (result.over) onLose("Out of hearts");
    else if (mode === "blitz") toast("✗ −1 heart, −5 seconds", 1100);
  }
  syncHud();
  draw();
}

function onWin() {
  sounds.win();
  completed.add(scene().slug);
  localStorage.setItem("dv18-done", JSON.stringify([...completed]));
  const next = stageIndex < SCENES.length - 1
    ? `Next: stage ${scene().stage + 1}, ${SCENES[stageIndex + 1].name}.`
    : "That was the last postcard — all 18 cleared!";
  toast(
    `🎉 ${scene().name} cleared! Score ${hunt.score}` +
      (mode === "blitz" ? ` with ${hunt.timeLeft.toFixed(1)}s to spare.` : ".") +
      ` ${next}`,
    4200,
  );
  buildMenu();
}

function onLose(reason) {
  sounds.lose();
  toast(`💔 ${reason} on ${scene().name}. ${hunt.remaining} still hidden — restart and hunt again.`, 4200);
}

function useHint() {
  const hint = hunt.useHint();
  if (!hint) {
    toast(hunt.hintsLeft <= 0 ? "No hints left this level" : "Nothing left to hint", 1400);
    return;
  }
  sounds.hint();
  const names = ["", "Warm glow…", "That quadrant…", "Dashed circle — right there"];
  toast(`💡 ${names[hint.level]} (${hint.left} hints left)`, 1600);
  syncHud();
  draw();
}

// ---- pointer input: tap vs drag-pan, wheel zoom, pinch zoom ----
function attachPointer(canvas) {
  const pointers = new Map();
  let downAt = null;
  let dragged = false;
  let pinchDist = 0;

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downAt = { x: e.clientX, y: e.clientY, at: performance.now() };
    dragged = false;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const { px, py, w, h } = panelPoint(canvas, e);
    cursor = view.screenToImage(px, py, w, h);
    if (pointers.has(e.pointerId)) {
      const prev = pointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) view.zoomAt(dist / pinchDist, cursor, w, h);
        pinchDist = dist;
        dragged = true;
        syncHud();
      } else if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 7) {
        dragged = true;
        view.panBy(dx, dy, w, h);
      }
    }
    draw();
  });

  canvas.addEventListener("pointerup", (e) => {
    pointers.delete(e.pointerId);
    if (!dragged && downAt && performance.now() - downAt.at < 600) {
      const { px, py, w, h } = panelPoint(canvas, e);
      handleTap(view.screenToImage(px, py, w, h));
    }
    downAt = null;
    draw();
  });

  canvas.addEventListener("pointerleave", () => {
    cursor = null;
    draw();
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const { px, py, w, h } = panelPoint(canvas, e);
    const focus = view.screenToImage(px, py, w, h);
    if (e.shiftKey) {
      lensOn = true;
    } else {
      view.zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, focus, w, h);
      syncHud();
    }
    cursor = focus;
    draw();
  }, { passive: false });

  canvas.addEventListener("dblclick", (e) => {
    const { px, py, w, h } = panelPoint(canvas, e);
    const focus = view.screenToImage(px, py, w, h);
    view.zoomAt(view.zoom >= 3.9 ? 0.25 : 1.8, focus, w, h);
    syncHud();
    draw();
  });
}
attachPointer(canvasA);
attachPointer(canvasB);

// ---- buttons ----
$("zoomIn").onclick = () => zoomStep(1.35);
$("zoomOut").onclick = () => zoomStep(1 / 1.35);
$("zoomReset").onclick = () => { view.reset(); syncHud(); draw(); };
function zoomStep(factor) {
  const rect = canvasA.getBoundingClientRect();
  view.zoomAt(factor, { x: view.cx, y: view.cy }, rect.width, rect.height);
  syncHud();
  draw();
}
$("lensBtn").onclick = () => { lensOn = !lensOn; syncHud(); draw(); };
$("lightBtn").onclick = () => {
  lighting = (lighting + 1) % LIGHTING.length;
  syncHud();
  draw();
};
$("hintBtn").onclick = useHint;
$("restartBtn").onclick = () => loadStage(stageIndex);
$("nextBtn").onclick = () => loadStage(Math.min(SCENES.length - 1, stageIndex + 1));
$("modeBtn").onclick = () => {
  mode = mode === "blitz" ? "relaxed" : "blitz";
  loadStage(stageIndex);
  toast(mode === "blitz"
    ? "⚡ Blitz 60s: one minute, combo streaks, wrong tap −5s"
    : "Relaxed hunt: no clock", 2000);
};
$("menuBtn").onclick = () => { buildMenu(); $("menuOverlay").classList.add("show"); };
$("menuClose").onclick = () => $("menuOverlay").classList.remove("show");
$("helpBtn").onclick = () => $("helpOverlay").classList.add("show");
$("helpClose").onclick = () => $("helpOverlay").classList.remove("show");

function buildMenu() {
  const grid = $("menuGrid");
  grid.innerHTML = "";
  SCENES.forEach((s, i) => {
    const btn = document.createElement("button");
    btn.className = "thumb" + (completed.has(s.slug) ? " done" : "");
    const label = i <= 2 ? "Warm-up" : i <= 5 ? "Easy" : i <= 8 ? "Tricky"
      : i <= 11 ? "Hard" : i <= 14 ? "Expert" : "Brutal";
    btn.innerHTML =
      `<img src="photos/${s.slug}-a.webp" alt="${s.name}">` +
      `<span class="cap">${s.stage}. ${s.name}${completed.has(s.slug) ? " ✓" : ""}` +
      `<small>${s.place} · ${label} · 8 differences</small></span>`;
    btn.onclick = () => {
      $("menuOverlay").classList.remove("show");
      loadStage(i);
    };
    grid.appendChild(btn);
  });
}

$("credits").innerHTML = SCENES.map(
  (s) => `<div>${s.stage}. ${s.name}, ${s.place} — ${s.credit}, via Wikimedia Commons</div>`,
).join("");

// ---- keyboard ----
window.addEventListener("keydown", (e) => {
  const rect = canvasA.getBoundingClientRect();
  const step = e.shiftKey ? 60 : 22;
  let used = true;
  switch (e.key) {
    case "ArrowLeft": crosshair.x -= step; break;
    case "ArrowRight": crosshair.x += step; break;
    case "ArrowUp": crosshair.y -= step; break;
    case "ArrowDown": crosshair.y += step; break;
    case "Tab": crosshairPanel = 1 - crosshairPanel; break;
    case "Enter": handleTap({ ...crosshair }); break;
    case "+": case "=": zoomStep(1.3); break;
    case "-": case "_": zoomStep(1 / 1.3); break;
    case "0": view.reset(); syncHud(); break;
    case "h": case "H": useHint(); break;
    case "l": case "L": lensOn = !lensOn; syncHud(); break;
    case "m": case "M": buildMenu(); $("menuOverlay").classList.add("show"); break;
    case "n": case "N":
      lighting = (lighting + 1) % LIGHTING.length; syncHud(); break;
    case "r": case "R": loadStage(stageIndex); break;
    case "Escape":
      $("menuOverlay").classList.remove("show");
      $("helpOverlay").classList.remove("show");
      break;
    default: used = false;
  }
  if (used) {
    e.preventDefault();
    showCrosshair = true;
    crosshair.x = clamp(crosshair.x, 0, PRINT_W);
    crosshair.y = clamp(crosshair.y, 0, PRINT_H);
    cursor = { ...crosshair };
    view.follow(crosshair.x, crosshair.y, rect.width, rect.height);
    draw();
  }
});

// ---- Blitz clock + animation loop ----
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!shot && mode === "blitz" && hunt && !hunt.over) {
    const expired = hunt.tick(dt);
    const whole = Math.ceil(hunt.timeLeft);
    if (whole !== lastTickSecond) {
      lastTickSecond = whole;
      if (whole <= 5 && whole > 0) sounds.tick();
    }
    if (expired) onLose("Time up — 60 seconds gone");
    syncHud();
  }
  if (flash || hunt.hintTarget >= 0) draw();
  requestAnimationFrame(frame);
}

// ---- deterministic screenshot states (?shot=cover|menu|blitz|zoom) ----
function applyShot() {
  if (shot === "cover") {
    mode = "blitz";
    loadStage(15); // Amsterdam canal houses, stage 16
    [0, 1, 2, 3, 4].forEach((i) => hunt.found.add(i));
    hunt.score = 1250;
    hunt.streak = 3;
    hunt.timeLeft = 42.4;
    hunt.hearts = 4;
    cursor = { x: 1050, y: 430 };
    lensOn = false;
  } else if (shot === "menu") {
    loadStage(0);
    buildMenu();
    $("menuOverlay").classList.add("show");
  } else if (shot === "blitz") {
    mode = "blitz";
    loadStage(17); // Times Square, stage 18
    [0, 2, 5].forEach((i) => hunt.found.add(i));
    hunt.score = 780;
    hunt.streak = 2;
    hunt.timeLeft = 23.7;
    hunt.hearts = 3;
    hunt.hintsLeft = 3;
    hunt.hintTarget = 1;
    hunt.hintLevel = 3;
  } else if (shot === "zoom") {
    loadStage(10); // Burano from above, stage 11: rooftops fill the lens
    [1, 4].forEach((i) => hunt.found.add(i));
    hunt.score = 200;
    const spot = scene().spots.filter((s) => s.y > 450).reduce((best, s) =>
      Math.hypot(s.x - 800, s.y - 700) < Math.hypot(best.x - 800, best.y - 700) ? s : best);
    view.zoom = 2.5;
    view.cx = spot.x;
    view.cy = spot.y;
    cursor = { x: spot.x + 90, y: spot.y + 40 };
    lensOn = true;
  } else {
    loadStage(0);
    return;
  }
  syncHud();
  draw();
}

window.addEventListener("resize", draw);
applyShot();
requestAnimationFrame(frame);
