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
<summary>Home, challenges, results, and desktop view</summary>

<p align="center">
  <img src="docs/screenshots/home.png" width="32%" alt="Returning player home" />
  <img src="docs/screenshots/picker.png" width="32%" alt="Mode picker with four challenges" />
  <img src="docs/screenshots/result.png" width="32%" alt="Three stars for scoring 9 points in 5 moves" />
</p>
<p align="center">
  <img src="docs/screenshots/challenge.png" width="24%" alt="Distance limit in dark mode" />
  <img src="docs/screenshots/repeat.png" width="24%" alt="Repetition limit with two locked cards" />
  <img src="docs/screenshots/direction.png" width="24%" alt="Direction limit with one-way arrows" />
  <img src="docs/screenshots/links.png" width="24%" alt="Broken Links board" />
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

First-time players see the rules and an example move. On subsequent visits, the mode picker shows **Continue current game** at the top, or **Last result** after a game ends. Choosing a mode asks for confirmation before discarding an active run. Cancel to keep the board, moves and undo history. Tap the logo to return home. The Time Attack clock continues on Home.

1. Select a tile to send units from, then select a receiving tile. For example, moving one unit from 7 to 5 makes two 6s. Use Tab to navigate and Enter or Space to select.
2. Each successful tap on a receiving tile moves exactly one unit and counts as one move. Digits stay between 0 and 9 and their sum stays constant.
3. The source stays selected while it has units left unless the board is complete or the card locks. Select it again to deselect it. Finished tiles remain playable.
4. Score 0 points for each 0, 1 point for each 6, and 3 points for each 8. Submit when all tiles are finished. The game reveals the maximum score only after submission. The progress bar tracks finished tiles.

| Stars | Requirement | Time Attack bonus on 4 / 6 / 8 cards |
|---|---|---|
| ★☆☆ | Finish the board | 0 seconds |
| ★★☆ | Earn the maximum score | 2 / 3 / 4 seconds |
| ★★★ | Earn the maximum score in the fewest moves | 4 / 6 / 8 seconds |

Finishing clears the selection. You can keep improving the board before submitting. The move target stays locked on one-star results. Home shows the current three-star streak and Statistics includes the longest streak.

The live score can exceed the best possible final score on an unfinished board. For example, 8, 8, 2, 0 shows 6 points, but the best finished board with a sum of 18 scores 3.

**Undo** reverses one transfer. **Reset** restores the starting cards. You have five seconds to undo a reset before making another transfer. **Replay** steps through the current board's moves. Outside Time Attack, **Hint** marks a sender first and reveals the recipient on request.

## Game modes

Start in **Classic** to move freely between any two cards. Choose a mode above the board and select 4, 6, 8, 10 or 12 cards for Classic, challenges and Efficiency.

### Challenges

Try these links to compare four rules on the same starting board.

| Challenge | Rule |
|---|---|
| [Distance limit](https://presentkim.github.io/068-webgame/?p=PCAAx2o) | Move to a horizontal or vertical neighbor. Blue outlines mark valid recipients. |
| [Repetition limit](https://presentkim.github.io/068-webgame/?p=PCAAx2t) | The two cards used in a move lock until a different pair moves. Undo restores the previous locks. On four cards the first move determines the two pairs. If a route stalls, undo or reset. |
| [Direction limit](https://presentkim.github.io/068-webgame/?p=PCAAx2r) | Follow the one-way arrows. Each square forms a cycle so every card is reachable. |
| [Broken Links](https://presentkim.github.io/068-webgame/?p=PCAAx2s) | Transfer only across visible lines. A connected tree derived from the starting digits keeps links identical on replay and sharing. |

### Other modes

- **Daily** gives everyone the same six cards at midnight in Korea (UTC+9). The highest score wins, with fewer moves breaking ties. The start date determines which day receives the result.
- **Efficiency** shows the minimum move count. Earn three stars to record a win.
- **Time Attack** starts a 90-second clock after a countdown. Each submission adds points, awards bonus time and advances to another board. The first five boards favor quick finishes, then five four-card boards offer multiple scores. Boards 11–20 have six cards, with longer routes favored from board 16. Board 21 onward uses eight cards. Reloading and switching tabs keep the original deadline.

## Library and offline play

Bookmark a board in the header. **My puzzles** lists favorites and the last 20 distinct starting boards. **Enter puzzle code** accepts a case-sensitive code. Opening a library item follows the same rules as a shared link.

On a supported browser, visit the production site online once to cache the game. Use **Settings → Install 068** or the browser's Add to Home Screen command. Offline play and shared codes work after the service worker finishes installing. Installation depends on browser and OS support. Settings also offer a colorblind palette, card sounds, rising star tones and vibration.

## Sharing puzzles

The live game shares a [puzzle link](https://068-share.debe3721.workers.dev/en/PCAAx2o) with a [1200 × 630 preview](https://068-share.debe3721.workers.dev/en/PCAAx2o.png) in the sender's language. Anyone with the link can see the starting cards, mode, card count and sum. The preview leaves the best score hidden. A Cloudflare Worker decodes the puzzle and serves Open Graph and Twitter Card tags to link readers. Browsers continue to the original GitHub Pages game, keeping local saves on the same origin. Existing `?p=` links still work with the generic site image. After opening a link, expand **Preview starting cards** to inspect the initial board without starting the game or replacing a save.

Use **Share puzzle** in the header or results to copy a link or open the system share sheet. Confirming starts the original board with zero moves and replaces the saved game. Shared Daily puzzles are practice rounds and do not change daily records. Shared Time Attack starts a fresh run with the shared board, then follows the normal sequence.

The case-sensitive `p` parameter uses Base62 (`0-9A-Za-z`). A code of 3–7 characters represents 4–12 cards, including leading zeros. Every solvable board has an even digit sum, so the decoder can recover the last digit's parity. The original format packs `floor(board / 2) * 7 + modeId`. IDs 0–6 represent Classic, Distance, Daily, Efficiency, Time Attack, Broken Links and Repetition. Direction uses the unused range starting at `7 * 10^n / 2` for up to ten cards and the unused Time Attack slot at twelve cards.

### Running the preview Worker

Run `npx wrangler@4 dev --local` and open `/ko/PCAAx2o.png` or `/en/6t7.png` on the printed address. The matching path without the extension serves the HTML landing page. Local games and forks generate direct links by default. The production origins are set in `src/shareUrl.ts` and `worker/index.ts`.

The Worker uses the game decoder, bundled artwork and built-in compression. It needs no database, image API or account credentials in the client. Run `node scripts/share-art.mjs` after changing the mode names, artwork or font. The generator needs Node.js 24, Playwright Chromium and a Korean font such as Malgun Gothic. Check both languages and commit the generated `worker/art.json`.

Run `npm test` and `npm run build` before release. Deploy Worker changes separately with `npx wrangler@4 deploy` from an authenticated Cloudflare account. Publish any new puzzle formats to the Worker before releasing the corresponding client through the Pages workflow.

## Scoring and storage

Replacing four 6s with three 8s and a 0 preserves the sum and adds five points. An optimal board therefore needs at most three 6s. For a feasible sum S, the solver finds their count in constant time using `(4 - (S / 2) % 4) % 4`. With six tiles and a sum of 38, four 8s, one 6, and one 0 score 13 points.

Random boards target a mix of 20% single-score finishes, 50% multi-score finishes and 30% boards where a lower score takes fewer transfers. Categories use unrestricted distances. Sampling is bounded. The introductory board, Daily, Repetition and Time Attack have additional selection rules.

For unrestricted transfers, sorted matching gives the minimum move count. Repetition accepts only starting boards with a legal sequence reaching that bound. For Distance, Direction and Broken Links the solver compares optimal layouts using minimum-cost flow along the allowed edges. Each step counts separately.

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
