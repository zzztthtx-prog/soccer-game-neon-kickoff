// Ball and player physics: dribbling shoves, kicks, bounces and goals.
// The ball is a free physics object — players shove it with their run, shots
// launch it with a little lift (z), and the pitch walls bounce it back except
// inside the goal mouths, where crossing the line is a goal.

import {
  BALL_FRICTION, BALL_R, DRIBBLE_PUSH, GOAL, PITCH, PLAYER_R,
} from './config.js';

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Move a player by a velocity for dt seconds, keeping them on the pitch
// (keepers may step a little behind their own goal line to collect the ball).
export function movePlayer(p, vx, vy, dt) {
  p.x = clamp(p.x + vx * dt, PITCH.x - GOAL.depth - 6, PITCH.x + PITCH.w + GOAL.depth + 6);
  p.y = clamp(p.y + vy * dt, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  p.vx = vx;
  p.vy = vy;
}

// Keep two players from overlapping: push them apart along their centres.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// A player running into the ball shoves it along: this is the dribble.
// The shove is strongest along the player's run and fades as the ball speeds up.
export function dribbleShove(player, ball, dt) {
  const d = dist(player.x, player.y, ball.x, ball.y);
  if (d > PLAYER_R + BALL_R + 4 || ball.z > 26) return;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed < 20) return;
  const nx = player.vx / speed;
  const ny = player.vy / speed;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const target = Math.max(speed * 1.15, 180);
  const shove = DRIBBLE_PUSH * dt * clamp(1 - ballSpeed / (target + 220), 0.15, 1);
  ball.vx += nx * shove;
  ball.vy += ny * shove;
  // Keep the ball from tunnelling through the player.
  const overlap = PLAYER_R + BALL_R - d;
  if (overlap > 0) {
    ball.x += nx * overlap * 0.6;
    ball.y += ny * overlap * 0.6;
  }
}

// Kick the ball in a direction at a speed, with optional lift (a shot rises).
export function kickBall(ball, angle, speed, lift = 0) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift;
  ball.lastKick = performance.now();
}

// Step the ball: friction, lift gravity, wall bounces, goal detection.
// Returns 'home' | 'away' | null — which team just scored, if any.
export function stepBall(ball, dt) {
  const decay = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Lift: a shot climbs, then gravity brings it back to the grass.
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= 420 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      // A bouncing ball loses a little pace on landing.
      ball.vx *= 0.82;
      ball.vy *= 0.82;
    }
  }

  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.72;
  } else if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.72;
  }

  const goalTop = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
  const goalBottom = PITCH.y + PITCH.h / 2 + GOAL.mouth / 2;
  const inMouth = ball.y > goalTop + 2 && ball.y < goalBottom - 2;
  const leftLine = PITCH.x + BALL_R;
  const rightLine = PITCH.x + PITCH.w - BALL_R;

  if (ball.x < leftLine) {
    if (inMouth) return 'away'; // the away team attacks the left goal
    ball.x = leftLine;
    ball.vx = Math.abs(ball.vx) * 0.72;
  } else if (ball.x > rightLine) {
    if (inMouth) return 'home'; // the home team attacks the right goal
    ball.x = rightLine;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
  return null;
}
