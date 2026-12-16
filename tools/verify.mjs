// Dual-path check: the game's answer table vs an independent re-derivation from
// (scene, seed) written from the spec, plus click-tolerance boundary tests.
import { SCENES, TYPES, makeRound, hitTest, tolerancePx, warmth, rng } from '../game/logic.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
function reverse(sceneIndex, seed) {
  const scene = SCENES[sceneIndex];
  const rand = rng(seed * 2654435761 + sceneIndex * 97 + 11);
  const idx = [...scene.slots.keys()];
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const start = Math.floor(rand() * TYPES.length);
  return idx.slice(0, 7).map((slot, k) => {
    const [, x, y, r] = scene.slots[slot];
    const type = TYPES[(start + k) % TYPES.length];
    const dir = DIRS[Math.floor(rand() * DIRS.length)];
    let nx = x, ny = y;
    if (type === 'move' || type === 'added') {
      nx = Math.min(.96, Math.max(.04, x + dir[0] * r * 2.6));
      ny = Math.min(.94, Math.max(.06, y + dir[1] * r * 2.6 * 1.8));
    }
    const hue = -(30 + Math.floor(rand() * 18));
    const scale = rand() < .5 ? .68 : 1.38;
    return { slot, type, x, y, nx, ny, hue, scale };
  });
}

let rounds = 0, mismatch = 0;
const typeCount = {};
for (let scene = 0; scene < 3; scene++) {
  for (let seed = 1; seed <= 220; seed++) {
    const a = makeRound(scene, seed).diffs;
    const b = reverse(scene, seed);
    rounds++;
    for (let i = 0; i < 7; i++) {
      typeCount[a[i].type] = (typeCount[a[i].type] || 0) + 1;
      const same = a[i].slot === b[i].slot && a[i].type === b[i].type &&
        Math.abs(a[i].nx - b[i].nx) < 1e-9 && Math.abs(a[i].ny - b[i].ny) < 1e-9 &&
        a[i].hue === b[i].hue && a[i].scale === b[i].scale;
      if (!same) mismatch++;
      if (a[i].type === 'color' && (a[i].hue > -30 || a[i].hue < -47)) mismatch++;
    }
  }
}

// tolerance boundaries: just inside must hit, just outside must miss (isolated diff)
let tolChecks = 0, tolFail = 0;
for (let scene = 0; scene < 3; scene++) {
  for (let seed = 1; seed <= 30; seed++) {
    const round = makeRound(scene, seed);
    round.diffs.forEach((d, i) => {
      const others = new Set(round.diffs.map((_, j) => j).filter(j => j !== i));
      const tol = tolerancePx(d, 616);
      const cx = d.nx * 616, cy = d.ny * 312;
      tolChecks += 2;
      if (hitTest(round, cx + tol - 1, cy, 616, 312, others) !== i) tolFail++;
      // step away from the old home too, so move/added dual spots cannot rescue it
      const away = cx >= d.x * 616 ? 1 : -1;
      if (hitTest(round, cx + away * (tol + 6), cy, 616, 312, others) === i) tolFail++;
    });
  }
}

// warmth must rise as a miss lands closer to a hidden change
const round = makeRound(0, 7);
const d0 = round.diffs[0];
const near = warmth(round, d0.nx * 616 + 20, d0.ny * 312, 616, 312, new Set());
const far = warmth(round, (1 - d0.nx) * 616, (1 - d0.ny) * 312, 616, 312, new Set());
const warmOk = near > far;

// determinism
const det = JSON.stringify(makeRound(1, 42)) === JSON.stringify(makeRound(1, 42));

console.log(`rounds=${rounds} mismatch=${mismatch} types=${JSON.stringify(typeCount)}`);
console.log(`tolerance checks=${tolChecks} fail=${tolFail} warmth near=${near.toFixed(2)} far=${far.toFixed(2)} monotonic=${warmOk} deterministic=${det}`);
const pass = mismatch === 0 && tolFail === 0 && warmOk && det && rounds >= 500;
console.log(pass ? 'VERIFY PASS' : 'VERIFY FAIL');
process.exit(pass ? 0 : 1);
