// The brains of the other nine players: chase, support, dribble, pass, shoot.
// Each player thinks in small rules — the nearest chases the ball, the carrier
// shapes a move, the rest hold a formation that shifts with the ball.

import {
  AI_SPEED, BALL_R, FORMATION, GOAL, PITCH, PLAYER_R, SHOT_SPEED,
} from './config.js';
import { clamp, dist, kickBall } from './physics.js';

function goalCentre(team) {
  return team.attackDir > 0
    ? { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 }
    : { x: PITCH.x, y: PITCH.y + PITCH.h / 2 };
}

function ownGoalCentre(team) {
  return team.attackDir > 0
    ? { x: PITCH.x, y: PITCH.y + PITCH.h / 2 }
    : { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 };
}

// Where a player should stand when their team does not have the ball, or when
// they are not the one chasing it: their formation spot, pulled toward the ball.
function supportSpot(player, team, ball) {
  const f = FORMATION[player.slot];
  const x = team.attackDir > 0
    ? PITCH.x + PITCH.w * f.u
    : PITCH.x + PITCH.w * (1 - f.u);
  const y = PITCH.y + PITCH.h * f.v;
  // Drift the line toward the ball so the shape stays compact.
  const pull = 0.28;
  return {
    x: clamp(x + (ball.x - x) * pull, PITCH.x + 30, PITCH.x + PITCH.w - 30),
    y: clamp(y + (ball.y - y) * pull, PITCH.y + 30, PITCH.y + PITCH.h - 30),
  };
}

function moveToward(player, tx, ty, speed, dt) {
  const d = dist(player.x, player.y, tx, ty);
  if (d < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const s = Math.min(speed, d / Math.max(dt, 0.001) * 0.9);
  player.vx = ((tx - player.x) / d) * s;
  player.vy = ((ty - player.y) / d) * s;
}

// Pick the teammate in the best spot to receive a pass from the carrier.
function bestPassTarget(carrier, mates) {
  let best = null;
  let bestScore = -Infinity;
  const goal = goalCentre(carrier.team);
  for (const m of mates) {
    if (m === carrier) continue;
    const advance = dist(m.x, m.y, goal.x, goal.y);
    const forward = m.x * carrier.team.attackDir;
    const score = forward * 1.4 - advance * 0.4 - dist(carrier.x, carrier.y, m.x, m.y) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

// One AI brain tick for a single player. `controlled` is the human's player;
// the world never calls this for them.
export function aiTick(player, world, dt) {
  const { ball } = world;
  const team = player.team;
  const mates = world.players.filter((p) => p.team === team);
  const foes = world.players.filter((p) => p.team !== team);
  const myGoal = ownGoalCentre(team);
  const theirGoal = goalCentre(team);
  const ballDist = dist(player.x, player.y, ball.x, ball.y);

  // The keeper lives on their goal line and shadows the ball.
  if (player.slot === 0) {
    const guardX = myGoal.x + team.attackDir * -18;
    const guardY = clamp(
      PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.42,
      PITCH.y + PITCH.h / 2 - GOAL.mouth / 2 - 10,
      PITCH.y + PITCH.h / 2 + GOAL.mouth / 2 + 10,
    );
    // A loose ball close to the keeper is theirs to smother.
    if (ballDist < PLAYER_R + BALL_R + 26 && ball.z < 30) {
      moveToward(player, ball.x, ball.y, AI_SPEED * 1.15, dt);
    } else {
      moveToward(player, guardX, guardY, AI_SPEED * 0.8, dt);
    }
    return;
  }

  // Who on this team is closest to the ball? Only they chase it.
  const chaser = mates
    .filter((m) => m.slot !== 0)
    .reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
  const iAmChaser = chaser === player;

  // Am I the carrier — the closest player to a slow ball?
  const nearestFoe = foes.reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
  const foeDist = dist(nearestFoe.x, nearestFoe.y, ball.x, ball.y);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const iHaveBall = ballDist < PLAYER_R + BALL_R + 10 && ballSpeed < 420 && foeDist > ballDist;

  if (iHaveBall) {
    const goalDist = dist(ball.x, ball.y, theirGoal.x, theirGoal.y);
    const pressured = foeDist < 55;
    // Shoot when close and the lane is roughly open.
    if (goalDist < 300 && Math.abs(ball.y - theirGoal.y) < 190) {
      const aim = Math.atan2(theirGoal.y + (Math.random() - 0.5) * 70 - ball.y, theirGoal.x - ball.x);
      const power = clamp(1.15 - goalDist / 700, 0.55, 1);
      kickBall(ball, aim, SHOT_SPEED * power, 130 + power * 130);
      world.onKick(player, 'shot');
      return;
    }
    // Pass when pressed, or when a mate is clearly better placed.
    if (pressured || (goalDist > 380 && Math.random() < 0.012)) {
      const target = bestPassTarget(player, mates);
      if (target) {
        const aim = Math.atan2(target.y - ball.y, target.x - ball.x);
        kickBall(ball, aim, 520, 0);
        world.onKick(player, 'pass');
        return;
      }
    }
    // Otherwise dribble at the goal, arcing away from the nearest foe.
    const awayX = ball.x - nearestFoe.x;
    const awayY = ball.y - nearestFoe.y;
    const dodge = Math.hypot(awayX, awayY) > 1 ? 0.35 : 0;
    const gx = theirGoal.x - ball.x;
    const gy = theirGoal.y - ball.y;
    const gl = Math.hypot(gx, gy) || 1;
    const dx = gx / gl + (awayX / (Math.hypot(awayX, awayY) || 1)) * dodge;
    const dy = gy / gl + (awayY / (Math.hypot(awayX, awayY) || 1)) * dodge;
    const dl = Math.hypot(dx, dy) || 1;
    moveToward(player, player.x + (dx / dl) * 60, player.y + (dy / dl) * 60, AI_SPEED * 0.92, dt);
    return;
  }

  if (iAmChaser) {
    // Run at where the ball will be, not where it is.
    const lead = clamp(ballSpeed / 500, 0, 0.45);
    moveToward(
      player,
      ball.x + ball.vx * lead,
      ball.y + ball.vy * lead,
      AI_SPEED,
      dt,
    );
    return;
  }

  // Support: hold the shape, drifting goal-side of the ball when attacking.
  const spot = supportSpot(player, team, ball);
  moveToward(player, spot.x, spot.y, AI_SPEED * 0.75, dt);
}
