# VOID HARVEST — a 3D arcade game

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/arshamax16/void-harvest-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/arshamax16/void-harvest-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original 3D arcade game built for the make.fun **"Make the best arcade game"** bounty
(`best-arcade-game-20261201-2000`). Fly a harvester ship through a living gold-rush
asteroid belt: blast veined rocks, follow the gold links that join them into
constellations, finish a whole constellation for a GOLD RUSH bonus, and scoop the
gold shards before the chain goes cold. Shard pickups build a combo multiplier;
power cells are a gamble — Magnet pulls shards in, Overdrive doubles your score
but drops your shield, Shield banks a free hit. Three lives, escalating waves,
hunter drones from wave 2.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome
(no network needed — everything is vendored or generated in code):

```
node serve.ts   # serves game/ at http://localhost:8080
```

- **WASD / arrows** — fly · **Mouse** — aim · **Click / Space** — fire
- **P** pause · **M** mute · **R** restart after game over

## Layout

- `game/index.html` — page + HUD (score top centre, lives top left, wave top right)
- `game/src/game.js` — boot, loop, state machine, collisions, chain scoring
- `game/src/stage.js` — renderer, camera rig, gold-rush lighting, stars, dust, shafts
- `game/src/ship.js` — the harvester ship and its flight feel
- `game/src/rocks.js` — veined asteroids, constellations, fracture, link lines
- `game/src/shards.js` — gold shards and power cells (magnet / overdrive / shield)
- `game/src/bolts.js` — the blaster bolt pool
- `game/src/sparks.js` — pooled explosion sparks and shockwave rings
- `game/src/drones.js` — hunter drones from wave 2
- `game/src/director.js` — the wave director
- `game/src/hud.js` — HUD and overlays
- `game/src/audio.js` — synthesized WebAudio sound, no audio files
- `game/src/config.js` — every tuning number in one place
- `game/src/staging.js` — URL staging (`?shot=play|over`) for the game's own screenshots
- `game/vendor/three.min.js` — vendored Three.js r149
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
