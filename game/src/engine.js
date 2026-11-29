// CRUMBLE YARD — position-based dynamics engine.
// A small, deterministic verlet engine: particles, distance constraints,
// static segments, circle collisions and breakable links. No randomness
// inside the solver; every effect that needs chance takes a seeded RNG.

export function makeParticle(x, y, invMass, radius, friction) {
  return {
    x: x, y: y, px: x, py: y,
    invMass: invMass, r: radius, friction: friction === undefined ? 0.35 : friction,
    group: 0,
  };
}

export class World {
  constructor(gravityY, rng) {
    this.gravityY = gravityY;
    this.rng = rng;
    this.particles = [];
    this.constraints = [];
    this.segments = [];
    this.events = [];
    this.time = 0;
    this.shake = 0;
    this.iterations = 10;
    this.substeps = 3;
    this.bodySeq = 1;
  }

  // Tag a body's particles and constraints with one shared id, so the
  // body-contact pass can tell bodies apart (and tell joined bodies,
  // like a car chassis and its wheels, from merely touching ones).
  tagBody(particles, constraints) {
    const id = this.bodySeq++;
    for (const p of particles) p.body = id;
    for (const c of constraints) c.body = id;
    return id;
  }

  addParticle(p) {
    p.group = this.particles.length;
    this.particles.push(p);
    return p;
  }

  // kind: 'link' | 'edge' | 'brace' | 'rope' | 'axle' | 'pin'
  // breakStrain: 0 = unbreakable, otherwise the fractional stretch that snaps it.
  addConstraint(a, b, stiffness, kind, breakStrain) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const c = {
      a: a, b: b,
      rest: Math.sqrt(dx * dx + dy * dy),
      stiffness: stiffness,
      kind: kind || 'link',
      breakStrain: breakStrain || 0,
      broken: false,
      strain: 0,
    };
    this.constraints.push(c);
    return c;
  }

  addSegment(x1, y1, x2, y2, friction) {
    const s = { x1: x1, y1: y1, x2: x2, y2: y2, friction: friction === undefined ? 0.5 : friction };
    this.segments.push(s);
    return s;
  }

  pinTo(p, x, y) {
    return this.addConstraint({ x: x, y: y, px: x, py: y, invMass: 0, r: 0, friction: 0, group: -1 }, p, 1, 'pin', 0);
  }

  step(dt) {
    const contactData = this.buildContactData();
    const sub = this.substeps;
    const h = dt / sub;
    for (let s = 0; s < sub; s++) {
      this.integrate(h);
      for (let i = 0; i < this.iterations; i++) {
        this.solveConstraints();
        this.solveSegments();
        this.solveParticlePairs(contactData.joined);
      }
      // Contacts once per substep, after the constraint loop: a contact
      // correction is positional and must not become velocity, so the
      // previous position moves with it (see contactPair).
      this.solveBodyContacts(contactData);
    }
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
  }

  integrate(h) {
    const g = this.gravityY * h * h;
    const damping = 0.999;
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      const vx = (p.x - p.px) * damping;
      const vy = (p.y - p.py) * damping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + g;
    }
  }

  solveConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const a = c.a;
      const b = c.b;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
      const diff = (dist - c.rest) / dist;
      c.strain = Math.abs(dist - c.rest) / c.rest;
      if (c.breakStrain > 0 && c.strain > c.breakStrain) {
        c.broken = true;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        this.events.push({ type: 'break', x: mx, y: my, power: Math.min(1, c.strain * 3) });
        continue;
      }
      const w = a.invMass + b.invMass;
      if (w === 0) continue;
      const k = c.stiffness * diff;
      const ox = dx * k;
      const oy = dy * k;
      const aw = a.invMass / w;
      const bw = b.invMass / w;
      a.x += ox * aw;
      a.y += oy * aw;
      b.x -= ox * bw;
      b.y -= oy * bw;
    }
  }

  solveSegments() {
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      for (const s of this.segments) {
        const dx = s.x2 - s.x1;
        const dy = s.y2 - s.y1;
        const len2 = dx * dx + dy * dy || 0.0001;
        let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
        t = t < 0 ? 0 : (t > 1 ? 1 : t);
        const cx = s.x1 + dx * t;
        const cy = s.y1 + dy * t;
        // Anti-tunnel: a fast body can jump clean past the segment in one
        // constraint pass, landing farther than its radius away on the far
        // side, where the radial push below never reaches it. If the
        // particle crossed the segment's plane since its previous position
        // (both projections inside the span), snap it back to the side it
        // came from, resting a radius off the surface.
        const segLen = Math.sqrt(len2);
        const nnx = -dy / segLen;
        const nny = dx / segLen;
        const sdCurr = (p.x - cx) * nnx + (p.y - cy) * nny;
        const tPrev = ((p.px - s.x1) * dx + (p.py - s.y1) * dy) / len2;
        if (t > 0 && t < 1 && tPrev > 0 && tPrev < 1) {
          const cxP = s.x1 + dx * tPrev;
          const cyP = s.y1 + dy * tPrev;
          const sdPrev = (p.px - cxP) * nnx + (p.py - cyP) * nny;
          if (sdPrev !== 0 && sdCurr !== 0 && ((sdPrev < 0) !== (sdCurr < 0))) {
            const side = sdPrev < 0 ? -1 : 1;
            const ox = p.x;
            const oy = p.y;
            p.x = cx + nnx * side * p.r;
            p.y = cy + nny * side * p.r;
            p.px += p.x - ox;
            p.py += p.y - oy;
            continue;
          }
        }
        let nx = p.x - cx;
        let ny = p.y - cy;
        const d = Math.sqrt(nx * nx + ny * ny);
        if (d < p.r) {
          if (d < 0.0001) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
          const push = p.r - d;
          const impact = Math.abs((p.x - p.px) * nx + (p.y - p.py) * ny);
          p.x += nx * push;
          p.y += ny * push;
          // Friction: drag the previous position toward the contact along the surface.
          const tx = -ny;
          const ty = nx;
          const vt = (p.x - p.px) * tx + (p.y - p.py) * ty;
          const f = s.friction * p.friction;
          p.px += tx * vt * f * 0.5;
          p.py += ty * vt * f * 0.5;
          if (impact > 3.2) {
            this.events.push({ type: 'impact', x: cx, y: cy, power: Math.min(1, impact / 14) });
          }
        }
      }
    }
  }

  solveParticlePairs(joined) {
    // Uniform grid so the pair pass stays cheap when the yard fills up.
    const cell = 28;
    const grid = new Map();
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const key = Math.floor(p.x / cell) + ':' + Math.floor(p.y / cell);
      let arr = grid.get(key);
      if (!arr) { arr = []; grid.set(key, arr); }
      arr.push(i);
    }
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      const gx = Math.floor(a.x / cell);
      const gy = Math.floor(a.y / cell);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const arr = grid.get((gx + ox) + ':' + (gy + oy));
          if (!arr) continue;
          for (const j of arr) {
            if (j <= i) continue;
            const b = ps[j];
            // Particles of one body, or of bodies joined by a link (car
            // chassis and wheels, wrecker chain and ball), rest close
            // together by design: the pair solver must not shove them
            // apart, or the linkage shakes itself to pieces.
            if (a.body && b.body) {
              if (a.body === b.body) continue;
              if (joined && joined.has(a.body + '|' + b.body)) continue;
            }
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const rr = a.r + b.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const push = (rr - d) / 2;
            const w = a.invMass + b.invMass;
            if (w === 0) continue;
            const aw = a.invMass / w;
            const bw = b.invMass / w;
            a.x -= nx * push * 2 * aw;
            a.y -= ny * push * 2 * aw;
            b.x += nx * push * 2 * bw;
            b.y += ny * push * 2 * bw;
          }
        }
      }
    }
  }

  // Grouping for the body-contact pass, built once per step (bodies only
  // spawn or vanish between frames, never mid-step).
  buildContactData() {
    const byBody = new Map();
    for (const p of this.particles) {
      if (!p.body) continue;
      let rec = byBody.get(p.body);
      if (!rec) {
        rec = { particles: [], edges: [] };
        byBody.set(p.body, rec);
      }
      rec.particles.push(p);
    }
    for (const c of this.constraints) {
      if (c.broken || !c.body) continue;
      if (c.kind !== 'edge' && c.kind !== 'link') continue;
      const rec = byBody.get(c.body);
      if (rec) rec.edges.push(c);
    }
    const joined = new Set();
    for (const c of this.constraints) {
      if (c.broken || c.body) continue;
      const ga = c.a.body;
      const gb = c.b.body;
      if (ga && gb && ga !== gb) {
        joined.add(ga + '|' + gb);
        joined.add(gb + '|' + ga);
      }
    }
    return { list: [...byBody.entries()], joined: joined };
  }

  // Body-vs-body contact: a particle of one body may not sink through a
  // solid edge (crate side, plank) of another body. Without this, stacked
  // crates balance corner-on-corner and any tower falls over on its own.
  // Bodies joined by an untagged link (car axles, the wrecker chain) are
  // exempt, as are rope links, which are not solid edges. The correction
  // is split between the particle and the edge by inverse mass and capped
  // per substep, and it runs once per substep after the constraint loop,
  // so it cannot ratchet bodies apart the way an uncapped push inside the
  // iteration loop would.
  solveBodyContacts(data) {
    const list = data.list;
    const joined = data.joined;
    for (const [, rec] of list) {
      for (const p of rec.particles) { p._pushX = 0; p._pushY = 0; }
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const idA = list[i][0];
        const idB = list[j][0];
        if (joined.has(idA + '|' + idB)) continue;
        const A = list[i][1];
        const B = list[j][1];
        let aMinX = 1e9, aMinY = 1e9, aMaxX = -1e9, aMaxY = -1e9;
        for (const p of A.particles) {
          if (p.x < aMinX) aMinX = p.x;
          if (p.y < aMinY) aMinY = p.y;
          if (p.x > aMaxX) aMaxX = p.x;
          if (p.y > aMaxY) aMaxY = p.y;
        }
        let bMinX = 1e9, bMinY = 1e9, bMaxX = -1e9, bMaxY = -1e9;
        for (const p of B.particles) {
          if (p.x < bMinX) bMinX = p.x;
          if (p.y < bMinY) bMinY = p.y;
          if (p.x > bMaxX) bMaxX = p.x;
          if (p.y > bMaxY) bMaxY = p.y;
        }
        if (aMaxX + 12 < bMinX || bMaxX + 12 < aMinX ||
            aMaxY + 12 < bMinY || bMaxY + 12 < aMinY) continue;
        this.contactPair(A, B);
        this.contactPair(B, A);
      }
    }
  }

  contactPair(A, B) {
    const MAX_PUSH = 5;
    for (const p of A.particles) {
      if (p.invMass === 0) continue;
      for (const e of B.edges) {
        const ax = e.a.x;
        const ay = e.a.y;
        const dx = e.b.x - ax;
        const dy = e.b.y - ay;
        const len2 = dx * dx + dy * dy || 0.0001;
        let t = ((p.x - ax) * dx + (p.y - ay) * dy) / len2;
        t = t < 0 ? 0 : (t > 1 ? 1 : t);
        const cx = ax + dx * t;
        const cy = ay + dy * t;
        let nx = p.x - cx;
        let ny = p.y - cy;
        const d = Math.sqrt(nx * nx + ny * ny);
        const minD = p.r + 2;
        if (d >= minD) continue;
        if (d < 0.0001) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
        let push = minD - d;
        const wa = e.a.invMass;
        const wb = e.b.invMass;
        const wEdge = (1 - t) * (1 - t) * wa + t * t * wb;
        const pShare = wEdge === 0 ? 1 : p.invMass / (p.invMass + wEdge);
        let mx = nx * push * pShare;
        let my = ny * push * pShare;
        // Cap this particle's total contact push per substep.
        const accX = p._pushX + mx;
        const accY = p._pushY + my;
        const accLen = Math.sqrt(accX * accX + accY * accY);
        if (accLen > MAX_PUSH) {
          const scale = Math.max(0, (MAX_PUSH - Math.sqrt(p._pushX * p._pushX + p._pushY * p._pushY)) / (Math.sqrt(mx * mx + my * my) || 1));
          mx *= scale;
          my *= scale;
          push *= scale;
        }
        if (mx === 0 && my === 0) continue;
        p._pushX += mx;
        p._pushY += my;
        // Move the position only: like the segment solver, the push
        // cancels the velocity that drove the penetration, which is what
        // lets a resting stack hold its weight instead of sinking.
        p.x += mx;
        p.y += my;
        const rem = push * (1 - pShare);
        const aFrac = (1 - t) * wa;
        const bFrac = t * wb;
        const fSum = aFrac + bFrac;
        if (fSum > 0 && rem !== 0) {
          const amx = -nx * rem * (aFrac / fSum);
          const amy = -ny * rem * (aFrac / fSum);
          const bmx = -nx * rem * (bFrac / fSum);
          const bmy = -ny * rem * (bFrac / fSum);
          e.a.x += amx; e.a.y += amy;
          e.b.x += bmx; e.b.y += bmy;
        }
        // Friction: drag the previous position toward the contact.
        const tx = -ny;
        const ty = nx;
        const vt = (p.x - p.px) * tx + (p.y - p.py) * ty;
        p.px += tx * vt * 0.3;
        p.py += ty * vt * 0.3;
      }
    }
  }

  // Radial blast: throws particles outward, snaps weak links, kicks up shake.
  explode(x, y, radius, power) {
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d > radius) continue;
      const fall = 1 - d / radius;
      // Cap the kick: beyond ~14 px per tick a body outruns the segment
      // solver's catch radius and tunnels through the floor.
      const kick = Math.min(14, power * fall);
      const nx = dx / d;
      const ny = dy / d;
      p.px -= nx * kick;
      p.py -= ny * kick;
    }
    for (const c of this.constraints) {
      if (c.broken || c.breakStrain === 0) continue;
      const mx = (c.a.x + c.b.x) / 2;
      const my = (c.a.y + c.b.y) / 2;
      const d = Math.sqrt((mx - x) * (mx - x) + (my - y) * (my - y));
      if (d < radius * 0.8) {
        c.broken = true;
        this.events.push({ type: 'break', x: mx, y: my, power: 1 });
      }
    }
    this.events.push({ type: 'blast', x: x, y: y, power: 1 });
    this.shake = Math.max(this.shake, 1);
  }

  removeBody(particles, constraints) {
    const pset = new Set(particles);
    this.particles = this.particles.filter((p) => !pset.has(p));
    const cset = new Set(constraints);
    this.constraints = this.constraints.filter((c) => !cset.has(c));
  }
}
