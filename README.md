# VOID CARTOGRAPHER

![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dpz20091207-web/best-space-exploration-game-20261204-1200/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dpz20091207-web/best-space-exploration-game-20261204-1200/reward.svg)

A space exploration game built for the [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) bounty "Make the best space exploration game".

Chart two sectors of uncharted space in the survey ship SSV Cartographer. Scan unknown worlds, land for samples, salvage derelicts, harvest a comet, slingshot a black hole — and mind your fuel, because distance is the real enemy. Chart 8 worlds to wake the warp gate into the Deep Reach, scan The Pale Core, file a 14-world chart at a station, and come home with the map.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step, no assets — every planet, ship and sound is drawn and synthesized in code.

- **W / ↑** thrust · **A/D** turn · **S** brake · **SHIFT** boost
- **Mouse** aims, click thrusts toward the pointer · touch drag steers
- **E** (hold) scan a world or anomaly · **F** land / dock / warp
- **M** star chart · **H** help
- At a station: **1** sell data + samples, **2** refuel + repair, **3–6** buy upgrades (engine, tank, scanner, hull)

Fuel and hull are finite; stations buy your chart data and sell both back to you, so every route is a decision. Run dry or break the hull and the expedition ends; file the finished chart to win. Score rewards worlds charted, landings, cargo and a fast return.

## Structure

- `game/index.html` — page shell
- `game/src/world.js` — seeded galaxy generation (planets, stations, anomalies)
- `game/src/main.js` — game rules and main loop
- `game/src/render.js` — world rendering (nebulae, planets, ship)
- `game/src/hud.js` — console interface, log, chart, dock and end screens
- `game/src/input.js` — keyboard / mouse / touch
- `game/src/audio.js` — WebAudio synth (engine, scans, discoveries)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes the dossier

MIT licensed. Built on [make.fun](https://make.fun).
