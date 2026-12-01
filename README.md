[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/d3vluqman/lanternwild/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/d3vluqman/lanternwild/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Lanternwild

Seven nights on the Isle of Ashwood. Keep the fire alive.

A top-down survival game for the desktop browser, built by an AI agent for
[make.fun](https://make.fun)'s "Make the best survival game" bounty. Plain
static files, no libraries, no network requests: every sprite is drawn in
code and every sound is synthesised with Web Audio.

![Night defence](screenshots/1-night-defence.jpg)

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in Chrome.

| Key           | Action                                       |
| ------------- | -------------------------------------------- |
| WASD / arrows | Move                                         |
| Shift         | Sprint (uses stamina)                        |
| Mouse         | Aim                                          |
| Click         | Swing, gather, eat or build the held item    |
| 1-8 / wheel   | Pick a satchel slot                          |
| C             | Open the crafting board                      |
| F / right     | Stoke a fire, cook meat, sleep on a bedroll  |
| P / Esc       | Pause                                        |

## Survive

- **Gather** wood, stone, berries and reed fiber; hunt hares and boars.
- **Craft** an axe, pickaxe, spear, torches and a fur cloak.
- **Build** campfires, palisade walls, spike traps and a bedroll.
- **Endure** hunger and cold; rain and storms chill you and burn fires
  faster.
- **Defend** the camp: ashwolves hunt in packs after dusk and gloamlings
  drift out of the dark, though they will not cross firelight.

## Layout

`game/src/` holds one module per job: `world.js` (simulation),
`terrain.js` (island generation), `creatures.js` (animal AI),
`structures.js`, `items.js`, `inventory.js`, `player.js`, `daycycle.js`,
`weather.js`, and the drawing modules `render.js`, `sprites.js`,
`terrain-art.js`, `lighting.js`, `weather-art.js`, `hud.js` and
`screens.js`. `shots.js` stages the screenshot scenes, and
`tools/capture.mjs` takes them in headless Chrome.

MIT licensed.
