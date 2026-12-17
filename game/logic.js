// EYES OR LANTERN — six rooms, forty-two differences.
// Pure rules shared by the browser game and the Node verification tools.
// A round is dealt from real painted objects ("slots") in each scene.
// The cat moved seven of them; the player must say which, and how.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpotLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Slot coordinates are fractions of the scene painting (x, y, radius).
  // They name complete painted objects, audited at playing size: fragments,
  // tiny colour-leaks and the cat herself never enter the deal pool
  // (see EXCLUDED below and the fairness audit in NOTES.md).
  // Panels render at a fixed aspect; wider paintings crop top/bottom.
  // cropTop is chosen per scene so the deal pool stays in frame, and any
  // slot the crop would clip is excluded from the pool (audit: 'crop').
  const PANEL_AR = 621 / 318;
  const SCENES = [
    {
      id: 'greenhouse', name: 'Greenhouse', img: 'assets/scene1-greenhouse.jpg',
      time: 150, shrink: 1.0, ar: 1536 / 832, cropTop: 0.02,
      slots: [
        ['sunflower', 0.045, 0.22, 0.045], ['butterfly', 0.16, 0.19, 0.026],
        ['hanging fern', 0.36, 0.1, 0.042], ['centre basket', 0.5, 0.16, 0.05],
        ['teapot', 0.51, 0.52, 0.036], ['bench watering can', 0.26, 0.45, 0.042],
        ['blue pitcher', 0.37, 0.42, 0.032], ['left orchid', 0.13, 0.7, 0.046],
        ['floor vase', 0.2, 0.82, 0.042], ['book stack', 0.34, 0.8, 0.042],
        ['daisy vase', 0.42, 0.76, 0.032], ['chair cushion', 0.61, 0.42, 0.042],
        ['wooden crate', 0.71, 0.54, 0.046], ['floor watering can', 0.68, 0.62, 0.036],
        ['hose coil', 0.64, 0.68, 0.036], ['straw hat', 0.825, 0.27, 0.032],
        ['right basket', 0.725, 0.13, 0.042], ['right orchid', 0.87, 0.57, 0.042],
      ],
    },
    {
      id: 'bookshop', name: 'Bookshop', img: 'assets/bookshop.jpg',
      time: 145, shrink: 0.97, ar: 1280 / 853, cropTop: 0.06,
      slots: [
        ['wall clock', 0.425, 0.185, 0.04], ['green teapot', 0.258, 0.733, 0.04],
        ['terracotta teapot', 0.362, 0.735, 0.04], ['honey cake', 0.45, 0.633, 0.036],
        ['sleeping cat', 0.862, 0.832, 0.062], ['brass lamp', 0.265, 0.158, 0.034],
        ['bunting flag', 0.368, 0.07, 0.032], ['olive plant', 0.645, 0.638, 0.042],
        ['white teapot', 0.735, 0.643, 0.038], ['leaf picture', 0.44, 0.315, 0.036],
        ['shelf candle', 0.939, 0.502, 0.03], ['croissant plate', 0.27, 0.802, 0.04],
        ['lavender jar', 0.668, 0.875, 0.034], ['cactus pot', 0.963, 0.912, 0.034],
        ['green jars', 0.105, 0.455, 0.034], ['book stack', 0.762, 0.938, 0.04],
      ],
    },
    {
      id: 'train', name: 'Night Train', img: 'assets/scene2-train.jpg',
      time: 140, shrink: 0.94, ar: 1536 / 832, cropTop: 0.02,
      slots: [
        ['moon', 0.1, 0.16, 0.032], ['cake dome', 0.18, 0.68, 0.052],
        ['left teapot', 0.06, 0.76, 0.042], ['teacup', 0.23, 0.8, 0.032],
        ['plaid blanket', 0.29, 0.7, 0.046], ['seat cushion', 0.36, 0.76, 0.036],
        ['centre lamp', 0.365, 0.16, 0.036], ['suitcase', 0.635, 0.15, 0.046],
        ['bowler hat', 0.625, 0.095, 0.032], ['wall clock', 0.935, 0.2, 0.036],
        ['gilt frame', 0.94, 0.4, 0.046], ['bottles', 0.83, 0.6, 0.042],
        ['plant pot', 0.96, 0.62, 0.046], ['rose teapot', 0.615, 0.58, 0.036],
        ['candle', 0.695, 0.52, 0.022], ['plate stack', 0.755, 0.86, 0.042],
        ['trolley book', 0.925, 0.83, 0.036], ['silver tureen', 0.41, 0.55, 0.036],
      ],
    },
    {
      id: 'market', name: 'Market', img: 'assets/market.jpg',
      time: 135, shrink: 0.91, ar: 1280 / 853, cropTop: 0.15,
      slots: [
        ['hanging lantern', 0.15, 0.35, 0.036], ['orange crate', 0.138, 0.508, 0.052],
        ['sunflower head', 0.652, 0.428, 0.042], ['pink tulips', 0.855, 0.598, 0.05],
        ['honey jars', 0.465, 0.628, 0.044], ['watering can', 0.748, 0.798, 0.05],
        ['market cat', 0.855, 0.812, 0.05], ['lemon crate', 0.375, 0.498, 0.048],
        ['bread basket', 0.135, 0.812, 0.058], ['bunting flag', 0.293, 0.222, 0.032],
        ['butterfly', 0.828, 0.185, 0.028], ['herb pot', 0.455, 0.812, 0.04],
        ['ground lemons', 0.345, 0.912, 0.04], ['apple crate', 0.26, 0.498, 0.048],
        ['orange tulips', 0.755, 0.525, 0.046], ['stone wall flowers', 0.925, 0.655, 0.036],
      ],
    },
    {
      id: 'pottery', name: 'Pottery', img: 'assets/scene3-pottery.jpg',
      time: 130, shrink: 0.88, ar: 1536 / 832, cropTop: 0.02,
      slots: [
        ['red bottle', 0.055, 0.18, 0.032], ['shelf teapot', 0.095, 0.19, 0.032],
        ['wall clock', 0.455, 0.11, 0.036], ['green apron', 0.47, 0.42, 0.046],
        ['rust apron', 0.525, 0.42, 0.042], ['wheel pot', 0.4, 0.56, 0.046],
        ['table vase', 0.645, 0.45, 0.036], ['plate stack', 0.755, 0.33, 0.042],
        ['kiln window', 0.925, 0.48, 0.036], ['stacked bowls', 0.915, 0.24, 0.042],
        ['rolling pin', 0.41, 0.9, 0.042], ['green bowl', 0.27, 0.87, 0.036],
        ['red vase', 0.16, 0.8, 0.036], ['tool bucket', 0.045, 0.68, 0.042],
        ['window plant', 0.23, 0.42, 0.046], ['hanging lamp', 0.715, 0.05, 0.042],
        ['sponge bucket', 0.72, 0.85, 0.036], ['shelf mug', 0.15, 0.35, 0.026],
      ],
    },
    {
      id: 'bakery', name: 'Bakery', img: 'assets/bakery.jpg',
      time: 125, shrink: 0.85, ar: 1280 / 853, cropTop: 0.10,
      slots: [
        ['sailboat', 0.745, 0.412, 0.04], ['seagull', 0.83, 0.558, 0.042],
        ['flour-sack cat', 0.79, 0.843, 0.056], ['cake dome', 0.175, 0.583, 0.044],
        ['copper lamp', 0.305, 0.103, 0.036], ['harbour painting', 0.46, 0.283, 0.046],
        ['counter candle', 0.28, 0.742, 0.034], ['croissant plate', 0.28, 0.848, 0.044],
        ['lavender vase', 0.59, 0.598, 0.04], ['bunting flag', 0.615, 0.112, 0.032],
        ['bread shelf', 0.065, 0.263, 0.044], ['spice jars', 0.375, 0.463, 0.042],
        ['window plant', 0.953, 0.543, 0.046], ['bread crate', 0.94, 0.798, 0.05],
        ['glass dome cake', 0.36, 0.618, 0.04], ['herb bundle', 0.545, 0.392, 0.036],
      ],
    },
  ];

  // Fairness audit, applied before any deal: a slot is out of the pool when
  // the patch would read as a fragment or a sticker at playing size.
  //   tiny    radius < 0.030 of painting width (butterfly, candle, mug):
  //           the feathered patch edge is wider than the object.
  //   cat     the focal animal (radius >= 0.050 and named cat): covering or
  //           pasting her leaves an obvious clone smear, and she is the
  //           story, not a puzzle piece.
  //   edge    centre within one radius of a corner zone where the cover
  //           crop could clip the object (cactus pot, book stack bottom).
  const EDGE_CLIP = { 'bookshop:cactus pot': 1, 'bookshop:book stack': 1 };
  function windowH(scene) { return Math.min(1, scene.ar / PANEL_AR); }
  function exclusionReason(scene, slot) {
    const [name, , y, r] = slot;
    if (r < 0.03) return 'tiny';
    if (/cat$/.test(name)) return 'cat';
    if (EDGE_CLIP[scene.id + ':' + name]) return 'edge';
    const top = scene.cropTop;
    const bottom = top + windowH(scene);
    if (y - r * 0.5 < top || y + r * 0.5 > bottom) return 'crop';
    return null;
  }
  function poolOf(scene) {
    return scene.slots
      .map((slot, index) => ({ slot, index }))
      .filter(({ slot }) => !exclusionReason(scene, slot));
  }

  // Which transformations a slot may take, by painted size. Colour shifts
  // need enough painted area to stay inside the palette (no saturation
  // leak); vanishing needs a small enough hole for the clone cover to
  // disappear into neighbouring texture; moving needs room to land.
  const TYPES = ['gone', 'colour', 'moved', 'resized', 'flipped'];
  function allowedTypes(slot) {
    const [name, x, y, r] = slot;
    const out = [];
    // the sailboat's mast outlives its hull patch: a fragment, so no 'gone'
    if (r <= 0.048 && name !== 'sailboat') out.push('gone');
    // colour needs area, but a huge basket repainted reads as a leak
    if (r >= 0.034 && r <= 0.052) out.push('colour');
    if (r <= 0.046 && x > 0.09 && x < 0.91 && y > 0.08 && y < 0.92) out.push('moved');
    out.push('resized');
    // flipping a near-symmetric lamp, candle or lavender sprig is a
    // difference nobody can honestly see; asymmetric objects only
    if (r >= 0.032 && !/(lamp|lavender|candle|clock|bunting)/.test(name)) out.push('flipped');
    return out;
  }

  // Deterministic RNG (mulberry32): same seed, same deal, everywhere.
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const PER_ROOM = 7;

  // Deal one room: seven slots, spread across the painting (greedy minimum
  // separation, relaxed only if the pool runs dry), each with a type the
  // slot is allowed to take. Returns the answer table plus a per-slot
  // state map — the second, independent representation verify.mjs uses to
  // re-derive the answers without trusting this function.
  function dealRound(sceneIndex, seed) {
    const scene = SCENES[sceneIndex];
    const rand = rng(seed * 2654435761 + sceneIndex * 40503 + 7);
    const pool = poolOf(scene).slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = [];
    for (const minSep of [0.17, 0.13, 0.09, 0]) {
      for (const cand of pool) {
        if (picked.length >= PER_ROOM) break;
        if (picked.includes(cand)) continue;
        const [, cx, cy] = cand.slot;
        const clear = picked.every(({ slot }) =>
          Math.hypot(slot[1] - cx, (slot[2] - cy) * 1.4) >= minSep);
        if (clear) picked.push(cand);
      }
      if (picked.length >= PER_ROOM) break;
    }
    // Rotate the type order by seed so no room is all one trick, then give
    // each slot the first allowed type in that rotation not already used
    // twice — variety without forcing an unfair transformation.
    const start = Math.floor(rand() * TYPES.length);
    const rotation = TYPES.map((_, i) => TYPES[(start + i) % TYPES.length]);
    const used = {};
    const answers = picked.map(({ slot, index }, k) => {
      const allowed = allowedTypes(slot);
      let type = rotation.find((t) => allowed.includes(t) && (used[t] || 0) < 2);
      if (!type) type = allowed[Math.floor(rand() * allowed.length)];
      used[type] = (used[type] || 0) + 1;
      const [name, x, y, r] = slot;
      const dir = rand() < 0.5 ? -1 : 1;
      const ans = {
        slot: index, name, type, x, y, r: r * scene.shrink,
        hue: -(24 + Math.floor(rand() * 14)),       // warm shift only, stays painted
        scale: rand() < 0.5 ? 0.7 : 1.3,
        dx: dir * (0.055 + rand() * 0.03),
        dy: (rand() - 0.5) * 0.05,
        order: k,
      };
      ans.altX = Math.min(0.96, Math.max(0.04, x + ans.dx));
      ans.altY = Math.min(0.94, Math.max(0.06, y + ans.dy));
      return ans;
    });
    const state = {};
    for (const a of answers) state[a.slot] = a.type;
    return { scene: sceneIndex, seed, answers, state };
  }

  // Independent re-derivation: scan every slot of the scene, read only the
  // state map, and rebuild the answer list from the slot table. Used by
  // tools/verify.mjs as the second path; it shares no code with dealRound
  // beyond the published slot coordinates.
  function rederive(sceneIndex, state) {
    const scene = SCENES[sceneIndex];
    const out = [];
    scene.slots.forEach((slot, index) => {
      const type = state[index];
      if (!type) return;
      out.push({
        slot: index, name: slot[0], type,
        x: slot[1], y: slot[2], r: slot[3] * scene.shrink,
      });
    });
    return out;
  }

  // Click tolerance in panel pixels: generous, floored, never tiny.
  function tolerancePx(answer, panelWidth) {
    return Math.max(answer.r * panelWidth * 1.3, 30);
  }

  // Hit test in painting fractions. px/py are the click, panelWidth the
  // rendered panel width in px (for the tolerance floor). Overlapping
  // discs resolve to the nearest centre; a moved object answers at both
  // its old and new home. Returns the answer index or -1.
  function hitTest(answers, px, py, panelWidth, aspect) {
    let best = -1;
    let bestDist = Infinity;
    answers.forEach((a, i) => {
      const spots = a.type === 'moved' ? [[a.x, a.y], [a.altX, a.altY]] : [[a.x, a.y]];
      for (const [sx, sy] of spots) {
        const d = Math.hypot((px - sx) * panelWidth, (py - sy) * panelWidth * aspect);
        if (d <= tolerancePx(a, panelWidth) && d < bestDist) {
          best = i; bestDist = d;
        }
      }
    });
    return best;
  }

  // Warm/cold feedback for a miss: distance to the nearest unfound change,
  // in painting widths. The ring teaches; it never points exactly.
  function warmth(answers, found, px, py) {
    let d = Infinity;
    answers.forEach((a, i) => {
      if (found[i]) return;
      d = Math.min(d, Math.hypot(px - a.x, (py - a.y) * 1.4));
    });
    if (d < 0.09) return { band: 'BURNING', d };
    if (d < 0.18) return { band: 'WARM', d };
    if (d < 0.3) return { band: 'COOL', d };
    return { band: 'COLD', d };
  }

  // Stars: speed and clean eyes earn three; the lantern caps at two —
  // that cap is the price of the choice, stated before you pay it.
  function starsFor({ timeLeft, timeTotal, mistakes, lanternsUsed, relaxed }) {
    if (relaxed) return lanternsUsed > 0 ? 2 : (mistakes <= 2 ? 3 : 2);
    let stars = 1;
    if (timeLeft > timeTotal * 0.18 && mistakes <= 4) stars = 2;
    if (timeLeft > timeTotal * 0.38 && mistakes <= 2) stars = 3;
    if (lanternsUsed > 0) stars = Math.min(stars, 2);
    return stars;
  }

  const TOTAL = SCENES.length * PER_ROOM; // 42, and the title says so

  return {
    SCENES, TYPES, PER_ROOM, TOTAL, PANEL_AR, windowH,
    exclusionReason, poolOf, allowedTypes,
    rng, dealRound, rederive, tolerancePx, hitTest, warmth, starsFor,
  };
});
