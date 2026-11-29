// The game state and its one tick: bombs, explosions, challenges, effects and
// the physics step, in that order. Both the interactive loop and the staged
// screenshots run through stepGame, so a screenshot is a real game state.

import { GRAVITY, MOON_GRAVITY, WORLD } from './config.js';
import { createPhysics } from './physics.js';
import { buildYard } from './builder.js';
import { createChallenges } from './challenges.js';
import { createEffects } from './effects.js';

export function createGameState(random) {
  const phys = createPhysics();
  const yard = buildYard(phys);
  const challenges = createChallenges(yard);
  const effects = createEffects(random);
  return {
    phys, yard, challenges, effects, random,
    env: { gravity: GRAVITY, wind: 0, moon: false, blastFlash: 0, drive: 0, driveBodyId: 0 },
    tick: 0,
    ui: { grabLine: null, eraseCursor: null, ghost: null, gridSnap: false, cursor: null, hintText: null, paused: false },
    paused: false,
    score: 0,
  };
}

export function computeScore(state) {
  const ch = state.challenges;
  let sum = 0;
  for (const id of Object.keys(ch.state)) sum += ch.state[id].progress;
  return ch.totalStars() * 100 + sum + ch.completedCount() * 50;
}

function detonateBomb(state, bomb) {
  const centre = state.phys.bodyCentre(bomb);
  const R = bomb.blastRadius;
  for (const p of state.phys.particles) {
    if (p.removed) continue;
    const dx = p.x - centre.x, dy = p.y - centre.y;
    const dist = Math.hypot(dx, dy);
    if (dist > R) continue;
    const push = (1 - dist / R) * 13 + 3;
    const nx = dist > 0.01 ? dx / dist : 0, ny = dist > 0.01 ? dy / dist : -1;
    p.px -= nx * push; p.py -= ny * push;
    if (p.kind === 'plank' || p.kind === 'crate') { p.px -= nx * 2; p.py -= ny * 2; }
  }
  for (const link of state.phys.links) {
    if (link.broken) continue;
    const midX = (link.a.x + link.b.x) / 2, midY = (link.a.y + link.b.y) / 2;
    if (Math.hypot(midX - centre.x, midY - centre.y) < R * 0.85) link.broken = true;
  }
  state.effects.dust(centre.x, centre.y, 26, 90);
  state.effects.blastSparks(centre.x, centre.y, 30);
  state.effects.blastRing(centre.x, centre.y);
  state.env.blastFlash = 18;
  state.phys.removeBody(bomb);
}

export function stepGame(state, driveDir = 0) {
  if (state.paused) return;
  state.tick += 1;
  const env = state.env;
  env.gravity = env.moon ? MOON_GRAVITY : GRAVITY;
  env.drive = driveDir;
  // Bombs tick down and blow.
  const bombs = [...state.phys.bodies].filter((b) => b.kind === 'bomb' && !b.dead);
  for (const bomb of bombs) {
    bomb.fuse -= 1;
    if (bomb.fuse <= 0) detonateBomb(state, bomb);
  }
  state.phys.step(env, state.tick);
  // Moon height: the highest any ball or wheel has flown this session.
  if (env.moon) {
    for (const b of state.phys.bodies) {
      if (b.kind === 'ball' || b.kind === 'wheel') {
        const c = state.phys.bodyCentre(b);
        state.challenges.noteMoonHeight(c.y);
      }
    }
  }
  state.challenges.update(state.phys, env);
  state.effects.step();
  if (env.blastFlash > 0) env.blastFlash -= 1;
  state.score = computeScore(state);
  void WORLD;
}

/** Hold one particle at a scripted point (the staged GRAB) for this tick. */
export function holdParticleAt(p, x, y) {
  p.x = x; p.y = y; p.px = x; p.py = y;
}

/** Give every particle of a body the same velocity (px/tick). */
export function launchBody(body, vx, vy) {
  for (const p of body.particles) {
    p.px = p.x - vx;
    p.py = p.y - vy;
  }
}
