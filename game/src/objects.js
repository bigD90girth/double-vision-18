// The building stock of the atlas: twenty-four kinds of thing a plate
// can hold, each painted as flat layered shapes with a hard ink outline
// so it stays legible shrunk to a thumbnail or blown up to 400%.
// An object is plain data — kind, place, scale, two palette slots and a
// handful of small dials (count, pattern, glyph, lit, phase…). The
// survey paints the data one way; the redrawing paints it with nine
// dials turned. That is the whole trick, and the logic test can count
// it, which is why the counts on the cover are honest.

export const OBJECTS = {
  house:     { label: "house",        w: 122, h: 112, anchor: "base",   tags: ["color", "two", "flip", "count", "pattern", "lit", "shape", "glyph", "shadow", "tall"] },
  tower:     { label: "clocktower",   w: 72,  h: 176, anchor: "base",   tags: ["color", "two", "flip", "count", "lit", "shape", "glyph", "shadow", "tall"] },
  dome:      { label: "domed hall",   w: 126, h: 134, anchor: "base",   tags: ["color", "two", "count", "pattern", "lit", "glyph", "shadow", "tall"] },
  lighthouse:{ label: "lighthouse",   w: 66,  h: 196, anchor: "base",   tags: ["color", "two", "flip", "count", "lit", "shadow", "tall"] },
  pine:      { label: "pine",         w: 74,  h: 146, anchor: "base",   tags: ["color", "count", "lit", "shape", "hollow", "shadow", "tall"] },
  roundTree: { label: "round tree",   w: 104, h: 132, anchor: "base",   tags: ["color", "count", "shape", "hollow", "shadow", "tall"] },
  tent:      { label: "tent",         w: 114, h: 92,  anchor: "base",   tags: ["color", "two", "flip", "pattern", "glyph", "shadow"] },
  windmill:  { label: "windmill",     w: 96,  h: 186, anchor: "base",   tags: ["color", "two", "count", "lit", "phase", "shadow", "tall"] },
  lamp:      { label: "street lamp",  w: 44,  h: 124, anchor: "base",   tags: ["color", "flip", "lit", "glyph", "shadow", "tall"] },
  well:      { label: "well",         w: 94,  h: 104, anchor: "base",   tags: ["color", "two", "flip", "shape", "shadow"] },
  signpost:  { label: "signpost",     w: 84,  h: 114, anchor: "base",   tags: ["color", "flip", "count", "glyph", "shadow", "tall"] },
  cart:      { label: "cart",         w: 116, h: 84,  anchor: "base",   tags: ["color", "two", "flip", "count", "pattern", "shadow"] },
  boat:      { label: "boat",         w: 134, h: 116, anchor: "base",   tags: ["color", "two", "flip", "pattern", "glyph", "shadow"] },
  stall:     { label: "market stall", w: 134, h: 114, anchor: "base",   tags: ["color", "two", "flip", "count", "pattern", "lit", "shadow"] },
  cactus:    { label: "cactus",       w: 74,  h: 124, anchor: "base",   tags: ["color", "flip", "count", "glyph", "shadow", "tall"] },
  mushroom:  { label: "mushroom",     w: 74,  h: 82,  anchor: "base",   tags: ["color", "two", "count", "pattern", "hollow", "shadow"] },
  arch:      { label: "bridge arch",  w: 176, h: 112, anchor: "base",   tags: ["color", "two", "count", "lit", "glyph", "shadow"] },
  balloon:   { label: "balloon",      w: 94,  h: 134, anchor: "center", tags: ["color", "two", "pattern", "glyph", "hollow"] },
  kite:      { label: "kite",         w: 74,  h: 118, anchor: "center", tags: ["color", "two", "flip", "count", "pattern", "hollow"] },
  cloud:     { label: "cloud",        w: 156, h: 62,  anchor: "center", tags: ["color", "count", "hollow"] },
  birds:     { label: "bird flock",   w: 150, h: 64,  anchor: "center", tags: ["color", "flip", "count"] },
  moon:      { label: "moon",         w: 92,  h: 92,  anchor: "center", tags: ["color", "phase", "hollow"] },
  sun:       { label: "sun",          w: 116, h: 116, anchor: "center", tags: ["color", "count", "phase"] },
  stars:     { label: "star cluster", w: 170, h: 84,  anchor: "center", tags: ["color", "count", "glyph"] },
};

export const GLYPHS = ["star", "moon", "diamond", "ring"];
export const PATTERNS = ["plain", "stripes", "dots"];

const TAU = Math.PI * 2;

function poly(ctx, pts, fill, ink, lw = 3) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
}
function rect(ctx, x, y, w, h, fill, ink, lw = 3) {
  ctx.beginPath(); ctx.rect(x, y, w, h);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(); }
}
function circ(ctx, x, y, r, fill, ink, lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, ink, lw = 3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.stroke();
}
export function drawGlyph(ctx, glyph, x, y, r, fill) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = fill;
  ctx.beginPath();
  if (glyph === 0) { // star
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else if (glyph === 1) { // crescent, cut with even-odd so the plate shows through
    ctx.arc(0, 0, r, 0, TAU);
    ctx.moveTo(r * 0.45 + r * 0.8, -r * 0.2);
    ctx.arc(r * 0.45, -r * 0.2, r * 0.8, 0, TAU);
    ctx.fill("evenodd");
  } else if (glyph === 2) { // diamond
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0);
    ctx.closePath(); ctx.fill();
  } else { // ring
    ctx.arc(0, 0, r, 0, TAU);
    ctx.moveTo(r * 0.55, 0);
    ctx.arc(0, 0, r * 0.55, 0, TAU);
    ctx.fill("evenodd");
  }
  ctx.restore();
}
function windows(ctx, xs, ys, lit, ink, w = 13, h = 17) {
  for (const x of xs) for (const y of ys) {
    rect(ctx, x - w / 2, y - h / 2, w, h, lit ? "#ffd76b" : "#2e3a4a", ink, 2.5);
    line(ctx, x, y - h / 2, x, y + h / 2, ink, 1.6);
  }
}
function patternFill(ctx, pattern, x, y, w, h, colour) {
  if (!pattern) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = colour;
  if (pattern === 1) for (let px = x - h; px < x + w; px += 17) {
    ctx.beginPath();
    ctx.moveTo(px, y + h); ctx.lineTo(px + 8, y + h); ctx.lineTo(px + 8 + h * 0.5, y); ctx.lineTo(px + h * 0.5, y);
    ctx.closePath(); ctx.fill();
  } else for (let px = x + 8; px < x + w; px += 19)
    for (let py = y + 8; py < y + h; py += 19) { ctx.beginPath(); ctx.arc(px, py, 3.4, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// Each painter draws in local space: origin at the object's base centre
// (or its middle, for sky things), one unit = one plate pixel at s = 1.
const PAINTERS = {
  house(ctx, o, p) {
    const wall = p.walls[o.c1 % p.walls.length], roof = p.roofs[o.c2 % p.roofs.length];
    const accent = p.accents[o.c1 % p.accents.length];
    rect(ctx, -46, -64, 92, 64, wall, p.ink);
    if (o.variant === 1) { // domed roof instead of pitched
      ctx.beginPath(); ctx.arc(0, -64, 52, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = roof; ctx.fill(); ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
      patternFill(ctx, o.pattern, -52, -116, 104, 52, "rgba(255,255,255,.35)");
      line(ctx, 0, -116, 0, -130, p.ink, 3); circ(ctx, 0, -134, 5, accent, p.ink, 2);
    } else {
      poly(ctx, [[-58, -62], [0, -110], [58, -62]], roof, p.ink);
      patternFill(ctx, o.pattern, -58, -110, 116, 48, "rgba(255,255,255,.30)");
      rect(ctx, 26, -104, 13, 30, wall, p.ink); // chimney (flips with the house)
      circ(ctx, 33, -112, 7, "rgba(255,255,255,.75)", null);
      circ(ctx, 42, -124, 9, "rgba(255,255,255,.55)", null);
    }
    const cols = Math.max(2, Math.min(4, Math.round(o.count / 2)));
    const xs = Array.from({ length: cols }, (_, i) => -30 + i * (60 / Math.max(1, cols - 1 || 1)));
    windows(ctx, xs.slice(0, cols), [-44], o.lit, p.ink);
    if (o.count > 4) windows(ctx, xs.slice(0, o.count - cols), [-18], o.lit, p.ink, 11, 14);
    rect(ctx, -11, -30, 22, 30, accent, p.ink);
    circ(ctx, 6, -15, 2.6, "#ffd76b", null);
    drawGlyph(ctx, o.glyph, 0, -82, 8, "#ffd76b");
  },
  tower(ctx, o, p) {
    const wall = p.walls[o.c1 % p.walls.length], roof = p.roofs[o.c2 % p.roofs.length];
    const accent = p.accents[o.c2 % p.accents.length];
    poly(ctx, [[-26, 0], [-20, -128], [20, -128], [26, 0]], wall, p.ink);
    for (let i = 0; i < o.count; i++) windows(ctx, [0], [-26 - i * 30], o.lit, p.ink, 12, 16);
    if (o.variant === 1) {
      ctx.beginPath(); ctx.arc(0, -128, 30, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = roof; ctx.fill(); ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    } else poly(ctx, [[-32, -126], [0, -172], [32, -126]], roof, p.ink);
    line(ctx, 0, o.variant === 1 ? -158 : -172, 0, -186, p.ink, 3);
    poly(ctx, [[0, -186], [30, -178], [0, -170]], accent, p.ink, 2.5);
    circ(ctx, 0, -104, 15, "#f6ead2", p.ink);
    line(ctx, 0, -104, 0, -115, p.ink, 3); line(ctx, 0, -104, 9, -100, p.ink, 3);
    drawGlyph(ctx, o.glyph, 0, -64, 7, accent);
  },
  dome(ctx, o, p) {
    const wall = p.walls[o.c1 % p.walls.length], accent = p.accents[o.c2 % p.accents.length];
    rect(ctx, -54, -58, 108, 58, wall, p.ink);
    ctx.beginPath(); ctx.arc(0, -58, 46, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = accent; ctx.fill(); ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    patternFill(ctx, o.pattern, -46, -104, 92, 46, "rgba(255,255,255,.35)");
    line(ctx, 0, -104, 0, -122, p.ink, 3);
    drawGlyph(ctx, o.glyph, 0, -130, 9, "#ffd76b");
    const n = Math.max(2, o.count);
    for (let i = 0; i < n; i++) {
      const x = -40 + (80 * i) / Math.max(1, n - 1);
      ctx.beginPath(); ctx.arc(x, -34, 8, Math.PI, 0); ctx.lineTo(x + 8, -12); ctx.lineTo(x - 8, -12); ctx.closePath();
      ctx.fillStyle = o.lit ? "#ffd76b" : "#2e3a4a"; ctx.fill();
      ctx.strokeStyle = p.ink; ctx.lineWidth = 2.5; ctx.stroke();
    }
    rect(ctx, -10, -26, 20, 26, p.roofs[o.c1 % p.roofs.length], p.ink);
  },
  lighthouse(ctx, o, p) {
    const a = p.accents[o.c1 % p.accents.length], b = p.accents[o.c2 % p.accents.length];
    const bands = Math.max(2, o.count);
    for (let i = 0; i < bands; i++) {
      const y0 = -i * (138 / bands), y1 = -(i + 1) * (138 / bands);
      const w0 = 25 - i * 1.6, w1 = 25 - (i + 1) * 1.6;
      poly(ctx, [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]], i % 2 ? b : a, p.ink, 2.5);
    }
    rect(ctx, -20, -150, 40, 12, p.ink, p.ink);
    rect(ctx, -14, -172, 28, 22, o.lit ? "#ffd76b" : "#2e3a4a", p.ink);
    if (o.lit) {
      ctx.save(); ctx.globalAlpha = 0.30; ctx.fillStyle = "#ffd76b";
      poly(ctx, [[14, -166], [120, -196], [120, -132], [14, -156]], "#ffd76b", null);
      ctx.restore();
    }
    poly(ctx, [[-19, -172], [0, -194], [19, -172]], p.roofs[o.c2 % p.roofs.length], p.ink);
    windows(ctx, [9], [-52], o.lit, p.ink, 10, 14);
    rect(ctx, -8, -26, 16, 26, p.ink, p.ink);
    poly(ctx, [[-34, 0], [-18, -14], [20, -10], [36, 0]], p.ridge[1], p.ink);
  },
  pine(ctx, o, p) {
    const green = p.foliage[o.c1 % p.foliage.length];
    rect(ctx, -5, -26, 10, 26, "#5b3a26", p.ink, 2.5);
    const layers = Math.max(2, Math.min(5, o.count));
    for (let i = 0; i < layers; i++) {
      const w = 38 - i * 6.5, yBase = -20 - i * 26, yTop = yBase - 44;
      poly(ctx, [[-w, yBase], [0, yTop], [w, yBase]], o.hollow ? null : green, p.ink);
    }
    if (o.lit) for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 10 + (i % 3) * 9;
      circ(ctx, Math.cos(a) * r, -52 - i * 9, 3.6, p.accents[i % p.accents.length], null);
    }
    if (o.variant === 1) drawGlyph(ctx, o.glyph, 0, -20 - layers * 26 - 22, 8, "#ffd76b");
  },
  roundTree(ctx, o, p) {
    const green = p.foliage[o.c1 % p.foliage.length];
    poly(ctx, [[-6, 0], [-3, -52], [3, -52], [6, 0]], "#5b3a26", p.ink, 2.5);
    line(ctx, 0, -44, -26, -66, "#5b3a26", 6); line(ctx, 0, -48, 24, -70, "#5b3a26", 6);
    const blobs = o.variant === 1 ? [[0, -96, 34], [-30, -76, 24], [30, -76, 24]] : [[0, -88, 40], [-32, -68, 26], [32, -68, 26], [0, -58, 30]];
    for (const [x, y, r] of blobs) circ(ctx, x, y, r, o.hollow ? null : green, p.ink);
    for (let i = 0; i < o.count; i++) {
      const a = i * 2.399, r = 12 + (i % 4) * 8;
      circ(ctx, Math.cos(a) * r, -82 + Math.sin(a) * r * 0.8, 4.2, p.accents[o.c2 % p.accents.length], p.ink, 1.6);
    }
  },
  tent(ctx, o, p) {
    const a = p.accents[o.c1 % p.accents.length], b = p.accents[o.c2 % p.accents.length];
    poly(ctx, [[-56, 0], [0, -88], [56, 0]], a, p.ink);
    patternFill(ctx, o.pattern, -56, -88, 112, 88, "rgba(255,255,255,.38)");
    poly(ctx, [[-17, 0], [0, -46], [17, 0]], b, p.ink);
    line(ctx, 0, -88, 0, -104, p.ink, 3);
    poly(ctx, [[0, -104], [26, -97], [0, -90]], b, p.ink, 2.5);
    drawGlyph(ctx, o.glyph, 0, -60, 8, "#f6ead2");
    line(ctx, -56, 0, -70, 0, p.ink, 2.5); line(ctx, 56, 0, 70, 0, p.ink, 2.5);
  },
  windmill(ctx, o, p) {
    const wall = p.walls[o.c1 % p.walls.length], roof = p.roofs[o.c2 % p.roofs.length];
    poly(ctx, [[-30, 0], [-18, -118], [18, -118], [30, 0]], wall, p.ink);
    poly(ctx, [[-24, -116], [0, -142], [24, -116]], roof, p.ink);
    for (let i = 0; i < o.count; i++) windows(ctx, [0], [-34 - i * 34], o.lit, p.ink, 12, 15);
    rect(ctx, -9, -24, 18, 24, p.accents[o.c1 % p.accents.length], p.ink);
    const base = (o.phase * Math.PI) / 4 + 0.4;
    for (let i = 0; i < 4; i++) {
      const a = base + (i * Math.PI) / 2;
      const x = Math.cos(a) * 58, y = -128 + Math.sin(a) * 58;
      line(ctx, 0, -128, x, y, p.ink, 4);
      poly(ctx, [[x, y], [x + Math.cos(a + 1.2) * 26, y + Math.sin(a + 1.2) * 26],
        [x + Math.cos(a) * 8, y + Math.sin(a) * 8]], "#f6ead2", p.ink, 2.5);
    }
    circ(ctx, 0, -128, 7, roof, p.ink);
  },
  lamp(ctx, o, p) {
    const accent = p.accents[o.c1 % p.accents.length];
    line(ctx, 0, 0, 0, -104, p.ink, 6);
    line(ctx, 0, -104, 26, -104, p.ink, 5);
    line(ctx, 26, -104, 26, -92, p.ink, 3);
    if (o.lit) { ctx.save(); ctx.globalAlpha = 0.35; circ(ctx, 26, -80, 30, "#ffd76b", null); ctx.restore(); }
    poly(ctx, [[14, -92], [38, -92], [33, -66], [19, -66]], o.lit ? "#ffd76b" : "#8aa0b0", p.ink);
    poly(ctx, [[11, -92], [26, -104], [41, -92]], accent, p.ink, 2.5);
    drawGlyph(ctx, o.glyph, -14, -84, 7, accent);
    poly(ctx, [[-10, 0], [10, 0], [6, -12], [-6, -12]], p.ink, p.ink);
  },
  well(ctx, o, p) {
    const wall = p.walls[o.c1 % p.walls.length], roof = p.roofs[o.c2 % p.roofs.length];
    rect(ctx, -34, -30, 68, 30, wall, p.ink);
    line(ctx, -34, -20, 34, -20, p.ink, 2); line(ctx, -34, -10, 34, -10, p.ink, 2);
    ctx.beginPath(); ctx.ellipse(0, -30, 34, 9, 0, 0, TAU);
    ctx.fillStyle = "#2e3a4a"; ctx.fill(); ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    line(ctx, -30, -30, -30, -78, "#5b3a26", 6); line(ctx, 30, -30, 30, -78, "#5b3a26", 6);
    if (o.variant === 1) poly(ctx, [[-44, -76], [0, -102], [44, -76]], roof, p.ink);
    else { rect(ctx, -44, -88, 88, 12, roof, p.ink); }
    line(ctx, 0, -78, 14, -52, p.ink, 2.5);
    poly(ctx, [[6, -52], [22, -52], [19, -38], [9, -38]], p.accents[o.c1 % p.accents.length], p.ink, 2.5);
  },
  signpost(ctx, o, p) {
    const accent = p.accents[o.c1 % p.accents.length];
    line(ctx, 0, 0, 0, -110, "#5b3a26", 7);
    for (let i = 0; i < Math.max(2, o.count); i++) {
      const y = -102 + i * 24, dir = i % 2 ? -1 : 1;
      poly(ctx, [[0, y], [dir * 40, y], [dir * 50, y + 8], [dir * 40, y + 16], [0, y + 16]],
        i % 2 ? p.walls[o.c2 % p.walls.length] : accent, p.ink, 2.5);
    }
    drawGlyph(ctx, o.glyph, 0, -118, 8, "#ffd76b");
  },
  cart(ctx, o, p) {
    const a = p.accents[o.c1 % p.accents.length], b = p.accents[o.c2 % p.accents.length];
    poly(ctx, [[-52, -52], [52, -52], [42, -22], [-42, -22]], a, p.ink);
    patternFill(ctx, o.pattern, -52, -52, 104, 30, "rgba(255,255,255,.35)");
    for (let i = 0; i < o.count; i++) circ(ctx, -34 + i * 17, -60, 11, b, p.ink, 2.5);
    for (const x of [-32, 32]) {
      circ(ctx, x, -14, 15, "#5b3a26", p.ink);
      circ(ctx, x, -14, 5, "#f6ead2", p.ink, 2);
      line(ctx, x - 13, -14, x + 13, -14, "#f6ead2", 2.5);
      line(ctx, x, -27, x, -1, "#f6ead2", 2.5);
    }
    line(ctx, 48, -40, 72, -58, p.ink, 4); line(ctx, 48, -30, 72, -58, p.ink, 4);
  },
  boat(ctx, o, p) {
    const hull = p.accents[o.c1 % p.accents.length], sail = p.accents[o.c2 % p.accents.length];
    line(ctx, 0, -18, 0, -108, "#5b3a26", 5);
    poly(ctx, [[4, -106], [4, -26], [52, -26]], sail, p.ink);
    patternFill(ctx, o.pattern, 4, -106, 48, 80, "rgba(255,255,255,.40)");
    poly(ctx, [[-4, -96], [-4, -26], [-40, -26]], "#f6ead2", p.ink);
    poly(ctx, [[0, -108], [24, -102], [0, -96]], hull, p.ink, 2.5);
    drawGlyph(ctx, o.glyph, 22, -52, 9, "#f6ead2");
    poly(ctx, [[-62, -22], [62, -22], [44, 2], [-44, 2]], hull, p.ink);
    line(ctx, -56, -12, 56, -12, "rgba(255,255,255,.55)", 3);
  },
  stall(ctx, o, p) {
    const a = p.accents[o.c1 % p.accents.length], b = p.accents[o.c2 % p.accents.length];
    line(ctx, -56, 0, -56, -78, "#5b3a26", 6); line(ctx, 56, 0, 56, -78, "#5b3a26", 6);
    rect(ctx, -58, -44, 116, 44, p.walls[o.c1 % p.walls.length], p.ink);
    for (let i = 0; i < o.count; i++)
      circ(ctx, -44 + i * (88 / Math.max(1, o.count - 1)), -52, 9, p.accents[(o.c1 + i) % p.accents.length], p.ink, 2);
    poly(ctx, [[-68, -76], [68, -76], [52, -108], [-52, -108]], a, p.ink);
    patternFill(ctx, o.pattern === 0 ? 1 : o.pattern, -68, -108, 136, 32, b);
    for (let i = 0; i < 5; i++) circ(ctx, -52 + i * 26, -72, 5, o.lit ? "#ffd76b" : b, p.ink, 1.8);
  },
  cactus(ctx, o, p) {
    const green = p.foliage[o.c1 % p.foliage.length];
    ctx.beginPath();
    ctx.moveTo(-13, 0); ctx.lineTo(-13, -104); ctx.arc(0, -104, 13, Math.PI, 0); ctx.lineTo(13, 0); ctx.closePath();
    ctx.fillStyle = green; ctx.fill(); ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    const arms = Math.max(1, Math.min(2, o.count - 1));
    for (let i = 0; i < arms; i++) {
      const dir = i ? -1 : 1, y = -58 - i * 26;
      ctx.beginPath();
      ctx.moveTo(dir * 13, y); ctx.lineTo(dir * 32, y); ctx.lineTo(dir * 32, y - 30);
      ctx.strokeStyle = green; ctx.lineWidth = 17; ctx.lineCap = "round"; ctx.stroke();
      ctx.strokeStyle = p.ink; ctx.lineWidth = 2; ctx.stroke();
    }
    drawGlyph(ctx, o.glyph, 0, -126, 9, p.accents[o.c2 % p.accents.length]);
    for (let i = 0; i < 6; i++) circ(ctx, (i % 2 ? 6 : -6), -20 - i * 15, 2, "rgba(255,255,255,.7)", null);
  },
  mushroom(ctx, o, p) {
    const cap = p.accents[o.c1 % p.accents.length];
    poly(ctx, [[-12, 0], [-8, -34], [8, -34], [12, 0]], "#f6ead2", p.ink);
    ctx.beginPath(); ctx.arc(0, -32, 36, Math.PI, 0); ctx.closePath();
    if (!o.hollow) { ctx.fillStyle = cap; ctx.fill(); }
    ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < o.count; i++) {
      const a = Math.PI + (i + 0.5) * (Math.PI / Math.max(1, o.count));
      circ(ctx, Math.cos(a) * 22, -32 + Math.sin(a) * 20, 5, "#f6ead2", null);
    }
    circ(ctx, -26, -4, 9, cap, p.ink, 2.5); circ(ctx, 28, -3, 7, cap, p.ink, 2.5);
  },
  arch(ctx, o, p) {
    const stone = p.walls[o.c1 % p.walls.length], accent = p.accents[o.c2 % p.accents.length];
    ctx.beginPath();
    ctx.moveTo(-88, 0); ctx.lineTo(-88, -58); ctx.quadraticCurveTo(0, -104, 88, -58); ctx.lineTo(88, 0);
    ctx.lineTo(46, 0); ctx.quadraticCurveTo(0, -64, -46, 0); ctx.closePath();
    ctx.fillStyle = stone; ctx.fill(); ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    line(ctx, -88, -58, 88, -58, p.ink, 2);
    for (let i = 0; i < o.count; i++) {
      const x = -60 + (120 * i) / Math.max(1, o.count - 1);
      line(ctx, x, -74, x, -88, p.ink, 3);
      circ(ctx, x, -94, 6, o.lit ? "#ffd76b" : accent, p.ink, 2);
    }
    drawGlyph(ctx, o.glyph, 0, -52, 9, accent);
  },
  balloon(ctx, o, p) {
    const a = p.accents[o.c1 % p.accents.length], b = p.accents[o.c2 % p.accents.length];
    ctx.beginPath(); ctx.ellipse(0, -22, 44, 52, 0, 0, TAU);
    if (!o.hollow) { ctx.fillStyle = a; ctx.fill(); }
    ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -22, 44, 52, 0, 0, TAU); ctx.clip();
    if (o.pattern === 1) for (let x = -44; x < 44; x += 18) rect(ctx, x, -74, 9, 104, b, null);
    else if (o.pattern === 2) for (let x = -36; x < 44; x += 20) for (let y = -64; y < 30; y += 20)
      circ(ctx, x, y, 5, b, null);
    ctx.restore();
    line(ctx, -22, 22, -14, 48, p.ink, 2.5); line(ctx, 22, 22, 14, 48, p.ink, 2.5);
    poly(ctx, [[-17, 48], [17, 48], [13, 70], [-13, 70]], "#8a5b34", p.ink);
    drawGlyph(ctx, o.glyph, 0, -22, 11, "#f6ead2");
  },
  kite(ctx, o, p) {
    const a = p.accents[o.c1 % p.accents.length], b = p.accents[o.c2 % p.accents.length];
    poly(ctx, [[0, -56], [34, -18], [0, 30], [-34, -18]], o.hollow ? null : a, p.ink);
    poly(ctx, [[0, -56], [34, -18], [0, -18]], b, p.ink, 2.5);
    patternFill(ctx, o.pattern, -34, -56, 68, 86, "rgba(255,255,255,.35)");
    ctx.beginPath(); ctx.moveTo(0, 30);
    ctx.quadraticCurveTo(26, 52, 10, 78); ctx.quadraticCurveTo(-4, 98, 14, 116);
    ctx.strokeStyle = p.ink; ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i < o.count; i++)
      drawGlyph(ctx, 2, 14 - (i % 2) * 10, 48 + i * 17, 6, p.accents[(o.c1 + i) % p.accents.length]);
  },
  cloud(ctx, o, p) {
    const fill = o.c1 % 2 ? "#f2e8dc" : "#ffffff";
    const puffs = Math.max(3, o.count);
    for (let i = 0; i < puffs; i++) {
      const x = -58 + (116 * i) / Math.max(1, puffs - 1);
      const r = 20 + 12 * Math.sin((i / Math.max(1, puffs - 1)) * Math.PI);
      circ(ctx, x, 6 - r * 0.35, r, o.hollow ? null : fill, p.ink, 2.5);
    }
    rect(ctx, -66, -2, 132, 16, o.hollow ? null : fill, null);
    line(ctx, -66, 14, 66, 14, p.ink, 2.5);
  },
  birds(ctx, o, p) {
    const ink = p.accents[o.c1 % p.accents.length] === "#f2e3c6" ? p.ink : p.ink;
    for (let i = 0; i < o.count; i++) {
      const x = -62 + i * (124 / Math.max(1, o.count - 1 || 1)) + (i % 2) * 8;
      const y = -18 + (i % 3) * 16, s = 11 - (i % 3) * 2;
      ctx.beginPath();
      ctx.moveTo(x - s, y); ctx.quadraticCurveTo(x - s / 2, y - s * 0.8, x, y);
      ctx.quadraticCurveTo(x + s / 2, y - s * 0.8, x + s, y);
      ctx.strokeStyle = ink; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.stroke();
    }
  },
  moon(ctx, o, p) {
    const fill = "#f7e7b8";
    if (o.phase === 0) {
      circ(ctx, 0, 0, 42, o.hollow ? null : fill, p.ink);
      if (!o.hollow) {
        circ(ctx, -14, -10, 8, "rgba(190,160,90,.55)", null);
        circ(ctx, 12, 14, 6, "rgba(190,160,90,.55)", null);
        circ(ctx, 16, -18, 5, "rgba(190,160,90,.55)", null);
      }
    } else if (o.phase === 3) { // half moon
      ctx.beginPath(); ctx.arc(0, 0, 42, -Math.PI / 2, Math.PI / 2); ctx.closePath();
      if (!o.hollow) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU);
      ctx.strokeStyle = "rgba(247,231,184,.35)"; ctx.lineWidth = 2; ctx.stroke();
    } else { // crescent, cut with even-odd so the sky shows through
      const dir = o.phase === 1 ? 1 : -1;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, TAU);
      ctx.moveTo(dir * 20 + 37, -6);
      ctx.arc(dir * 20, -6, 37, 0, TAU);
      if (!o.hollow) { ctx.fillStyle = fill; ctx.fill("evenodd"); }
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU);
      ctx.strokeStyle = p.ink; ctx.lineWidth = 3; ctx.stroke();
    }
  },
  sun(ctx, o, p) {
    const rays = Math.max(6, o.count + 4);
    const base = (o.phase * Math.PI) / 8;
    for (let i = 0; i < rays; i++) {
      const a = base + (i * TAU) / rays;
      poly(ctx, [
        [Math.cos(a - 0.10) * 40, Math.sin(a - 0.10) * 40],
        [Math.cos(a) * 60, Math.sin(a) * 60],
        [Math.cos(a + 0.10) * 40, Math.sin(a + 0.10) * 40],
      ], "#f2a93b", p.ink, 2.5);
    }
    circ(ctx, 0, 0, 40, "#ffd76b", p.ink);
    circ(ctx, -12, -6, 4, p.ink, null); circ(ctx, 12, -6, 4, p.ink, null);
    ctx.beginPath(); ctx.arc(0, 4, 16, 0.25, Math.PI - 0.25);
    ctx.strokeStyle = p.ink; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.stroke();
  },
  stars(ctx, o, p) {
    for (let i = 0; i < o.count; i++) {
      const x = -76 + ((i * 53) % 152), y = -30 + ((i * 37) % 58);
      drawGlyph(ctx, i % 3 === 0 ? o.glyph : 0, x, y, 7 + (i % 3) * 2.5,
        i % 2 ? "#ffd76b" : "#f6ead2");
    }
  },
};

export function objectCentre(o) {
  const meta = OBJECTS[o.kind];
  return meta.anchor === "base"
    ? { x: o.x, y: o.y - (meta.h * o.s) / 2 }
    : { x: o.x, y: o.y };
}

export function drawObject(ctx, o, pal) {
  const painter = PAINTERS[o.kind];
  if (!painter) return;
  const meta = OBJECTS[o.kind];
  const centreY = meta.anchor === "base" ? o.y - (meta.h * o.s) / 2 : o.y;
  // Ground shadow first, in plate space: its direction is one of the
  // twenty-eight dials, so it cannot hide inside the flipped transform.
  if (o.shadow && OBJECTS[o.kind].anchor === "base") {
    ctx.save();
    ctx.globalAlpha = 0.28; ctx.fillStyle = pal.ink;
    ctx.beginPath();
    ctx.ellipse(o.x + o.shadow * 34 * o.s, o.y + 4, OBJECTS[o.kind].w * 0.42 * o.s, 9 * o.s, 0, 0, TAU);
    ctx.fill(); ctx.restore();
  }
  if (o.halo) {
    // The Brass Ring: drawn in plate space around the whole object,
    // so neither a flip nor a lean can hide it inside the transform.
    ctx.save();
    ctx.strokeStyle = "#c9971c"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(o.x, centreY, meta.w * 0.64 * o.s, meta.h * 0.60 * o.s, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(247,231,184,.85)"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(o.x, centreY, meta.w * 0.64 * o.s - 5, meta.h * 0.60 * o.s - 5, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  if (o.alpha !== undefined && o.alpha < 1) ctx.globalAlpha = o.alpha;
  ctx.translate(o.x, o.y);
  if (o.tilt) ctx.rotate(o.tilt);
  ctx.scale((o.flip ? -1 : 1) * o.s * (o.scaleX || 1), o.s * (o.scaleY || 1));
  painter(ctx, o, pal);
  ctx.restore();
}
