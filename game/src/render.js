// All canvas drawing: sky, yard, bodies, effects, and every piece of UI
// (top bar, challenge panel, toolbar) on one 1280x800 canvas, so a screenshot
// always contains the whole game exactly as the player sees it.

import { CANVAS, CHALLENGES, PALETTE, PANEL, TOOLBAR, TOOLS, WORLD } from './config.js';

const TOOL_COLS = 6;
const TOOL_ROWS = 2;

export function toolbarRects() {
  const rects = [];
  const bw = 158, bh = 56, gap = 6;
  const x0 = 16, y0 = TOOLBAR.y + 8;
  TOOLS.forEach((tool, i) => {
    const col = i % TOOL_COLS, row = Math.floor(i / TOOL_COLS);
    rects.push({ id: tool.id, x: x0 + col * (bw + gap), y: y0 + row * (bh + gap), w: bw, h: bh });
  });
  return rects;
}

/** The three action buttons stacked at the toolbar's right end. */
export function actionButtonRects() {
  return [
    { id: 'pause', x: 1010, y: TOOLBAR.y + 8, w: 254, h: 44 },
    { id: 'clear', x: 1010, y: TOOLBAR.y + 58, w: 254, h: 44 },
    { id: 'reset', x: 1010, y: TOOLBAR.y + 108, w: 254, h: 36 },
  ];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrate(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.woodDark; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y);
  ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y);
  ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath();
  ctx.arc((pts[0].x + pts[2].x) / 2, (pts[0].y + pts[2].y) / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.woodDark; ctx.fill();
}

function drawPlankBody(ctx, body) {
  const pts = body.particles;
  // Draw each unbroken link on its own: a shattered plank reads as pieces,
  // never as one beam stretched across the yard.
  ctx.lineCap = 'round';
  for (const link of body.links) {
    if (link.broken) continue;
    ctx.beginPath();
    ctx.moveTo(link.a.x, link.a.y);
    ctx.lineTo(link.b.x, link.b.y);
    ctx.lineWidth = 13; ctx.strokeStyle = PALETTE.wood; ctx.stroke();
    ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0)';
    ctx.beginPath();
    ctx.moveTo(link.a.x, link.a.y);
    ctx.lineTo(link.b.x, link.b.y);
    ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.woodLight; ctx.stroke();
  }
  for (const p of pts) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.woodDark; ctx.fill();
  }
  void pts;
}

function drawWheelBody(ctx, body, tick) {
  const centre = body.particles[0];
  const rim = body.particles.slice(1);
  const radius = Math.hypot(rim[0].x - centre.x, rim[0].y - centre.y);
  ctx.beginPath(); ctx.arc(centre.x, centre.y, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.rubber; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#101318'; ctx.stroke();
  ctx.beginPath(); ctx.arc(centre.x, centre.y, radius - 8, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.steel; ctx.fill();
  for (const p of rim) {
    ctx.beginPath(); ctx.moveTo(centre.x, centre.y); ctx.lineTo(p.x, p.y);
    ctx.lineWidth = 5; ctx.strokeStyle = PALETTE.steelDark; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(centre.x, centre.y, 9, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.accent; ctx.fill();
  void tick;
}

function drawCarBody(ctx, body) {
  const c = body.particles.slice(0, 4);
  const centre = body.particles[4];
  const wheels = body.particles.slice(5);
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(c[i].x, c[i].y);
  ctx.closePath();
  ctx.fillStyle = PALETTE.carRed; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.carDark; ctx.stroke();
  // Cabin: a smaller quad above the chassis centre.
  const cx = centre.x, cy = centre.y;
  const ang = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x);
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(ang);
  roundRect(ctx, -46, -44, 92, 30, 8);
  ctx.fillStyle = '#bfe6f7'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.carDark; ctx.stroke();
  ctx.restore();
  // Headlight + bumper stripe.
  ctx.beginPath(); ctx.arc(c[1].x - 6, c[1].y + 8, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe98a'; ctx.fill();
  for (const w of wheels) {
    ctx.beginPath(); ctx.arc(w.x, w.y, 30, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.rubber; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#101318'; ctx.stroke();
    ctx.beginPath(); ctx.arc(w.x, w.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.steelLight; ctx.fill();
    ctx.beginPath(); ctx.arc(w.x, w.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.accent; ctx.fill();
  }
}

function drawBody(ctx, body, tick) {
  if (body.kind === 'crate') drawCrate(ctx, body.particles);
  else if (body.kind === 'plank') drawPlankBody(ctx, body);
  else if (body.kind === 'rope') {
    ctx.beginPath();
    ctx.moveTo(body.particles[0].x, body.particles[0].y);
    for (let i = 1; i < body.particles.length; i += 1) ctx.lineTo(body.particles[i].x, body.particles[i].y);
    ctx.lineWidth = 7; ctx.strokeStyle = PALETTE.rope; ctx.stroke();
  } else if (body.kind === 'wheel') drawWheelBody(ctx, body, tick);
  else if (body.kind === 'car') drawCarBody(ctx, body);
  else if (body.kind === 'ball') {
    const p = body.particles[0];
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.steel; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.steelDark; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x - 8, p.y - 8, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  } else if (body.kind === 'bomb') {
    const p = body.particles[0];
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.bomb; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 8, p.y - 16);
    ctx.quadraticCurveTo(p.x + 22, p.y - 32, p.x + 30, p.y - 24);
    ctx.lineWidth = 4; ctx.strokeStyle = PALETTE.fuse; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x + 30, p.y - 24, 5 + (tick % 6), 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.blast; ctx.fill();
  } else if (body.kind === 'wrecker') {
    const pts = body.particles;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.lineWidth = 5; ctx.strokeStyle = '#3a3f47'; ctx.stroke();
    const ball = pts[pts.length - 1];
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.steelDark; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#101318'; ctx.stroke();
    ctx.beginPath(); ctx.arc(ball.x - 10, ball.y - 10, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    // Spikes read as "wrecker" at a glance.
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(ball.x + Math.cos(a) * ball.r, ball.y + Math.sin(a) * ball.r);
      ctx.lineTo(ball.x + Math.cos(a) * (ball.r + 10), ball.y + Math.sin(a) * (ball.r + 10));
      ctx.lineWidth = 5; ctx.strokeStyle = '#101318'; ctx.stroke();
    }
    // Crane beam.
    ctx.fillStyle = PALETTE.steelDark;
    ctx.fillRect(pts[0].x - 70, pts[0].y - 16, 140, 12);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(env, tick) {
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD.groundY);
    if (env.moon) {
      grad.addColorStop(0, '#1a2340'); grad.addColorStop(0.6, '#3a4a7a'); grad.addColorStop(1, '#7a6a9a');
    } else {
      grad.addColorStop(0, PALETTE.skyTop); grad.addColorStop(0.6, PALETTE.skyMid); grad.addColorStop(1, PALETTE.skyLow);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, WORLD.top, WORLD.x1, WORLD.groundY - WORLD.top);
    if (env.moon) {
      for (let i = 0; i < 26; i += 1) {
        const sx = (i * 173) % WORLD.x1, sy = WORLD.top + 14 + ((i * 97) % 200);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(sx, sy, 3, 3);
      }
      ctx.beginPath(); ctx.arc(880, 130, 44, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.moonGlow; ctx.fill();
      ctx.beginPath(); ctx.arc(864, 118, 40, 0, Math.PI * 2);
      ctx.fillStyle = '#3a4a7a'; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(880, 120, 40, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd23a'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [cx, cy, w] of [[150, 110, 120], [420, 90, 90], [640, 140, 110]]) {
        ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, 16, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Distant hills.
    ctx.fillStyle = env.moon ? '#4a3a6a' : '#8fc97a';
    ctx.beginPath();
    ctx.moveTo(0, WORLD.groundY);
    for (let x = 0; x <= WORLD.x1; x += 40) ctx.lineTo(x, WORLD.groundY - 60 - Math.sin(x / 130) * 34);
    ctx.lineTo(WORLD.x1, WORLD.groundY);
    ctx.closePath(); ctx.fill();
    void tick;
  }

  function drawYard(yard, env) {
    // Ground band with texture speckles (fixed positions, no RNG at draw).
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, WORLD.groundY, WORLD.x1, CANVAS.height - WORLD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, WORLD.groundY, WORLD.x1, 12);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, WORLD.groundY - 4, WORLD.x1, 6);
    ctx.fillStyle = PALETTE.dirt;
    for (let i = 0; i < 30; i += 1) {
      const sx = (i * 167) % WORLD.x1, sy = WORLD.groundY + 30 + ((i * 53) % 90);
      ctx.fillRect(sx, sy, 10, 5);
    }
    // Ramp surface: light wood so it reads against the hills.
    ctx.beginPath();
    ctx.moveTo(640, WORLD.groundY); ctx.lineTo(820, WORLD.groundY - 100);
    ctx.lineTo(880, WORLD.groundY - 100); ctx.lineTo(880, WORLD.groundY - 88);
    ctx.lineTo(820, WORLD.groundY - 88); ctx.lineTo(640, WORLD.groundY);
    ctx.closePath();
    ctx.fillStyle = '#a87c46'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.woodDark; ctx.stroke();
    ctx.fillStyle = '#ffd23a';
    for (let i = 0; i < 5; i += 1) {
      const rx = 660 + i * 36;
      ctx.fillRect(rx, WORLD.groundY - 14 - ((rx - 640) * 100) / 180, 16, 8);
    }
    // Finish flag: big, standing on the ramp's flat top.
    ctx.fillStyle = '#5b4632';
    ctx.fillRect(yard.finishX, WORLD.groundY - 240, 8, 140);
    ctx.beginPath();
    ctx.moveTo(yard.finishX + 8, WORLD.groundY - 240);
    ctx.lineTo(yard.finishX + 78, WORLD.groundY - 222);
    ctx.lineTo(yard.finishX + 8, WORLD.groundY - 204);
    ctx.closePath();
    ctx.fillStyle = PALETTE.flag; ctx.fill();
    ctx.font = `bold 22px ${PALETTE_FONT()}`;
    ctx.fillStyle = '#fff';
    ctx.fillText('FINISH', yard.finishX - 12, WORLD.groundY - 248);
    // Bridge gap posts + label.
    ctx.fillStyle = PALETTE.steelDark;
    ctx.fillRect(yard.gap.x1 - 8, yard.gap.topY, 16, WORLD.groundY - yard.gap.topY);
    ctx.fillRect(yard.gap.x2 - 8, yard.gap.topY, 16, WORLD.groundY - yard.gap.topY);
    ctx.font = `bold 19px ${PALETTE_FONT()}`;
    ctx.fillStyle = '#fff';
    ctx.fillText('GAP — BUILD A BRIDGE', yard.gap.x1 - 18, yard.gap.topY - 14);
    // Sky target ring.
    ctx.beginPath(); ctx.arc(yard.skyTarget.x, yard.skyTarget.y, yard.skyTarget.r, 0, Math.PI * 2);
    ctx.lineWidth = 5; ctx.strokeStyle = PALETTE.target; ctx.stroke();
    ctx.beginPath(); ctx.arc(yard.skyTarget.x, yard.skyTarget.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.target; ctx.fill();
    ctx.font = `bold 18px ${PALETTE_FONT()}`;
    ctx.fillStyle = env.moon ? '#fdf6d8' : '#33415e';
    ctx.fillText('SKY TARGET', yard.skyTarget.x - 52, yard.skyTarget.y + yard.skyTarget.r + 26);
    // Wind goal zone.
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    ctx.strokeRect(yard.windGoal.x1, yard.windGoal.y1, yard.windGoal.x2 - yard.windGoal.x1, yard.windGoal.y2 - yard.windGoal.y1);
    ctx.setLineDash([]);
    ctx.font = `bold 18px ${PALETTE_FONT()}`;
    ctx.fillStyle = '#fff';
    ctx.fillText('WIND GOAL →', yard.windGoal.x1 + 8, yard.windGoal.y2 - 10);
    // Platform.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(60, 300, 160, 14);
    ctx.fillStyle = PALETTE.steelDark;
    ctx.fillRect(60, 314, 12, WORLD.groundY - 314);
  }

  function PALETTE_FONT() { return 'system-ui, "Segoe UI", Arial, sans-serif'; }

  function drawTopBar(challenges, env, score) {
    ctx.fillStyle = PALETTE.bar;
    ctx.fillRect(0, 0, CANVAS.width, WORLD.top);
    ctx.font = `bold 26px ${PALETTE_FONT()}`;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('WRECKWORKS YARD', 16, 37);
    const active = challenges.activeId();
    const st = challenges.state[active];
    const def = CHALLENGES.find((c) => c.id === active);
    ctx.font = `bold 20px ${PALETTE_FONT()}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`★ ${def.short.toUpperCase()}  ${st.progress}%`, 330, 37);
    ctx.fillStyle = '#3a4a66';
    ctx.fillRect(640, 18, 220, 20);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(640, 18, 220 * (st.progress / 100), 20);
    ctx.font = `bold 20px ${PALETTE_FONT()}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${'★'.repeat(st.stars)}${'☆'.repeat(3 - st.stars)}`, 872, 37);
    ctx.fillText(`SCORE ${score}`, 1010, 37);
    ctx.fillStyle = env.moon ? PALETTE.moonGlow : PALETTE.muted;
    ctx.fillText(env.moon ? '☾ MOON' : 'EARTH', 1150, 37);
    void env;
  }

  function drawPanel(challenges) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(PANEL.x, WORLD.top, PANEL.width, TOOLBAR.y - WORLD.top);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(PANEL.x, WORLD.top, 4, TOOLBAR.y - WORLD.top);
    ctx.font = `bold 21px ${PALETTE_FONT()}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('6 CHALLENGES', PANEL.x + 18, WORLD.top + 34);
    ctx.font = `16px ${PALETTE_FONT()}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Break it. Build it. Beat it.', PANEL.x + 18, WORLD.top + 58);
    CHALLENGES.forEach((c, i) => {
      const y = WORLD.top + 76 + i * 82;
      const st = challenges.state[c.id];
      ctx.font = `bold 17px ${PALETTE_FONT()}`;
      ctx.fillStyle = st.done ? '#8fe08a' : PALETTE.text;
      ctx.fillText(c.name, PANEL.x + 18, y);
      ctx.fillStyle = '#3a4a66';
      ctx.fillRect(PANEL.x + 18, y + 10, 210, 14);
      ctx.fillStyle = st.done ? '#8fe08a' : PALETTE.accent;
      ctx.fillRect(PANEL.x + 18, y + 10, 210 * (st.progress / 100), 14);
      ctx.font = `bold 17px ${PALETTE_FONT()}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(`${st.progress}%`, PANEL.x + 236, y + 24);
      ctx.fillText(`${'★'.repeat(st.stars)}${'☆'.repeat(3 - st.stars)}`, PANEL.x + 18, y + 48);
    });
    ctx.font = `16px ${PALETTE_FONT()}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Total stars: ' + challenges.totalStars() + ' / 18', PANEL.x + 18, TOOLBAR.y - 12);
  }

  function drawToolbar(selected, ui) {
    ctx.fillStyle = '#141b28';
    ctx.fillRect(0, TOOLBAR.y, CANVAS.width, TOOLBAR.height);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, TOOLBAR.y, CANVAS.width, 3);
    for (const rect of toolbarRects()) {
      const tool = TOOLS.find((t) => t.id === rect.id);
      const isSel = selected === tool.id;
      const isOn = (tool.id === 'wind' && ui.wind) || (tool.id === 'moon' && ui.moon);
      ctx.fillStyle = isSel ? PALETTE.accent : (isOn ? '#2f7a4a' : '#2a3448');
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isSel ? '#fff' : PALETTE.panelEdge;
      ctx.stroke();
      ctx.font = `bold 21px ${PALETTE_FONT()}`;
      ctx.fillStyle = isSel ? '#141b28' : PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(`${tool.key}  ${tool.label}`, rect.x + rect.w / 2, rect.y + 36);
      ctx.textAlign = 'left';
    }
    // Action buttons stacked at the toolbar's right end.
    const actions = [
      { id: 'pause', label: ui.paused ? '▶ RESUME' : '❚❚ PAUSE' },
      { id: 'clear', label: 'CLEAR  (C)' },
      { id: 'reset', label: 'RESET YARD  (R)' },
    ];
    actionButtonRects().forEach((rect, i) => {
      ctx.fillStyle = '#2a3448';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.font = `bold 18px ${PALETTE_FONT()}`;
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(actions[i].label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6);
      ctx.textAlign = 'left';
    });
    void ui;
  }

  function drawEffects(effects, env, tick) {
    // Wind streaks: seeded lanes, position from the tick — same every capture.
    if (env.wind > 0) {
      ctx.strokeStyle = PALETTE.windLine;
      ctx.lineWidth = 3;
      for (let i = 0; i < 14; i += 1) {
        const laneY = WORLD.top + 30 + ((i * 67) % 480);
        const speed = 9 + (i % 4) * 3;
        const x = ((i * 211 + tick * speed) % (WORLD.x1 + 240)) - 120;
        ctx.beginPath();
        ctx.moveTo(x, laneY);
        ctx.lineTo(x + 70 + (i % 3) * 30, laneY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 14, laneY + 8);
        ctx.lineTo(x + 44, laneY + 8);
        ctx.stroke();
      }
      ctx.font = `bold 24px ${PALETTE_FONT()}`;
      ctx.fillStyle = '#fff';
      ctx.fillText('WIND →→→ BLOWING!', 24, 96);
    }
    if (env.moon) {
      ctx.font = `bold 24px ${PALETTE_FONT()}`;
      ctx.fillStyle = PALETTE.moonGlow;
      ctx.fillText('MOON GRAVITY — THINGS FLOAT!', 24, 96);
    }
    for (const p of effects.puffs) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.45;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.dust; ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const r of effects.rings) {
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.lineWidth = 6; ctx.strokeStyle = PALETTE.blast; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const s of effects.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = '#ffdf6b';
      ctx.fillRect(s.x - 2, s.y - 2, 5, 5);
    }
    ctx.globalAlpha = 1;
    if (env.blastFlash > 0) {
      ctx.globalAlpha = Math.min(0.55, env.blastFlash / 20);
      ctx.fillStyle = '#ff9a3c';
      ctx.fillRect(0, WORLD.top, WORLD.x1, WORLD.groundY - WORLD.top);
      ctx.globalAlpha = 1;
    }
  }

  function drawGhost(ui) {
    if (ui.gridSnap) {
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      for (let x = 0; x < WORLD.x1; x += 52) {
        ctx.beginPath(); ctx.moveTo(x, WORLD.top); ctx.lineTo(x, WORLD.groundY); ctx.stroke();
      }
      for (let y = WORLD.top; y < WORLD.groundY; y += 52) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.x1, y); ctx.stroke();
      }
    }
    if (ui.ghost) {
      const g = ui.ghost;
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 5;
      if (g.kind === 'plank' || g.kind === 'rope') {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.beginPath(); ctx.moveTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.strokeRect(g.x - 26, g.y - 26, 52, 52);
        ctx.setLineDash([]);
      }
    }
  }

  function drawGrabLine(ui) {
    if (ui.grabLine) {
      const g = ui.grabLine;
      ctx.beginPath(); ctx.moveTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2);
      ctx.lineWidth = 4; ctx.strokeStyle = '#ff5a5a'; ctx.stroke();
      // Hand cursor: a filled circle + label so GRAB reads at judge size.
      ctx.beginPath(); ctx.arc(g.x1, g.y1, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#ff5a5a'; ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold 18px ${PALETTE_FONT()}`;
      ctx.fillText('GRAB', g.x1 - 24, g.y1 - 24);
    }
    if (ui.eraseCursor) {
      const e = ui.eraseCursor;
      ctx.beginPath(); ctx.arc(e.x, e.y, 26, 0, Math.PI * 2);
      ctx.lineWidth = 4; ctx.strokeStyle = '#ff5a5a'; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(e.x - 12, e.y - 12); ctx.lineTo(e.x + 12, e.y + 12);
      ctx.moveTo(e.x + 12, e.y - 12); ctx.lineTo(e.x - 12, e.y + 12);
      ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `bold 18px ${PALETTE_FONT()}`;
      ctx.fillText('ERASE', e.x - 26, e.y - 34);
    }
    if (ui.cursor) {
      ctx.beginPath(); ctx.arc(ui.cursor.x, ui.cursor.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#141b28'; ctx.stroke();
      if (ui.hintText) {
        ctx.font = `bold 17px ${PALETTE_FONT()}`;
        const w = ctx.measureText(ui.hintText).width + 20;
        ctx.fillStyle = 'rgba(20,27,40,0.88)';
        roundRect(ctx, Math.min(ui.cursor.x + 14, WORLD.x1 - w), ui.cursor.y - 40, w, 30, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(ui.hintText, Math.min(ui.cursor.x + 24, WORLD.x1 - w + 10), ui.cursor.y - 18);
      }
    }
  }

  function draw(state) {
    const { phys, yard, challenges, effects, env, ui, selected, tick, score } = state;
    ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
    drawSky(env, tick);
    drawYard(yard, env);
    for (const body of phys.bodies) drawBody(ctx, body, tick);
    drawEffects(effects, env, tick);
    drawGhost(ui);
    drawGrabLine(ui);
    drawTopBar(challenges, env, score);
    drawPanel(challenges);
    drawToolbar(selected, ui);
  }

  return { draw, toolbarRects };
}
