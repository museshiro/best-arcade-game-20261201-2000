# STARFORGE SALVAGE

[![Make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/museshiro/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/museshiro/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Catch falling starlight. Graze the void. Salvage the forge.**

An original arcade game for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun.

## The game

You pilot a salvage skiff at the bottom of a star-forge. Star-shards rain
from above — catch them in your cargo scoop to score. Void-mines and
ember-debris rain down too, and one hit costs a life (you get three, with a
flash and a clear cause: `HIT BY A VOID-MINE` or `HIT BY EMBER-DEBRIS`).

**Graze scoring pays for risk:** a shard caught close to a mine is worth
3x and builds your COMBO multiplier (up to x8). Miss a shard and the combo
breaks. Waves escalate every 22 seconds — faster falls, more mines, and
shard patterns: streams, arcs, crosswind gusts, and minefield rows with a
single shard gap.

- **HUD, always visible:** SCORE big at top centre, LIVES (skiff icons)
  top-left, WAVE number top-right, COMBO meter under the score.
- **Controls:** ← → or A / D to steer, mouse steers too, P pause, M mute,
  R instant restart after game over, Space / click to launch.
- **Screens:** title with controls + best score, pause, and a game-over
  screen showing FINAL SCORE, best, wave reached, and shards salvaged.
- **Sound:** all WebAudio synth — catch chime, graze ping, explosion,
  wave fanfare, and a low bass pulse. No audio files.
- **Art:** all procedural canvas — neon-on-deep-space, the nearest threat
  brightest. No image files, no network requests, plays offline.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome. Screenshot scenes are staged
deterministically with `?shot=start|play|graze|end`, and the four
screenshots in `screenshots/` are real renders of the game's own code
(title, mid-wave action, a graze combo moment, game over).

## Files

| File | Job |
| --- | --- |
| `game/src/config.js` | every tuning number in one place |
| `game/src/random.js` | seeded generator for repeatable scenes |
| `game/src/input.js` | keyboard + mouse steering |
| `game/src/audio.js` | WebAudio synth sounds + music pulse |
| `game/src/entities.js` | the skiff, falling things, catch / hit rules |
| `game/src/waves.js` | the wave director: patterns that escalate |
| `game/src/render.js` | all procedural drawing + HUD + screens |
| `game/src/shots.js` | deterministic staged screenshot scenes |
| `game/src/main.js` | game loop and screen state machine |
| `main.ts` | hands the game in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | tiny local static server for play-testing |

## License

MIT — see [LICENSE](LICENSE).
