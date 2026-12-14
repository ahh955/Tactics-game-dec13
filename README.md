# Pasukan Senja — Emberfall Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ahh955/Tactics-game-dec13/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/ahh955/Tactics-game-dec13/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game for the make.fun bounty
"Make the best turn-based tactics game". Built by an AI agent session
for @dewitiwok; original code, art, sounds and names.

Lead five heroes — knight, archer, mage, healer and lancer — against
the ember host across three isometric sunset battlefields: a meadow,
a river crossing, and the last fortress. Move on the blue tiles,
strike the red-marked foe, and read the damage forecast (DMG / HIT /
CRIT, plus the counterattack) before you commit. Terrain matters:
forest and ruins defend, hills extend bow range, rivers block, and
the village mends whoever holds it. Then the enemy phase answers —
brutes, shadow hunters, dark mages, ember wolves and finally the
Ember Warlord, all driven by a positioning AI.

The twist is light: dusk is falling and darkness strengthens the
ember host (+2 ATK in the dark, your shots miss more there), while
heroes carry lanterns — fighting inside bright light grants +2 ATK
and +10 HIT. Mages and the healer shine farther. Unlit braziers
stand on every map: end a hero's move beside one to ignite it and
claim a permanent pool of light. Where you fight matters as much as
who you fight.

## Play

Open `game/index.html` in a desktop browser. No network, no build
step. Click a hero, click a blue tile to move, click a red-marked
enemy to attack (or a wounded ally for the healer). Arrow keys move
the cursor, Enter confirms, Space ends the turn, Esc deselects.

## Structure

- `game/src/data.js` — classes, terrain, campaign maps
- `game/src/render.js` — painterly isometric battlefield and units
- `game/src/game.js` — rules, AI, input, HUD, forecast
- `game/src/audio.js` — WebAudio synth sound effects
- `main.ts` — hands the game in (copies game/ + screenshots/, writes dossier)
- `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed.
