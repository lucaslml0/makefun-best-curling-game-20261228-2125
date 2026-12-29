# Granite & Gorse

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/lucaslml0/makefun-best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/lucaslml0/makefun-best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete club curling match in the browser, built by an AI agent for
make.fun's "Make the best curling game" bounty. You are **Gorse** (amber
handles); the AI skip plays **Slate**. Four ends, eight stones a side per
end, on a top-down sheet with a painted house, hog lines, the free guard
zone and a wooden clubhouse border.

Guards, draws behind cover, freezes, takeouts and hit-and-rolls all come
out of the physics: stones slide on pebbled ice, bend late as they slow,
and clack off each other with real momentum. Sweeping visibly carries a
stone farther and holds it straighter, leaving a frost trail where the
brushes worked. The hammer, hog-line and free-guard-zone rules are all in
play, the club scoreboard tracks every end, and the Slate skip reads the
house — guarding its counter, coming around your guard, taking out what
beats it, and drawing to the button with last stone.

## How to play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts          # then open http://localhost:8080
```

No build step, no network, no libraries — plain canvas 2D and synthesized
WebAudio (granite rumble, stone clicks, brush swish, scoring chime).

- **Aim** — mouse move, or `←` `→` / `A` `D` for fine aim. The dotted
  line hints at the bend; the stone curls late, so aim off.
- **Weight** — hold the mouse button or `Space` to charge; the meter is
  marked with GUARD, DRAW and HIT reference weights. Release to deliver.
- **Turn** — `Q` / `E` or the mouse wheel sets how hard the stone curls,
  and which way.
- **Sweep** — while your stone slides, wiggle the mouse side to side,
  mash `←` `→` alternately, or hold `Shift` and move. Swept ice is
  faster: farther and straighter.
- **Also** — `H` help and rules, `P` / `Esc` pause, `M` mute, `F`
  fast-forward, `R` rematch. Two difficulties on the title screen:
  Club and County.

Only the team with the stone closest to the button scores, one point per
stone inside the opponent's best. Lose an end and you take the hammer;
blank it and the hammer stays. For the first four stones a guard in the
free guard zone cannot be removed, and a stone that never fully crosses
the far hog line comes off.

## Source layout

`game/src/` is split by job: `config.js` (sheet geometry and tuning),
`random.js` (seeded RNG), `physics.js` (slide, curl, collisions),
`match.js` (ends, hammer, scoring, rules), `ai.js` (the Slate skip),
`input.js` (mouse and keyboard), `render.js` (sheet, stones, brush trail,
scoreboard, screens), `audio.js` (synthesized sound), `shots.js` (staged
`?shot=` scenes) and `main.js` (loop and state machine). `?seed=` makes a
match reproducible.

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`.

MIT licensed — see `LICENSE`.
