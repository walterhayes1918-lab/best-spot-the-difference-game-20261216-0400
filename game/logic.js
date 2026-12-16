// EYES OR LANTERN — pure round logic, shared by the browser game and the Node tools.
// A slot is a real painted object in a scene image (normalised x/y, r as a fraction of
// panel width). Each round seeds 7 of the ~18 slots and stamps one change type on each;
// the answer table is recorded as the changes are generated, never eyeballed afterwards.

export const TYPES = ['gone', 'color', 'move', 'size', 'variant', 'added'];

export const SCENES = [
  {
    id: 'greenhouse', name: 'The Greenhouse', img: 'assets/scene1-greenhouse.jpg',
    seconds: 150, radiusScale: 1,
    slots: [
      ['sunflower', .045, .22, .045], ['butterfly', .160, .19, .026],
      ['hanging fern', .360, .10, .042], ['centre basket', .500, .16, .050],
      ['teapot', .510, .52, .036], ['bench watering can', .260, .45, .042],
      ['blue pitcher', .370, .42, .032], ['left orchid', .130, .70, .046],
      ['floor vase', .200, .82, .042], ['book stack', .340, .80, .042],
      ['daisy vase', .420, .76, .032], ['chair cushion', .610, .42, .042],
      ['wooden crate', .710, .54, .046], ['floor watering can', .680, .62, .036],
      ['hose coil', .640, .68, .036], ['straw hat', .825, .27, .032],
      ['right basket', .725, .13, .042], ['right orchid', .870, .57, .042],
    ],
  },
  {
    id: 'train', name: 'The Night Train', img: 'assets/scene2-train.jpg',
    seconds: 135, radiusScale: .92,
    slots: [
      ['moon', .100, .16, .032], ['cake dome', .180, .68, .052],
      ['left teapot', .060, .76, .042], ['teacup', .230, .80, .032],
      ['plaid blanket', .290, .70, .046], ['seat cushion', .360, .76, .036],
      ['centre lamp', .365, .16, .036], ['suitcase', .635, .15, .046],
      ['bowler hat', .625, .095, .032], ['wall clock', .935, .20, .036],
      [' gilt frame', .940, .40, .046], ['bottles', .830, .60, .042],
      ['plant pot', .960, .62, .046], ['rose teapot', .615, .58, .036],
      ['candle', .695, .52, .022], ['plate stack', .755, .86, .042],
      ['trolley book', .925, .83, .036], ['silver tureen', .410, .55, .036],
    ],
  },
  {
    id: 'pottery', name: 'The Pottery', img: 'assets/scene3-pottery.jpg',
    seconds: 120, radiusScale: .85,
    slots: [
      ['red bottle', .055, .18, .032], ['shelf teapot', .095, .19, .032],
      ['wall clock', .455, .11, .036], ['green apron', .470, .42, .046],
      ['rust apron', .525, .42, .042], ['wheel pot', .400, .56, .046],
      ['table vase', .645, .45, .036], ['plate stack', .755, .33, .042],
      ['kiln window', .925, .48, .036], ['stacked bowls', .915, .24, .042],
      ['rolling pin', .410, .90, .042], ['green bowl', .270, .87, .036],
      ['red vase', .160, .80, .036], ['tool bucket', .045, .68, .042],
      ['window plant', .230, .42, .046], ['hanging lamp', .715, .05, .042],
      ['sponge bucket', .720, .85, .036], ['shelf mug', .150, .35, .026],
    ],
  },
];

// mulberry32: tiny deterministic stream so a seed always deals the same round.
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

// Deal one round: shuffle slots with the seed, take 7, rotate change types so every
// round shows a spread, and record the answer (where to click, on either picture).
export function makeRound(sceneIndex, seed) {
  const scene = SCENES[sceneIndex];
  const rand = rng(seed * 2654435761 + sceneIndex * 97 + 11);
  const order = scene.slots.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const typeStart = Math.floor(rand() * TYPES.length);
  const diffs = order.slice(0, 7).map((slotIndex, k) => {
    const [name, x, y, r] = scene.slots[slotIndex];
    const type = TYPES[(typeStart + k) % TYPES.length];
    const dir = DIRS[Math.floor(rand() * DIRS.length)];
    const shift = r * 2.6;
    // 'added' and 'move' land at a shifted spot; keep the landing inside the picture.
    let nx = Math.min(.96, Math.max(.04, x + dir[0] * shift));
    let ny = Math.min(.94, Math.max(.06, y + dir[1] * shift * 1.8));
    if (type !== 'move' && type !== 'added') { nx = x; ny = y; }
    return {
      slot: slotIndex, name: name.trim(), type, x, y, nx, ny,
      r: r * scene.radiusScale,
      hue: -(30 + Math.floor(rand() * 18)), // warm shift only, never fluorescent
      scale: rand() < .5 ? .68 : 1.38,
      dir,
    };
  });
  return { sceneIndex, seed, diffs };
}

// Click tolerance in panel pixels: generous floor, nearest centre wins overlaps,
// and a 'move'/'added' change can be clicked at either its old or new home.
export function tolerancePx(diff, panelW) {
  return Math.max(diff.r * panelW * 1.25, 30);
}

export function hitTest(round, px, py, panelW, panelH, found) {
  let best = null, bestDist = Infinity;
  for (let i = 0; i < round.diffs.length; i++) {
    if (found && found.has(i)) continue;
    const d = round.diffs[i];
    const spots = (d.type === 'move' || d.type === 'added')
      ? [[d.x, d.y], [d.nx, d.ny]] : [[d.x, d.y]];
    for (const [sx, sy] of spots) {
      const dist = Math.hypot(px - sx * panelW, py - sy * panelH);
      if (dist <= tolerancePx(d, panelW) && dist < bestDist) { best = i; bestDist = dist; }
    }
  }
  return best;
}

// Warm/cold ring for a miss: 0 = freezing, 1 = burning, by distance to the nearest
// still-hidden change. A miss must teach, not just punish.
export function warmth(round, px, py, panelW, panelH, found) {
  let nearest = Infinity;
  for (let i = 0; i < round.diffs.length; i++) {
    if (found && found.has(i)) continue;
    const d = round.diffs[i];
    nearest = Math.min(nearest, Math.hypot(px - d.nx * panelW, py - d.ny * panelH));
  }
  if (!isFinite(nearest)) return 0;
  return Math.max(0, Math.min(1, 1 - nearest / (panelW * .55)));
}

export function starsFor({ secondsLeft, mistakes, lanternsUsed, timed }) {
  if (lanternsUsed > 0) return mistakes <= 1 ? 2 : 1; // the lantern caps the night at 2
  if (!timed) return mistakes === 0 ? 3 : 2;
  if (mistakes === 0 && secondsLeft >= 35) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}
