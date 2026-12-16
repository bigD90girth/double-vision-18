// Shared zoom-and-pan maths for the two plates. One Viewport drives
// both panels, so the survey and the redrawing always show the same
// corner at the same size, from 100% to 400%. The plates are vector
// paintings, so leaning in never runs out of resolution.

import { PLATE_W, PLATE_H } from "./scene-gen.js";
import { clamp } from "./rng.js";

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export class Viewport {
  constructor() { this.reset(); }

  reset() {
    this.zoom = 1;
    this.cx = PLATE_W / 2;
    this.cy = PLATE_H / 2;
  }

  scale(panelW, panelH) {
    return Math.min(panelW / PLATE_W, panelH / PLATE_H) * this.zoom;
  }

  origin(panelW, panelH) {
    const s = this.scale(panelW, panelH);
    return { x: panelW / 2 - this.cx * s, y: panelH / 2 - this.cy * s, s };
  }

  plateToScreen(x, y, panelW, panelH) {
    const o = this.origin(panelW, panelH);
    return { x: o.x + x * o.s, y: o.y + y * o.s };
  }

  screenToPlate(px, py, panelW, panelH) {
    const o = this.origin(panelW, panelH);
    return { x: (px - o.x) / o.s, y: (py - o.y) / o.s };
  }

  clamp(panelW, panelH) {
    const s = this.scale(panelW, panelH);
    const halfW = panelW / 2 / s, halfH = panelH / 2 / s;
    const marginX = Math.min(halfW, PLATE_W / 2);
    const marginY = Math.min(halfH, PLATE_H / 2);
    this.cx = clamp(this.cx, marginX, PLATE_W - marginX);
    this.cy = clamp(this.cy, marginY, PLATE_H - marginY);
    if (this.zoom <= 1) { this.cx = PLATE_W / 2; this.cy = PLATE_H / 2; }
  }

  zoomAt(factor, focus, panelW, panelH) {
    const before = this.screenToPlate(focus.x, focus.y, panelW, panelH);
    this.zoom = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const after = this.screenToPlate(focus.x, focus.y, panelW, panelH);
    this.cx += before.x - after.x;
    this.cy += before.y - after.y;
    this.clamp(panelW, panelH);
  }

  panBy(dxScreen, dyScreen, panelW, panelH) {
    const s = this.scale(panelW, panelH);
    this.cx -= dxScreen / s;
    this.cy -= dyScreen / s;
    this.clamp(panelW, panelH);
  }
}
