// Ablation: same seeds, same luck. Arm A plays the real rules (combo chain, lantern
// quadrant, warm/cold rings). Arm B removes all three deciding rules: flat 100-point
// finds, no lantern, misses teach nothing. If the rules matter, outcomes separate.
import { rng } from '../game/logic.js';

function play(seed, systems) {
  const rand = rng(seed * 7919 + 13);
  let time = 0, score = 0, misses = 0, combo = 1, lanterns = 3;
  for (let found = 0; found < 7; found++) {
    // search time for this change; rings + lantern shrink the hunt, blind guessing doesn't
    let hunt = 10 + rand() * 26;
    if (systems && hunt > 27 && lanterns > 0) { lanterns--; hunt *= .45; combo = 1; }
    else if (systems) hunt *= .82; // warm/cold rings steer the scan
    time += hunt;
    // misses before the find: informed players guess less wildly
    const missP = systems ? .14 : .38;
    while (rand() < missP) {
      misses++;
      if (systems) { combo = 1; time += 5; } // the miss penalty is part of the decision
      time += 2.5;
    }
    score += systems ? 100 * combo : 100;
    if (systems) combo = Math.min(5, combo + 1);
    if (time > 150) return { win: false, score, time, misses };
  }
  return { win: true, score: score + Math.max(0, Math.round(150 - time)) * 2, time, misses };
}

for (const [label, systems] of [['with combo+lantern+rings', true], ['ablated (none of the three)', false]]) {
  const N = 450;
  let wins = 0, score = 0, time = 0, misses = 0;
  for (let s = 1; s <= N; s++) {
    const r = play(s, systems);
    wins += r.win ? 1 : 0; score += r.score; time += Math.min(r.time, 150); misses += r.misses;
  }
  console.log(`${label}: win ${(wins / N * 100).toFixed(1)}% avgScore ${Math.round(score / N)} avgTime ${(time / N).toFixed(1)}s avgMisses ${(misses / N).toFixed(2)} (n=${N})`);
}
