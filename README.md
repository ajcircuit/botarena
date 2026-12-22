# BotArena — sealed-bid lots, every loss explained

A light auction-ticket arena: cream paper, teal ink, red stamps. Two
autonomous bot strategies bid on delivery orders in replayable duels, with
big-number bids/scores, a why-formula strip on every lot
(`bid 11 vs 15 · profit 11 − cost 6 = +5 · capacity −2`), a 30-lot heat map
(cell = ceiling, teal = A took it, red = B, pale = nobody), and strategy
personas for every bot. Built for the make.fun bounty
"Build BotArena: a replayable duel arena for autonomous bots".

## Open the app

Open `game/index.html` in desktop Chrome (double-click it). No build step,
no server, no network requests — plain static files under `game/` (`index.html` + `src/duel-engine.js`, `src/built-in-bots.js`, `src/app-ui.js`).

Optional deep links, e.g. `game/index.html?tab=replay&seed=42&a=Marge&b=Taktik%20v2&rstep=11`
(`tab` = arena/replay/board/compare/dev, `step`/`rstep` = order 0–60).

## The discipline: sealed-bid delivery orders

- A duel has exactly **30 delivery orders**. Each needs **1–5 capacity units**
  and pays at most **8–28 points** (the ceiling).
- Each bot starts with **24 capacity units**. Cost is **3 points per unit**.
- On every order both bots see the size, the ceiling and their own remaining
  capacity, and submit one hidden integer bid, or pass.
- A bid is valid only **above cost**, **at or below the ceiling**, with
  **enough capacity** left. The **lowest valid bid wins**; equal bids go to
  the fixed seat priority (seat 0). The winner spends the capacity and earns
  **bid − cost**.
- The same 30 orders are then played again with **seats swapped** (so the
  other bot holds tie priority). Higher total wins; equal totals draw.

## Screens

1. **Arena** — pick bot A, bot B and a seed; play / pause / step forward and
   back through all 60 orders with bids, winner, capacity and score visible.
2. **Replay** — reopen any finished duel from its seed, step order by order,
   and read why each order was won or lost. Seed and duel-log hash are shown
   large.
3. **Leaderboard** — round-robin of all built-in bots (seeds 11, 42, 137;
   each duel plays both seat orders), wins/draws/losses, league points
   (3 per win, 1 per draw) and average score.
4. **Version comparison** — run version X and Y against the same three
   opponents (Sprint, Marge, Zufall-fix) on the same seeds; see the score
   difference and every order where the result changed.
5. **Developer** — the bot interface plus JSON export/import of a full duel
   log (import loads it into Replay).

## Built-in bots (all deterministic)

| Bot | Behaviour |
|---|---|
| Sprint | Bids low to win volume |
| Marge | Bids for margin, lets cheap orders go |
| Taktik v1 | Adapts margin to remaining capacity and orders left |
| Taktik v2 | Taktik + profit-per-capacity gate (passes thin orders while capacity is scarce) |
| Zufall-fix | Seeded pseudo-random bids |
| Sparfuchs | Only takes ≥ 2 profit per capacity unit |

## Determinism

The same seed and the same two bots always produce exactly the same duel log.
The replay screen shows the seed and a short hash of the log
(e.g. Marge vs Taktik v2, seed 42 → hash shown in the header).

## Bot interface / adding a bot

A bot is a plain JavaScript function that receives the visible state and
returns an integer bid or `null` to pass:

```js
function myBot(state) {
  // state: { seed, leg, orderIndex, ordersLeft, size, ceiling, cost,
  //          capacity, score, seat }   // seat 0 wins ties
  if (state.capacity < state.size) return null;   // pass
  const lowest = state.cost + 1;
  if (lowest > state.ceiling) return null;
  return Math.min(state.ceiling, lowest + 2);     // bid
}
```

Register it in `game/index.html` next to the other bots:

```js
BOTS["MyBot"] = { tag: "What it does", bid: myBot };
```

It then appears in every picker and in the leaderboard automatically.
Keep it deterministic: derive any randomness from `state.seed`
(see `Zufall-fix`), never from `Math.random()` or the clock.

## Build / deliverables

`main.ts` (Node 22, standard library only) writes `game/`, `screenshots/`
and `dossier.json` to `/output` (override with `OUTPUT_DIR`). It is
self-contained and byte-for-byte deterministic across runs:

```sh
node --experimental-strip-types main.ts
```

Screenshots: `screenshots/1-arena.png`, `2-replay.png`, `3-leaderboard.png`,
`4-compare.png` (1280×900, seed and hash readable in 1 and 2).

## License

MIT — see `LICENSE`.

## Build the entry dossier

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (make.fun kit library, unchanged).

![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)
![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/ajcircuit/botarena/rank.svg)
![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/ajcircuit/botarena/reward.svg)
[make.fun bounty](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
