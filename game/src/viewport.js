// Shared zoom-and-pan maths for the two prints. One Viewport drives both
// panels, so the original and the tampered twin always show the same
// corner at the same size, from 100% to 400%.

export const PRINT_W = 1600;
export const PRINT_H = 1200;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export class Viewport {
  constructor() {
    this.zoom = 1;
    this.cx = PRINT_W / 2; // centre of the view, in print pixels
    this.cy = PRINT_H / 2;
  }

  reset() {
    this.zoom = 1;
    this.cx = PRINT_W / 2;
    this.cy = PRINT_H / 2;
  }

  // Screen pixels per print pixel for a panel of the given size.
  scale(panelW, panelH) {
    return Math.min(panelW / PRINT_W, panelH / PRINT_H) * this.zoom;
  }

  // Where the print's top-left corner lands on a panel.
  origin(panelW, panelH) {
    const s = this.scale(panelW, panelH);
    return { x: panelW / 2 - this.cx * s, y: panelH / 2 - this.cy * s, s };
  }

  imageToScreen(x, y, panelW, panelH) {
    const o = this.origin(panelW, panelH);
    return { x: o.x + x * o.s, y: o.y + y * o.s };
  }

  screenToImage(px, py, panelW, panelH) {
    const o = this.origin(panelW, panelH);
    return { x: (px - o.x) / o.s, y: (py - o.y) / o.s };
  }

  // Keep the view from wandering off the print entirely.
  clamp(panelW, panelH) {
    const s = this.scale(panelW, panelH);
    const halfW = panelW / 2 / s;
    const halfH = panelH / 2 / s;
    const marginX = Math.min(halfW, PRINT_W / 2);
    const marginY = Math.min(halfH, PRINT_H / 2);
    this.cx = clamp(this.cx, marginX, PRINT_W - marginX);
    this.cy = clamp(this.cy, marginY, PRINT_H - marginY);
    if (this.zoom <= 1) {
      this.cx = PRINT_W / 2;
      this.cy = PRINT_H / 2;
    }
  }

  // Zoom around a print point (the cursor), so it stays under the cursor.
  zoomAt(factor, focus, panelW, panelH) {
    const before = this.zoom;
    this.zoom = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    if (this.zoom === before) return;
    const ratio = before / this.zoom;
    this.cx = focus.x + (this.cx - focus.x) * ratio;
    this.cy = focus.y + (this.cy - focus.y) * ratio;
    this.clamp(panelW, panelH);
  }

  panBy(dxScreen, dyScreen, panelW, panelH) {
    if (this.zoom <= 1) return;
    const s = this.scale(panelW, panelH);
    this.cx -= dxScreen / s;
    this.cy -= dyScreen / s;
    this.clamp(panelW, panelH);
  }

  follow(x, y, panelW, panelH) {
    // Keyboard crosshair: nudge the centre only when the point nears an edge.
    const p = this.imageToScreen(x, y, panelW, panelH);
    const pad = 70;
    if (p.x < pad || p.x > panelW - pad || p.y < pad || p.y > panelH - pad) {
      this.cx += (x - this.cx) * 0.6;
      this.cy += (y - this.cy) * 0.6;
      this.clamp(panelW, panelH);
    }
  }

  get percent() {
    return Math.round(this.zoom * 100);
  }
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
