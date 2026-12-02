# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Wanfeng1028/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Wanfeng1028/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Nova Harvest is an original arcade game: pilot a harvester skiff through a nebula, gather starspores, chain pickups into combos up to x8, and dodge the drifting void shards. Ember spores pay five times as much — but they spawn beside the danger. Each wave raises the quota, the shard count and the speed, and clearing a wave pays a bonus.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests: every script, sound and sprite is a file under `game/` (sounds are synthesized live with WebAudio).

## How to play

- **WASD / arrow keys** — thrust the skiff
- **Mouse click / Space** — dash toward the cursor (short cooldown, shown as a ring under the ship)
- **P** — pause, **M** — mute, **R** — instant restart after game over
- Chain spore pickups within 3 seconds to raise your combo multiplier; ember spores (orange-red, near shards) are worth 5x
- Touching a void shard costs a life — you have 3, shown as hearts top-right; score is top-center, wave top-left

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
