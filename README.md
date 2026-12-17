# EYES OR LANTERN — 6 rooms, 42 differences

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/walterhayes1918-lab/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/walterhayes1918-lab/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

One cat, six rooms, **42 differences**. The cat moved seven painted things in
every room — greenhouse, bookshop, night train, market, pottery, bakery.
Compare last night with this morning and click each change on either picture.

One decision, repeated in every room: **trust your eyes** and chain finds
while the combo climbs to ×5 (a miss breaks the chain and costs 5 seconds),
or **light the lantern** to glow one quarter of the room — the combo is gone
and the room's stars are capped at two. Misses still teach: a warm/cold ring
says how close the guess landed.

- 6 painterly rooms, 7 differences each (42 total), seeded so every tour
  deals a fresh set — gone / colour-shifted / moved / resized / flipped,
  always real painted objects, never stickers
- Room rail with stars and progress that persist, timed and relaxed modes,
  3 lanterns per room, a ×2 lens that zooms both pictures at once, and a
  settlement card for the whole tour
- Mouse, touch, or keyboard (arrows + Enter, Z lens, L lantern, M mute,
  Esc rooms); procedural WebAudio sounds; progress kept in localStorage
- Fully offline: open `game/index.html` in a desktop browser, or serve
  `game/` with any static server. `?seed=N` fixes the deal, `?room=0..5`
  jumps to a room, `?shot=combo|lantern|lens|settle` freezes screenshot
  states, `?autotest=1` self-plays the whole 42-difference tour.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` stages `game/`
and `screenshots/` and writes `dossier.json`. Build notes and verification
evidence are in `NOTES.md`; `node tools/verify.mjs` dual-checks the answer
tables, `node tools/ablation.mjs` measures what the combo / lantern / ring
rules are worth, and `node tools/audit.mjs` prints the slot fairness audit.

MIT licensed. Scene paintings generated for this entry; fonts are Playfair
Display and Poppins (SIL OFL).
