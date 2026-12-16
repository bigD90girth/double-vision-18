// The twelve wings of the Folded Atlas. A wing is one stretch of the
// survey: its own palette, its own weather, its own building stock, and
// a rung on the difficulty ladder. Wing I is drawn in big, obvious
// strokes; by Wing XII the rival's hand is quieter, the plates are
// denser, and the same nine changes hide in a crowd.

export const PLATES_PER_WING = 15;
export const DIFFS_PER_PLATE = 9;

// subtlety 0..1 drives every tamper magnitude (see tamper.js): how far
// a colour moves, how much a roof shrinks, how far a boat drifts.
// density is the object count a plate aims for; radius is the tap
// hotspot in plate pixels. All three move monotonically wing to wing,
// and the logic test asserts that they do.
export const WINGS = [
  {
    numeral: "I", name: "First Light Meadows", mood: "Gentle",
    sky: ["#f7d9a0", "#f2a65a"], ridge: ["#c97b4a", "#8a9a5b"],
    ground: "#6f8f4e", water: "#7fb5a8", ink: "#2e2418",
    walls: ["#f6ead2", "#f2d5a0", "#e8b4a0", "#dfe8c8"],
    roofs: ["#c1443c", "#a85b2a", "#7a4a21", "#4e7a51"],
    accents: ["#c1443c", "#e9a13b", "#4e7a51", "#3d7ea6", "#8a4a7a", "#f2e3c6"],
    foliage: ["#4e7a51", "#6f9a4e", "#3d6b4f"],
    celestial: "sun", waterline: false, stars: 0,
    stock: ["house", "house", "pine", "roundTree", "windmill", "well", "cart", "signpost", "lamp", "mushroom"],
    titles: ["Meadow", "Orchard", "Millpond", "Hedgerow", "Barley"],
  },
  {
    numeral: "II", name: "Harbour of Bells", mood: "Easy",
    sky: ["#bfe3dd", "#7fb5c9"], ridge: ["#5b8a99", "#3d6b7a"],
    ground: "#8a7a5b", water: "#2e7a8a", ink: "#16262e",
    walls: ["#f6ead2", "#e8d8b8", "#cfe0e8", "#f2c9a0"],
    roofs: ["#b84a39", "#31556b", "#7a4a21", "#2e7a6b"],
    accents: ["#c1443c", "#e9a13b", "#2e7a8a", "#f2e3c6", "#31556b", "#d97b4f"],
    foliage: ["#3d6b4f", "#4e7a51", "#2e5b4f"],
    celestial: "sun", waterline: true, stars: 0,
    stock: ["house", "lighthouse", "tower", "boat", "boat", "lamp", "stall", "signpost", "pine", "cart"],
    titles: ["Bell", "Tide", "Gull", "Anchor", "Salt"],
  },
  {
    numeral: "III", name: "Pinewood Villages", mood: "Easy",
    sky: ["#cfe8d8", "#8ab5a0"], ridge: ["#4e7a5f", "#2e5b45"],
    ground: "#3d6b45", water: "#5b9a8a", ink: "#14241a",
    walls: ["#e8d8b8", "#d8c9a8", "#f2e3c6", "#c9b48a"],
    roofs: ["#6b3a2a", "#4a3226", "#7a4a21", "#31556b"],
    accents: ["#c1443c", "#e9a13b", "#f2e3c6", "#7a4a7a", "#3d7ea6", "#d97b4f"],
    foliage: ["#2e5b3a", "#3d6b45", "#1f4a2e"],
    celestial: "sun", waterline: false, stars: 0,
    stock: ["house", "pine", "pine", "roundTree", "tower", "well", "lamp", "cart", "mushroom", "signpost"],
    titles: ["Pine", "Fern", "Moss", "Timber", "Hollow"],
  },
  {
    numeral: "IV", name: "Desert Caravanserai", mood: "Steady",
    sky: ["#f7e3b0", "#e8a86b"], ridge: ["#d98a4f", "#b86b3a"],
    ground: "#d9a05b", water: "#7fb5a8", ink: "#33200f",
    walls: ["#f2e0c0", "#e8cfa0", "#f6ead2", "#d9b48a"],
    roofs: ["#b84a39", "#8a4a2a", "#c97b4a", "#6b7a8a"],
    accents: ["#b84a39", "#2e7a8a", "#e9a13b", "#7a2e4a", "#f2e3c6", "#4e7a51"],
    foliage: ["#5b8a4e", "#4e7a51", "#6f9a4e"],
    celestial: "sun", waterline: false, stars: 0,
    stock: ["dome", "tent", "tent", "cactus", "house", "tower", "cart", "lamp", "signpost", "well"],
    titles: ["Dune", "Oasis", "Caravan", "Amber", "Mirage"],
  },
  {
    numeral: "V", name: "Alpine Rail", mood: "Steady",
    sky: ["#d8e8f2", "#9ab8d9"], ridge: ["#7a93ad", "#4a637f"],
    ground: "#5b7a6b", water: "#6ba3b8", ink: "#1a2633",
    walls: ["#f2ead8", "#e0d5c0", "#d8e2ea", "#f2d5b8"],
    roofs: ["#8a3a34", "#4a3a34", "#31556b", "#6b4a2a"],
    accents: ["#c1443c", "#e9a13b", "#31556b", "#f2e3c6", "#2e7a6b", "#8a4a7a"],
    foliage: ["#2e5b45", "#3d6b4f", "#4e7a51"],
    celestial: "sun", waterline: false, stars: 0,
    stock: ["house", "tower", "pine", "pine", "arch", "lamp", "signpost", "cart", "roundTree", "stall"],
    titles: ["Summit", "Switchback", "Glacier", "Signal", "Pass"],
  },
  {
    numeral: "VI", name: "Island Lighthouses", mood: "Tricky",
    sky: ["#f2c9a0", "#d97b6b"], ridge: ["#6b5b7a", "#453a5b"],
    ground: "#4a4a5f", water: "#2e4a6b", ink: "#141a2e",
    walls: ["#f6ead2", "#e8d8c0", "#d8dfe8", "#f2c9b8"],
    roofs: ["#b84a39", "#2e3a5b", "#7a2e3a", "#31556b"],
    accents: ["#e4572e", "#f2b705", "#f2e3c6", "#2e7a8a", "#c1443c", "#8ab5c9"],
    foliage: ["#2e5b45", "#3d6b4f", "#1f4a3a"],
    celestial: "sun", waterline: true, stars: 14,
    stock: ["lighthouse", "house", "boat", "boat", "tower", "lamp", "pine", "stall", "signpost", "roundTree"],
    titles: ["Beacon", "Reef", "Lantern", "Breakwater", "Fog"],
  },
  {
    numeral: "VII", name: "Market Towns", mood: "Tricky",
    sky: ["#e8d5f2", "#b88ac9"], ridge: ["#7a5b8a", "#543f66"],
    ground: "#6b5468", water: "#5b7a99", ink: "#241430",
    walls: ["#f6e3d2", "#efd8e8", "#e8d0b8", "#dfe3f2"],
    roofs: ["#8a2e5b", "#543f66", "#b84a39", "#2e5b6b"],
    accents: ["#e9a13b", "#c1446b", "#2e7a8a", "#f2e3c6", "#7a2e8a", "#d97b4f"],
    foliage: ["#3d6b4f", "#4e7a51", "#2e5b45"],
    celestial: "moon", waterline: false, stars: 22,
    stock: ["stall", "stall", "house", "tower", "lamp", "cart", "dome", "signpost", "roundTree", "well"],
    titles: ["Plum", "Saffron", "Copper", "Velvet", "Spice"],
  },
  {
    numeral: "VIII", name: "River Delta", mood: "Sharp",
    sky: ["#c9ecd9", "#7ac9a8"], ridge: ["#4e8a6b", "#2e6350"],
    ground: "#2e6350", water: "#2e8a7a", ink: "#10241c",
    walls: ["#f2ead2", "#e3ecc9", "#d8ecd9", "#f2dcc0"],
    roofs: ["#2e6350", "#8a4a2a", "#31556b", "#b84a39"],
    accents: ["#e9a13b", "#c1443c", "#f2e3c6", "#2e7a8a", "#8a4a7a", "#d97b4f"],
    foliage: ["#1f5b3a", "#2e7a4e", "#3d8a5b"],
    celestial: "sun", waterline: true, stars: 0,
    stock: ["house", "boat", "boat", "arch", "roundTree", "lamp", "stall", "pine", "signpost", "cart"],
    titles: ["Delta", "Reed", "Current", "Heron", "Flood"],
  },
  {
    numeral: "IX", name: "Clocktower Boroughs", mood: "Sharp",
    sky: ["#c9d5f2", "#7a8ac9"], ridge: ["#4a548a", "#2e3866"],
    ground: "#3a4066", water: "#3a5b8a", ink: "#141a33",
    walls: ["#e8e2d2", "#d5dbe8", "#e8d8c0", "#cfd8ea"],
    roofs: ["#2e3866", "#6b2e3a", "#31556b", "#4a3a5b"],
    accents: ["#f2b705", "#c1443c", "#f2e3c6", "#2e7a8a", "#e9a13b", "#8ab5c9"],
    foliage: ["#2e5b45", "#3d6b4f", "#243f33"],
    celestial: "moon", waterline: false, stars: 30,
    stock: ["tower", "tower", "house", "dome", "lamp", "stall", "arch", "signpost", "roundTree", "cart"],
    titles: ["Chime", "Borough", "Vesper", "Quarter", "Bell"],
  },
  {
    numeral: "X", name: "Winter Fairs", mood: "Hard",
    sky: ["#e3ecf7", "#a8c4e0"], ridge: ["#8aa8c4", "#5b7a99"],
    ground: "#dfe9f2", water: "#8ab5c9", ink: "#1c2a3a",
    walls: ["#f7f2e8", "#e8eef7", "#f2e3d5", "#dfe9f2"],
    roofs: ["#b84a39", "#31556b", "#2e6350", "#7a2e4a"],
    accents: ["#c1443c", "#f2b705", "#2e7a6b", "#f2e3c6", "#31556b", "#d97b4f"],
    foliage: ["#2e5b45", "#1f4a3a", "#3d6b4f"],
    celestial: "moon", waterline: false, stars: 26,
    stock: ["stall", "house", "pine", "pine", "lamp", "tower", "cart", "roundTree", "signpost", "well"],
    titles: ["Frost", "Candle", "Sleigh", "Ember", "Snow"],
  },
  {
    numeral: "XI", name: "Volcano Coast", mood: "Hard",
    sky: ["#f2b88a", "#c95b4a"], ridge: ["#5b3a3a", "#33262a"],
    ground: "#3a2e30", water: "#2e4a5b", ink: "#1a1214",
    walls: ["#e8d8c8", "#d8c4b0", "#f2e3d2", "#c9b8a8"],
    roofs: ["#33262a", "#8a2e2a", "#54302a", "#2e3a4a"],
    accents: ["#e4572e", "#f2b705", "#f2e3c6", "#c1443c", "#2e7a8a", "#d97b4f"],
    foliage: ["#2e4a33", "#3d5b3a", "#243f2a"],
    celestial: "sun", waterline: true, stars: 10,
    stock: ["house", "lighthouse", "boat", "tower", "cactus", "lamp", "arch", "stall", "pine", "signpost"],
    titles: ["Ember", "Ash", "Basalt", "Cinder", "Caldera"],
  },
  {
    numeral: "XII", name: "The Night Survey", mood: "Brutal",
    sky: ["#2e2a5b", "#141233"], ridge: ["#241f4a", "#171438"],
    ground: "#1c1a3d", water: "#1a2e4a", ink: "#0d0b24",
    walls: ["#d8d2ea", "#c9c2e0", "#e8e2d2", "#b8b2d9"],
    roofs: ["#171438", "#3a2e66", "#5b2e4a", "#1f3a5b"],
    accents: ["#f2b705", "#e4572e", "#f2e3c6", "#7ac9d9", "#c1446b", "#8ab5c9"],
    foliage: ["#1f3a33", "#243f33", "#16281f"],
    celestial: "moon", waterline: true, stars: 70,
    stock: ["tower", "house", "dome", "lighthouse", "boat", "lamp", "stall", "arch", "pine", "signpost"],
    titles: ["Midnight", "Star", "Comet", "Eclipse", "Vigil"],
  },
];

// The ramp, in numbers. Wing index 0..11 maps to a subtlety that only
// ever rises, a hotspot that only ever shrinks, and a plate that only
// ever gets busier.
export function wingRamp(wingIndex) {
  const t = wingIndex / (WINGS.length - 1);
  return {
    t,
    subtlety: 0.08 + 0.87 * t,
    radius: Math.round(66 - 26 * t),
    density: Math.round(30 + 24 * t),
  };
}
