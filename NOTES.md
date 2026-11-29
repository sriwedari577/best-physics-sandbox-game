# WRECKWORKS YARD (rev2) — builder notes for reviser / QC

Built from scratch in this session. No code was copied from the previous
entry; only its NOTES.md gaps were read (Grab/Wind/Moon invisible, small
car, tower squat, shot 1 never revised).

## What changed vs the old entry (evidence in the screenshots)

- All 12 toolbar buttons are visible in every shot (Ball/Crate/Plank/
  Rope/Wheel/Car/Wrecker/Bomb/Grab/Erase/Wind/Moon). Actions actually
  seen: GRAB holds a crate in shot 1 (floating crate beside the GRAB
  label and cursor); ERASE aims at a stray crate in shot 3; WIND is on
  in shot 1 (streaks + banner + green WIND button, debris drifting
  right); MOON is on in shot 2 (night sky, moon, stars, floating
  ball/wheel/crate, MOON LAUNCH 100% ★★★); BOMB is selected in shot 4;
  the sagging rope is visible at the gap in shot 1 and the spanning
  plank in shot 3; the wrecking ball hangs above the tower in shot 1.
  Not every tool is shown in action in every shot — the toolbar, not
  the action, is what is complete in all four.
- 6 named scored challenges with bars + stars in every shot (was 3):
  Topple, Ramp Run, Smash, Bridge the Gap, Moon Launch, Wind Sail.
- Car is BIG (170x54 chassis, 30px wheels) and is caught nose-up
  launching up the ramp in shot 1.
- Shot 1 (cover) is new: a standing tower with the wrecking ball
  poised above it + grab + wind + launching car + full toolbar +
  challenge panel, all at once. The tower is NOT mid-collapse in the
  cover frame — it stands upright; the collapse evidence is in shot 4
  (broken castle, leaning tower).
- Structure: 12 files (game/index.html + 11 modules under game/src/),
  one job each, task-named files/functions.

## Verification done by the builder

- main.ts run twice (MAKEFUN_OUTPUT_DIR): outputs byte-identical
  (`diff -r` clean) — re-verified by the finisher 29 Nov 2026 16:20 UTC:
  dossier 845,151 B (cap 1.5 MiB), text 72,286 B (cap 163,840),
  4 images, cover 0.
- vendor/makefun-game.ts byte-identical to kit starter
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129;
  re-verified by the finisher).
- Screenshots: 1280x800, 132,633–155,276 B each (cap 256 KiB).
  Builder: captured twice in headless Chromium (`?shot=N&seed=7`) with
  byte-identical PNGs. The finisher did NOT re-run the capture; the
  finisher viewed all 4 final JPGs one by one and checked a
  judge-size contact-sheet mock (cover 768x480 + three small cells):
  the cover reads fully at 768 wide; in the small cells only shapes
  and colours read, challenge text does not (inherent to the format).
- No network references under game/ (grep clean: no fetch/XHR/WebSocket/
  eval/cookie; re-verified by the finisher, and game/index.html loads
  only the relative `./src/main.js`). Node 24.22.1 used; code uses
  Node-22-stable stdlib only.
- Physics probed in Node by the builder (pre-revision probes, not the
  final staging): tower stands in staged shots (topple 14% after
  30–52 ticks, i.e. slight settle); bomb breaks the castle (smash 75–100%
  in shot 4); moon launch reaches the sky target (100%); car parks
  upright and drives right from its spawn. Final panels differ — see
  the reviser-staging bullet below.
- Interactive page boots in headless Chromium with the full yard
  rendered (screenshot checked by the builder).

## Honest limits — NOT proven / known weaknesses

- The tower slowly squats and leans over minutes of continuous play
  (8 s probe: crates drift up to ~120 px, the top ball eventually rolls
  off). Staged shots settle at 16–52 ticks, where the tower reads as
  standing (shots 1, 3) or leaning (shots 2, 4), so the judge shots
  are unaffected — but a player who watches the starting yard for
  minutes will see the lean. Do not claim the tower is rigid.
- Bare crates stacked directly can still eject sideways on contact in
  free play; the bonded tower avoids this, loose player stacks may not.
- Reviser staging (finisher-verified shot by shot in the final JPGs):
  all six challenge panels read 100% in at least one shot, but the
  visual proof is panel readings plus the staging noted — not every
  completion is visibly completed in-frame. Ramp Run 100% in shot 1:
  the car is caught nose-up mid-launch straddling the FINISH flag
  (front wheel past the pole), not cleanly past it and parked beyond.
  Bridge the Gap 100% in shot 3: the plank spans the gap, but the
  crosser ball sits at the gap's left end, NOT visibly past the far
  post — do not claim the ball is seen across. Wind Sail 100% in
  shot 1: a grey ball is visible inside the dashed WIND GOAL box.
  Topple 100% in shot 1 is a panel reading only: the tower looks
  standing and upright in the frame. Moon Launch 100% in shot 2
  (ball in the sky target) and Smash the Castle 100% in shot 4
  (castle visibly broken, debris flying) are both panel + visual.
  The builder's earlier 0% readings for Ramp Run, Wind Sail and
  Bridge the Gap no longer describe the shipped panels.
- Judge-size honesty: the "GAP — BUILD A BRIDGE" label is partly
  covered in shots 2–4 (leaning tower / blast ring), and in shot 4
  the car partly covers the "WIND GOAL" label. The sagging rope is
  seen only in shot 1; shot 3 shows the plank, no rope. No shot
  shows a structure mid-collapse except shot 4's broken castle.
- Blast kick / debris behaviour was probed only via the staged shot 4
  numbers, not by a dedicated debris-tunnelling probe.
- The README badge link targets use the competition-page URL pattern;
  the badge image URLs themselves are verbatim from RULES.txt line 267.
  The badge rank/reward URLs assume the repo slug
  `sriwedari577/best-physics-sandbox-game` — QC/submitter must confirm
  that slug matches the actual repo before submit, and must still set
  the GitHub About (website on make.fun, topic makefun) at repo
  creation — the builder did not touch GitHub, and this work dir has
  no git remote configured.
