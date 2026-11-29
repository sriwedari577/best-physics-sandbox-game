// CRUMBLE YARD — boot, game loop, input and HUD wiring.
// Interactive play runs on a fixed timestep; ?shot=N builds one staged
// scene synchronously and renders it once, so screenshots are exact.

import { World } from './engine.js';
import { makeRng } from './rng.js';
import { buildArena, makeTower, makeCar, makeBall, makeCrate } from './bodies.js';
import { makeFx, spawnEffects, updateFx, renderWorld, drawLabel } from './render.js';
import { TOOLS, makeToolState, spawnBody, spawnPlank, spawnRope, pickBody, eraseBody, startGrab, moveGrab, endGrab, snap } from './tools.js';
import { CHALLENGES, makeChallengeState, scoreChallenge, challengeBanner } from './challenges.js';
import { buildStage } from './stages.js';

const W = 1280;
const H = 800;
const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const world = new World(900, rng);
const bodies = [];
const fx = makeFx();
const tools = makeToolState();
const groundY = buildArena(world, W, H);

let stageInfo = null;
let challenge = CHALLENGES[0];
let challengeState = makeChallengeState(challenge.id);

if (shotParam) {
  const shot = Number(shotParam);
  stageInfo = buildStage(shot, world, bodies, fx, seed);
  if (stageInfo.tool) tools.active = stageInfo.tool;
  const found = CHALLENGES.find((c) => c.id === stageInfo.challengeId);
  if (found) {
    challenge = found;
    challengeState = makeChallengeState(challenge.id);
    scoreChallenge(challengeState, bodies, world, challenge);
  }
  renderFrame();
} else {
  // Default free-play yard: a tower to break, a car to drive, toys to throw.
  const tower = makeTower(world, 430, groundY, rng);
  for (const b of tower) { b.tag = 'tower'; bodies.push(b); }
  bodies.push(makeCar(world, 1010, groundY - 128, {}));
  bodies.push(makeBall(world, 180, groundY - 20, 20, {}));
  bodies.push(makeCrate(world, 1080, groundY - 20, 38, {}));
  buildToolbar();
  buildChallengeSelect();
  requestAnimationFrame(loop);
  updateHud();
}

function renderFrame() {
  ctx.clearRect(0, 0, W, H);
  const ghost = tools.ghost || (stageInfo && stageInfo.ghost) || null;
  renderWorld(ctx, world, bodies, fx, { groundY: groundY, rng: rng, ghost: ghost, dragLine: tools.dragLine });
  drawDecor();
  if (stageInfo) {
    for (const label of stageInfo.labels || []) {
      drawLabel(ctx, label.x, label.y, label.text, { size: 24 });
    }
  }
  drawBanner();
}

function drawDecor() {
  // Challenge markers, drawn as game UI on the canvas.
  if (challenge.id === 'topple') {
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 80, 58, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(60, challenge.lineY);
    ctx.lineTo(W - 60, challenge.lineY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(232, 80, 58, 0.9)';
    ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KNOCK BLOCKS BELOW THIS LINE', 70, challenge.lineY - 8);
    ctx.restore();
  } else if (challenge.id === 'flight') {
    ctx.save();
    const fx0 = challenge.lineX;
    ctx.strokeStyle = '#7a4d1e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx0, groundY - 120);
    ctx.lineTo(fx0, groundY);
    ctx.stroke();
    ctx.fillStyle = '#e8503a';
    ctx.beginPath();
    ctx.moveTo(fx0, groundY - 120);
    ctx.lineTo(fx0 + 46, groundY - 108);
    ctx.lineTo(fx0, groundY - 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a3a42';
    ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FINISH', fx0, groundY - 130);
    ctx.restore();
  }
}

function drawBanner() {
  const el = document.getElementById('banner');
  if (!el) return;
  if (stageInfo) {
    el.innerHTML = '<b>' + stageInfo.banner + '</b><span>' + (stageInfo.sub || '') + '</span>';
  } else {
    el.innerHTML = '<b>' + challengeBanner(challengeState, challenge) + '</b><span>' + challenge.goal + '</span>';
  }
}

// ---------- HUD ----------

function buildToolbar() {
  const bar = document.getElementById('toolbar');
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = tool.id;
    btn.textContent = tool.name;
    btn.title = tool.hint;
    btn.addEventListener('click', () => selectTool(tool.id));
    bar.appendChild(btn);
  }
  const extra = document.createElement('div');
  extra.className = 'tool-spacer';
  bar.appendChild(extra);
  const actions = [
    ['pause', 'Pause', togglePause],
    ['gravity', 'Moon gravity', toggleGravity],
    ['wind', 'Wind: off', toggleWind],
    ['clear', 'Clear', clearYard],
    ['reset', 'Reset', resetScene],
  ];
  for (const [id, label, fn] of actions) {
    const btn = document.createElement('button');
    btn.className = 'tool action';
    btn.id = 'btn-' + id;
    btn.textContent = label;
    btn.addEventListener('click', fn);
    bar.appendChild(btn);
  }
  selectTool(tools.active);
}

function selectTool(id) {
  tools.active = id;
  document.querySelectorAll('#toolbar .tool').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === id);
  });
  const tool = TOOLS.find((t) => t.id === id);
  const hint = document.getElementById('hint');
  if (hint && tool) hint.textContent = tool.hint;
}

function buildChallengeSelect() {
  const sel = document.getElementById('challenge');
  for (const c of CHALLENGES) {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    sel.appendChild(opt);
  }
  sel.value = challenge.id;
  sel.addEventListener('change', () => {
    challenge = CHALLENGES.find((c) => c.id === sel.value);
    challengeState = makeChallengeState(challenge.id);
    updateHud();
  });
}

let paused = false;
let moonGravity = false;
let windOn = false;

function togglePause() {
  paused = !paused;
  const btn = document.getElementById('btn-pause');
  if (btn) btn.textContent = paused ? 'Resume' : 'Pause';
}

function toggleGravity() {
  moonGravity = !moonGravity;
  world.gravityY = moonGravity ? 320 : 900;
  const btn = document.getElementById('btn-gravity');
  if (btn) btn.textContent = moonGravity ? 'Earth gravity' : 'Moon gravity';
}

function toggleWind() {
  windOn = !windOn;
  const btn = document.getElementById('btn-wind');
  if (btn) btn.textContent = windOn ? 'Wind: on' : 'Wind: off';
}

function clearYard() {
  for (const b of [...bodies]) {
    world.removeBody(b.particles, b.constraints);
  }
  bodies.length = 0;
  fx.length = 0;
}

function resetScene() {
  clearYard();
  const tower = makeTower(world, 430, groundY, rng);
  for (const b of tower) { b.tag = 'tower'; bodies.push(b); }
  bodies.push(makeCar(world, 1010, groundY - 128, {}));
  bodies.push(makeBall(world, 180, groundY - 20, 20, {}));
  bodies.push(makeCrate(world, 1080, groundY - 20, 38, {}));
  challengeState = makeChallengeState(challenge.id);
  updateHud();
}

function updateHud() {
  const bar = document.getElementById('progress');
  if (bar) bar.style.width = Math.round(challengeState.progress * 100) + '%';
  const stars = document.getElementById('stars');
  if (stars) stars.textContent = '★'.repeat(challengeState.stars) + '☆'.repeat(3 - challengeState.stars);
  const pct = document.getElementById('pct');
  if (pct) pct.textContent = Math.round(challengeState.progress * 100) + '%';
  drawBanner();
}

// ---------- Input ----------

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointerdown', (evt) => {
  const p = canvasPos(evt);
  tools.down = true;
  tools.startX = p.x;
  tools.startY = p.y;
  tools.mouseX = p.x;
  tools.mouseY = p.y;
  if (tools.active === 'grab') {
    const body = pickBody(bodies, p.x, p.y);
    if (body) tools.grab = startGrab(world, body, p.x, p.y);
  } else if (tools.active === 'erase') {
    const body = pickBody(bodies, p.x, p.y);
    if (body) eraseBody(world, bodies, body);
  } else if (tools.active === 'bomb') {
    world.explode(p.x, p.y, 170, 26);
  }
  canvas.setPointerCapture(evt.pointerId);
});

canvas.addEventListener('pointermove', (evt) => {
  const p = canvasPos(evt);
  tools.mouseX = p.x;
  tools.mouseY = p.y;
  if (tools.grab) {
    moveGrab(tools.grab, p.x, p.y);
    tools.dragLine = { x1: tools.grab.particle.x, y1: tools.grab.particle.y, x2: p.x, y2: p.y };
  } else if (tools.down && (tools.active === 'plank' || tools.active === 'rope')) {
    const x1 = snap(tools.startX, 10);
    const y1 = snap(tools.startY, 10);
    const x2 = snap(p.x, 10);
    const y2 = snap(p.y, 10);
    if (tools.active === 'plank') {
      tools.ghost = { kind: 'plank', x1: x1, y1: y1, x2: x2, y2: y2 };
    } else {
      tools.ghost = { kind: 'plank', x1: x1, y1: y1, x2: x2, y2: y2 };
    }
  } else if (tools.down && ['ball', 'crate', 'wheel'].includes(tools.active)) {
    const size = tools.active === 'ball' ? 20 : (tools.active === 'wheel' ? 17 : 38);
    tools.ghost = { kind: tools.active === 'crate' ? 'crate' : tools.active, x: snap(p.x, 10), y: snap(p.y, 10), radius: size, size: size };
  }
});

canvas.addEventListener('pointerup', (evt) => {
  const p = canvasPos(evt);
  if (tools.grab) {
    endGrab(world, tools.grab);
    tools.grab = null;
    tools.dragLine = null;
  } else if (tools.down && tools.active === 'plank') {
    spawnPlank('plank', world, bodies, snap(tools.startX, 10), snap(tools.startY, 10), snap(p.x, 10), snap(p.y, 10));
  } else if (tools.down && tools.active === 'rope') {
    spawnRope('rope', world, bodies, tools.startX, tools.startY, p.x, p.y);
  } else if (tools.down && ['ball', 'crate', 'wheel', 'wrecker', 'car'].includes(tools.active)) {
    spawnBody(tools.active, world, bodies, snap(p.x, 10), snap(p.y, 10), {});
  }
  tools.down = false;
  tools.ghost = null;
});

window.addEventListener('keydown', (evt) => {
  if (evt.key >= '1' && evt.key <= '9') {
    const tool = TOOLS[Number(evt.key) - 1];
    if (tool) selectTool(tool.id);
  } else if (evt.key === '0') {
    selectTool(TOOLS[9].id);
  } else if (evt.key === ' ') {
    evt.preventDefault();
    togglePause();
  } else if (evt.key === 'g' || evt.key === 'G') toggleGravity();
  else if (evt.key === 'c' || evt.key === 'C') clearYard();
  else if (evt.key === 'r' || evt.key === 'R') resetScene();
});

// ---------- Loop ----------

let last = 0;
let acc = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (!last) last = t;
  let dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (paused) { renderFrame(); return; }
  acc += dt;
  const step = 1 / 60;
  let n = 0;
  while (acc >= step && n < 4) {
    if (windOn) {
      const push = Math.sin(world.time * 1.3) * 0.35;
      for (const p of world.particles) {
        if (p.invMass === 0) continue;
        p.px -= push * step * step * 900;
      }
    }
    world.step(step);
    spawnEffects(world, fx, rng);
    updateFx(fx, step);
    // Wheel spin follows rolling speed.
    for (const b of bodies) {
      if (b.kind === 'wheel') {
        const p = b.particles[0];
        b.spin = (b.spin || 0) + (p.x - p.px) / b.radius;
      } else if (b.kind === 'car') {
        for (const w of b.wheels) {
          const p = w.particles[0];
          w.spin = (w.spin || 0) + (p.x - p.px) / w.radius;
        }
      }
    }
    acc -= step;
    n++;
  }
  if (n === 4) acc = 0;
  scoreChallenge(challengeState, bodies, world, challenge);
  updateHud();
  renderFrame();
}

// Staged scenes also expose their HUD state for the screenshot page.
if (stageInfo) {
  buildToolbar();
  buildChallengeSelect();
  const sel = document.getElementById('challenge');
  if (sel && stageInfo.challengeId) sel.value = stageInfo.challengeId;
  updateHud();
  selectTool(tools.active);
}
