# Gobble Run — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/milsyful-hue/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/milsyful-hue/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A complete, original turkey escape game for the
[make.fun bounty "Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01)
($250, 20 places paid). It runs offline in a desktop browser from static
files — no network request, no build step, no library.

## The game

You are a turkey on Thanksgiving morning, and the farmer is coming for
you. Run 1200 metres from the farmyard, through the pumpkin field and the
kitchen, to the safety of the forest gate — while the farmer chases you
down.

- **Run, jump, slide.** Space / ↑ / W or click to jump; ↓ / S to slide
  under the farmer's thrown knives. P pauses, M mutes, R restarts.
- **Dodge everything.** Fences, hay bales, pumpkins, mud puddles, rolling
  pins, falling carving knives — and, in the kitchen, the oven itself.
- **The farmer is always behind you.** Every stumble costs a heart and
  lets him close in; three stumbles and he grabs you. Run clean and he
  falls back.
- **Grab corn, chase feathers.** Corn is worth 10 points, a golden
  feather 50. The score is your distance plus your pickups.
- **Three zones, one goal.** The farmyard, the pumpkin field and the
  kitchen get faster and busier as you run; reach the forest gate at
  1200 m and you are free.
- **Sound, synthesized.** Every gobble, jump, thud and fanfare is made
  with WebAudio — the game ships no audio files at all.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome — the game uses
classic scripts, so it plays from `file://` too.

## Screenshots

`?shot=start|play|kitchen|end&seed=N` stages a deterministic scene for a
screenshot (the same seed always gives the same frame); the four images
under `screenshots/` were taken that way, in Chrome, from this code.

## Layout

- `main.ts` — the entry program (Node 22, standard library only): it
  validates the game and the screenshots against the bounty limits,
  copies them to `/output`, and writes `dossier.json` with the vendored
  make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the playable game as static files: `index.html` plus one
  script per job under `src/` (`config`, `random`, `audio`, `input`,
  `world`, `render`, `shots`, `main`).
- `screenshots/` — four real renders of the game in Chrome.

## License

MIT — see [LICENSE](LICENSE).
