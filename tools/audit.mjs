// Slot fairness audit at playing size (panel 621x318 css px).
// Every painted object is either in the deal pool or excluded with a
// stated reason; type eligibility is counted per room so no room can
// deal a transformation its objects cannot carry.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../game/logic.js');

let poolTotal = 0, slotTotal = 0;
for (const sc of L.SCENES) {
  const pool = L.poolOf(sc);
  poolTotal += pool.length;
  slotTotal += sc.slots.length;
  const excluded = sc.slots
    .filter((s) => L.exclusionReason(sc, s))
    .map((s) => `${s[0]} (${L.exclusionReason(sc, s)}, r=${Math.round(s[3] * 621)}px)`);
  const radii = pool.map((p) => p.slot[3] * 621);
  const elig = {};
  for (const t of L.TYPES) {
    elig[t] = pool.filter((p) => L.allowedTypes(p.slot).includes(t)).length;
  }
  console.log(`${sc.name}: slots ${sc.slots.length}, pool ${pool.length}, deal ${L.PER_ROOM}`);
  console.log(`  patch radius in pool: min ${Math.round(Math.min(...radii))}px, ` +
    `max ${Math.round(Math.max(...radii))}px at panel width 621`);
  console.log(`  type eligibility: ${L.TYPES.map((t) => `${t} ${elig[t]}/${pool.length}`).join(', ')}`);
  console.log(`  excluded: ${excluded.join('; ') || 'none'}`);
}
console.log(`TOTAL: ${slotTotal} painted slots, ${poolTotal} in pool, ` +
  `${L.SCENES.length} rooms x ${L.PER_ROOM} = ${L.TOTAL} differences dealt per tour`);
