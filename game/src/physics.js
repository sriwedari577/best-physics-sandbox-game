// Verlet (position-based) physics: particles, breakable links and static
// segments. No DOM, no randomness here — a caller that wants a scatter uses
// its own seeded RNG. Bodies are groups of particles joined by links; the
// builder owns what each group means, this file only moves and collides them.

import { DAMPING, ITERATIONS, WORLD } from './config.js';

export function createPhysics() {
  const particles = [];
  const links = [];
  const segments = [];
  const bodies = [];
  let nextBodyId = 1;

  function addParticle(x, y, radius, mass, opts = {}) {
    const p = {
      x, y, px: x, py: y, r: radius,
      invMass: opts.fixed ? 0 : 1 / (mass || 1),
      fixed: !!opts.fixed, kind: opts.kind || 'part',
      bodyId: 0, gravityScale: opts.gravityScale ?? 1,
      windScale: opts.windScale ?? 1, trail: [],
    };
    particles.push(p);
    return p;
  }

  function addLink(a, b, opts = {}) {
    const link = {
      a, b, rest: opts.rest ?? Math.hypot(a.x - b.x, a.y - b.y),
      breakAt: opts.breakAt ?? 0, broken: false, kind: opts.kind || 'link',
    };
    links.push(link);
    return link;
  }

  function addSegment(x1, y1, x2, y2, opts = {}) {
    const seg = { x1, y1, x2, y2, kind: opts.kind || 'ground', friction: opts.friction ?? 0.25 };
    segments.push(seg);
    return seg;
  }

  function addBody(kind, parts, linkList, opts = {}) {
    const body = {
      id: nextBodyId++, kind, particles: parts, links: linkList,
      home: parts.map((p) => ({ x: p.x, y: p.y })),
      label: opts.label || kind, born: opts.born ?? 0, dead: false,
    };
    for (const p of parts) p.bodyId = body.id;
    bodies.push(body);
    return body;
  }

  function removeBody(body) {
    body.dead = true;
    for (const p of body.particles) p.removed = true;
    for (const l of body.links) l.broken = true;
    const pi = particles.findIndex((p) => p.bodyId === body.id);
    // Particles are kept in place but flagged; compaction happens in step().
    void pi;
  }

  function compact() {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      if (particles[i].removed) particles.splice(i, 1);
    }
    for (let i = bodies.length - 1; i >= 0; i -= 1) {
      if (bodies[i].dead) bodies.splice(i, 1);
    }
  }

  function collideParticleSegment(p, seg, applyFriction = true) {
    const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = seg.x1 + dx * t, cy = seg.y1 + dy * t;
    let ox = p.x - cx, oy = p.y - cy;
    let dist = Math.hypot(ox, oy);
    if (dist >= p.r) return false;
    // Anti-tunnel: a particle that crossed the segment since last tick is put
    // back on the side it came from, one radius off the surface.
    const prevDx = p.px - cx, prevDy = p.py - cy;
    const prevSide = (prevDx * -dy + prevDy * dx) >= 0 ? 1 : -1;
    if (dist < 0.0001) { ox = -dy; oy = dx; dist = Math.hypot(ox, oy); }
    const nx = ox / dist, ny = oy / dist;
    const side = (nx * -dy + ny * dx) >= 0 ? 1 : -1;
    let fx = nx, fy = ny;
    if (side !== prevSide && Math.hypot(p.px - p.x, p.py - p.y) > 2) {
      fx = prevSide >= 0 ? -dy / Math.hypot(dx, dy) : dy / Math.hypot(dx, dy);
      fy = prevSide >= 0 ? dx / Math.hypot(dx, dy) : -dx / Math.hypot(dx, dy);
    }
    p.x = cx + fx * (p.r + 0.1);
    p.y = cy + fy * (p.r + 0.1);
    // Friction (once per tick, not once per solver iteration — applied
    // 12 times a tick it killed every slide and the car's drive):
    // drag the previous position so sliding bodies slow down instead of
    // skating forever.
    if (applyFriction) {
      const vx = p.x - p.px, vy = p.y - p.py;
      const tx = -fy, ty = fx;
      const tangent = vx * tx + vy * ty;
      p.px = p.x - (vx - tangent * seg.friction * tx) * 0.98;
      p.py = p.y - (vy - tangent * seg.friction * ty) * 0.98;
    }
    return true;
  }

  function solveLinks() {
    for (const link of links) {
      if (link.broken) continue;
      const { a, b } = link;
      if (a.removed || b.removed) { link.broken = true; continue; }
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (link.breakAt > 0 && dist > link.rest * link.breakAt) { link.broken = true; continue; }
      const diff = (dist - link.rest) / dist;
      const wa = a.invMass, wb = b.invMass, sum = wa + wb;
      if (sum === 0) continue;
      const corr = diff * 0.9;
      a.x += dx * corr * (wa / sum);
      a.y += dy * corr * (wa / sum);
      b.x -= dx * corr * (wb / sum);
      b.y -= dy * corr * (wb / sum);
    }
  }

  function solveCollisions(applyFriction = true) {
    // Particle-particle: circles push apart, weighted by inverse mass.
    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      if (a.removed || a.fixed) continue;
      for (let j = i + 1; j < particles.length; j += 1) {
        const b = particles[j];
        if (b.removed) continue;
        if (a.bodyId !== 0 && a.bodyId === b.bodyId) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const dist = Math.sqrt(d2);
        const nx = dx / dist, ny = dy / dist;
        const overlap = (min - dist) * 0.5;
        const wa = a.invMass, wb = b.invMass, sum = wa + wb;
        if (sum === 0) continue;
        a.x -= nx * overlap * 2 * (wa / sum);
        a.y -= ny * overlap * 2 * (wa / sum);
        b.x += nx * overlap * 2 * (wb / sum);
        b.y += ny * overlap * 2 * (wb / sum);
      }
    }
    for (const p of particles) {
      if (p.removed) continue;
      for (const seg of segments) collideParticleSegment(p, seg, applyFriction);
      // World walls and floor.
      if (p.x - p.r < WORLD.leftWall) p.x = WORLD.leftWall + p.r;
      if (p.x + p.r > WORLD.rightWall) p.x = WORLD.rightWall - p.r;
      if (p.y - p.r < WORLD.top + 2) p.y = WORLD.top + 2 + p.r;
      if (p.y + p.r > WORLD.groundY) {
        p.y = WORLD.groundY - p.r;
        if (applyFriction) p.px += (p.x - p.px) * 0.12; // ground friction
      }
    }
  }

  /** One fixed tick. env: { gravity, wind, drive } — drive is -1/0/1. */
  function step(env, tick) {
    const g = env.gravity, wind = env.wind || 0;
    for (const p of particles) {
      if (p.removed || p.fixed) continue;
      const vx = (p.x - p.px) * DAMPING, vy = (p.y - p.py) * DAMPING;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * p.windScale;
      p.y += vy + g * p.gravityScale;
    }
    if (env.drive && env.driveBodyId) {
      for (const p of particles) {
        if (p.bodyId === env.driveBodyId && p.kind === 'wheel') {
          p.x += env.drive * 0.55;
        }
      }
    }
    for (let i = 0; i < ITERATIONS; i += 1) {
      solveLinks();
      solveCollisions(i === 0);
    }
    compact();
    void tick;
  }

  function bodyCentre(body) {
    let x = 0, y = 0, n = 0;
    for (const p of body.particles) { if (!p.removed) { x += p.x; y += p.y; n += 1; } }
    return n ? { x: x / n, y: y / n } : { x: 0, y: 0 };
  }

  function bodyMaxDisplacement(body) {
    let max = 0;
    for (let i = 0; i < body.particles.length; i += 1) {
      const p = body.particles[i];
      if (p.removed) { max = Math.max(max, 999); continue; }
      max = Math.max(max, Math.hypot(p.x - body.home[i].x, p.y - body.home[i].y));
    }
    return max;
  }

  function brokenFraction(body) {
    if (!body.links.length) return 0;
    let broken = 0;
    for (const l of body.links) if (l.broken) broken += 1;
    return broken / body.links.length;
  }

  return {
    particles, links, segments, bodies,
    addParticle, addLink, addSegment, addBody, removeBody, step,
    bodyCentre, bodyMaxDisplacement, brokenFraction, collideParticleSegment,
  };
}
