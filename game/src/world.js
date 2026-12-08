// The match itself: phases, teams, the clock, goals and the human's player.
// Title -> kick-off -> play -> goal celebration -> kick-off ... -> full time.

import {
  AWAY, BALL_R, CANVAS_H, CANVAS_W, FORMATION, GOAL, GOAL_PAUSE_MS, HOME,
  MATCH_SECONDS, PITCH, PLAYER_R, SHOT_CHARGE_MAX, SHOT_SPEED, STAMINA_DRAIN,
  STAMINA_MAX, STAMINA_REGEN, SPRINT_MULT, TEAM_SIZE, WALK_SPEED,
} from './config.js';
import { aiTick } from './ai.js';
import { playCheer, playFullTimeWhistle, playGoalHorn, playKick, playPass, playWhistle } from './audio.js';
import { clamp, dist, dribbleShove, kickBall, movePlayer, separatePlayers, stepBall } from './physics.js';

const HOME_NAMES = ['Ash', 'Bram', 'Cleo', 'Dax', 'Ezra'];
const AWAY_NAMES = ['Finn', 'Gia', 'Hugo', 'Ivy', 'Jude'];

function makePlayers(team, names) {
  return names.map((name, i) => ({
    name,
    team,
    slot: i,
    number: i + 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: STAMINA_MAX,
    sprinting: false,
    flash: 0, // celebration hop timer
  }));
}

function formationSpot(player, attackingRight) {
  const f = FORMATION[player.slot];
  const u = attackingRight ? f.u : 1 - f.u;
  return {
    x: PITCH.x + PITCH.w * u,
    y: PITCH.y + PITCH.h * f.v,
  };
}

export function createWorld() {
  const world = {
    phase: 'title', // title | play | goal | over
    scoreHome: 0,
    scoreAway: 0,
    elapsed: 0, // match seconds played (not counting celebrations)
    goldenGoal: false,
    goalBanner: null, // { scorer, team, at }
    goalScorer: null,
    players: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, lastKick: 0 },
    controlled: null, // the human's player (home outfield)
    charge: 0, // seconds Space has been held
    charging: false,
    crowd: 0.35, // excitement 0..1, drives the stands
    confetti: [], // { x, y, vx, vy, color, size, rot, vr }
    trail: [], // recent ball positions for the motion trail
    message: null, // transient centre-screen note { text, sub, until }
    muted: false,
    now: 0,
    goalAt: 0,
    lastTick: 0,
  };

  world.players = [...makePlayers(HOME, HOME_NAMES), ...makePlayers(AWAY, AWAY_NAMES)];
  world.controlled = world.players[2]; // a home midfielder to start

  world.onKick = (player, kind) => {
    if (kind === 'shot') playKick(1);
    else if (kind === 'pass') playPass();
    else playKick(0.4);
  };

  function resetPositions(kickoffTeam) {
    for (const p of world.players) {
      const spot = formationSpot(p, p.team.attackDir > 0);
      p.x = spot.x;
      p.y = spot.y;
      p.vx = 0;
      p.vy = 0;
      p.flash = 0;
    }
    // The kick-off team puts two players either side of the spot.
    const takers = world.players.filter((p) => p.team === kickoffTeam && p.slot > 0);
    const kicker = takers[0];
    const partner = takers[1];
    kicker.x = PITCH.x + PITCH.w / 2 - 26;
    kicker.y = PITCH.y + PITCH.h / 2;
    partner.x = PITCH.x + PITCH.w / 2 + 26;
    partner.y = PITCH.y + PITCH.h / 2 + 40;
    world.ball.x = PITCH.x + PITCH.w / 2;
    world.ball.y = PITCH.y + PITCH.h / 2;
    world.ball.z = 0;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.vz = 0;
    world.trail.length = 0;
    if (kickoffTeam === HOME) world.controlled = kicker;
  }

  function startMatch() {
    world.phase = 'play';
    world.scoreHome = 0;
    world.scoreAway = 0;
    world.elapsed = 0;
    world.goldenGoal = false;
    world.goalBanner = null;
    world.confetti.length = 0;
    world.crowd = 0.5;
    world.charge = 0;
    world.charging = false;
    resetPositions(HOME);
    playWhistle(1);
    world.message = { text: 'KICK-OFF!', sub: 'Amber Comets to start', until: world.now + 1400 };
  }

  function endMatch() {
    world.phase = 'over';
    world.message = null;
    playFullTimeWhistle();
    playCheer(true);
    world.crowd = 1;
  }

  function celebrateGoal(scoringTeam, scorer) {
    world.phase = 'goal';
    world.goalAt = world.now;
    world.goalScorer = scorer;
    world.goalBanner = { team: scoringTeam, scorer };
    world.crowd = 1;
    for (const p of world.players) {
      if (p.team === scoringTeam) p.flash = 1;
    }
    // Confetti rains from the stands.
    const colors = ['#ffd23f', '#ff5d8f', '#19b8d6', '#7CFC9A', '#ffffff'];
    for (let i = 0; i < 160; i++) {
      world.confetti.push({
        x: PITCH.x + Math.random() * PITCH.w,
        y: PITCH.y - 20 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 60,
        vy: 60 + Math.random() * 120,
        color: colors[i % colors.length],
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 8,
      });
    }
    playGoalHorn();
    playCheer(true);
  }

  function nearestHomeOutfieldToBall() {
    let best = null;
    let bestD = Infinity;
    for (const p of world.players) {
      if (p.team !== HOME || p.slot === 0) continue;
      const d = dist(p.x, p.y, world.ball.x, world.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  // The human shoots: hold Space to charge, release to fire at the far goal.
  function humanShoot() {
    const p = world.controlled;
    const ball = world.ball;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d > PLAYER_R + BALL_R + 26) return; // too far from the ball to shoot
    const goalY = PITCH.y + PITCH.h / 2;
    const goalX = PITCH.x + PITCH.w;
    const aim = Math.atan2(goalY + (Math.random() - 0.5) * 60 - ball.y, goalX - ball.x);
    const power = 0.55 + clamp(world.charge / SHOT_CHARGE_MAX, 0, 1) * 0.45;
    kickBall(ball, aim, SHOT_SPEED * power, 120 + power * 160);
    world.onKick(p, 'shot');
    world.charge = 0;
    world.charging = false;
  }

  // The human passes: click the pitch and the ball goes to the teammate best
  // placed in that direction.
  function humanPass(click) {
    const ball = world.ball;
    const p = world.controlled;
    if (dist(p.x, p.y, ball.x, ball.y) > PLAYER_R + BALL_R + 30) return;
    const mates = world.players.filter((m) => m.team === HOME && m !== p && m.slot !== 0);
    if (mates.length === 0) return;
    const clickAngle = Math.atan2(click.y - ball.y, click.x - ball.x);
    let best = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const a = Math.atan2(m.y - ball.y, m.x - ball.x);
      let diff = Math.abs(a - clickAngle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      const score = -diff * 2 - dist(ball.x, ball.y, m.x, m.y) * 0.001;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (!best) return;
    const aim = Math.atan2(best.y - ball.y, best.x - ball.x);
    kickBall(ball, aim, 520, 0);
    world.onKick(p, 'pass');
  }

  function tickPlay(input, dt) {
    // Drain stale presses: a key that started the match must not instantly
    // restart it again when the full-time screen appears.
    input.consumeAnyKey();
    world.elapsed += dt;

    // The clock: 2:00, then golden goal if the scores are level.
    if (!world.goldenGoal && world.elapsed >= MATCH_SECONDS) {
      if (world.scoreHome === world.scoreAway) {
        world.goldenGoal = true;
        world.message = { text: 'GOLDEN GOAL', sub: 'Next goal wins it', until: world.now + 2200 };
        playWhistle(2);
      } else {
        endMatch();
        return;
      }
    }

    // --- the human's player ---
    const me = world.controlled;
    const sprintWant = input.sprint && me.stamina > 1 && (input.moveX !== 0 || input.moveY !== 0);
    me.sprinting = sprintWant;
    if (sprintWant) me.stamina = Math.max(0, me.stamina - STAMINA_DRAIN * dt);
    else me.stamina = Math.min(STAMINA_MAX, me.stamina + STAMINA_REGEN * dt);
    const speed = WALK_SPEED * (sprintWant ? SPRINT_MULT : 1);
    movePlayer(me, input.moveX * speed, input.moveY * speed, dt);

    // Charging a shot: hold Space, release to fire.
    if (input.shootHeld && dist(me.x, me.y, world.ball.x, world.ball.y) < PLAYER_R + BALL_R + 26) {
      world.charging = true;
      world.charge = Math.min(SHOT_CHARGE_MAX, world.charge + dt);
    } else if (world.charging && !input.shootHeld) {
      humanShoot();
    } else if (!input.shootHeld) {
      world.charge = 0;
      world.charging = false;
    }
    const click = input.consumeClick();
    if (click) humanPass(click);

    // --- everyone else thinks ---
    for (const p of world.players) {
      if (p === me) continue;
      aiTick(p, world, dt);
      movePlayer(p, p.vx, p.vy, dt);
    }

    // The human auto-switches to the home outfielder nearest the ball whenever
    // the ball changes hands to the other side.
    const switchTo = nearestHomeOutfieldToBall();
    if (switchTo && switchTo !== me) {
      const ballSide = world.ball.x < PITCH.x + PITCH.w / 2 ? -1 : 1;
      const meSide = me.x < PITCH.x + PITCH.w / 2 ? -1 : 1;
      if (ballSide !== meSide || dist(me.x, me.y, world.ball.x, world.ball.y) > 340) {
        world.controlled = switchTo;
        switchTo.stamina = me.stamina;
      }
    }

    // --- ball ---
    for (const p of world.players) dribbleShove(p, world.ball, dt);
    separatePlayers(world.players);
    const scorer = stepBall(world.ball, dt);
    world.trail.push({ x: world.ball.x, y: world.ball.y - world.ball.z, a: 0.5 });
    if (world.trail.length > 14) world.trail.shift();

    if (scorer) {
      if (scorer === 'home') world.scoreHome += 1;
      else world.scoreAway += 1;
      const scorerPlayer = world.players
        .filter((p) => p.team === (scorer === 'home' ? HOME : AWAY))
        .reduce((a, b) => (dist(a.x, a.y, world.ball.x, world.ball.y) < dist(b.x, b.y, world.ball.x, world.ball.y) ? a : b));
      if (world.goldenGoal) {
        endMatch();
        return;
      }
      celebrateGoal(scorer === 'home' ? HOME : AWAY, scorerPlayer);
    }
  }

  function tickGoal(dt) {
    // The ball is dead; players jog, confetti falls, the crowd bounces.
    for (const p of world.players) {
      if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 0.5);
      movePlayer(p, p.vx * 0.2, p.vy * 0.2, dt);
    }
    updateConfetti(dt);
    if (world.now - world.goalAt > GOAL_PAUSE_MS) {
      world.goalBanner = null;
      world.phase = 'play';
      // The conceding team restarts from the kick-off spot.
      resetPositions(world.goalScorer && world.goalScorer.team === HOME ? AWAY : HOME);
      playWhistle(1);
    }
  }

  function updateConfetti(dt) {
    for (const c of world.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.vy += 30 * dt;
    }
    world.confetti = world.confetti.filter((c) => c.y < CANVAS_H + 20);
  }

  world.tick = (input, dt, now) => {
    world.now = now;
    world.crowd = Math.max(0.25, world.crowd - dt * 0.05);
    if (world.message && now > world.message.until) world.message = null;

    if (world.phase === 'title') {
      if (input.consumeAnyKey()) startMatch();
      // Idle attract mode: the ball sits at the spot, players hold formation.
      resetPositionsIdle();
      return;
    }
    if (world.phase === 'play') {
      tickPlay(input, dt);
      return;
    }
    if (world.phase === 'goal') {
      input.consumeClick();
      input.consumeShootPressed();
      input.consumeAnyKey();
      tickGoal(dt);
      return;
    }
    if (world.phase === 'over') {
      updateConfetti(dt);
      if (input.consumeAnyKey()) startMatch();
    }
  };

  let idlePlaced = false;
  function resetPositionsIdle() {
    if (idlePlaced) return;
    idlePlaced = true;
    resetPositions(HOME);
  }

  // The clock the scoreboard shows.
  world.clockText = () => {
    if (world.goldenGoal) return 'GG';
    const left = Math.max(0, MATCH_SECONDS - world.elapsed);
    const m = Math.floor(left / 60);
    const s = Math.floor(left % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  world.resultText = () => {
    if (world.scoreHome > world.scoreAway) return { title: 'COMETS WIN!', sub: `${HOME.name} take the night` };
    if (world.scoreAway > world.scoreHome) return { title: 'TIDE WIN!', sub: `${AWAY.name} take the night` };
    return { title: 'ALL SQUARE', sub: 'Honours even under the lights' };
  };

  world.startMatch = startMatch;
  world.resetPositions = resetPositions;
  return world;
}
