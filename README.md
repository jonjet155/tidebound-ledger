# Tidebound Ledger — a drowned-coast tactics campaign

![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jonjet155/tidebound-ledger/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jonjet155/tidebound-ledger/reward.svg)

Entered in [make.fun — best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600).

You command a salvage company retaking 14 flooded causeways from the
Rustbound Covenant. A complete turn-based tactics campaign in the browser:
no build step, no network, plain canvas JavaScript.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## The game

- **Campaign first:** 14 missions on a drowned-coast map (locked / done /
  current), salvage rewards, a mission ledger, between-mission upgrades
  (+HP / +move / +damage per class) and 3 saved squad builds.
- **Six classes, distinct silhouettes:** Bulwark (shield wall, push),
  Lancer (reach, pierce line), Tidecaller (flood tile, mend), Sapper
  (mines, breach cover), Marksman (mark, execute), Runner (dash, flank).
- **Terrain changes the plan:** reed and fort cover, high ground
  (+hit/+range), deep water (slow, exposed, drowning), causeway
  chokepoints, explosive oil barrels that chain.
- **Abilities combine:** Mark → Execute, Push into water or a barrel,
  Flood detonating a mine chain, Shield Wall with a Lancer piercing
  safely behind it.
- **Readable tactics:** move overlay + coral weapon-range dashes that
  never hide the board, initiative turn-order strip, itemised damage
  preview (hit %, damage, every modifier named, counterattack warning,
  kill chance), and miss feedback that says why — "MISS — reed cover −25%".
- **Objectives vary:** rout, hold the causeway N turns, escort the
  lantern cart, destroy the tide-gate. Enemy AI seeks cover and high
  ground, focus-fires marked and weak units, marks before shooting and
  shoves heroes toward the water.
- **Controls:** click select / move / preview / confirm, Tab cycle hero,
  1–4 actions, U undo move, Space end turn, Enter confirm, Esc cancel,
  arrow keys move the cursor.

## Source layout

`game/src/` is split by job: `config.js` (geometry, palette, terrain
rules), `rng.js` (seeded RNG), `terrain.js` (maps, pathfinding),
`units.js` (classes, spawning), `campaign.js` (14 missions, objectives),
`combat.js` (forecast, resolution, hazards), `abilities.js`,
`ai.js` (Rustbound AI), `save.js` (progress, upgrades, builds),
`render-board.js`, `render-hud.js`, `input.js`, `main.js`.

Headless verification: `node tools/playtest.mjs` simulates full missions
(greedy player vs AI) and checks every ability, the forecast maths, and
that missions can be won and lost.

## License

MIT — see `LICENSE`.
