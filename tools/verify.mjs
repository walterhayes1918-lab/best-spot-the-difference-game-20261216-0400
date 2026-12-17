// Dual-path verification for EYES OR LANTERN (6 rooms x 7 = 42).
// Path A: dealRound's answer table. Path B: rederive() scanning the
// per-slot state map against the published slot table. They must agree
// on every seeded room, or a click could be judged against a lie.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../game/logic.js');

let mismatches = 0, rooms = 0;
const typeCount = {};
const SEEDS = 220;
for (let scene = 0; scene < L.SCENES.length; scene++) {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const deal = L.dealRound(scene, seed);
    rooms++;
    if (deal.answers.length !== L.PER_ROOM) mismatches++;
    const again = L.rederive(scene, deal.state);
    const key = (a) => `${a.slot}:${a.type}:${a.x}:${a.y}:${a.r.toFixed(5)}`;
    const setA = deal.answers.map(key).sort().join('|');
    const setB = again.map(key).sort().join('|');
    if (setA !== setB) mismatches++;
    // every dealt slot must be in the audited pool, with an allowed type
    const poolIdx = new Set(L.poolOf(L.SCENES[scene]).map((p) => p.index));
    for (const a of deal.answers) {
      typeCount[a.type] = (typeCount[a.type] || 0) + 1;
      if (!poolIdx.has(a.slot)) mismatches++;
      if (!L.allowedTypes(L.SCENES[scene].slots[a.slot]).includes(a.type)) mismatches++;
    }
    // no two answers share a slot
    if (new Set(deal.answers.map((a) => a.slot)).size !== L.PER_ROOM) mismatches++;
  }
}
console.log(`dual-path: ${rooms} seeded rooms (${L.SCENES.length} scenes x ${SEEDS}), mismatches=${mismatches}`);
console.log('types:', Object.entries(typeCount).map(([t, n]) => `${t} ${n}`).join(', '));

// Determinism: same seed, same deal, byte for byte.
const d1 = JSON.stringify(L.dealRound(3, 42).answers);
const d2 = JSON.stringify(L.dealRound(3, 42).answers);
console.log('deterministic:', d1 === d2);

// Tolerance boundary: just inside must hit, just outside must miss,
// for every answer in a sweep of deals. Panel width 621 css px.
let tolChecked = 0, tolFail = 0;
for (let scene = 0; scene < L.SCENES.length; scene++) {
  const sc = L.SCENES[scene];
  const aspect = 318 / (621 * L.windowH(sc));
  for (let seed = 1; seed <= 30; seed++) {
    const { answers } = L.dealRound(scene, seed);
    answers.forEach((a, i) => {
      const tol = L.tolerancePx(a, 621);
      const inside = (tol - 1) / 621;
      const outside = (tol + 6) / 621;
      // probe away from a moved object's second home; a neighbour's disc
      // legitimately winning the inside probe is acceptable
      const dir = a.type === 'moved' && a.altX > a.x ? -1 : 1;
      const hitIn = L.hitTest(answers, a.x + dir * inside, a.y, 621, aspect);
      const hitOut = L.hitTest(answers, a.x + dir * outside, a.y, 621, aspect);
      tolChecked++;
      if (hitIn !== i && hitIn !== -1) { /* nearer neighbour: acceptable */ }
      else if (hitIn === -1) tolFail++;
      if (hitOut === i) tolFail++;
    });
  }
}
console.log(`tolerance boundary: ${tolChecked} answers, failures=${tolFail}`);

// Warmth monotonicity: nearer misses must never read colder.
const bandRank = { BURNING: 3, WARM: 2, COOL: 1, COLD: 0 };
let monoFail = 0;
for (let scene = 0; scene < L.SCENES.length; scene++) {
  const { answers } = L.dealRound(scene, 9);
  // isolate one unfound answer so the approach path is well-defined
  const found = answers.map((_, i) => i !== 0);
  let prev = -1;
  for (let d = 0.4; d >= 0.01; d -= 0.02) {
    const a = answers[0];
    const w = L.warmth(answers, found, a.x + d, a.y);
    if (bandRank[w.band] < prev) monoFail++;
    prev = bandRank[w.band];
  }
}
console.log(`warmth monotonicity failures=${monoFail}`);

// Star cap: a lantern can never leave three stars standing.
let capFail = 0;
for (const timeLeft of [10, 60, 120]) {
  for (const mistakes of [0, 2, 5]) {
    const s = L.starsFor({ timeLeft, timeTotal: 150, mistakes, lanternsUsed: 1, relaxed: false });
    if (s > 2) capFail++;
  }
}
console.log(`lantern star-cap failures=${capFail}`);

const pass = mismatches === 0 && d1 === d2 && tolFail === 0 && monoFail === 0 && capFail === 0;
console.log(pass ? 'VERIFY PASS' : 'VERIFY FAIL');
process.exit(pass ? 0 : 1);
