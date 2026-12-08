// Neon Kickoff — the fixed numbers: canvas, pitch, teams, physics and match rules.
// Every tunable lives here so the rest of the game reads like the rules of soccer.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The pitch sits inside the stadium bowl; the stands ring it on all four sides.
export const PITCH = { x: 96, y: 132, w: 1088, h: 560 };
export const GOAL = { mouth: 150, depth: 30, post: 5 };
export const MATCH_SECONDS = 120; // a 2:00 match, then golden goal if tied
export const GOAL_PAUSE_MS = 2600; // celebration time before the next kick-off

export const PLAYER_R = 15;
export const BALL_R = 9;
export const TEAM_SIZE = 5; // 1 keeper + 4 outfield, five-a-side

export const WALK_SPEED = 235; // px per second
export const SPRINT_MULT = 1.5;
export const AI_SPEED = 205;
export const BALL_FRICTION = 0.42; // per second, exponential decay of ball speed
export const DRIBBLE_PUSH = 300; // how hard a running player shoves the ball
export const PASS_SPEED = 520;
export const SHOT_SPEED = 760;
export const SHOT_CHARGE_MAX = 0.9; // seconds of holding Space for a full-power shot

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 34; // per second of sprinting
export const STAMINA_REGEN = 20; // per second while not sprinting

// Two original clubs, invented for this game — no real team, no real player.
export const HOME = {
  name: 'AMBER COMETS',
  short: 'AMC',
  shirt: '#f5a623',
  shirtDark: '#c47f0e',
  shorts: '#2b2118',
  socks: '#f5a623',
  skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f7d7ae'],
  attackDir: 1, // attacks the right-hand goal
};
export const AWAY = {
  name: 'CYAN TIDE',
  short: 'CTD',
  shirt: '#19b8d6',
  shirtDark: '#0d7f9c',
  shorts: '#10242e',
  socks: '#19b8d6',
  skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f7d7ae'],
  attackDir: -1, // attacks the left-hand goal
};

// Formation spots, as fractions of the pitch from the team's own goal (u) to the
// opponent's goal (v), used for kick-off and for support positioning.
export const FORMATION = [
  { u: 0.06, v: 0.5 }, // keeper
  { u: 0.28, v: 0.22 }, // defender
  { u: 0.28, v: 0.78 }, // defender
  { u: 0.52, v: 0.38 }, // midfielder
  { u: 0.55, v: 0.62 }, // forward
];

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1b2350',
  skyLow: '#3a2a63',
  stand: '#141a38',
  standEdge: '#232c5c',
  pitchA: '#2f9e4f',
  pitchB: '#2a8f47',
  pitchLine: 'rgba(255,255,255,0.92)',
  hudBg: 'rgba(8,12,32,0.82)',
  hudEdge: 'rgba(255,255,255,0.16)',
  gold: '#ffd23f',
  white: '#f4f6ff',
  muted: '#aab3d6',
};
