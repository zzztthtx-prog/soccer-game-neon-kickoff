// Screenshot scenes behind `?shot=`: the same game, posed at its best moments.
// Each scene sets the world to a real state the game itself can reach — title,
// open play, a goal celebration, full time — so the screenshots are honest
// renders of the game's own code.

import { PITCH } from './config.js';

export function applyShot(world, name) {
  if (!name) return;
  const ball = world.ball;
  if (name === 'title') {
    // The title screen over a set pitch: players in formation, ball on the spot.
    world.phase = 'title';
    world.resetPositions(world.players[0].team);
    return;
  }
  if (name === 'play') {
    // Mid-match, 1–1, a minute gone: the human's forward dribbles at the box
    // with the ball at their feet and the defence closing in.
    world.phase = 'play';
    world.scoreHome = 1;
    world.scoreAway = 1;
    world.elapsed = 58;
    world.resetPositions(world.players[0].team);
    const me = world.players.find((p) => p.slot === 4 && p.team.name === 'AMBER COMETS');
    const keeper = world.players.find((p) => p.slot === 0 && p.team.name === 'CYAN TIDE');
    const foe = world.players.find((p) => p.slot === 1 && p.team.name === 'CYAN TIDE');
    me.x = PITCH.x + PITCH.w - 260;
    me.y = PITCH.y + PITCH.h / 2 - 40;
    world.controlled = me;
    ball.x = me.x + 22;
    ball.y = me.y + 8;
    ball.vx = 260;
    ball.vy = 20;
    ball.z = 0;
    keeper.x = PITCH.x + PITCH.w - 46;
    keeper.y = PITCH.y + PITCH.h / 2 + 12;
    foe.x = me.x - 70;
    foe.y = me.y + 66;
    world.trail.push(
      { x: ball.x - 90, y: ball.y - 6, a: 0.5 },
      { x: ball.x - 60, y: ball.y - 4, a: 0.5 },
      { x: ball.x - 30, y: ball.y - 2, a: 0.5 },
    );
    world.crowd = 0.7;
    return;
  }
  if (name === 'goal') {
    // A goal just went in: 2–1 to the Comets, the banner up, confetti falling.
    world.phase = 'goal';
    world.scoreHome = 2;
    world.scoreAway = 1;
    world.elapsed = 74;
    world.goalAt = world.now;
    world.resetPositions(world.players[0].team);
    const scorer = world.players.find((p) => p.slot === 4 && p.team.name === 'AMBER COMETS');
    world.goalScorer = scorer;
    world.goalBanner = { team: scorer.team, scorer };
    world.crowd = 1;
    // The scorer runs to the corner in celebration; the rest hold their shape.
    scorer.x = PITCH.x + PITCH.w - 190;
    scorer.y = PITCH.y + 120;
    for (const p of world.players) {
      if (p.team === scorer.team) p.flash = 1;
    }
    ball.x = PITCH.x + PITCH.w - 10;
    ball.y = PITCH.y + PITCH.h / 2 - 6;
    const colors = ['#ffd23f', '#ff5d8f', '#19b8d6', '#7CFC9A', '#ffffff'];
    for (let i = 0; i < 120; i++) {
      world.confetti.push({
        x: PITCH.x + ((i * 97) % PITCH.w),
        y: PITCH.y + 40 + ((i * 53) % 320),
        vx: (Math.sin(i) * 30),
        vy: 60 + (i % 5) * 18,
        color: colors[i % colors.length],
        size: 4 + (i % 5),
        rot: i * 0.7,
        vr: (i % 7) - 3,
      });
    }
    return;
  }
  if (name === 'fulltime') {
    // Full time, 3–2 to the Comets, over the result screen.
    world.phase = 'over';
    world.scoreHome = 3;
    world.scoreAway = 2;
    world.elapsed = 120;
    world.crowd = 0.9;
    world.resetPositions(world.players[0].team);
    return;
  }
}
