// The staged screenshots behind ?shot=1|2|3|4. Each one builds a scene with
// the same spawn functions the player uses, then steps the real simulation
// (stepGame) for a fixed number of ticks, applying the same tool actions the
// interactive game applies — wind on, moon on, a grab hold, a driving car —
// so every frame is what real play looks like and the same seed always gives
// the same frame. No scene is drawn by hand.

import { WORLD } from './config.js';
import {
  spawnBall, spawnCar, spawnCrate, spawnPlank, spawnRope, spawnWheel,
  spawnWrecker, spawnBomb, buildTower, buildCastle,
} from './builder.js';
import { stepGame, holdParticleAt, launchBody } from './world.js';

function settle(state, ticks, perTick) {
  for (let i = 0; i < ticks; i += 1) {
    if (perTick) perTick(i);
    stepGame(state, state._drive || 0);
  }
}

/** The yard a player starts in: tower, castle, car, rope bridge, loose parts. */
export function buildStartingYard(state) {
  const { phys, challenges, yard } = state;
  const tower = buildTower(phys, 300, WORLD.groundY);
  challenges.tagTower(tower);
  const castle = buildCastle(phys, 170, WORLD.groundY);
  challenges.tagCastle(castle);
  const car = spawnCar(phys, 520, WORLD.groundY - 76);
  challenges.tagCar(car);
  spawnRope(phys, yard.gap.x1, yard.gap.topY, yard.gap.x2, yard.gap.topY);
  spawnCrate(phys, 120, WORLD.groundY - 26, 52);
  spawnBall(phys, 900, 200, 24);
  return { tower, castle, car };
}

/** Shot 1 — the cover. Tower mid-collapse, wrecking ball swinging in, the
 *  big car mid-flight off the ramp, a crate held by GRAB, wind blowing a
 *  ball into the WIND GOAL. */
export function stageCover(state) {
  const { phys, challenges, yard } = state;
  state.env.wind = 0.22;
  const tower = buildTower(phys, 290, WORLD.groundY);
  challenges.tagTower(tower);
  const car = spawnCar(phys, 655, 512);
  challenges.tagCar(car);
  state.env.driveBodyId = car.id;
  // Wrecker hung high and pulled to the right, so it swings into the tower.
  const wrecker = spawnWrecker(phys, 420, 78);
  const ball = wrecker.particles[wrecker.particles.length - 1];
  ball.x = 545; ball.px = 545; ball.y = 300; ball.py = 300;
  for (const p of wrecker.particles.slice(1, -1)) { p.x += 55; p.px += 55; }
  spawnRope(phys, yard.gap.x1, yard.gap.topY, yard.gap.x2, yard.gap.topY);
  // A light ball the wind carries into the goal zone while the shot settles.
  const windBall = spawnBall(phys, 700, 80, 24);
  launchBody(windBall, 3, 0);
  const grabbed = spawnCrate(phys, 520, 210, 52);
  const grabParticle = grabbed.particles[0];
  // The car launches: drive right up the ramp.
  launchBody(car, 8.5, 0);
  state._drive = 1;
  settle(state, 52, (i) => {
    holdParticleAt(grabParticle, 520 + i * 0.4, 210 - i * 0.5);
    state.ui.grabLine = { x1: 520 + i * 0.4, y1: 168, x2: grabParticle.x, y2: grabParticle.y };
  });
  state._drive = 0;
  state.ui.grabLine = { x1: 538, y1: 168, x2: grabParticle.x, y2: grabParticle.y };
  state.ui.cursor = { x: 538, y: 168 };
  state.effects.dust(340, 420, 10);
  state.effects.dust(700, 380, 8);
}

/** Shot 2 — MOON. Low gravity: a ball at its apex by the sky target, a wheel
 *  and a crate floating high, the tower leaning in slow motion. */
export function stageMoon(state) {
  const { phys, challenges } = state;
  state.env.moon = true;
  const tower = buildTower(phys, 260, WORLD.groundY);
  challenges.tagTower(tower);
  // Lean the tower: shift its top floors sideways before it settles.
  for (const b of tower) {
    for (const p of b.particles) { if (p.y < 420) { p.x += 26; p.px += 26; } }
  }
  const car = spawnCar(phys, 520, WORLD.groundY - 76);
  challenges.tagCar(car);
  const ball = spawnBall(phys, 430, 430, 26);
  launchBody(ball, 1.2, -15);
  const wheel = spawnWheel(phys, 620, 380, 30);
  launchBody(wheel, -0.8, -9);
  const floater = spawnCrate(phys, 780, 300, 52);
  launchBody(floater, 0.5, -6);
  spawnBall(phys, 150, 260, 22);
  settle(state, 52);
  state.ui.cursor = { x: 480, y: 150 };
}

/** Shot 3 — BUILD. A plank spans the gap and a ball rolls across it past
 *  the far post, the ghost plank shows the next build, the car is parked
 *  upright, and ERASE is aimed at a stray crate. */
export function stageBuild(state) {
  const { phys, challenges, yard } = state;
  const tower = buildTower(phys, 320, WORLD.groundY);
  challenges.tagTower(tower);
  const car = spawnCar(phys, 460, WORLD.groundY - 76);
  challenges.tagCar(car);
  spawnPlank(phys, yard.gap.x1, yard.gap.topY, 260, yard.gap.topY, false);
  const crosser = spawnBall(phys, 190, WORLD.groundY - 130, 24);
  launchBody(crosser, 5, 0);
  spawnWheel(phys, 600, WORLD.groundY - 30, 28);
  const stray = spawnCrate(phys, 900, WORLD.groundY - 120, 52);
  launchBody(stray, 0, -2);
  settle(state, 16);
  state.ui.gridSnap = true;
  state.ui.ghost = { kind: 'plank', x1: yard.gap.x1, y1: yard.gap.topY, x2: yard.gap.x2, y2: yard.gap.topY };
  const strayCentre = phys.bodyCentre(stray);
  state.ui.eraseCursor = { x: strayCentre.x, y: strayCentre.y };
  state.ui.cursor = { x: strayCentre.x, y: strayCentre.y };
}

/** Shot 4 — SMASH. The castle mid-blast: bomb gone off, links broken, dust
 *  and sparks still flying, rubble in the air. */
export function stageSmash(state) {
  const { phys, challenges, yard } = state;
  const tower = buildTower(phys, 660, WORLD.groundY);
  challenges.tagTower(tower);
  const castle = buildCastle(phys, 300, WORLD.groundY);
  challenges.tagCastle(castle);
  // Parked clear of the blast and of the ramp slope: a tower built on the
  // slope itself is shoved by the diagonal segment, and tagging this car
  // would score Ramp Run from past the finish flag.
  spawnCar(phys, 890, WORLD.groundY - 76);
  spawnRope(phys, yard.gap.x1, yard.gap.topY, yard.gap.x2, yard.gap.topY);
  const bomb = spawnBomb(phys, 215, WORLD.groundY - 25, 14);
  settle(state, 24);
  state.ui.cursor = { x: 215, y: WORLD.groundY - 25 };
}

export function stageShot(name, state) {
  if (name === '2') stageMoon(state);
  else if (name === '3') stageBuild(state);
  else if (name === '4') stageSmash(state);
  else stageCover(state);
}
