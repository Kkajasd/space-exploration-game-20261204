[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![make.fun rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kkajasd/space-exploration-game-20261204/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![make.fun reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kkajasd/space-exploration-game-20261204/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# Nova Drift — Survey of the Veridian Reach

A complete, original space exploration game built for the
[make.fun bounty "Make the best space exploration game"](https://make.fun/c/best-space-exploration-game-20261204-1200)
($175, 50 paid places, free entry).

Pilot a survey ship across the Veridian Reach — seven uncharted worlds, one
home station, and a belt of drifting asteroids. Fly close to a planet to scan
it, press **E** near a planet to harvest ore, data or biomass, then dock at
**Haven Station** to sell your cargo and refuel. Bank **500 credits** before
the six-minute survey window closes. Asteroids cost 12 hull on impact; run
out of fuel or hull and the survey fails.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with
`node serve.ts` and open http://localhost:8080). No build step, no network
requests — every asset is a file under `game/`.

- **WASD / arrow keys** — thrust
- **Click** — set a nav target the ship flies to
- **E / Space** — harvest when close to a planet
- **P** — pause · **Enter / Space / click** — start / restart

## What's inside

- `game/index.html` — the page; `game/src/` — the game, plain ES modules:
  `config.js` (tuning), `random.js` (seeded generator), `input.js`
  (keyboard + mouse), `world.js` (rules: scanning, harvesting, selling,
  fuel, hull, asteroids), `render.js` (canvas drawing, HUD, survey log),
  `shots.js` (deterministic screenshot scenes), `main.js` (loop + screens).
- `screenshots/` — three real renders of the game's own code
  (`?shot=start|play|end&seed=1`); the first by name is the cover.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` (Node 22+, standard library only; run locally with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `serve.ts` — tiny static server for local play-testing.

Screenshots are staged deterministically: `?shot=start` shows the title over
a live Reach, `?shot=play` follows an autopilot survey for 45 seconds, and
`?shot=end` plays the autopilot to the end of its survey (win or fail).

## License

MIT — see [LICENSE](LICENSE).
