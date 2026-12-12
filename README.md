# Petal Post — Sunroute Deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/arvm12gt/petal-post-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/arvm12gt/petal-post-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete, bright roguelike deckbuilder for the desktop browser. You are
**Pip, the sun courier**, delivering the dawn letter across nine rooms of
sky-garden while storm-and-wilt foes try to soak the mail. No dark dungeon:
cream, coral and teal, flower hills, floating islands, and a cat in a post
cap holding a glowing letter.

![Battle: hand, energy, enemy intents, route map, relics and piles on one screen](screenshots/1-battle.jpg)

## The run

- **Map of rooms** — the Sunroute: 8 rows of branching rooms (battle, elite,
  shop, rest, event) ending at the boss, **The Long Grey**. The whole route
  stays visible as a ribbon even mid-battle.
- **Combat with readable intents** — every foe shows exactly what it will do
  next (`ATK 10`, `SAP 5`, `BLOCK 14`, `SUMMON`, `CHARGING…`) before it acts,
  so each turn is a planning problem: block the hit, race the kill, or set up
  Sap and Exposed for next turn.
- **Deckbuilding** — 36 cards (attacks, skills, powers; common to rare, each
  with an upgraded `+` form), draft 1 of 3 after every battle — or skip, a
  thin deck is a strong deck. Remove cards at shops, upgrade at picnic hills.
- **Builds** — 14 relics, 6 potions, gold, 6 roadside events with real
  trade-offs, elite fights that pay relics, and keywords that combine:
  **Block, Sap** (damage over time), **Exposed** (+50% taken), **Drowsy**
  (−25% dealt), **Sun** (+attack damage), **Thorns**, **Exhaust**.
- **Feel** — cards fan, lift and glow; damage numbers land; foes lunge and
  flash; petal bursts, screen shake, turn banners, synthesized sound effects
  and a music-box loop. All art is canvas shapes drawn at runtime — no image
  files, no fonts, no network requests.

## Controls

Mouse: click cards, foes, rooms, potions and buttons. Keyboard: `1`–`9` play
a card, `E` / `Enter` end turn, `D` deck, `H` help, `Esc` cancel.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

Hand in the entry (copies `game/` + `screenshots/` to `/output` and writes
`dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Balance, measured not guessed

The combat/run engine (`game/src/engine.js`) is pure logic with no DOM, so
`tools/simulate.mjs` plays full runs through the exact same code with a
greedy bot (drafts, shops, rests, events, elite choices and all):

```
$ node tools/simulate.mjs 2000
Petal Post Monte Carlo — greedy bot, 2000 full runs
  win rate:        22.6%  (451/2000)
  avg rooms:       7.46 / 9
  avg battles won: 4.27
  avg deck size:   13.4 cards
  avg HP on win:   24.9
```

A first version of the tuning gave the bot a 0.0% win rate; enemy HP, attack
values, row scaling and the boss were adjusted against these numbers until a
greedy bot — which never plans around intents as well as a human — wins about
one run in four to five. Deaths spread across the route instead of walling at
one room.

## Layout

- `game/index.html` — the page (canvas, no build step)
- `game/src/cards.js` — 36 cards, 14 relics, 6 potions, all data-driven
- `game/src/foes.js` — 11 foes with intent move lists, encounters, events
- `game/src/engine.js` — seeded route generation, combat, rewards, shop
- `game/src/art.js` — every character, icon and backdrop, drawn in code
- `game/src/ui.js` — cards, top bar, route ribbon, intent bubbles, tooltips
- `game/src/main.js` — screens, input, effects, screenshot staging
- `game/src/audio.js` — synthesized SFX and music-box loop
- `tools/simulate.mjs` — Monte Carlo balance bot
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in

MIT licensed. Original idea, art, names and sounds.
