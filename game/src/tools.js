// CRUMBLE YARD — player tools.
// The toolbar spawns toys, grabs and throws them, pins rope ends, and
// erases. Placement previews (ghosts) and grid snapping make precise
// building possible; every spawn is a real simulated body.

import { makeBall, makeCrate, makePlank, makeRope, makeWheel, makeWreckingBall, makeCar } from './bodies.js';

export const TOOLS = [
  { id: 'ball', name: 'Ball', hint: 'Click to drop a bouncy ball' },
  { id: 'crate', name: 'Crate', hint: 'Click to drop a wooden crate' },
  { id: 'plank', name: 'Plank', hint: 'Drag to lay a plank' },
  { id: 'rope', name: 'Rope', hint: 'Drag from a pin point to hang a rope' },
  { id: 'wheel', name: 'Wheel', hint: 'Click to drop a rolling wheel' },
  { id: 'wrecker', name: 'Wrecker', hint: 'Click to hang a wrecking ball' },
  { id: 'car', name: 'Car', hint: 'Click to place a car' },
  { id: 'bomb', name: 'Bomb', hint: 'Click to detonate a blast' },
  { id: 'grab', name: 'Grab', hint: 'Drag toys, fling to throw' },
  { id: 'erase', name: 'Erase', hint: 'Click a toy to remove it' },
];

export function makeToolState() {
  return {
    active: 'ball',
    down: false,
    startX: 0, startY: 0,
    mouseX: 0, mouseY: 0,
    grab: null, // { body, constraint, particle }
    ghost: null,
    angleSnap: true,
  };
}

export function snap(value, grid) {
  return Math.round(value / grid) * grid;
}

// Where the toolbar may not spawn (the HUD strip at the top is DOM, the
// world itself starts below y=64 in screen space; the canvas is the world).
export function spawnBody(tool, world, bodies, x, y, opts) {
  const o = opts || {};
  let body = null;
  switch (tool) {
    case 'ball': body = makeBall(world, x, y, o.radius || 20, {}); break;
    case 'crate': body = makeCrate(world, x, y, o.size || 38, {}); break;
    case 'wheel': body = makeWheel(world, x, y, o.radius || 17, {}); break;
    case 'wrecker': body = makeWreckingBall(world, x, y - 190, 190, 30); break;
    case 'car': body = makeCar(world, x, y, {}); break;
    default: body = null; break;
  }
  if (body) bodies.push(body);
  return body;
}

export function spawnPlank(tool, world, bodies, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 24) return null;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const body = makePlank(world, (x1 + x2) / 2, (y1 + y2) / 2, Math.min(len, 320), angle, {});
  bodies.push(body);
  return body;
}

export function spawnRope(tool, world, bodies, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 30) return null;
  const body = makeRope(world, x1, y1, x2, y2, {});
  bodies.push(body);
  return body;
}

// Find the topmost body whose shape contains the point.
export function pickBody(bodies, x, y) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.kind === 'ball' || b.kind === 'wheel') {
      const p = b.particles[0];
      if (Math.hypot(x - p.x, y - p.y) <= (b.radius || 20) + 4) return b;
    } else if (b.kind === 'crate' || b.kind === 'carbody') {
      if (pointInQuad(x, y, b.particles)) return b;
    } else if (b.kind === 'car') {
      if (pointInQuad(x, y, b.chassis.particles)) return b;
      for (const w of b.wheels) {
        const p = w.particles[0];
        if (Math.hypot(x - p.x, y - p.y) <= w.radius + 4) return b;
      }
    } else if (b.kind === 'plank' || b.kind === 'rope') {
      for (let j = 0; j < b.particles.length - 1; j++) {
        const a = b.particles[j];
        const c = b.particles[j + 1];
        if (distToSegment(x, y, a, c) < 12) return b;
      }
    } else if (b.kind === 'wrecker') {
      const p = b.ball.particles[0];
      if (Math.hypot(x - p.x, y - p.y) <= b.radius + 4) return b;
    }
  }
  return null;
}

function pointInQuad(x, y, pts) {
  // Convex quad: same-side test on all four edges.
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 4];
    const cross = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

function distToSegment(x, y, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 0.0001;
  let t = ((x - a.x) * dx + (y - a.y) * dy) / len2;
  t = t < 0 ? 0 : (t > 1 ? 1 : t);
  const cx = a.x + dx * t;
  const cy = a.y + dy * t;
  return Math.hypot(x - cx, y - cy);
}

export function eraseBody(world, bodies, body) {
  const idx = bodies.indexOf(body);
  if (idx === -1) return false;
  world.removeBody(body.particles, body.constraints);
  bodies.splice(idx, 1);
  return true;
}

// Grab: pin the nearest particle of the body to the cursor with a soft link.
export function startGrab(world, body, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of body.particles) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (!best) return null;
  const anchor = { x: x, y: y, px: x, py: y, invMass: 0, r: 0, friction: 0, group: -1 };
  const c = world.addConstraint(anchor, best, 0.35, 'pin', 0);
  return { body: body, constraint: c, anchor: anchor, particle: best };
}

export function moveGrab(grab, x, y) {
  grab.anchor.x = x;
  grab.anchor.y = y;
  grab.anchor.px = x;
  grab.anchor.py = y;
}

export function endGrab(world, grab) {
  if (!grab) return;
  const idx = world.constraints.indexOf(grab.constraint);
  if (idx !== -1) world.constraints.splice(idx, 1);
}
