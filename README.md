# QUARTERFORGE

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/namduong-dev1809/quarterforge/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/namduong-dev1809/quarterforge/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

An arcade-hall tycoon for the desktop browser, played with mouse and keyboard. You run a hall seen in cross-section: a dev loft and a workshop in the back, seven building slots on the floor, the street door on the right.

**The loop.** Developers in the loft code a game (pick a genre and a budget tier). The finished game board goes into a cabinet on the floor. Visitors walk in, change money at the token booth, queue at the machine that pulls them most, play, and drop coins that fly up to the cash counter. Price each cabinet, keep the snack bar stocked, hire technicians before machines break, and swap fresh boards in as old games gather cobwebs.

**The pressure.** Genre trends shift every week. Rent climbs every month. Three closing times in the red and the bank takes the keys. Reach a net worth of $10,000 by day 84.

**The twist: you can rig a cabinet.** It swallows about twice the quarters right away. Players notice, and every Saturday the Coin Courier critic walks the floor. Get caught and the one-star review keeps the crowd away for the rest of the week. The monthly ledger names the most expensive avoidable mistake.

## Play

```bash
node serve.ts
```

Then open http://localhost:8080. No build step, no network.

| Input | Action |
| --- | --- |
| Click a build card (or 1-4), then an empty slot | Build a Cabinet, Claw Crane, Token Booth or Snack Bar |
| Click a machine | Inspect it: price, freshness, wear, earnings |
| [ and ] | Lower or raise the selected cabinet's price |
| X | Rig or unrig the selected cabinet |
| W / U | Swap in a fresh board / deluxe seat upgrade |
| G | Start coding the game set in the Studio panel |
| S | Restock the snack bar |
| C / L | Crew and visitors view / profit ledger |
| Space, F | Pause, cycle speed 1x 2x 4x |
| R | Play again after the end |

## Source

`game/src/`: `economy.js` (clock, books, month close), `crowd.js` (visitors), `demand.js` (trends and pull), `floor.js` (player actions on slots), `studio.js` (making games), `staff.js`, `critic.js`, `scene.js` and `sprites.js` (canvas art), `hud.js` and `screens.js` (DOM panels), `shots.js` and `pilot.js` (screenshot scenes played by a scripted player), `audio.js` (WebAudio blips).

`tools/shoot.sh` renders the four screenshots from `?shot=floor|title|crew|ledger&seed=7`. `tools/simcheck.mjs` plays whole runs headless to check the balance.

MIT licensed.
