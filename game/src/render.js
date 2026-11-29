// CRUMBLE YARD — canvas rendering.
// Procedural materials (wood grain, metal, rubber), dust and sparks,
// screen shake, and the yard backdrop. Nothing here is an image asset:
// every pixel is drawn from the simulation state.

export function makeFx() {
  return [];
}

export function spawnEffects(world, fx, rng) {
  for (const ev of world.events) {
    if (ev.type === 'break') {
      const n = 6 + Math.floor(rng() * 6);
      for (let i = 0; i < n; i++) {
        fx.push({
          kind: 'debris', x: ev.x, y: ev.y,
          vx: (rng() - 0.5) * 220, vy: -rng() * 190,
          life: 0.7 + rng() * 0.5, age: 0, size: 3 + rng() * 5,
          rot: rng() * Math.PI, vr: (rng() - 0.5) * 12,
          color: rng() < 0.5 ? '#a9743b' : '#8a5a28',
        });
      }
      fx.push({ kind: 'dust', x: ev.x, y: ev.y, vx: 0, vy: -20, life: 0.9, age: 0, size: 26 * ev.power + 10, rot: 0, vr: 0, color: '#d8cbb2' });
    } else if (ev.type === 'impact') {
      if (ev.power < 0.35) continue;
      const n = 2 + Math.floor(rng() * 4);
      for (let i = 0; i < n; i++) {
        fx.push({
          kind: 'spark', x: ev.x, y: ev.y,
          vx: (rng() - 0.5) * 260, vy: -rng() * 220,
          life: 0.3 + rng() * 0.25, age: 0, size: 2 + rng() * 2,
          rot: 0, vr: 0, color: '#ffd23a',
        });
      }
    } else if (ev.type === 'blast') {
      fx.push({ kind: 'ring', x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.45, age: 0, size: 12, rot: 0, vr: 0, color: '#ff9a3d' });
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rng() * 0.3;
        fx.push({
          kind: 'debris', x: ev.x, y: ev.y,
          vx: Math.cos(a) * (160 + rng() * 200), vy: Math.sin(a) * (160 + rng() * 200) - 60,
          life: 0.8 + rng() * 0.4, age: 0, size: 3 + rng() * 5,
          rot: rng() * Math.PI, vr: (rng() - 0.5) * 16,
          color: rng() < 0.5 ? '#5a5a64' : '#e8503a',
        });
      }
    }
  }
  world.events.length = 0;
}

export function updateFx(fx, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.age += dt;
    if (f.age >= f.life) { fx.splice(i, 1); continue; }
    if (f.kind === 'debris' || f.kind === 'spark') {
      f.vy += 520 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
    } else if (f.kind === 'dust') {
      f.size += 34 * dt;
      f.y -= 12 * dt;
    } else if (f.kind === 'ring') {
      f.size += 420 * dt;
    }
  }
}

function drawSky(ctx, w, h, rngSeed) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(0.62, '#bfe6f7');
  sky.addColorStop(1, '#eaf7ee');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Sun with a soft halo.
  ctx.save();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1090, 96, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
  ctx.beginPath();
  ctx.arc(1090, 96, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Clouds: fixed puffs, placed from the seed so the backdrop never moves.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const clouds = [[150, 90, 90], [420, 60, 120], [700, 110, 80], [950, 180, 100], [240, 190, 70]];
  for (const [cx, cy, cw] of clouds) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw * 0.5, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.28, cy + 8, cw * 0.32, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.28, cy + 8, cw * 0.32, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#9dc98f';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(220, 470, 460, 545);
  ctx.quadraticCurveTo(700, 610, 900, 540);
  ctx.quadraticCurveTo(1100, 480, 1280, 555);
  ctx.lineTo(1280, 710);
  ctx.lineTo(0, 710);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#86b878';
  ctx.beginPath();
  ctx.moveTo(0, 610);
  ctx.quadraticCurveTo(320, 540, 640, 600);
  ctx.quadraticCurveTo(960, 650, 1280, 590);
  ctx.lineTo(1280, 710);
  ctx.lineTo(0, 710);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, w, groundY) {
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(0, groundY, w, 710 - groundY + 120);
  ctx.fillStyle = '#8fae5c';
  ctx.fillRect(0, groundY, w, 14);
  ctx.fillStyle = '#7d9c4e';
  for (let x = 20; x < w; x += 46) {
    ctx.fillRect(x, groundY + 2, 18, 5);
  }
  // Dirt speckle.
  ctx.fillStyle = '#6b4c2a';
  for (let x = 12; x < w; x += 34) {
    const y = groundY + 30 + ((x * 37) % 60);
    ctx.fillRect(x, y, 10, 4);
  }
}

function strokeWoodGrain(ctx, pts, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mx + 2, my - 2, b.x, b.y);
  }
  ctx.stroke();
}

function drawCrate(ctx, body) {
  const p = body.particles;
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#7a4d1e';
  ctx.stroke();
  // Plank seams and corner nails.
  ctx.beginPath();
  ctx.moveTo((p[0].x + p[3].x) / 2, (p[0].y + p[3].y) / 2);
  ctx.lineTo((p[1].x + p[2].x) / 2, (p[1].y + p[2].y) / 2);
  ctx.strokeStyle = 'rgba(122,77,30,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5d3a14';
  for (const q of p) {
    ctx.beginPath();
    ctx.arc(q.x, q.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlank(ctx, body) {
  // Draw each unbroken link on its own: a plank whose links snap reads as
  // separate pieces, never as one beam stretched across the yard.
  const t = body.thickness || 9;
  ctx.lineCap = 'round';
  const links = (body.constraints || []).filter((c) => c.kind === 'link' && !c.broken);
  for (const c of links) {
    const pts = [c.a, c.b];
    ctx.beginPath();
    ctx.moveTo(c.a.x, c.a.y);
    ctx.lineTo(c.b.x, c.b.y);
    ctx.strokeStyle = '#7a4d1e';
    ctx.lineWidth = t + 4;
    ctx.stroke();
    ctx.strokeStyle = body.color;
    ctx.lineWidth = t;
    ctx.stroke();
    strokeWoodGrain(ctx, pts, 'rgba(122,77,30,0.6)');
  }
}

function drawRope(ctx, body) {
  const pts = body.particles;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.strokeStyle = body.color;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawBall(ctx, body) {
  const p = body.particles[0];
  const r = body.radius;
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, body.color);
  g.addColorStop(1, shade(body.color, -34));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.stroke();
  // Shine dot.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(p.x - r * 0.38, p.y - r * 0.42, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheel(ctx, body) {
  const p = body.particles[0];
  const r = body.radius;
  ctx.fillStyle = '#242129';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d3a44';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // Spokes rotate with the stored spin.
  const spin = body.spin || 0;
  ctx.strokeStyle = '#c8c8d0';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * r * 0.6, p.y + Math.sin(a) * r * 0.6);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8e8ee';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCar(ctx, body) {
  const ch = body.chassis;
  const p = ch.particles;
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  ctx.fillStyle = '#3f7fd9';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1d4e96';
  ctx.stroke();
  // Cabin: a smaller quad riding the top edge.
  const topMidX = (p[0].x + p[1].x) / 2;
  const topMidY = (p[0].y + p[1].y) / 2;
  const cx = topMidX;
  const cy = topMidY - 13;
  ctx.fillStyle = '#9fd4f5';
  ctx.beginPath();
  ctx.moveTo(cx - 16, topMidY - 1);
  ctx.lineTo(cx - 11, cy);
  ctx.lineTo(cx + 11, cy);
  ctx.lineTo(cx + 16, topMidY - 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1d4e96';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const w of body.wheels) drawWheel(ctx, w);
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

export function drawBody(ctx, body) {
  switch (body.kind) {
    case 'crate': drawCrate(ctx, body); break;
    case 'plank': drawPlank(ctx, body); break;
    case 'rope': drawRope(ctx, body); break;
    case 'ball': drawBall(ctx, body); break;
    case 'wheel': drawWheel(ctx, body); break;
    case 'car': drawCar(ctx, body); break;
    case 'carbody': drawCrate(ctx, body); break;
    case 'wrecker': {
      // Chain first, then the heavy ball.
      const chainPts = body.particles.slice(0, body.particles.length - 1);
      drawRope(ctx, { particles: chainPts, color: '#3d3a44' });
      drawBall(ctx, body.ball);
      break;
    }
    default: {
      if (body.particles.length === 1) drawBall(ctx, body);
      break;
    }
  }
}

function drawSegments(ctx, world) {
  for (const s of world.segments) {
    const isGround = s.y2 === s.y1 && s.y1 > 600;
    ctx.lineCap = 'round';
    if (isGround) continue; // The ground strip is drawn by drawGround.
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.strokeStyle = '#6f6a72';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#b9b4bd';
    ctx.lineWidth = 6;
    ctx.stroke();
    // Hazard chevrons on ramps: short yellow ticks along the segment.
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    const ticks = Math.floor(len / 34);
    ctx.strokeStyle = '#f2c230';
    ctx.lineWidth = 3;
    for (let i = 1; i < ticks; i++) {
      const t = i / ticks;
      const x = s.x1 + (s.x2 - s.x1) * t;
      const y = s.y1 + (s.y2 - s.y1) * t;
      ctx.beginPath();
      ctx.moveTo(x - 5, y - 5);
      ctx.lineTo(x + 5, y + 5);
      ctx.stroke();
    }
  }
}

function drawFx(ctx, fx) {
  for (const f of fx) {
    const t = 1 - f.age / f.life;
    if (f.kind === 'debris') {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.fillStyle = f.color;
      ctx.fillRect(-f.size / 2, -f.size / 3, f.size, f.size * 0.66);
      ctx.restore();
    } else if (f.kind === 'spark') {
      ctx.globalAlpha = t;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = f.size;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x - f.vx * 0.03, f.y - f.vy * 0.03);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.kind === 'dust') {
      ctx.globalAlpha = t * 0.45;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.kind === 'ring') {
      ctx.globalAlpha = t * 0.8;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 5 * t + 1;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawLabel(ctx, x, y, text, opts) {
  const o = opts || {};
  ctx.save();
  ctx.font = (o.bold === false ? '' : 'bold ') + (o.size || 26) + 'px Trebuchet MS, Verdana, sans-serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = o.bg || 'rgba(20, 18, 30, 0.82)';
  roundRect(ctx, x - w / 2, y - (o.size || 26) * 0.72, w, (o.size || 26) * 1.5, 9);
  ctx.fill();
  ctx.fillStyle = o.color || '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderWorld(ctx, world, bodies, fx, opts) {
  const o = opts || {};
  const W = 1280;
  const H = 800;
  ctx.save();
  if (world.shake > 0.02) {
    const mag = world.shake * 7;
    const sx = (o.rng ? o.rng() - 0.5 : 0) * mag;
    const sy = (o.rng ? o.rng() - 0.5 : 0) * mag;
    ctx.translate(sx, sy);
  }
  drawSky(ctx, W, H);
  drawGround(ctx, W, o.groundY !== undefined ? o.groundY : 710);
  drawSegments(ctx, world);
  for (const b of bodies) drawBody(ctx, b);
  drawFx(ctx, fx);
  if (o.ghost) drawGhost(ctx, o.ghost);
  if (o.dragLine) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(o.dragLine.x1, o.dragLine.y1);
    ctx.lineTo(o.dragLine.x2, o.dragLine.y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawGhost(ctx, ghost) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  if (ghost.kind === 'plank') {
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.strokeStyle = '#ffd23a';
    ctx.lineWidth = 9;
    ctx.stroke();
  } else if (ghost.kind === 'ball' || ghost.kind === 'wheel') {
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, ghost.radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd23a';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (ghost.kind === 'crate') {
    const h = ghost.size / 2;
    ctx.strokeRect(ghost.x - h, ghost.y - h, ghost.size, ghost.size);
  }
  ctx.restore();
}
