[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/Batsy437/pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/Batsy437/pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

# Saltwind Corsairs

A complete 2D pirate game that plays offline in a desktop browser. Sail a
charted archipelago, mind the wind, trade rum, spice and silk between ports,
and sink the black-sailed raiders that hunt you — then retire rich, or go
down with your ship.

## How to play

- **A / D or ← / →** — steer the helm (the ship only turns while she has way on her)
- **W / S or ↑ / ↓** — raise or lower sail
- **Mouse** — aim the cannons; the dotted arc on the water is the ball's true path
- **Click or Space** — fire a broadside
- **C** — crew & cargo panel (a full hold slows you; more crew fires faster)
- **P** — pause · **M** — mute

The wind decides how fast you sail: a beam reach is quickest, sailing
straight into the wind barely moves you at all. Dock at a port to trade,
repair your hull and hire crew. Retire rich at 1500 gold to win; lose your
hull and the sea keeps the ship.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain canvas 2D and
synthesized WebAudio sound. Hand in with `node main.ts` (see `main.ts`).

Screenshots live in `screenshots/` and are staged with `?shot=` URLs —
`sail`, `crew`, `enemy`, `cannon` — as listed in `shots.json`.
