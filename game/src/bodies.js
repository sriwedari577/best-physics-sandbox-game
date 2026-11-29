// CRUMBLE YARD — body factories.
// Every toy in the yard is a small group of engine particles plus the
// constraints that hold its shape. Each factory returns a body record:
// { kind, particles, constraints, draw hints, scoreValue }.

import { makeParticle } from './engine.js';

export function makeBall(world, x, y, radius, opts) {
  const o = opts || {};
  const p = makeParticle(x, y, o.invMass !== undefined ? o.invMass : 1 / (radius * radius * 0.02), radius, 0.25);
  world.addParticle(p);
  world.tagBody([p], []);
  return { kind: 'ball', particles: [p], constraints: [], radius: radius, color: o.color || '#e8503a', label: o.label || 'ball', scoreValue: 1, spin: 0 };
}

export function makeCrate(world, x, y, size, opts) {
  const o = opts || {};
  const h = size / 2;
  const inv = o.invMass !== undefined ? o.invMass : 0.55;
  const corners = [
    makeParticle(x - h, y - h, inv, 5, 0.55),
    makeParticle(x + h, y - h, inv, 5, 0.55),
    makeParticle(x + h, y + h, inv, 5, 0.55),
    makeParticle(x - h, y + h, inv, 5, 0.55),
  ];
  for (const p of corners) world.addParticle(p);
  const cs = [];
  const link = (a, b, k) => cs.push(world.addConstraint(corners[a], corners[b], 1, k || 'edge', 0));
  link(0, 1); link(1, 2); link(2, 3); link(3, 0);
  link(0, 2, 'brace'); link(1, 3, 'brace');
  world.tagBody(corners, cs);
  return { kind: 'crate', particles: corners, constraints: cs, size: size, color: o.color || '#c98a3d', label: o.label || 'crate', scoreValue: 2, planks: false };
}

export function makePlank(world, x, y, length, angle, opts) {
  const o = opts || {};
  const segs = o.segments || Math.max(3, Math.round(length / 26));
  const pts = [];
  const cs = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs - 0.5;
    const px = x + Math.cos(angle) * length * t;
    const py = y + Math.sin(angle) * length * t;
    const p = makeParticle(px, py, 0.5, 4, 0.6);
    world.addParticle(p);
    pts.push(p);
    if (i > 0) cs.push(world.addConstraint(pts[i - 1], p, 1, 'link', o.breakStrain !== undefined ? o.breakStrain : 0.22));
    if (i > 1) cs.push(world.addConstraint(pts[i - 2], p, 0.6, 'brace', o.breakStrain !== undefined ? o.breakStrain : 0.3));
  }
  world.tagBody(pts, cs);
  return { kind: 'plank', particles: pts, constraints: cs, length: length, color: o.color || '#a9743b', label: o.label || 'plank', scoreValue: 2, thickness: o.thickness || 9 };
}

export function makeRope(world, ax, ay, bx, by, opts) {
  const o = opts || {};
  const dist = Math.hypot(bx - ax, by - ay);
  const segs = o.segments || Math.max(4, Math.round(dist / 18));
  const pts = [];
  const cs = [];
  let prev = null;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = makeParticle(ax + (bx - ax) * t, ay + (by - ay) * t, i === 0 ? 0 : 0.8, 3, 0.2);
    world.addParticle(p);
    pts.push(p);
    if (prev) cs.push(world.addConstraint(prev, p, 1, 'rope', 0));
    prev = p;
  }
  world.tagBody(pts, cs);
  return { kind: 'rope', particles: pts, constraints: cs, color: '#3d3a44', label: o.label || 'rope', scoreValue: 1, anchor: pts[0] };
}

// A wheel: one rolling particle with a visible hub; rolls on segments.
export function makeWheel(world, x, y, radius, opts) {
  const o = opts || {};
  const p = makeParticle(x, y, 1 / (radius * radius * 0.015), radius, 0.08);
  world.addParticle(p);
  world.tagBody([p], []);
  return { kind: 'wheel', particles: [p], constraints: [], radius: radius, color: o.color || '#2e2a33', label: o.label || 'wheel', scoreValue: 2, spin: 0 };
}

// Wrecking ball: heavy ball hanging from a pinned chain.
export function makeWreckingBall(world, anchorX, anchorY, length, radius) {
  const rope = makeRope(world, anchorX, anchorY, anchorX, anchorY + length, { segments: 14 });
  const ball = makeBall(world, anchorX, anchorY + length + radius * 0.4, radius, { color: '#3a3a42', invMass: 0.012 });
  const end = rope.particles[rope.particles.length - 1];
  const link = world.addConstraint(end, ball.particles[0], 1, 'axle', 0);
  // Swing it: give the ball a sideways shove through its previous position.
  ball.particles[0].px -= 14;
  return { kind: 'wrecker', particles: rope.particles.concat(ball.particles), constraints: rope.constraints.concat([link]), radius: radius, color: '#3a3a42', label: 'wrecking ball', scoreValue: 3, ball: ball };
}

// A simple car: chassis box + two wheels joined by axle links.
export function makeCar(world, x, y, opts) {
  const o = opts || {};
  const chassis = makeCrate(world, x, y - 16, 52, { color: o.color || '#3f7fd9', invMass: 0.35 });
  chassis.kind = 'carbody';
  chassis.label = 'car';
  const w1 = makeWheel(world, x - 18, y + 8, 13, {});
  const w2 = makeWheel(world, x + 18, y + 8, 13, {});
  const links = [
    world.addConstraint(chassis.particles[3], w1.particles[0], 1, 'axle', 0),
    world.addConstraint(chassis.particles[2], w2.particles[0], 1, 'axle', 0),
    world.addConstraint(chassis.particles[0], w1.particles[0], 1, 'axle', 0),
    world.addConstraint(chassis.particles[1], w2.particles[0], 1, 'axle', 0),
    // Cross-braces triangulate the linkage so the chassis cannot shear
    // sideways and flip the car on flat ground.
    world.addConstraint(chassis.particles[0], w2.particles[0], 1, 'axle', 0),
    world.addConstraint(chassis.particles[1], w1.particles[0], 1, 'axle', 0),
  ];
  const parts = [chassis, w1, w2];
  return {
    kind: 'car', particles: parts.flatMap((b) => b.particles),
    constraints: parts.flatMap((b) => b.constraints).concat(links),
    label: 'car', scoreValue: 4, chassis: chassis, wheels: [w1, w2],
  };
}

// A stacked tower of crates and planks, the yard's favourite thing to break.
export function makeTower(world, x, groundY, rng) {
  const bodies = [];
  const floors = 4;
  for (let f = 0; f < floors; f++) {
    const y = groundY - 17 - f * 46;
    const offset = f % 2 === 0 ? 0 : 14;
    bodies.push(makeCrate(world, x - 24 + offset, y, 34, {}));
    bodies.push(makeCrate(world, x + 24 - offset, y, 34, {}));
    const plank = makePlank(world, x, y - 24, 96, 0, { segments: 4 });
    bodies.push(plank);
  }
  bodies.push(makeCrate(world, x, groundY - 17 - floors * 46 - 12, 30, { color: '#e8503a' }));
  // A flag on top: a pinned rope with a light ball, so "toppled" reads clearly.
  const flagRope = makeRope(world, x, groundY - 17 - floors * 46 - 30, x, groundY - 17 - floors * 46 - 58, { segments: 3 });
  bodies.push(flagRope);
  return bodies;
}

// Static yard furniture: ground, ramps, platforms, walls.
export function buildArena(world, width, height) {
  const groundY = height - 90;
  world.addSegment(-80, groundY, width + 80, groundY, 0.6);
  world.addSegment(-80, groundY + 200, width + 80, groundY + 200, 0.6);
  // Left wall and right wall keep the toys in frame.
  world.addSegment(8, -200, 8, groundY, 0.4);
  world.addSegment(width - 8, -200, width - 8, groundY, 0.4);
  // A sturdy ramp on the right for the car run.
  world.addSegment(width - 330, groundY, width - 170, groundY - 120, 0.25);
  world.addSegment(width - 170, groundY - 120, width - 120, groundY - 120, 0.4);
  // A mid platform on the left for stacking (kept clear of the tower site).
  world.addSegment(120, groundY - 150, 290, groundY - 150, 0.5);
  return groundY;
}
