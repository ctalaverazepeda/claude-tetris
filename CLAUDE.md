# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Browser Tetris in vanilla JavaScript and HTML5 Canvas (`index.html`, `style.css`, `game.js`, `scoring.js`, `effects.js`, `modes.js`, `pause.js`, `pieces.js`, `powerups.js`, `abilities.js`). No dependencies, no `package.json`, no build step. The existing README and UI strings are in Spanish.

## Commands

There is no build, lint or test tooling. Changes are verified by playing the game in a browser.

- Open directly: `start index.html` (Windows)
- Or serve locally: `python -m http.server 8000` or `npx serve .`, then open `http://localhost:8000`

## Architecture

Classic scripts (not modules) sharing global scope. `game.js` holds the core, is loaded last and starts the app with `showMenu()`; `init()` starts a game. Feature files load before it and must only read its constants inside functions.

- `pieces.js`: `COLORS`, `PIECES`, `makePiece()` and the `queue` of upcoming piece types (`queue[0]` is NEXT).
- `powerups.js`: 1×1 power-up pieces (`lockPiece()` applies them instead of `merge()`), freeze timer and `isRowComplete()` (wildcard rule).
- `abilities.js`: energy bar, picker (it sets `paused` and takes all keys) and four abilities. New per-game state that a lock changes must be added to `takeSnapshot()` and `undo()`.
- `scoring.js`: `scoreLock()` owns line points, combo, T-spin, back-to-back and Perfect Clear.
- `effects.js`: row flash, popups (timed by `updateEffects(dt)` from `loop()`) and Web Audio sounds.
- `modes.js`: start menu, overlay and challenge objects (`setup`, `tick`, `isWon`, `isLost`, `status`). Timers accumulate in `tickMode(dt)`; never use `setTimeout`.
- `pause.js`: pause menu views (`setPauseView()`, called by `showOverlay()`), the chosen start level (returned by `startLevel()` outside challenges) and held-key blocking (`acceptKey()`; call `resetPauseInput()` when pausing and when a game starts).

- **Color index is the shared key.** A piece type (1-7 standard, 8-12 Extra only) indexes both `PIECES` and `COLORS` (13 garbage and 14 wildcard have no piece; 15-19 are power-ups), and the same number fills the cells of the piece matrix and of `board` (`0` = empty). Adding or changing a piece means keeping all of these aligned.
- **Collision is the single rule check.** Movement, rotation (with horizontal wall kicks in `tryRotate`), gravity, ghost piece and game-over detection all go through `collide(shape, x, y)`.
- **Piece lifecycle:** `lockPiece()` → `isTSpin()` → `merge()` → `clearLines()` → `scoreLock()` → `spawn()`; `spawn()` calls `endGame()` if the new piece already collides.
- **T-spin flag:** `current.rotated` is set by `tryRotate()` and must be cleared by any code that moves the piece.
- **Hold:** `holdPiece()` stores only the piece type in `holdType`; `holdUsed` blocks a second hold until `lockPiece()`.
- **Loop control:** `loop()` is a `requestAnimationFrame` loop that accumulates time against `dropInterval`. Pause, game over and restart control it through `animId`. `lockPiece()` can run from inside `loop()`, so cancelling `animId` there does not stop the current frame from scheduling the next one.
- **Start level:** `init()` stores `startLevel()` in `baseLevel`; during play use `baseLevel`, since the pause menu can change what `startLevel()` returns.
- **HUD updates are manual:** call `updateHUD()` after changing `score`, `lines` or `level`.

## Coupled values

- `COLS`, `ROWS` and `BLOCK` must match the `width`/`height` of `<canvas id="board">` in `index.html` (`COLS × BLOCK` by `ROWS × BLOCK`).
- `drawPreview()` uses its own cell size (30) and a 4×4 grid, matching the 120×120 `#next-canvas` and `#hold-canvas`.
- The drop speed formula is in `dropSpeed()`.
- Controls are listed in three places: the `keydown` handler, the side panel in `index.html` (the pause menu copies this list) and `README.md`.
