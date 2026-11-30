[![Make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/wahyu516/emberkeep/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/wahyu516/emberkeep/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberkeep

Emberkeep — a lone keeper survives five days on the island of Veyra. Built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No build step, no network requests, no audio files — every sound is synthesized with WebAudio.

- **WASD / arrows** — move
- **Hold E** — gather (pine/oak → wood, rock → stone, berry bush → berries)
- **1 / 2 / 3** — craft campfire (5 wood + 3 stone), shelter (8 wood), spear (2 wood + 1 stone)
- **Q** — eat berries or wolf meat
- **Click** — strike with the spear
- **M** — mute, **R** — restart after the end

## Survive

One day lasts 150 seconds. Hunger drains; an empty stomach eats health. Wolves come with the night and hunt by scent — campfire light holds them outside its glow, and a spear turns a hunter into supper (wolf meat restores 45 hunger). Warm firelight slowly mends wounds. Berry bushes regrow at dawn. Survive all five days to win.

## Shots

`shots.json` lists the four staged screenshots in `screenshots/`, taken from the game itself with `?shot=day|build|night|dusk&seed=1`: midday gathering, the camp built, night wolves around the fire, and dusk on day four.

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning: day length, costs, speeds, colours
- `game/src/random.js` — seeded RNG for the island
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/world.js` — island generation: trees, rocks, bushes, pond
- `game/src/player.js` — movement, gathering, crafting, eating, spear
- `game/src/enemies.js` — night wolves: hunting, firelight, bites
- `game/src/render.js` — canvas drawing, day-night light, HUD
- `game/src/shots.js` — frozen screenshot moments
- `game/src/main.js` — game loop, input, day-night clock
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## License

MIT — see [LICENSE](LICENSE).
