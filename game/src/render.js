// Everything the eye sees: the night stadium, the striped pitch, the players,
// the ball with its shadow and trail, the scoreboard, and the title, goal and
// full-time screens. All art is painted on canvas — no image files exist.

import {
  AWAY, BALL_R, CANVAS_H, CANVAS_W, GOAL, HOME, PALETTE, PITCH, PLAYER_R,
} from './config.js';
import { mulberry32 } from './random.js';

const FONT = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
const BODY_FONT = "'Helvetica Neue', Arial, sans-serif";

// The crowd is seeded once so every load — and every screenshot — looks the same.
const crowdDots = [];
const skyline = [];
{
  const rng = mulberry32(20261207);
  // Top and bottom stands.
  for (let y = 84; y <= 122; y += 13) {
    for (let x = 16; x < CANVAS_W - 10; x += 15) {
      crowdDots.push({ x: x + rng() * 6, y: y + rng() * 4, c: crowdColor(rng), ph: rng() * Math.PI * 2 });
    }
  }
  for (let y = 706; y <= 786; y += 13) {
    for (let x = 16; x < CANVAS_W - 10; x += 15) {
      crowdDots.push({ x: x + rng() * 6, y: y + rng() * 4, c: crowdColor(rng), ph: rng() * Math.PI * 2 });
    }
  }
  // Side stands, kept clear of the goal mouths.
  const goalTop = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2 - 24;
  const goalBottom = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2 + 24;
  for (let y = 150; y <= 680; y += 15) {
    if (y > goalTop && y < goalBottom) continue;
    for (let x = 18; x <= 82; x += 15) {
      crowdDots.push({ x: x + rng() * 6, y: y + rng() * 4, c: crowdColor(rng), ph: rng() * Math.PI * 2 });
    }
    for (let x = CANVAS_W - 82; x <= CANVAS_W - 18; x += 15) {
      crowdDots.push({ x: x + rng() * 6, y: y + rng() * 4, c: crowdColor(rng), ph: rng() * Math.PI * 2 });
    }
  }
  // City skyline behind the stadium.
  let x = -10;
  while (x < CANVAS_W + 10) {
    const w = 34 + rng() * 66;
    const h = 22 + rng() * 52;
    const windows = [];
    const rows = Math.floor(h / 14);
    const cols = Math.floor(w / 12);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.32) windows.push({ dx: 5 + c * 12, dy: 6 + r * 14 });
      }
    }
    skyline.push({ x, w, h, windows, lit: rng() < 0.5 });
    x += w + 4 + rng() * 10;
  }
}

function crowdColor(rng) {
  const palette = ['#ffd23f', '#ff5d8f', '#19b8d6', '#f4f6ff', '#ff8a3d', '#7CFC9A', '#c9a7ff', '#ff6b6b'];
  return palette[Math.floor(rng() * palette.length)];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndStands(ctx, world, now) {
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  const starRng = mulberry32(7);
  for (let i = 0; i < 60; i++) {
    const sx = starRng() * CANVAS_W;
    const sy = starRng() * 70;
    ctx.globalAlpha = 0.25 + starRng() * 0.5;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // City skyline.
  for (const b of skyline) {
    ctx.fillStyle = b.lit ? '#1a2148' : '#121736';
    ctx.fillRect(b.x, 78 - b.h, b.w, b.h);
    ctx.fillStyle = 'rgba(255,214,120,0.85)';
    for (const win of b.windows) ctx.fillRect(b.x + win.dx, 78 - b.h + win.dy, 4, 6);
  }

  // Floodlight pylons at the four corners, glowing.
  for (const [fx, fy] of [[60, 60], [CANVAS_W - 60, 60], [60, CANVAS_H - 60], [CANVAS_W - 60, CANVAS_H - 60]]) {
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 90);
    glow.addColorStop(0, 'rgba(255,244,200,0.5)');
    glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 90, fy - 90, 180, 180);
    ctx.fillStyle = '#e8ecff';
    ctx.fillRect(fx - 14, fy - 6, 28, 12);
    ctx.fillStyle = '#3a4470';
    ctx.fillRect(fx - 2, fy + 6, 4, 26);
  }

  // Stands: dark bowls ringing the pitch.
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 78, CANVAS_W, 52);
  ctx.fillRect(0, 698, CANVAS_W, 102);
  ctx.fillRect(0, 130, 88, 568);
  ctx.fillRect(CANVAS_W - 88, 130, 88, 568);
  ctx.strokeStyle = PALETTE.standEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 78, CANVAS_W, 52);
  ctx.strokeRect(0, 698, CANVAS_W, 102);

  // The crowd: dots that bounce higher as the excitement rises.
  const excite = world.crowd;
  for (const d of crowdDots) {
    const bounce = Math.max(0, Math.sin(now / 260 + d.ph)) * excite * 5;
    ctx.fillStyle = d.c;
    ctx.globalAlpha = 0.75 + excite * 0.25;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // A soft floodlight wash across the middle.
  const wash = ctx.createRadialGradient(
    PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 60,
    PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 640,
  );
  wash.addColorStop(0, 'rgba(255,255,220,0.10)');
  wash.addColorStop(1, 'rgba(255,255,220,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  ctx.strokeStyle = PALETTE.pitchLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.pitchLine;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty and six-yard boxes, both ends.
  for (const dir of [1, -1]) {
    const edgeX = dir > 0 ? PITCH.x : PITCH.x + PITCH.w;
    const x0 = dir > 0 ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(x0, PITCH.y + PITCH.h / 2 - 130, 150, 260);
    const sx0 = dir > 0 ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx0, PITCH.y + PITCH.h / 2 - 78, 62, 156);
    // Penalty spot and arc.
    ctx.beginPath();
    ctx.arc(edgeX + dir * 104, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const arcX = edgeX + dir * 104;
    ctx.arc(arcX, PITCH.y + PITCH.h / 2, 62, dir > 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, dir > 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2], [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.h / 2;
  for (const dir of [1, -1]) {
    const outerX = dir > 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    const innerX = dir > 0 ? PITCH.x : PITCH.x + PITCH.w;
    // Net: pale mesh inside the goal box.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(outerX, innerX), midY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let y = midY - GOAL.mouth / 2; y <= midY + GOAL.mouth / 2; y += 10) {
      ctx.beginPath();
      ctx.moveTo(Math.min(outerX, innerX), y);
      ctx.lineTo(Math.max(outerX, innerX), y);
      ctx.stroke();
    }
    for (let x = Math.min(outerX, innerX); x <= Math.max(outerX, innerX); x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, midY - GOAL.mouth / 2);
      ctx.lineTo(x, midY + GOAL.mouth / 2);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = GOAL.post;
    ctx.beginPath();
    ctx.moveTo(innerX, midY - GOAL.mouth / 2);
    ctx.lineTo(outerX, midY - GOAL.mouth / 2);
    ctx.lineTo(outerX, midY + GOAL.mouth / 2);
    ctx.lineTo(innerX, midY + GOAL.mouth / 2);
    ctx.stroke();
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  // Motion trail.
  for (let i = 0; i < world.trail.length; i++) {
    const t = world.trail[i];
    ctx.globalAlpha = (i / world.trail.length) * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_R * (0.4 + (i / world.trail.length) * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Shadow on the grass shrinks as the ball rises.
  const shadowScale = Math.max(0.45, 1 - ball.z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, BALL_R * shadowScale * 1.2, (BALL_R * shadowScale) / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by z.
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2733';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 5, by + 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 4, by - 5, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function keeperShirt(team) {
  return team === HOME ? '#8e44ad' : '#e74c3c';
}

function drawPlayers(ctx, world, now) {
  // Draw in y order so nearer players overlap farther ones.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const hop = p.flash > 0 ? Math.abs(Math.sin(now / 130)) * 14 * p.flash : 0;
    const py = p.y - hop;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, PLAYER_R, PLAYER_R / 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: gold ring and marker.
    if (p === world.controlled && world.phase === 'play') {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, py, PLAYER_R + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(p.x, py - PLAYER_R - 22);
      ctx.lineTo(p.x - 7, py - PLAYER_R - 32);
      ctx.lineTo(p.x + 7, py - PLAYER_R - 32);
      ctx.closePath();
      ctx.fill();
    }
    // Body: shirt circle, shorts, head.
    const shirt = p.slot === 0 ? keeperShirt(p.team) : p.team.shirt;
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.arc(p.x, py, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.team.shirtDark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Chest stripe in the team's dark shade.
    ctx.strokeStyle = p.team.shirtDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - PLAYER_R + 4, py - 2);
    ctx.lineTo(p.x + PLAYER_R - 4, py - 2);
    ctx.stroke();
    // Head.
    ctx.fillStyle = p.team.skin[p.number % p.team.skin.length];
    ctx.beginPath();
    ctx.arc(p.x, py - PLAYER_R - 4, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 13px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, py + 1);
    // Shot-charge ring while the human winds up.
    if (p === world.controlled && world.charging) {
      const frac = world.charge / 0.9;
      ctx.strokeStyle = frac > 0.75 ? '#ff5d5d' : PALETTE.gold;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, py, PLAYER_R + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawConfetti(ctx, world) {
  for (const c of world.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  // Scoreboard, top centre.
  const bw = 460;
  const bx = (CANVAS_W - bw) / 2;
  const by = 6;
  ctx.fillStyle = PALETTE.hudBg;
  rr(ctx, bx, by, bw, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, bx, by, bw, 64, 12);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = HOME.shirt;
  ctx.fillText(HOME.short, bx + 52, by + 22);
  ctx.fillStyle = AWAY.shirt;
  ctx.fillText(AWAY.short, bx + bw - 52, by + 22);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`${world.scoreHome} — ${world.scoreAway}`, bx + bw / 2, by + 24);
  ctx.font = `15px ${BODY_FONT}`;
  ctx.fillStyle = world.goldenGoal ? PALETTE.gold : PALETTE.muted;
  ctx.fillText(world.goldenGoal ? '★ GOLDEN GOAL ★' : `⏱ ${world.clockText()}`, bx + bw / 2, by + 50);

  // Bottom-left: sprint stamina.
  const me = world.controlled;
  ctx.fillStyle = PALETTE.hudBg;
  rr(ctx, 12, CANVAS_H - 46, 210, 34, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 11px ${BODY_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SPRINT  (SHIFT)', 22, CANVAS_H - 34);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 22, CANVAS_H - 26, 190, 8, 4);
  ctx.fill();
  ctx.fillStyle = me.stamina > 25 ? PALETTE.gold : '#ff5d5d';
  rr(ctx, 22, CANVAS_H - 26, 190 * (me.stamina / 100), 8, 4);
  ctx.fill();

  // Bottom-right: controls reminder.
  ctx.fillStyle = PALETTE.hudBg;
  rr(ctx, CANVAS_W - 372, CANVAS_H - 46, 360, 34, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${BODY_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('WASD / arrows move · CLICK pass · hold SPACE shoot · M mute', CANVAS_W - 22, CANVAS_H - 29);
  ctx.textAlign = 'left';

  // Transient message (KICK-OFF!, GOLDEN GOAL).
  if (world.message) {
    const remain = world.message.until - world.now;
    ctx.globalAlpha = Math.min(1, remain / 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(world.message.text, CANVAS_W / 2, 250);
    ctx.fillStyle = PALETTE.white;
    ctx.font = `18px ${BODY_FONT}`;
    ctx.fillText(world.message.sub, CANVAS_W / 2, 284);
    ctx.globalAlpha = 1;
  }
}

function drawGoalBanner(ctx, world, now) {
  const b = world.goalBanner;
  if (!b) return;
  const age = now - world.goalAt;
  const pop = age < 220 ? age / 220 : 1;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 330);
  ctx.scale(pop, pop);
  ctx.globalAlpha = Math.min(1, age / 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,12,32,0.72)';
  rr(ctx, -300, -78, 600, 150, 18);
  ctx.fill();
  ctx.strokeStyle = b.team.shirt;
  ctx.lineWidth = 4;
  rr(ctx, -300, -78, 600, 150, 18);
  ctx.stroke();
  ctx.fillStyle = b.team.shirt;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('GOAL!', 0, -8);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `20px ${BODY_FONT}`;
  ctx.fillText(`${b.scorer.name}  ·  ${b.team.name}  ·  ${world.scoreHome} — ${world.scoreAway}`, 0, 38);
  ctx.restore();
}

function drawTitle(ctx, world, now) {
  ctx.fillStyle = 'rgba(6,9,26,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `15px ${BODY_FONT}`;
  ctx.fillText('★  FIVE-A-SIDE UNDER THE LIGHTS  ★', CANVAS_W / 2, 168);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `bold 92px ${FONT}`;
  ctx.fillText('NEON KICKOFF', CANVAS_W / 2, 258);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${BODY_FONT}`;
  ctx.fillText('A two-minute rooftop derby. First to the final whistle — or golden goal.', CANVAS_W / 2, 302);

  // The two clubs.
  for (const [team, cx] of [[HOME, CANVAS_W / 2 - 190], [AWAY, CANVAS_W / 2 + 190]]) {
    ctx.fillStyle = PALETTE.hudBg;
    rr(ctx, cx - 150, 340, 300, 92, 14);
    ctx.fill();
    ctx.strokeStyle = team.shirt;
    ctx.lineWidth = 3;
    rr(ctx, cx - 150, 340, 300, 92, 14);
    ctx.stroke();
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(cx - 112, 386, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 15px ${BODY_FONT}`;
    ctx.fillText(team.short, cx - 112, 387);
    ctx.fillStyle = PALETTE.white;
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(team.name, cx - 82, 380);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${BODY_FONT}`;
    ctx.fillText(team === HOME ? 'You play here · attacks →' : 'The visitors · attacks ←', cx - 82, 406);
    ctx.textAlign = 'center';
  }
  ctx.fillStyle = PALETTE.white;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('VS', CANVAS_W / 2, 392);

  // Controls.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `16px ${BODY_FONT}`;
  ctx.fillText('WASD or arrows to move  ·  SHIFT to sprint  ·  CLICK the pitch to pass  ·  hold SPACE, release to shoot', CANVAS_W / 2, 486);
  ctx.fillText('M mute  ·  R restart after full time', CANVAS_W / 2, 514);

  const pulse = 0.65 + Math.sin(now / 320) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', CANVAS_W / 2, 584);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${BODY_FONT}`;
  ctx.fillText('An original game — every pixel painted in code, every sound synthesised live.', CANVAS_W / 2, 628);
}

function drawFullTime(ctx, world, now) {
  ctx.fillStyle = 'rgba(6,9,26,0.66)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const res = world.resultText();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${BODY_FONT}`;
  ctx.fillText('FULL TIME', CANVAS_W / 2, 220);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(res.title, CANVAS_W / 2, 296);
  ctx.fillStyle = PALETTE.white;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(`${HOME.name}  ${world.scoreHome} — ${world.scoreAway}  ${AWAY.name}`, CANVAS_W / 2, 372);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `19px ${BODY_FONT}`;
  ctx.fillText(res.sub, CANVAS_W / 2, 414);
  const pulse = 0.65 + Math.sin(now / 320) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', CANVAS_W / 2, 486);
  ctx.globalAlpha = 1;
}

export function render(ctx, world, now) {
  drawSkyAndStands(ctx, world, now);
  drawPitch(ctx);
  drawGoals(ctx);
  drawBall(ctx, world);
  drawPlayers(ctx, world, now);
  drawConfetti(ctx, world);
  drawHud(ctx, world);
  if (world.phase === 'goal') drawGoalBanner(ctx, world, now);
  if (world.phase === 'title') drawTitle(ctx, world, now);
  if (world.phase === 'over') drawFullTime(ctx, world, now);
}
