# EYES OR LANTERN — seven things the cat moved

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/walterhayes1918-lab/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/walterhayes1918-lab/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

The cat moved seven things in every room — a sunlit greenhouse, a night-train dining
car, a pottery workshop. Compare last night with this morning and click each change on
either picture.

One decision, repeated: **trust your eyes** and chain finds while the combo climbs to
×5 (a miss breaks the chain and costs 5 seconds), or **light the lantern** to glow one
quadrant — the combo is gone and the room's stars are capped at two. Misses still
teach: a warm/cold ring says how close the guess landed.

- 3 painterly rooms, 7 differences each, seeded so every run deals a fresh set
  (gone / colour-shifted / moved / resized / flipped / added)
- Timed and relaxed modes, 3 lanterns per room, a ×2 lens that zooms both pictures
  at once, star ratings, and a settlement card listing what the cat moved, when you
  found it, and what it scored
- Mouse, touch, or keyboard (arrows + Enter, Z lens, L lantern, M mute);
  procedural WebAudio sounds; best score kept in localStorage
- Fully offline: open `game/index.html` in a desktop browser, or serve `game/`
  with any static server. `?seed=N` fixes the deal, `?shot=combo|lantern|lens|settle`
  freezes screenshot states, `?autotest=1` self-plays a room.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` stages `game/` and
`screenshots/` and writes `dossier.json`. Build notes and verification evidence are in
`NOTES.md`; `node tools/verify.mjs` dual-checks the answer tables and
`node tools/ablation.mjs` measures what the combo/lantern/ring rules are worth.

MIT licensed. Scene paintings generated for this entry; fonts are Playfair Display
and Poppins (SIL OFL).
