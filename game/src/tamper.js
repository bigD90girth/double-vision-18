// The Surveyor's Codex: twenty-eight ways the rival cartographer redraws a
// plate. Every difference in the atlas is one of these twenty-eight, applied
// to one object, and named in the tamper log the moment you find it —
// "lighthouse stripes: 4 → 3", not just a ring and a point. The hunt
// stays fair because each change is a discrete, countable thing; it
// stays hard because later wings turn the same dials by less.

import { OBJECTS, GLYPHS, PATTERNS } from "./objects.js";
import { lerp } from "./rng.js";

const COLOUR_NAMES = [
  ["#c1443c", "brick red"], ["#e4572e", "ember orange"], ["#e9a13b", "ochre"],
  ["#f2b705", "marigold"], ["#ffd76b", "lamplight"], ["#4e7a51", "moss green"],
  ["#2e7a8a", "harbour teal"], ["#3d7ea6", "river blue"], ["#31556b", "slate blue"],
  ["#8a4a7a", "plum"], ["#c1446b", "raspberry"], ["#7a2e8a", "violet"],
  ["#f2e3c6", "parchment"], ["#8ab5c9", "pale blue"], ["#d97b4f", "clay"],
  ["#2e6350", "deep green"], ["#6b3a2a", "bark brown"],
];
function colourName(hex) {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = rgb(hex);
  let best = "another colour", bestD = Infinity;
  for (const [h, name] of COLOUR_NAMES) {
    const [r2, g2, b2] = rgb(h);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

export function nameOf(o) {
  const label = OBJECTS[o.kind].label;
  const where = o.x < 470 ? " on the left" : o.x > 930 ? " on the right" : "";
  const row = o.zone === "sky" ? " in the sky" : o.zone === "far" ? " at the back" : "";
  return `the ${label}${row || where}`;
}

const COUNT_NOUN = {
  house: "windows", tower: "windows", dome: "arches", lighthouse: "stripes",
  pine: "tiers", roundTree: "fruit", windmill: "windows", signpost: "boards",
  cart: "crates", stall: "goods on the counter", cactus: "arms",
  mushroom: "cap spots", arch: "lamps", kite: "tail bows", cloud: "puffs",
  birds: "birds", sun: "rays", stars: "stars",
};

// tag: the object tag a kind needs (null = works on anything).
// special: scene-gen handles the list surgery (remove / add / twin).
export const CODEX = [
  { id: "vanished", name: "The Vanishing", tag: null, special: "remove",
    blurb: "Something that was surveyed is simply not in the redrawing." },
  { id: "appeared", name: "The Intruder", tag: null, special: "add",
    blurb: "Something stands in the redrawing that no surveyor ever saw." },
  { id: "repainted", name: "Fresh Paint", tag: "color",
    blurb: "Same shape, new colour. Early wings shout it; late wings whisper." },
  { id: "mirrored", name: "Mirror Hand", tag: "flip",
    blurb: "Drawn left-handed: chimneys, flags and handles swap sides." },
  { id: "shrunk", name: "The Shrinking", tag: null,
    blurb: "The whole thing, smaller than it was surveyed." },
  { id: "grown", name: "The Swelling", tag: null,
    blurb: "The whole thing, larger than it was surveyed." },
  { id: "shifted", name: "Quiet Drift", tag: null,
    blurb: "It has moved along the street while nobody watched." },
  { id: "twinned", name: "The Twin", tag: null, special: "twin",
    blurb: "One in the survey, two in the redrawing, shoulder to shoulder." },
  { id: "recount", name: "The Miscount", tag: "count",
    blurb: "Windows, stripes, birds — the number itself has changed." },
  { id: "phase", name: "Phase Turn", tag: "phase",
    blurb: "A moon, a sun or a sail of blades, turned to another quarter." },
  { id: "tilted", name: "The Lean", tag: null,
    blurb: "Standing straight in one plate, leaning in the other." },
  { id: "repatterned", name: "New Pattern", tag: "pattern",
    blurb: "Stripes where dots were, dots where it was plain." },
  { id: "lit", name: "Lamp Lit, Lamp Out", tag: "lit",
    blurb: "Windows and lanterns lit in one plate, dark in the other." },
  { id: "reshaped", name: "Reshaped", tag: "shape",
    blurb: "A pitched roof domed, a canopy regrown — the silhouette changed." },
  { id: "raised", name: "Sunk or Raised", tag: null,
    blurb: "Higher or lower than the survey left it." },
  { id: "swapped", name: "Colours Traded", tag: "two",
    blurb: "Its two colours have swapped places." },
  { id: "hollowed", name: "Hollowed Out", tag: "hollow",
    blurb: "Solid in the survey, only an outline in the redrawing — or back." },
  { id: "shortened", name: "Cut Short", tag: "tall",
    blurb: "Same width, less height. Towers suffer this most." },
  { id: "glyph", name: "Glyph Swapped", tag: "glyph",
    blurb: "The little sign it carries — star, moon, diamond, ring — changed." },
  { id: "shadow", name: "Shadow Turned", tag: "shadow",
    blurb: "Its shadow falls the other way, as if noon moved." },
  { id: "stretched", name: "The Stretch", tag: null,
    blurb: "Same height, drawn wider than the survey left it." },
  { id: "narrowed", name: "The Narrowing", tag: null,
    blurb: "Squeezed sideways, as if the plate were folded through it." },
  { id: "taller", name: "Drawn Taller", tag: "tall",
    blurb: "Same width, more height. The rival likes a skyline." },
  { id: "ghosted", name: "The Ghosting", tag: null,
    blurb: "Still there, but faded to half a memory of itself." },
  { id: "ringed", name: "The Brass Ring", tag: null,
    blurb: "A brass ring around it that no surveyor ever drew." },
  { id: "secondcoat", name: "The Second Coat", tag: "two",
    blurb: "Its second colour — roof, sail, canopy — repainted." },
  { id: "unshadowed", name: "Shadow Stolen", tag: "shadow",
    blurb: "Everything else stands, but its shadow is gone." },
  { id: "toppled", name: "The Topple", tag: null,
    blurb: "Not a lean. A fall, caught halfway down." },
];

export const CODEX_BY_ID = Object.fromEntries(CODEX.map((k) => [k.id, k]));

export function supports(obj, kind) {
  // A stolen shadow needs a shadow to steal: sky things cast none,
  // and one ground object in five was drawn without one.
  if (kind.id === "unshadowed") return obj.shadow !== 0;
  if (!kind.tag) return true;
  return OBJECTS[obj.kind].tags.includes(kind.tag);
}

// Turn one dial on a clone of the object. Returns the mutated clone and
// the log line that names the change. `subtlety` (0..1, from the wing
// ramp) shrinks every magnitude: a Wing I shrink halves a house, a
// Wing XIV shrink takes a fifth off it.
export function applyTamper(kindId, obj, rng, subtlety, pal) {
  const m = { ...obj };
  const name = nameOf(obj);
  const dir = rng.chance(0.5) ? 1 : -1;
  let log;
  switch (kindId) {
    case "vanished":
      log = `${name} vanished`;
      break;
    case "appeared":
      log = `${name} was never surveyed`;
      break;
    case "twinned":
      log = `${name} has a twin`;
      break;
    case "repainted": {
      const step = subtlety < 0.4 ? 3 : subtlety < 0.75 ? 2 : 1;
      const from = pal.accents[m.c1 % pal.accents.length];
      m.c1 = (m.c1 + step) % pal.accents.length;
      const to = pal.accents[m.c1 % pal.accents.length];
      log = `${name} repainted: ${colourName(from)} → ${colourName(to)}`;
      break;
    }
    case "mirrored":
      m.flip = !m.flip;
      log = `${name} drawn mirror-handed`;
      break;
    case "shrunk":
      m.s = obj.s * lerp(0.52, 0.80, subtlety);
      log = `${name} shrank`;
      break;
    case "grown":
      m.s = obj.s * lerp(1.55, 1.24, subtlety);
      log = `${name} grew`;
      break;
    case "shifted": {
      const dx = dir * lerp(96, 42, subtlety);
      m.x = Math.min(1210, Math.max(70, obj.x + dx));
      log = `${name} drifted ${dx > 0 ? "right" : "left"}`;
      break;
    }
    case "recount": {
      const noun = COUNT_NOUN[obj.kind] || "marks";
      const shown = (n) => (obj.kind === "sun" ? n + 4 : obj.kind === "cactus" ? n - 1 : n);
      let next = obj.count + dir;
      if (next < 2 || next > 8) next = obj.count - dir;
      m.count = next;
      log = `${name}: ${noun} ${shown(obj.count)} → ${shown(next)}`;
      break;
    }
    case "phase": {
      m.phase = (obj.phase + 1 + rng.int(0, 1)) % 4;
      const what = obj.kind === "moon" ? "the moon's phase turned"
        : obj.kind === "sun" ? "the sun's rays turned a quarter"
        : `${name}: the sails turned a quarter`;
      log = what;
      break;
    }
    case "tilted":
      m.tilt = dir * lerp(0.30, 0.11, subtlety);
      log = `${name} leans ${dir > 0 ? "right" : "left"}`;
      break;
    case "repatterned": {
      const from = PATTERNS[obj.pattern];
      m.pattern = obj.kind === "stall" ? (obj.pattern === 2 ? 1 : 2) : (obj.pattern + 1) % 3;
      log = `${name}: ${from} → ${PATTERNS[m.pattern]}`;
      break;
    }
    case "lit":
      m.lit = !m.lit;
      log = m.lit ? `${name} is lit now` : `${name} went dark`;
      break;
    case "reshaped":
      m.variant = obj.variant ? 0 : 1;
      log = `${name} was reshaped`;
      break;
    case "raised": {
      const dy = dir * lerp(54, 28, subtlety);
      m.y = Math.min(790, Math.max(70, obj.y + dy));
      log = dy < 0 ? `${name} was raised` : `${name} has sunk`;
      break;
    }
    case "swapped": {
      [m.c1, m.c2] = [obj.c2, obj.c1];
      log = `${name}: its two colours traded places`;
      break;
    }
    case "hollowed":
      m.hollow = !m.hollow;
      log = m.hollow ? `${name} hollowed out` : `${name} filled solid`;
      break;
    case "shortened":
      m.scaleY = lerp(0.55, 0.78, subtlety);
      log = `${name} cut short`;
      break;
    case "glyph": {
      m.glyph = (obj.glyph + 1 + rng.int(0, 2)) % GLYPHS.length;
      log = `${name}: ${GLYPHS[obj.glyph]} sign → ${GLYPHS[m.glyph]} sign`;
      break;
    }
    case "shadow":
      m.shadow = -obj.shadow;
      log = `${name}: its shadow falls the other way`;
      break;
    case "stretched":
      m.scaleX = lerp(1.50, 1.24, subtlety);
      log = `${name} stretched wide`;
      break;
    case "narrowed":
      m.scaleX = lerp(0.52, 0.74, subtlety);
      log = `${name} squeezed narrow`;
      break;
    case "taller":
      m.scaleY = lerp(1.52, 1.26, subtlety);
      log = `${name} drawn taller`;
      break;
    case "ghosted":
      m.alpha = lerp(0.34, 0.55, subtlety);
      log = `${name} faded to a ghost`;
      break;
    case "ringed":
      m.halo = true;
      log = `${name} gained a brass ring`;
      break;
    case "secondcoat":
      m.c2 = (obj.c2 + 1) % 6;
      log = `${name}: its second colour was repainted`;
      break;
    case "unshadowed":
      m.shadow = 0;
      log = `${name}: its shadow is gone`;
      break;
    case "toppled":
      m.tilt = dir * lerp(0.62, 0.38, subtlety);
      log = `${name} toppled ${dir > 0 ? "right" : "left"}`;
      break;
    default:
      throw new Error(`unknown tamper kind ${kindId}`);
  }
  return { mutated: m, log };
}
