# TUMBLEWORKS — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/stfu-onad/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/stfu-onad/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[View the bounty on make.fun](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A complete 2D physics sandbox game, built from scratch in plain Canvas — no
libraries, no network requests. Stack, fling, roll and blow up parts made of
wood, steel, rubber, glass, stone, sand and bombs, in a world with its own
rigid-body engine: circles and boxes with SAT collision, pin joints, gravity,
friction, restitution and angular impulse.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). Mouse and keyboard.

- **Tools** (bottom toolbar): Grab, Ball, Crate, Plank, Wheel, Sand, Bomb, Erase
- **Controls**: Earth/Moon gravity, wind, pause, reset, sound
- **Challenges**: Free Play, Topple Tower (knock the red TARGET crate off),
  Bridge Gap (get a ball to the flag), Reach the Star (touch the golden star)
- **Keys**: 1–8 tools, G gravity, W wind, Space pause, R reset, M sound

Score comes from impacts — the harder things crash, the more you earn — plus
a bonus for finishing each challenge.

## Structure

- `game/src/physics.js` — rigid-body engine (bodies, SAT, joints, bombs)
- `game/src/world.js` — challenge scenes, spawning, scoring, win checks
- `game/src/render.js` — canvas drawing: materials, joints, particles, star, flag
- `game/src/input.js` — mouse/touch/keyboard, grab spring, plank dragging
- `game/src/sound.js` — WebAudio synth effects (no audio files)
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=…&seed=1`)
- `game/src/config.js` — arena, materials, tools, challenges, tuning
- `game/src/rng.js` — seeded RNG for deterministic staging
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

## Entry

Built for the make.fun bounty `best-physics-sandbox-game-20261129-0300`.
`main.ts` (Node 22) writes the entry to `/output` via
`vendor/makefun-game.ts`. MIT licensed.
