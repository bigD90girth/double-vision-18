// Plate generation. A plate is a seeded arrangement of objects in four
// rows — sky, far skyline, town, foreground — over a seeded backdrop,
// plus nine tampers from the Codex, each on its own object, each with
// an exact hotspot and a log line naming it. Generation is pure data:
// no canvas, no DOM, so the logic test can build all 210 plates in
// Node and prove every one of them clearable before anyone ships it.

import { Rng, hashSeed } from "./rng.js";
import { WINGS, DIFFS_PER_PLATE, wingRamp } from "./wings.js";
import { OBJECTS, objectCentre } from "./objects.js";
import { CODEX, applyTamper, supports } from "./tamper.js";

export const PLATE_W = 1400;
export const PLATE_H = 800;

const COUNT_RANGE = {
  house: [3, 6], tower: [2, 3], dome: [3, 5], lighthouse: [3, 5],
  pine: [3, 5], roundTree: [4, 7], windmill: [2, 3], signpost: [2, 3],
  cart: [3, 5], stall: [4, 6], cactus: [2, 3], mushroom: [3, 5],
  arch: [3, 5], kite: [3, 5], cloud: [3, 5], birds: [3, 6],
  sun: [4, 6], stars: [5, 8],
};
const FAR_KINDS = ["house", "tower", "dome", "pine", "roundTree", "lighthouse", "windmill"];
const FRONT_KINDS = ["lamp", "signpost", "mushroom", "cart", "well", "stall", "cactus", "roundTree", "pine", "arch"];
const TITLE_NOUNS = ["Harbour", "Market", "Tower", "Bridge", "Garden", "Quarter", "Landing", "Crossing", "Terrace", "Steps"];
const TITLE_TEMPLATES = [
  (t, n) => `The ${t} ${n}`,
  (t, n) => `${n} of the ${t}`,
  (t, n) => `${t} ${n}, Surveyed Twice`,
  (t, n) => `Evening over the ${t} ${n}`,
  (t, n) => `The ${t} ${n} from the Water`,
];

function makeObject(rng, kind, x, y, s, zone, wing, id) {
  const [lo, hi] = COUNT_RANGE[kind] || [3, 3];
  const c1 = rng.int(0, 5);
  let c2 = rng.int(0, 5);
  if (c2 === c1) c2 = (c2 + 2) % 6;
  return {
    id, kind, x: Math.round(x), y: Math.round(y), s, zone,
    c1, c2,
    flip: rng.chance(0.5),
    variant: rng.int(0, 1),
    count: rng.int(lo, hi),
    lit: rng.chance(wing.stars > 0 ? 0.75 : 0.35),
    pattern: kind === "stall" ? rng.int(1, 2) : rng.int(0, 2),
    glyph: rng.int(0, 3),
    tilt: 0, hollow: false, scaleY: 1, scaleX: 1, alpha: 1, halo: false,
    phase: rng.int(0, 3),
    shadow: zone === "sky" ? 0 : rng.chance(0.8) ? 1 : -1,
  };
}

function rowSlots(rng, count, y, jitterX = 26, jitterY = 8) {
  const slots = [];
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count) * PLATE_W + rng.range(-jitterX, jitterX);
    slots.push({ x: Math.min(PLATE_W - 46, Math.max(46, x)), y: y + rng.range(-jitterY, jitterY) });
  }
  return slots;
}

function backdrop(rng, wing) {
  const ridge = (base, amp) => Array.from({ length: 17 }, (_, i) => ({
    x: (i / 16) * PLATE_W,
    y: base - Math.abs(Math.sin(i * 1.7 + rng.range(0, 3))) * amp - rng.range(0, amp * 0.4),
  }));
  return {
    ridgeFar: ridge(604, 216),
    ridgeMid: ridge(664, 124),
    stars: Array.from({ length: wing.stars }, () => ({
      x: rng.range(20, PLATE_W - 20), y: rng.range(24, 330), r: rng.range(1.2, 2.8),
    })),
    tufts: Array.from({ length: 46 }, () => ({
      x: rng.range(10, PLATE_W - 10), y: rng.range(706, 792), h: rng.range(8, 22),
    })),
    ripples: Array.from({ length: 30 }, () => ({
      x: rng.range(20, PLATE_W - 90), y: rng.range(700, 788), w: rng.range(26, 84),
    })),
  };
}

export function generatePlate(wingIndex, plateIndex) {
  const wing = WINGS[wingIndex];
  const ramp = wingRamp(wingIndex);
  const number = wingIndex * 15 + plateIndex + 1;
  const seed = hashSeed("folded-atlas", wingIndex, plateIndex);
  const rng = new Rng(seed);
  const objects = [];
  let nextId = 1;
  const add = (kind, x, y, s, zone) => {
    const o = makeObject(rng, kind, x, y, s, zone, wing, nextId++);
    objects.push(o);
    return o;
  };

  // Sky row: the celestial body, weather, and things that fly.
  add(wing.celestial, rng.range(220, 1180), rng.range(104, 168), 1.22, "sky");
  const clouds = rng.int(4, 6);
  for (const slot of rowSlots(rng, clouds, 120, 70, 62)) add("cloud", slot.x, slot.y, rng.range(0.8, 1.15), "sky");
  const flocks = rng.int(2, 3);
  for (let i = 0; i < flocks; i++) add("birds", rng.range(160, 1240), rng.range(90, 270), rng.range(0.8, 1.05), "sky");
  if (wing.stars > 0) for (let i = 0; i < rng.int(2, 3); i++)
    add("stars", rng.range(150, 1250), rng.range(70, 250), rng.range(0.8, 1.1), "sky");
  const flyers = rng.int(1, 2);
  for (let i = 0; i < flyers; i++)
    add(rng.pick(["balloon", "kite"]), rng.range(140, 1260), rng.range(150, 310), rng.range(0.8, 1.0), "sky");

  // The remaining density is split across skyline, town and foreground,
  // so every plate holds exactly the wing's density of objects.
  const rest = ramp.density - objects.length;
  const farCount = Math.round(rest * 0.42);
  const townCount = Math.round(rest * 0.36);
  const frontCount = rest - farCount - townCount;

  const farStock = wing.stock.filter((k) => FAR_KINDS.includes(k));
  for (const slot of rowSlots(rng, farCount, 524, 18, 6))
    add(rng.pick(farStock.length ? farStock : ["house"]), slot.x, slot.y, rng.range(0.56, 0.70), "far");

  const townStock = wing.stock.filter((k) => k !== "boat");
  for (const slot of rowSlots(rng, townCount, 660, 22, 7))
    add(rng.pick(townStock), slot.x, slot.y, rng.range(0.94, 1.08), "town");

  const frontStock = wing.waterline
    ? ["boat", "boat", "lamp", "signpost", "stall", "arch"]
    : wing.stock.filter((k) => FRONT_KINDS.includes(k));
  for (const slot of rowSlots(rng, frontCount, wing.waterline ? 766 : 780, 24, 6))
    add(rng.pick(frontStock.length ? frontStock : FRONT_KINDS), slot.x, slot.y, rng.range(1.14, 1.30), "front");

  const title = rng.pick(TITLE_TEMPLATES)(rng.pick(wing.titles), rng.pick(TITLE_NOUNS));

  // Nine tampers, nine distinct Codex kinds, nine separate objects.
  // The kind rotation walks the whole Codex across the atlas, so every
  // kind is exercised dozens of times; a kind that no free object can
  // take is swapped for the next unused kind that one can.
  const eligible = objects.filter((o) => o.zone !== "far");
  const shuffled = rng.shuffle(eligible);
  const diffs = [];
  const usedObjects = new Set();
  const usedKinds = new Set();
  const centres = [];
  const farEnough = (c, min) => centres.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= min);

  const tryAssign = (kind, minSep) => {
    if (kind.id === "appeared") {
      for (let attempt = 0; attempt < 24; attempt++) {
        const zone = rng.pick(["town", "front", "sky"]);
        const kindName = zone === "sky" ? rng.pick(["balloon", "kite", "birds"])
          : rng.pick(zone === "front" ? frontStock : townStock);
        const intruder = makeObject(rng, kindName, rng.range(110, 1290),
          zone === "sky" ? rng.range(130, 280) : zone === "front" ? 772 : 656,
          zone === "sky" ? 0.9 : zone === "front" ? 1.15 : 0.95, zone, wing, nextId);
        const c = objectCentre(intruder);
        if (!farEnough(c, minSep)) continue;
        nextId++;
        const { log } = applyTamper(kind.id, intruder, rng, ramp.subtlety, wing);
        diffs.push({ kindId: kind.id, objId: intruder.id, x: c.x, y: c.y, r: ramp.radius, log, intruder });
        centres.push(c);
        return true;
      }
      return false;
    }
    for (const obj of shuffled) {
      if (usedObjects.has(obj.id) || !supports(obj, kind)) continue;
      const c = objectCentre(obj);
      if (!farEnough(c, minSep)) continue;
      const { mutated, log } = applyTamper(kind.id, obj, rng, ramp.subtlety, wing);
      const diff = { kindId: kind.id, objId: obj.id, x: c.x, y: c.y, r: ramp.radius, log, mutated };
      if (kind.id === "shifted" || kind.id === "raised") {
        const mc = objectCentre(mutated);
        diff.x = (c.x + mc.x) / 2; diff.y = (c.y + mc.y) / 2;
        diff.altX = c.x; diff.altY = c.y;
      }
      if (kind.id === "twinned") {
        const dir = obj.x > PLATE_W / 2 ? -1 : 1;
        const twin = { ...obj, id: nextId++, x: obj.x + dir * (OBJECTS[obj.kind].w * obj.s * 0.82 + 16) };
        diff.twin = twin;
        const tc = objectCentre(twin);
        diff.altX = tc.x; diff.altY = tc.y;
      }
      usedObjects.add(obj.id);
      diffs.push(diff);
      centres.push(c);
      return true;
    }
    return false;
  };

  const rotation = Array.from({ length: CODEX.length }, (_, i) => CODEX[(number * 7 + i) % CODEX.length]);
  for (const minSep of [168, 146, 124, 104]) {
    for (const kind of rotation) {
      if (diffs.length >= DIFFS_PER_PLATE) break;
      if (usedKinds.has(kind.id)) continue;
      if (tryAssign(kind, minSep)) usedKinds.add(kind.id);
    }
    if (diffs.length >= DIFFS_PER_PLATE) break;
  }
  if (diffs.length !== DIFFS_PER_PLATE)
    throw new Error(`plate ${number}: only ${diffs.length} tampers placed`);

  // The redrawing: same objects, nine dials turned.
  const byId = new Map(objects.map((o) => [o.id, o]));
  const removed = new Set();
  const additions = [];
  for (const diff of diffs) {
    if (diff.kindId === "vanished") removed.add(diff.objId);
    else if (diff.kindId === "appeared") additions.push(diff.intruder);
    else if (diff.kindId === "twinned") additions.push(diff.twin);
    else byId.set(diff.objId, diff.mutated);
  }
  const zoneOrder = { sky: 0, far: 1, town: 2, front: 3 };
  const sortZ = (list) => [...list].sort((a, b) => zoneOrder[a.zone] - zoneOrder[b.zone] || a.y - b.y);
  const objectsA = sortZ(objects);
  const objectsB = sortZ([...byId.values()].filter((o) => !removed.has(o.id)).concat(additions));

  return {
    wingIndex, plateIndex, number, title, seed,
    wing, subtlety: ramp.subtlety, radius: ramp.radius, density: objects.length,
    backdrop: backdrop(new Rng(hashSeed(seed, "backdrop")), wing),
    objectsA, objectsB,
    diffs: diffs.map(({ mutated, intruder, twin, ...rest }) => rest),
  };
}

// A tap counts when it lands inside a difference's hotspot (or its
// alternate centre, for things that moved or twinned). Nearest wins,
// so overlapping edges can never steal a find.
export function hitTest(plate, x, y, found) {
  let best = -1, bestD = Infinity;
  plate.diffs.forEach((diff, i) => {
    if (found.has(i)) return;
    const d = Math.min(
      Math.hypot(x - diff.x, y - diff.y),
      diff.altX === undefined ? Infinity : Math.hypot(x - diff.altX, y - diff.altY),
    );
    if (d <= diff.r && d < bestD) { best = i; bestD = d; }
  });
  return best;
}
