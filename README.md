# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jthrslm/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jthrslm/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

**Lanterntide**: one day, four waters, twelve species. Aim with the mouse and charge your cast into the shallows, mid water or the deep; watch shadow fish circle the bobber and learn that nibbles lie — strike only on the big splash. Then read the fight: reel while it's calm, let go when it runs or jumps, and keep the line tension in the green band or watch it snap. Land fish into the creel, finish the day's quests, sell the catch in the tackle shop and grow from a bamboo rod and bread crumb to a glowing Lantern Rod and Moon Moth. Willow Pond, Mistfall River, Emberfin Cove and Moonlit Pier each bite differently at dawn, morning, midday, dusk and night — Ember Koi at noon, the Old King Carp at dawn, Lanternfish after dark. All art is painted on canvas and all sound is synthesized with WebAudio; no network, no assets.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 — mouse aims, hold/release casts, SPACE hooks and reels,
# M map · B shop · L log · H help · P pause
```

Source is split by job under `game/js/`: `data.js` (species, spots, gear, quests), `fishing.js` (rules), `scene.js` (world and fish painting), `ui.js` (HUD and panels), `particles.js`, `audio.js`, `main.js` (input and loop).
