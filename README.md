# QUARTERFORGE

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/namduong-dev1809/quarterforge/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/namduong-dev1809/quarterforge/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

An arcade-hall tycoon for the desktop browser, played with mouse and keyboard. **Every cabinet on the floor runs a game you coded upstairs.** You run a hall seen in cross-section: a dev loft and a workshop in the back, seven building slots on the floor, the street door on the right, and from month 2 a rival hall across the street.

**The loop.** Developers in the loft code a game (pick one of 5 genres and one of 3 budgets; a hit can get a sequel). The finished board goes into a cabinet on the floor. Visitors (kids, pros, dates, regulars) walk in, change money at the token booth, queue at the machine that pulls them most, play, and drop coins that fly up to the cash counter. Price each cabinet, level every machine from Lv1 to Lv3, fit deluxe seats and co-op decks, wire neighbour synergies, keep the snack bar stocked, hire technicians before machines break, and swap fresh boards in as old games gather cobwebs.

**The size of it.** 8 machines (cabinet, claw crane, token booth, snack bar, jukebox, pinball, air hockey, photo booth), 18 upgrades, 5 genres with weekly hot/out trends, 3 dev budgets, 4 crowds, 9 town events forecast a week ahead, 4 neighbour synergies, 3 staff roles, 84 days.

**The pressure.** Trends shift every week. Rent climbs every month. Pixel Palace opens across the street on day 29 and runs whatever genre is hot: out-class it with your best hot cabinet or lose a fifth of the crowd. Three closing times in the red and the bank takes the keys. Reach a net worth of $12,000 by day 84.

**The twist: you can rig a cabinet.** It swallows about twice the quarters right away. Every cheated player raises a suspicion meter that cools only on clean days, and every Saturday the Coin Courier critic walks the floor with a magnifying glass. High suspicion means a one-star review and an empty hall. The monthly ledger grades the month and names the most expensive avoidable mistake.

## Play

```bash
node serve.ts
```

Then open http://localhost:8080. No build step, no network.

| Input | Action |
| --- | --- |
| Click a build card (or 1-8), then an empty slot | Build any of the 8 machines |
| Click a machine | Inspect it: price, freshness, wear, earnings |
| [ and ] | Lower or raise the selected cabinet's price |
| X | Rig or unrig the selected cabinet |
| W / U / O | Swap in a fresh board / deluxe seat / co-op deck |
| V | Level the selected machine up (Lv1 to Lv3) |
| G | Start coding the game set in the Studio panel |
| S | Restock the snack bar |
| C / L | Crew and visitors view / profit ledger |
| Space, F | Pause, cycle speed 1x 2x 4x |
| R | Play again after the end |

## Source

`game/src/`: `economy.js` (clock, books, month close), `events.js` (town events and the rival hall), `synergy.js` (neighbour bonuses), `crowd.js` (visitors), `demand.js` (trends and pull), `floor.js` (player actions on slots), `studio.js` (making games), `staff.js`, `critic.js`, `scene.js` and `sprites.js` (canvas art), `hud.js` and `screens.js` (DOM panels), `shots.js` and `pilot.js` (screenshot scenes played by a scripted player), `audio.js` (WebAudio blips).

`tools/shoot.sh` renders the four screenshots from `?shot=floor&seed=11` and `?shot=title|crew|ledger&seed=7`. `tools/simcheck.mjs` plays whole runs headless to check the balance.

MIT licensed.
