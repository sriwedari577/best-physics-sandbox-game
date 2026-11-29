// Visual effects only: dust puffs, blast rings, sparks and motion trails.
// Effects never touch the physics; they are seeded from the same RNG in staged
// shots so a re-capture draws the same frame.

export function createEffects(random) {
  const puffs = [];
  const rings = [];
  const sparks = [];

  function dust(x, y, count, spread = 60) {
    for (let i = 0; i < count; i += 1) {
      puffs.push({
        x, y,
        vx: random.range(-1.6, 1.6), vy: random.range(-2.4, -0.4),
        life: random.range(24, 60), maxLife: 60,
        size: random.range(8, 22),
      });
    }
  }

  function blastRing(x, y) {
    rings.push({ x, y, r: 12, life: 26, maxLife: 26 });
  }

  function blastSparks(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const speed = random.range(2, 7);
      sparks.push({
        x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 1,
        life: random.range(14, 34), maxLife: 34,
      });
    }
  }

  function step() {
    for (let i = puffs.length - 1; i >= 0; i -= 1) {
      const p = puffs[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.02; p.life -= 1;
      if (p.life <= 0) puffs.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const r = rings[i];
      r.r += 11; r.life -= 1;
      if (r.life <= 0) rings.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life -= 1;
      if (s.life <= 0) sparks.splice(i, 1);
    }
  }

  function clear() {
    puffs.length = 0; rings.length = 0; sparks.length = 0;
  }

  return { puffs, rings, sparks, dust, blastRing, blastSparks, step, clear };
}
