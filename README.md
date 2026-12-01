# Abyssal Angler — Lumen Dive

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/azkamahvin88/abyssal-angler/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/azkamahvin88/abyssal-angler/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) ($100 USDC prize pool).

## The game

You are a small diver with a lamp, sinking into a trench. Catch the glowing
fish, dodge the sea mines and the stinging jellyfish, and grab oxygen
bubbles before your air runs out. The deeper you dive, the darker the
water — and the richer the catch: Abyss Goldfish are worth 50 points, but
they only swim in the Midnight zone and below. Chain catches without taking
a hit to raise your combo multiplier to x2, x3, x5.

- **Catch:** Glowfish +10 · Violetfin +25 · Abyss Goldfish +50 (deep zones only)
- **Hazards:** sea mines and jellyfish cost one heart each (3 hearts)
- **Oxygen:** drains over time, faster the deeper you go; bubbles refill it
- **Zones:** Sunlit → Twilight → Midnight → Abyss, each darker, faster and denser

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD / Mouse | Swim |
| Space | Dash (short burst, cooldown) |
| P | Pause |
| R | Instant restart |
| M | Mute |
| Enter / Click | Start |

## Play it

Serve `game/` with any static server and open `index.html` in a desktop
browser — no build step, no network, no libraries. For local testing:

```sh
node serve.ts
# open http://localhost:8080/
```

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own
code in a headless browser, one per `?shot=` scene (title, mid-play,
deep Abyss dive, game over). They are generated deterministically from a
seed, so the same URL always renders the same frame.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` via
`buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](./LICENSE).
