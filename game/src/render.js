// Drawing one print panel: the photograph under the shared viewport,
// found markers, hint overlays, the mirrored magnifier lens, wrong-tap
// flashes and the keyboard crosshair.

import { PRINT_W, PRINT_H } from "./viewport.js";

export const LIGHTING = [
  { name: "☀ Day", filter: "none" },
  { name: "🌇 Sepia", filter: "sepia(0.55) contrast(1.05)" },
  { name: "🌙 Night", filter: "brightness(0.72) saturate(0.8) hue-rotate(12deg)" },
];

export function drawPanel(ctx, img, view, hunt, opts) {
  const { w, h, lighting, cursor, lensOn, flash, crosshair, now } = opts;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#22303f";
  ctx.fillRect(0, 0, w, h);
  if (!img || !img.complete || !img.naturalWidth) {
    ctx.fillStyle = "#f6efe3";
    ctx.font = "700 20px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Loading photograph…", w / 2, h / 2);
    return;
  }
  const o = view.origin(w, h);
  ctx.save();
  ctx.filter = LIGHTING[lighting].filter;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, o.x, o.y, PRINT_W * o.s, PRINT_H * o.s);
  ctx.restore();

  drawHint(ctx, view, hunt, w, h, now);
  drawFoundMarkers(ctx, view, hunt, w, h);

  if (flash && now - flash.at < 450) {
    const p = view.imageToScreen(flash.x, flash.y, w, h);
    const a = 1 - (now - flash.at) / 450;
    ctx.strokeStyle = `rgba(201,42,42,${a})`;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const r = 16;
    ctx.beginPath();
    ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r);
    ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r);
    ctx.stroke();
  }

  if (lensOn && cursor) drawLens(ctx, img, view, w, h, cursor, lighting);
  if (crosshair) drawCrosshair(ctx, view, w, h, crosshair);
}

function drawFoundMarkers(ctx, view, hunt, w, h) {
  hunt.scene.spots.forEach((spot, i) => {
    if (!hunt.found.has(i)) return;
    const p = view.imageToScreen(spot.x, spot.y, w, h);
    const r = Math.max(15, spot.r * view.scale(w, h) * 1.35);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#2b8a3e";
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,.85)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // tick badge
    ctx.beginPath();
    ctx.arc(p.x + r * 0.78, p.y - r * 0.78, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#2b8a3e";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x + r * 0.78 - 4.5, p.y - r * 0.78);
    ctx.lineTo(p.x + r * 0.78 - 1, p.y - r * 0.78 + 3.5);
    ctx.lineTo(p.x + r * 0.78 + 5, p.y - r * 0.78 - 4);
    ctx.stroke();
  });
}

function drawHint(ctx, view, hunt, w, h, now) {
  if (hunt.hintTarget < 0 || hunt.hintLevel === 0) return;
  const spot = hunt.scene.spots[hunt.hintTarget];
  if (!spot || hunt.found.has(hunt.hintTarget)) return;
  const pulse = 0.55 + 0.45 * Math.sin(now / 260);
  if (hunt.hintLevel === 1) {
    const p = view.imageToScreen(spot.x, spot.y, w, h);
    const r = Math.max(90, 260 * view.scale(w, h));
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(242,183,5,${0.4 * pulse})`);
    g.addColorStop(1, "rgba(242,183,5,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (hunt.hintLevel === 2) {
    const qx = spot.x < PRINT_W / 2 ? 0 : PRINT_W / 2;
    const qy = spot.y < PRINT_H / 2 ? 0 : PRINT_H / 2;
    const a = view.imageToScreen(qx, qy, w, h);
    const b = view.imageToScreen(qx + PRINT_W / 2, qy + PRINT_H / 2, w, h);
    ctx.fillStyle = `rgba(242,183,5,${0.16 + 0.1 * pulse})`;
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.strokeStyle = "rgba(242,183,5,.9)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(a.x + 3, a.y + 3, b.x - a.x - 6, b.y - a.y - 6);
    ctx.setLineDash([]);
  } else {
    const p = view.imageToScreen(spot.x, spot.y, w, h);
    const r = Math.max(34, spot.r * view.scale(w, h) * 2.4);
    ctx.strokeStyle = `rgba(228,87,46,${0.65 + 0.35 * pulse})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Magnifier: a circular lens sampling the full-resolution print at 2.4x
// the panel's current scale, mirrored on both panels at the same spot.
function drawLens(ctx, img, view, w, h, cursor, lighting) {
  const p = view.imageToScreen(cursor.x, cursor.y, w, h);
  const lensR = Math.min(120, Math.max(74, w * 0.16));
  const zoom = view.scale(w, h) * 2.4;
  const srcR = lensR / zoom;
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, lensR, 0, Math.PI * 2);
  ctx.clip();
  ctx.filter = LIGHTING[lighting].filter;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    cursor.x - srcR, cursor.y - srcR, srcR * 2, srcR * 2,
    p.x - lensR, p.y - lensR, lensR * 2, lensR * 2,
  );
  ctx.restore();
  ctx.beginPath();
  ctx.arc(p.x, p.y, lensR, 0, Math.PI * 2);
  ctx.strokeStyle = "#17202b";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, lensR - 4, 0, Math.PI * 2);
  ctx.strokeStyle = "#f2b705";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // handle
  ctx.strokeStyle = "#17202b";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p.x + lensR * 0.72, p.y + lensR * 0.72);
  ctx.lineTo(p.x + lensR * 1.12, p.y + lensR * 1.12);
  ctx.stroke();
  // centre dot
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(228,87,46,.9)";
  ctx.fill();
}

function drawCrosshair(ctx, view, w, h, point) {
  const p = view.imageToScreen(point.x, point.y, w, h);
  ctx.strokeStyle = "#e4572e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x - 26, p.y); ctx.lineTo(p.x - 8, p.y);
  ctx.moveTo(p.x + 8, p.y); ctx.lineTo(p.x + 26, p.y);
  ctx.moveTo(p.x, p.y - 26); ctx.lineTo(p.x, p.y - 8);
  ctx.moveTo(p.x, p.y + 8); ctx.lineTo(p.x, p.y + 26);
  ctx.stroke();
}
