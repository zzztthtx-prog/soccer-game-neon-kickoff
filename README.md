[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/zzztthtx-prog/soccer-game-neon-kickoff/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/zzztthtx-prog/soccer-game-neon-kickoff/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

[make.fun bounty — Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Neon Kickoff

A five-a-side soccer game played under the floodlights on a rooftop pitch,
built for make.fun's best soccer game bounty.

**Amber Comets vs Cyan Tide.** Two minutes on the clock, level at full time
means golden goal — next goal wins. You play the Comets, in amber.

## How to play

- **WASD / arrow keys** — move (the gold-ringed player is yours; the game
switches you to the Comet nearest the ball)
- **SHIFT** — sprint (drains the stamina bar, bottom left)
- **CLICK the pitch** — pass to the teammate best placed in that direction
- **Hold SPACE, release** — shoot at the far goal; longer hold, harder shot,
and the shot rises off the grass
- **M** — mute · **R** — play again after full time

## What is in the game

- A full match that ends: 2:00 on the clock, goal celebrations with confetti
and a roaring crowd, then a full-time result screen.
- Teammates and opponents with real jobs: a keeper who guards the line, the
nearest player pressing the ball, a carrier who dribbles, passes when
pressed and shoots when the lane opens, and support players holding the
shape.
- A ball that travels, rises on shots and bounces off the walls — only the
goal mouths let it through.
- A night stadium painted in code: striped pitch, marked boxes and arcs,
floodlights, a city skyline and a crowd that jumps when a goal goes in.
- Sound with no sound files: whistle, kick, pass, goal horn and crowd cheer,
all synthesised live with the Web Audio API.

## Layout

- `game/src/config.js` — the fixed numbers: pitch, teams, physics, rules.
- `game/src/random.js` — the seeded random generator behind the scenes.
- `game/src/audio.js` — sound without sound files.
- `game/src/input.js` — keyboard and mouse, translated into what the player means.
- `game/src/physics.js` — dribbling shoves, kicks, bounces and goals.
- `game/src/ai.js` — the brains of the other nine players.
- `game/src/world.js` — the match: phases, teams, clock, goals.
- `game/src/render.js` — everything the eye sees.
- `game/src/shots.js` — the screenshot scenes behind `?shot=`.
- `game/src/main.js` — boot and the one loop.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is plain static files: `game/index.html` opens in a desktop browser
and plays with no network request. All art is painted on canvas and all sound
is synthesised with the Web Audio API; nothing is loaded from anywhere else.
