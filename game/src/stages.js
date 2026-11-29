// CRUMBLE YARD — staged scenes for screenshots.
// When the page loads with ?shot=N, the game builds one fixed scene from a
// seed, steps the simulation a fixed number of ticks, and renders once.
// The same code paths run the interactive game; the stages only choose
// the starting layout, so every screenshot is a real render of the game.

import { makeRng } from './rng.js';
import { buildArena, makeTower, makeBall, makeCrate, makePlank, makeRope, makeWheel, makeWreckingBall, makeCar } from './bodies.js';
import { spawnEffects, updateFx } from './render.js';
import { CHALLENGES, makeChallengeState, scoreChallenge } from './challenges.js';

// Progress measured from the simulation itself, so banner numbers never
// contradict the HUD meter in the same screenshot.
function measuredSub(challengeId, bodies, world, label) {
  const challenge = CHALLENGES.find((c) => c.id === challengeId);
  const state = scoreChallenge(makeChallengeState(challengeId), bodies, world, challenge);
  return label + '  •  ' + Math.round(state.progress * 100) + '%';
}

function settle(world, bodies, fx, rng, steps) {
  for (let i = 0; i < steps; i++) {
    world.step(1 / 60);
    spawnEffects(world, fx, rng);
    updateFx(fx, 1 / 60);
  }
}

function scatterYard(world, bodies, rng, groundY) {
  // A lived-in yard: crates, balls and a plank or two already placed.
  const spots = [
    [180, groundY - 20, 'crate'], [238, groundY - 20, 'crate'],
    [300, groundY - 20, 'crate'], [1080, groundY - 20, 'ball'],
    [1150, groundY - 20, 'wheel'], [90, groundY - 20, 'ball'],
  ];
  for (const [x, y, kind] of spots) {
    if (kind === 'crate') bodies.push(makeCrate(world, x, y, 38, {}));
    else if (kind === 'ball') bodies.push(makeBall(world, x, y, 20, {}));
    else bodies.push(makeWheel(world, x, y, 17, {}));
  }
  const plank = makePlank(world, 620, groundY - 60, 150, -0.18, {});
  bodies.push(plank);
}

export function buildStage(shot, world, bodies, fx, seed) {
  const rng = makeRng(seed);
  const groundY = buildArena(world, 1280, 800);
  scatterYard(world, bodies, rng, groundY);

  if (shot === 1) {
    // COVER: tower mid-collapse as the wrecking ball slams its flank.
    const tower = makeTower(world, 430, groundY, rng);
    for (const b of tower) { b.tag = 'tower'; bodies.push(b); }
    const wrecker = makeWreckingBall(world, 430, 60, 340, 30);
    bodies.push(wrecker);
    // Start the ball up-right of the tower, already swinging at its flank:
    // a gentle shove (3 px per tick) so the arc reads, not a cannon shot.
    const bp = wrecker.ball.particles[0];
    bp.x = 500; bp.y = 380; bp.px = 503; bp.py = 380;
    // A couple of balls raining in for chaos.
    bodies.push(makeBall(world, 330, 180, 19, {}));
    bodies.push(makeBall(world, 520, 120, 19, { color: '#3f7fd9' }));
    settle(world, bodies, fx, rng, 22);
    // The label follows the ball, wherever the swing has carried it.
    const bx = Math.max(130, Math.min(1150, bp.x + 110));
    const by = Math.max(90, Math.min(690, bp.y - 70));
    return {
      challengeId: 'topple',
      banner: 'CRUMBLE YARD — BUILD IT. BREAK IT.',
      sub: measuredSub('topple', bodies, world, 'TOPPLE THE TOWER'),
      labels: [
        { x: 430, y: 205, text: 'TOWER MID-COLLAPSE' },
        { x: bx, y: by, text: 'WRECKING BALL' },
      ],
    };
  }

  if (shot === 2) {
    // RAMP RUN: the car, airborne off the ramp, wheels spinning.
    const car = makeCar(world, 900, groundY - 128, {});
    bodies.push(car);
    for (const p of car.particles) { p.px -= 9; }
    // A ball rolling behind it and crates stacked as a landing marker.
    bodies.push(makeBall(world, 880, groundY - 150, 18, { color: '#3f7fd9' }));
    bodies.push(makeCrate(world, 760, groundY - 20, 38, {}));
    bodies.push(makeCrate(world, 760, groundY - 58, 38, {}));
    settle(world, bodies, fx, rng, 55);
    // The label follows the car, wherever the jump has carried it.
    const cc = car.chassis.particles;
    const carCx = cc.reduce((s, p) => s + p.x, 0) / cc.length;
    const carCy = cc.reduce((s, p) => s + p.y, 0) / cc.length;
    const lx = Math.max(130, Math.min(1150, carCx - 150));
    const ly = Math.max(90, Math.min(690, carCy + 10));
    return {
      challengeId: 'flight',
      banner: 'RAMP RUN — MID-FLIGHT',
      sub: measuredSub('flight', bodies, world, 'LAND PAST THE FLAG'),
      labels: [
        { x: lx, y: ly, text: 'AIRBORNE!' },
        { x: 250, y: 250, text: 'BUILD, THEN DRIVE' },
      ],
    };
  }

  if (shot === 3) {
    // BUILD MODE: ghost plank mid-drag, grid snap, rope bridge half-built.
    const rope = makeRope(world, 300, groundY - 160, 450, groundY - 160, { segments: 6 });
    // Pin both ends so the bridge holds its span.
    rope.particles[rope.particles.length - 1].invMass = 0;
    bodies.push(rope);
    // A neat crate on the platform: what the rope bridge leads to. Singles
    // only — stacked crates sharing an x are left to the tower in shot 1.
    bodies.push(makeCrate(world, 250, groundY - 172, 34, {}));
    const car = makeCar(world, 760, groundY - 24, {});
    bodies.push(car);
    settle(world, bodies, fx, rng, 30);
    return {
      challengeId: 'free',
      banner: 'FREE BUILD — GRID SNAP ON',
      sub: 'GHOST PREVIEW  •  DRAG TO PLACE',
      labels: [
        { x: 610, y: 420, text: 'GHOST PLANK — DRAG TO PLACE' },
        { x: 375, y: 500, text: 'ROPE BRIDGE' },
      ],
      ghost: { kind: 'plank', x1: 520, y1: 470, x2: 700, y2: 425 },
      tool: 'plank',
    };
  }

  // Shot 4: SMASH — the castle after the bombardment, rubble everywhere.
  const castle = makeTower(world, 640, groundY, rng);
  for (const b of castle) { b.tag = 'castle'; bodies.push(b); }
  bodies.push(makeBall(world, 480, 300, 24, {}));
  bodies.push(makeBall(world, 700, 260, 24, { color: '#3f7fd9' }));
  bodies.push(makeBall(world, 830, 320, 24, {}));
  settle(world, bodies, fx, rng, 55);
  // Blast at the castle's heart so the links, not just the air, feel it.
  world.explode(640, 580, 210, 14);
  // Capture while the dust and debris are still flying (30 ticks), not
  // after everything has settled into a pile.
  settle(world, bodies, fx, rng, 30);
  const smashPct = Math.round(scoreChallenge(makeChallengeState('smash'), bodies, world, CHALLENGES[2]).progress * 100);
  return {
    challengeId: 'smash',
    banner: smashPct >= 90 ? '★★★  SMASH THE CASTLE — WRECKED!' : 'SMASH THE CASTLE — UNDER FIRE',
    sub: 'DESTRUCTION  •  ' + smashPct + '%',
    labels: [
      { x: 640, y: 170, text: 'RUBBLE FIELD' },
      { x: 240, y: 300, text: 'EVERY PLANK BREAKS' },
    ],
  };
}
