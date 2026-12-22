# 068

068 is a number puzzle built with React 19, TypeScript, and Vite. Move units between digits until every tile shows **0, 6, or 8**. The game runs entirely in the browser.

**[Play 068 on GitHub Pages](https://presentkim.github.io/068-webgame/)**

## Screenshots

<p align="center">
  <img src="docs/screenshots/welcome.png" width="32%" alt="Welcome screen with scoring and an example move" />
  <img src="docs/screenshots/classic.png" width="32%" alt="Classic mode with a 5 selected as the source tile" />
  <img src="docs/screenshots/cards.png" width="32%" alt="Card count picker with six cards selected" />
</p>

<details>
<summary>Challenge, results, and desktop view</summary>

<p align="center">
  <img src="docs/screenshots/challenge.png" width="32%" alt="Challenge mode in the dark theme with eligible neighbors outlined" />
  <img src="docs/screenshots/result.png" width="32%" alt="Three stars for scoring 8 points in 2 moves" />
</p>

![Classic mode on desktop](docs/screenshots/desktop.png)

</details>

## Run locally

Tested with Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm run build` to generate the static site in `dist/` and `npm run preview` to serve the build locally. To package the built game as a single HTML file, run `node scripts/portable.mjs` after building. The output is `dist/068.html`.

## Languages

The game supports English and Korean. On first launch, Korean browser locales use Korean and other locales use English. Open **Settings → Language** to select English, 한국어, or the browser default. The selection persists across reloads. Changing languages keeps your board, history, records, and timer intact.

## How to play

The welcome screen shows the scoring rules and an example before the board opens. Select **Start new game** for a fresh six-card Classic puzzle. If you have a saved game, choose **Continue** to resume it or **Last result** to review a finished game. The welcome screen does not add to play time. An active Time Attack round still keeps its original deadline.

1. Select a tile to send units from, then select a receiving tile. For example, moving one unit from 7 to 5 makes two 6s. Use Tab to navigate and Enter or Space to select.
2. Each successful tap on a receiving tile moves exactly one unit and counts as one move. Digits stay between 0 and 9 and their sum stays constant.
3. The source stays selected while it has units left. Select it again to deselect it. Finished tiles remain playable.
4. Score 0 points for each 0, 1 point for each 6, and 3 points for each 8. Submit when all tiles are finished. The game reveals the maximum score only after submission. The progress bar tracks finished tiles.

| Stars | Requirement                                | Time Attack bonus |
| ----- | ------------------------------------------ | ----------------- |
| ★☆☆   | Finish the board                           | 0 seconds         |
| ★★☆   | Earn the maximum score                     | 2 seconds         |
| ★★★   | Earn the maximum score in the fewest moves | 4 seconds         |

The live score can exceed the best possible final score on an unfinished board. For example, 8, 8, 2, 0 shows 6 points, but the best finished board with a sum of 18 scores 3.

**Undo** reverses one transfer. **Reset** restores the initial board. After submitting, **Try again** starts another attempt. In Time Attack it starts a fresh timed round.

## Game modes

Select the mode name above the board to switch modes. Select the card count beside it to change the number of cards. Daily and Time Attack use fixed counts. Switching ends the current game. Classic, Challenge, and Efficiency support 4, 6, 8, 10, and 12 cards, with at least 2, 3, 4, 6, and 8 unfinished tiles respectively. The first game favors a six-card board that shows all three scoring digits.

| Mode        | Goal                                                                                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Classic     | Finish any valid board with no time or move limit.                                                                                                                                                                                                      |
| Challenge   | Reach the top score using only horizontal and vertical neighbors. Blue outlines mark eligible destinations for the selected tile.                                                                                                                       |
| Daily       | Solve the same six-card board as everyone else. A new puzzle opens at midnight in Korea (UTC+9). The highest score wins, with fewer moves breaking ties. A game carried past midnight counts toward its start date. Select Today to open the new board. |
| Efficiency  | The minimum move count is visible. Earn three stars to record a win.                                                                                                                                                                                    |
| Time Attack | Start with 90 seconds. Each submission adds the board score to your total and advances to the next puzzle. Each star beyond the first adds two seconds. Reloading or switching tabs does not stop the clock.                                            |

## Sharing puzzles

Use **Share puzzle** in the header or results to copy a link or open the system share sheet. Try the [12-card Challenge](https://presentkim.github.io/068-webgame/?p=PCAAx2o). Confirming starts the original board with zero moves and replaces the saved game. Shared Daily puzzles are practice rounds and do not change daily records. Time Attack starts a fresh 90-second run on the shared board and generates subsequent rounds randomly.

The case-sensitive `p` parameter uses Base62 (`0-9A-Za-z`). A code of 3–7 characters represents 4–12 cards, including leading zeros. Every solvable board has an even digit sum, so the decoder can recover the last digit's parity. The packed integer is `floor(board / 2) * 7 + modeId`. IDs 0–4 represent Classic, Challenge, Daily, Efficiency and Time Attack. IDs 5 and 6 are reserved.

## Scoring and storage

Replacing four 6s with three 8s and a 0 preserves the sum and adds five points. An optimal board therefore needs at most three 6s. For a feasible sum S, the solver finds their count in constant time using `(4 - (S / 2) % 4) % 4`. With six tiles and a sum of 38, four 8s, one 6, and one 0 score 13 points.

For unrestricted transfers, sort the initial digits and the optimal digits separately. Half the sum of their pairwise absolute differences is the minimum move count. For Challenge, the solver compares optimal layouts using minimum-cost flow along grid edges. Each step between neighboring tiles counts separately.

The browser stores the current game, move history, settings, and statistics in local storage under `068:save:v1`. Older multi-unit moves are expanded into individual undo steps. Records are specific to the browser and site origin. Play time counts while the game tab is visible. Invalid saves fall back to a fresh game. Sound and vibration are off by default and depend on device support.

## Project layout

- `src/game/` contains the solver, generator, scoring, transfers, mode rules, and reducer.
- `src/storage/` validates and restores saved state.
- `src/i18n.ts` contains the language resolver and typed translations.
- `src/app/`, `src/components/`, and `src/styles/` implement the interface and responsive themes.
- `tests/` covers game logic, including exhaustive comparisons with the solver.
- `e2e/` exercises desktop and mobile interactions in Chromium.

## Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Playwright serves the production build on port 5189. Rebuild after source changes before running the browser tests.
