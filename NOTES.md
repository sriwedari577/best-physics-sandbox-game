# CRUMBLE YARD — builder notes for reviser / QC

## What it is

An original 2D physics sandbox ("Crumble Yard") in plain browser JS, no
libraries, no network. A hand-built verlet (position-based dynamics)
engine under `game/src/engine.js`; procedural canvas art; a DOM toolbar
with 10 tools (Ball, Crate, Plank, Rope, Wheel, Wrecker, Car, Bomb,
Grab, Erase) plus Pause / Moon gravity / Wind / Clear / Reset, and three
scored challenges with a progress meter and star rating (Topple the
Tower, Ramp Run, Smash the Castle, plus a Free Build mode).

## How the screenshots were made (all real renders)

Each screenshot is a headless-Chromium capture of the game itself
running `?shot=N&seed=7`. The staged scenes in `game/src/stages.js`
build a fixed layout from the seed, step the same simulation the
interactive game runs, and render once — no hand-drawn frames, no
compositing. Capture: 1280x980 window, `--virtual-time-budget=4000`,
converted to JPEG quality 85 with PIL. Every shot was captured twice;
the two captures are byte-identical PNGs (determinism proof).

- `1-cover.jpg` — shot 1: the tower mid-collapse (22 ticks in) as the
  wrecking ball swings into its flank. Proves: stacking, destruction,
  rope/pendulum physics, toolbar, challenge meter (79%, 2 stars).
- `2-flight.jpg` — shot 2: the car airborne off the ramp, past the
  finish flag. Proves: ramp + driving + flight, 100%, 3 stars.
  Reviser restage: the car now spawns further left (x 900, was 1010)
  and the scene settles 55 ticks (was 62), so the car is caught
  mid-arc clear of the right wall instead of pinned against it.
- `3-build.jpg` — shot 3: build mode with the ghost plank preview,
  grid snap, a sagging rope bridge, a crate on the platform, the car
  parked upright. Proves: build tools and ghost preview.
- `4-smash.jpg` — shot 4: the castle mid-blast, 30 ticks after the
  explosion. Proves: breakable plank links (33% destruction measured
  from broken constraints), blast dust and debris mid-flight, rubble.
  Reviser restage: captured while dust/debris are still flying (was
  55 ticks, a settled pile).

## Reviser changes (second pass, same staged path, no redesign)

- `game/src/engine.js` — anti-tunnel guard in `solveSegments`: a
  particle that crosses a segment's plane between its previous and
  current position (both projections inside the span) is snapped back
  to the side it came from, one radius off the surface. Blast debris
  no longer tunnels through the floor and rests buried in the dirt
  band. Verified: shots 1 and 3 re-capture pixel-identical (0% canvas
  difference); the guard is a no-op where nothing crosses.
- `game/src/render.js` — `drawPlank` now draws each unbroken `link`
  constraint on its own instead of one polyline through all particles,
  so a shattered plank reads as separate pieces, never as one beam
  stretched across the yard. Unbroken planks render identically
  (shots 1 and 3 unchanged).
- `game/src/stages.js` — shot 2 restage and shot 4 restage (above).
- Screenshots 2 and 4 re-captured from the game's own staged path
  (`?shot=N&seed=7`, headless Chromium 1280x980, JPEG quality 85);
  shots 1 and 3 kept byte-identical. All four 1280x980, 100-122 KB.
- Re-verified by the reviser: `main.ts` run twice into fresh output
  dirs, trees byte-identical, dossier 666,739 bytes (cap 1.5 MiB);
  `vendor/makefun-game.ts` still byte-identical to the kit starter
  (sha256 dc671875...); no network references under `game/`.

## Honest list — still NOT proven / known limits (reviser-confirmed)

- Grab, Erase, Wind and Moon gravity are implemented and wired, but no
  screenshot shows them in use; the judge cannot see them. The toolbar
  shows all four controls in every shot, but no staged shot puts them
  in action: wind only acts in the interactive loop (not in the staged
  settle path) and moon gravity would change the staged physics, so
  neither was faked into a shot. The four shots prove
  ball/crate/plank/rope/wheel/wrecker/car/bomb-aftermath.
- The tower squats over a few seconds (floors compress ~1 floor) and
  then holds; it is not perfectly rigid. Not re-probed by the reviser;
  staged shots are taken early, so this does not show.
- Bare crates stacked directly on each other (same x, touching) can
  eject sideways on contact; the tower avoids this with planks between
  floors. Not re-probed by the reviser.
- Blast kick is capped at 14 px/tick (unchanged); the anti-tunnel
  guard above now catches the remaining floor crossings instead.
- Tested on the dev VM's Node v24.22.1; entry code uses only
  Node-22-stable stdlib APIs and no network, per the kit.
- The judge sees the contact sheet + outline only: shot 1 carries the
  entry. Shot 1 was not changed (pixel-identical re-capture).

## Verification done by the builder

- `main.ts` run twice with `MAKEFUN_OUTPUT_DIR` set: outputs
  byte-identical (`diff -r` clean). Dossier written by the kit's
  `buildDossier`: text 67,869 chars (cap 163,840), 4 images, cover 0.
- No network references anywhere under `game/` (grep clean).
- Interactive page boots with zero console errors; all 10 tools + 5
  action buttons render.
- Physics probed in Node: tower stands for 4 s with zero broken links
  (it settles/squats ~1 floor, then holds); car sits at 0.0 deg
  indefinitely; blast breaks plank links (33% in shot 4).
- `vendor/makefun-game.ts` is byte-identical to the kit starter's copy
  (sha256 dc671875...).
- Screenshots: 1280x980, 98-112 KB each (cap 256 KiB), long side 1280,
  short side 980.
