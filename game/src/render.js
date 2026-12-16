// Painting a plate: sky, ridges, ground or water, then the objects in
// row order, then the survey frame and whatever the hunt has marked.
// Everything is drawn in plate coordinates (1400x800); the caller owns
// the zoom/pan transform, so the painting stays vector-crisp at 400%.

import { PLATE_W, PLATE_H } from "./scene-gen.js";
import { drawObject } from "./objects.js";

function ridgePath(ctx, points, bottom) {
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.lineTo(PLATE_W, bottom);
  ctx.closePath();
}

export function drawBackdrop(ctx, plate) {
  const pal = plate.wing;
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, pal.sky[0]);
  sky.addColorStop(1, pal.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PLATE_W, PLATE_H);

  ctx.fillStyle = "rgba(255,244,214,.9)";
  for (const star of plate.backdrop.stars) {
    ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
  }

  const glow = ctx.createRadialGradient(PLATE_W / 2, 640, 60, PLATE_W / 2, 640, 760);
  glow.addColorStop(0, "rgba(255,214,140,.34)");
  glow.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PLATE_W, 680);

  ridgePath(ctx, plate.backdrop.ridgeFar, 680);
  ctx.fillStyle = pal.ridge[0]; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
  ridgePath(ctx, plate.backdrop.ridgeMid, 700);
  ctx.fillStyle = pal.ridge[1]; ctx.fill();

  if (pal.waterline) {
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, 648, PLATE_W, 36); // the quay the town stands on
    const water = ctx.createLinearGradient(0, 676, 0, PLATE_H);
    water.addColorStop(0, pal.water);
    water.addColorStop(1, pal.ink);
    ctx.fillStyle = water;
    ctx.fillRect(0, 676, PLATE_W, PLATE_H - 676);
    ctx.strokeStyle = "rgba(255,255,255,.35)";
    ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (const r of plate.backdrop.ripples) {
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y); ctx.stroke();
    }
  } else {
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, 648, PLATE_W, PLATE_H - 648);
    ctx.fillStyle = "rgba(0,0,0,.14)";
    ctx.fillRect(0, 648, PLATE_W, 12);
    ctx.strokeStyle = "rgba(0,0,0,.30)";
    ctx.lineWidth = 2.6; ctx.lineCap = "round";
    for (const t of plate.backdrop.tufts) {
      ctx.beginPath();
      ctx.moveTo(t.x, t.y); ctx.lineTo(t.x - 4, t.y - t.h);
      ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + 4, t.y - t.h * 0.8);
      ctx.stroke();
    }
  }
}

function drawFrame(ctx, plate, side) {
  const pal = plate.wing;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, PLATE_W - 24, PLATE_H - 24);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(24, 24, PLATE_W - 48, PLATE_H - 48);
  ctx.fillStyle = pal.ink;
  ctx.font = "700 19px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "right";
  ctx.fillText(`PLATE ${plate.number} · WING ${pal.numeral}`, PLATE_W - 38, PLATE_H - 36);
}

function marker(ctx, x, y, r, number) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff7e0"; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#d93a2b"; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + r * 0.72, y - r * 0.72, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#d93a2b"; ctx.fill();
  ctx.strokeStyle = "#fff7e0"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = "#fff7e0";
  ctx.font = "800 17px 'Trebuchet MS', system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(number), x + r * 0.72, y - r * 0.72 + 1);
  ctx.restore();
}

// A missed difference under autopsy: dashed teal ring, numbered to
// match the verdict sheet's list — visibly not a find (red, solid),
// so a screenshot reads found vs missed at a glance.
function autopsyMarker(ctx, x, y, r, number) {
  ctx.save();
  ctx.setLineDash([12, 9]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff7e0"; ctx.lineWidth = 8; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#1f6b6b"; ctx.lineWidth = 4.2; ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(x + r * 0.72, y - r * 0.72, 16, 0, Math.PI * 2);
  ctx.fillStyle = "#1f6b6b"; ctx.fill();
  ctx.strokeStyle = "#fff7e0"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = "#fff7e0";
  ctx.font = "800 17px 'Trebuchet MS', system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(number), x + r * 0.72, y - r * 0.72 + 1);
  ctx.restore();
}

// opts: { found:Set, order:[diffIndex...], lamp:0..1, hint:diffIndex|-1,
//         wrong:{x,y,age}|null, now:ms,
//         autopsy:[{n,x,y,r,altX,altY}] — the Miss Autopsy markers }
export function drawPlate(ctx, plate, side, opts = {}) {
  const objects = side === "A" ? plate.objectsA : plate.objectsB;
  drawBackdrop(ctx, plate);
  for (const obj of objects) drawObject(ctx, obj, plate.wing);
  drawFrame(ctx, plate, side);

  const found = opts.found || new Set();
  const order = opts.order || [];

  if (opts.lamp > 0) {
    plate.diffs.forEach((diff, i) => {
      if (found.has(i)) return;
      const glow = ctx.createRadialGradient(diff.x, diff.y, 4, diff.x, diff.y, diff.r * 1.5);
      glow.addColorStop(0, `rgba(255,214,107,${0.5 * opts.lamp})`);
      glow.addColorStop(1, "rgba(255,214,107,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, diff.r * 1.5, 0, Math.PI * 2); ctx.fill();
    });
  }
  if (opts.hint >= 0 && plate.diffs[opts.hint]) {
    const diff = plate.diffs[opts.hint];
    const pulse = 1 + 0.14 * Math.sin((opts.now || 0) / 160);
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(diff.x, diff.y, diff.r * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffd76b"; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }
  order.forEach((diffIndex, n) => {
    const diff = plate.diffs[diffIndex];
    marker(ctx, diff.x, diff.y, Math.min(52, diff.r * 0.92), n + 1);
    if (diff.altX !== undefined) marker(ctx, diff.altX, diff.altY, Math.min(40, diff.r * 0.7), n + 1);
  });
  for (const miss of opts.autopsy || []) {
    autopsyMarker(ctx, miss.x, miss.y, Math.min(56, miss.r * 0.98), miss.n);
    if (miss.altX !== undefined)
      autopsyMarker(ctx, miss.altX, miss.altY, Math.min(42, miss.r * 0.74), miss.n);
  }
  if (opts.wrong) {
    const { x, y, age } = opts.wrong;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 650);
    ctx.strokeStyle = "#d93a2b"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 17); ctx.lineTo(x + 17, y + 17);
    ctx.moveTo(x + 17, y - 17); ctx.lineTo(x - 17, y + 17);
    ctx.stroke();
    ctx.restore();
  }
}
