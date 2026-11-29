# Wreckworks Yard

[![make.fun badge](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/competitions/best-physics-sandbox-game-20261129-0300)
[![make.fun rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sriwedari577/best-physics-sandbox-game/rank.svg)](https://make.fun/competitions/best-physics-sandbox-game-20261129-0300)
[![make.fun reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sriwedari577/best-physics-sandbox-game/reward.svg)](https://make.fun/competitions/best-physics-sandbox-game-20261129-0300)

An original 2D physics sandbox game: build towers from crates, planks,
ropes and wheels, drive the big rally car up the ramp, swing the wrecking
ball, plant bombs, and beat six scored challenges with star ratings —
Topple the Tower, Ramp Run, Smash the Castle, Bridge the Gap, Moon Launch
and Wind Sail. Wind and low (moon) gravity are toggles that change the
simulation itself, and Grab lets you hold any part in the air.

## Play

Open `game/index.html` in a desktop browser (no network, no build step).
Mouse: pick a tool in the toolbar and click or drag in the yard.
Keyboard: `1`–`0` tools, `W` wind, `M` moon gravity, `A`/`D` drive the
car, `Space` pause, `C` clear, `R` reset the yard.

## How it is built

Plain browser JavaScript, no libraries. A Verlet (position-based) engine
in `game/src/physics.js`; parts in `game/src/builder.js`; challenge
scoring in `game/src/challenges.js`; effects in `game/src/effects.js`;
all drawing in `game/src/render.js`; input in `game/src/input.js`;
the one tick in `game/src/world.js`; staged screenshots in
`game/src/stages.js`; boot and the fixed-step loop in `game/src/main.js`.
Tuning, tools and challenge definitions live in `game/src/config.js`
and seeded randomness in `game/src/random.js`.

## Screenshots

Four real renders of the game's own code in headless Chromium,
`?shot=N&seed=7`:

1. `1-cover.jpg` — wind on, tower standing under the wrecking ball,
   a crate held by Grab, the car nose-up launching up the ramp and
   straddling the FINISH flag; panel reads Topple, Ramp Run and
   Wind Sail 100%.
2. `2-moon.jpg` — moon gravity: a ball at the sky target, a wheel and a
   crate floating, the tower leaning in slow motion, the car parked
   upright; panel reads Moon Launch 100%.
3. `3-build.jpg` — build mode: grid snap, a plank spanning the gap
   (Bridge the Gap 100% in the panel; the crosser ball sits at the
   gap's left end), the car parked upright with a loose wheel beside
   it, Erase aimed at a stray crate on the ramp.
4. `4-smash.jpg` — the castle broken mid-blast, blast ring, debris and
   dust still flying; leaning tower and the big car parked at right,
   Bomb selected; panel reads Smash the Castle 100%.

## Entry program

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from the vendored `vendor/makefun-game.ts` (byte-identical
to the kit starter). Serve locally with `node serve.ts`.
