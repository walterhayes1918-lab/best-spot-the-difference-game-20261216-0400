// EYES OR LANTERN — hand-in staging.
// Copies the playable game/ and the four screenshots/ into the output
// directory and writes dossier.json exactly as the scorer recomputes it.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const out = process.env.MAKEFUN_OUTPUT_DIR || join(here, 'out');

mkdirSync(out, { recursive: true });
// Clear only what is inside the output directory — never the directory
// itself, which the scorer's sandbox does not let us remove.
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

for (const dir of ['game', 'screenshots']) {
  const src = join(here, dir);
  if (!existsSync(src)) throw new Error(`missing ${dir}/ next to main.ts`);
  cpSync(src, join(out, dir), { recursive: true });
}

// The cover is the first screenshot by name; hand in exactly four.
const shots = readdirSync(join(out, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f));
if (shots.length !== 4) throw new Error(`expected 4 screenshots, staged ${shots.length}`);

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(
  `staged game/ + ${shots.length} screenshots (${shots.sort().join(', ')}) -> ${out}; ` +
  `dossier.json ${dossier.length} bytes`);
