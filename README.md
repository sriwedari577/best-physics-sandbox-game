# Crumble Yard — Physics Sandbox

[![Bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sriwedari577/best-physics-sandbox-game/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sriwedari577/best-physics-sandbox-game/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

Build it. Break it. Beat the challenge. **Crumble Yard** is an original 2D
physics sandbox that runs offline in a desktop browser from static files:
drop balls, crates, wheels and wrecking balls, lay planks and ropes,
grab and fling anything, set off bombs — then take on three scored
challenges (Topple the Tower, Ramp Run, Smash the Castle) with a
destruction meter and star ratings. Moon gravity and wind keep the chaos
fair. No libraries, no network: a hand-built verlet physics engine and
procedural canvas art, all under `game/`.

## Play

Serve `game/` with any static server (or `node serve.ts`) and open
`http://localhost:8080` in desktop Chrome. Keys 1–0 pick tools,
Space pauses, G toggles gravity, C clears, R resets.

## Screenshots

`1-cover.jpg` — the tower mid-collapse as the wrecking ball hits.
`2-flight.jpg` — the car airborne off the ramp. `3-build.jpg` — build
mode with ghost preview and grid snap. `4-smash.jpg` — the castle
reduced to rubble, challenge complete. All four are real renders of the
game's own code, staged with `?shot=N&seed=7` and captured headless.

## Layout

- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output`
  and writes the dossier with the vendored library.
- `game/src/engine.js` — the verlet physics solver.
- `game/src/bodies.js` — balls, crates, planks, ropes, wheels, cars.
- `game/src/render.js` — procedural materials, dust, sparks, shake.
- `game/src/tools.js` — toolbar spawning, grabbing, erasing.
- `game/src/challenges.js` — goals, progress and stars.
- `game/src/stages.js` — deterministic staged scenes for screenshots.
- `game/src/main.js` — boot, fixed-timestep loop, input, HUD.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
