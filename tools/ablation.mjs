// Ablation: what are the deciding rules worth?
// A simulated searcher plays whole 6-room tours (42 differences) under
// five rule sets on identical seeds: everything on, then combo off,
// lantern off, warm/cold ring off, and all three off. If removing a rule
// does not move the numbers, the rule is decoration.
//
// Searcher model (stated, not hidden): each guess takes ~4s of looking.
// A guess finds an unfound difference with probability p, where p grows
// as the room empties of places to look; a miss with the ring narrows
// the search (p up), a miss without it teaches nothing. The lantern,
// when the searcher is stuck (3 misses in a row), glows a quarter and
// the next guesses there are far likelier — at the price of the combo
// and the third star. Combo only multiplies score. Misses cost 5s.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../game/logic.js');

function playTour(seed, rules) {
  const rand = L.rng(seed * 7919 + 13);
  let score = 0, mistakes = 0, seconds = 0, stars = 0, roomsWon = 0;
  for (let room = 0; room < L.SCENES.length; room++) {
    const sc = L.SCENES[room];
    let left = L.PER_ROOM, combo = 1, lanterns = 3, lanternsUsed = 0;
    let timeLeft = sc.time, roomMistakes = 0, missStreak = 0, glow = 0;
    let narrowed = 0; // ring information accumulated this room
    while (left > 0 && timeLeft > 0) {
      const base = 0.16 + 0.05 * (L.PER_ROOM - left); // fewer hiding places
      let p = base + (rules.ring ? narrowed * 0.05 : 0) + (glow > 0 ? 0.34 : 0);
      p = Math.min(0.92, p);
      timeLeft -= 4; seconds += 4;
      if (rand() < p) {
        left--; missStreak = 0; narrowed = Math.max(0, narrowed - 1);
        if (glow > 0) glow--;
        score += rules.combo ? 100 * combo : 100;
        combo = Math.min(5, combo + 1);
      } else {
        mistakes++; roomMistakes++; missStreak++;
        combo = 1; timeLeft -= 5; seconds += 5;
        if (rules.ring) narrowed = Math.min(4, narrowed + 1);
        if (rules.lantern && lanterns > 0 && missStreak >= 3 && left > 0) {
          lanterns--; lanternsUsed++; missStreak = 0; glow = 2; combo = 1;
        }
      }
    }
    if (left === 0) {
      roomsWon++;
      score += Math.max(0, Math.round(timeLeft)) * 2;
      stars += L.starsFor({
        timeLeft, timeTotal: sc.time, mistakes: roomMistakes,
        lanternsUsed, relaxed: false,
      });
    }
  }
  return { score, mistakes, seconds, stars, roomsWon };
}

const ARMS = [
  ['full (combo+lantern+ring)', { combo: 1, lantern: 1, ring: 1 }],
  ['combo off', { combo: 0, lantern: 1, ring: 1 }],
  ['lantern off', { combo: 1, lantern: 0, ring: 1 }],
  ['ring off', { combo: 1, lantern: 1, ring: 0 }],
  ['all three off', { combo: 0, lantern: 0, ring: 0 }],
];
const N = 600;
for (const [name, rules] of ARMS) {
  let score = 0, mistakes = 0, seconds = 0, stars = 0, tours = 0;
  for (let seed = 1; seed <= N; seed++) {
    const r = playTour(seed, rules);
    score += r.score; mistakes += r.mistakes; seconds += r.seconds;
    stars += r.stars; if (r.roomsWon === 6) tours++;
  }
  console.log(
    `${name.padEnd(28)} tour-win ${(100 * tours / N).toFixed(1)}%  ` +
    `mean score ${Math.round(score / N)}  stars ${(stars / N).toFixed(1)}/18  ` +
    `mistakes ${(mistakes / N).toFixed(1)}  time ${Math.round(seconds / N)}s`);
}
