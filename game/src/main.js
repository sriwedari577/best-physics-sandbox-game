// Boot and the one loop: input every frame, the world in fixed 1/60 s steps,
// and the renderer painting what is there. ?shot=1|2|3|4 (with &seed=7)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot — the same code path the game runs.

import { CANVAS, STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createGameState, stepGame, holdParticleAt } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import {
  spawnBall, spawnCrate, spawnPlank, spawnRope, spawnWheel,
  spawnCar, spawnWrecker, spawnBomb,
} from './builder.js';
import { stageShot, buildStartingYard } from './stages.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const renderer = createRenderer(canvas);
const random = createRandom(seed);
let game = createGameState(random);
let driveDir = 0;
let grabHeld = null;

function currentToolHint() {
  const tool = TOOLS.find((t) => t.id === input.selected);
  return tool ? tool.hint : '';
}

function nearestParticle(pos, maxDist) {
  let best = null, bestD = maxDist;
  for (const p of game.phys.particles) {
    if (p.removed || p.fixed) continue;
    const d = Math.hypot(p.x - pos.x, p.y - pos.y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

function spawnAt(kind, x, y) {
  const phys = game.phys;
  let body = null;
  if (kind === 'ball') body = spawnBall(phys, x, y);
  else if (kind === 'crate') body = spawnCrate(phys, x, y);
  else if (kind === 'wheel') body = spawnWheel(phys, x, y);
  else if (kind === 'car') { body = spawnCar(phys, x, y); game.challenges.tagCar(body); game.env.driveBodyId = body.id; }
  else if (kind === 'wrecker') body = spawnWrecker(phys, x, Math.max(70, y - 200));
  else if (kind === 'bomb') body = spawnBomb(phys, x, y);
  if (body) game.effects.dust(x, y, 4);
  return body;
}

const input = createInput(canvas, {
  onSpawn(kind, x, y) { spawnAt(kind, x, y); },
  onDragSpawn(kind, a, b) {
    if (kind === 'plank') spawnPlank(game.phys, a.x, a.y, b.x, b.y);
    else spawnRope(game.phys, a.x, a.y, b.x, b.y);
  },
  onGhost(kind, a, b) {
    if (kind === null) { game.ui.ghost = null; game.ui.gridSnap = false; return; }
    game.ui.ghost = { kind, x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    game.ui.gridSnap = true;
  },
  onGrabStart(pos) {
    const p = nearestParticle(pos, 46);
    if (p) { grabHeld = p; input.setGrabParticle(p); }
    return p;
  },
  onGrabMove(pos) {
    if (grabHeld) game.ui.grabLine = { x1: pos.x, y1: pos.y, x2: grabHeld.x, y2: grabHeld.y };
  },
  onGrabEnd() { grabHeld = null; game.ui.grabLine = null; },
  onErase(pos) {
    for (const body of [...game.phys.bodies]) {
      const c = game.phys.bodyCentre(body);
      if (Math.hypot(c.x - pos.x, c.y - pos.y) < 60) {
        game.effects.dust(c.x, c.y, 10);
        game.phys.removeBody(body);
        break;
      }
    }
  },
  onToggle(id) {
    if (id === 'wind') game.env.wind = game.env.wind > 0 ? 0 : 0.22;
    if (id === 'moon') game.env.moon = !game.env.moon;
  },
  onAction(id) {
    if (id === 'pause') { game.paused = !game.paused; game.ui.paused = game.paused; }
    if (id === 'clear') {
      game = createGameState(createRandom(seed));
      game.env.driveBodyId = 0;
    }
    if (id === 'reset') {
      const keepWind = game.env.wind, keepMoon = game.env.moon;
      game = createGameState(createRandom(seed));
      game.env.wind = keepWind; game.env.moon = keepMoon;
      buildStartingYard(game);
    }
  },
  onCursor(pos, selected) {
    game.ui.cursor = pos;
    game.ui.hintText = currentToolHint(selected);
    void selected;
  },
  onDrive(dir) {
    driveDir = dir;
    if (dir !== 0) {
      // Drive the most recent car: its id is the last car body placed.
      const cars = game.phys.bodies.filter((b) => b.kind === 'car');
      if (cars.length) game.env.driveBodyId = cars[cars.length - 1].id;
    }
  },
});

function drawFrame() {
  renderer.draw({
    phys: game.phys, yard: game.yard, challenges: game.challenges,
    effects: game.effects, env: game.env,
    ui: { ...game.ui, wind: game.env.wind > 0, moon: game.env.moon },
    selected: input.selected, tick: game.tick, score: game.score,
  });
}

if (shot) {
  stageShot(shot, game);
  // The staged tool matches the staged action, so the toolbar highlight
  // never contradicts what the shot shows (GRAB holding, ERASE aiming,
  // BOMB just blown). Interactive play always starts on BALL.
  input.selected = shot === '1' ? 'grab' : shot === '3' ? 'erase' : shot === '4' ? 'bomb' : 'ball';
  let painted = 0;
  const paint = () => {
    drawFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  buildStartingYard(game);
  let accumulator = 0;
  let last = performance.now();
  const MAX_FRAME = 0.25;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      if (grabHeld) holdParticleAt(grabHeld, input.mouse.x, input.mouse.y);
      stepGame(game, driveDir);
      accumulator -= STEP;
    }
    drawFrame();
  }
  requestAnimationFrame(frame);
}
