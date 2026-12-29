# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Browser Tetris in vanilla JavaScript and HTML5 Canvas (`index.html`, `style.css`, `game.js`). No dependencies, no `package.json`, no build step. The existing README and UI strings are in Spanish.

## Commands

There is no build, lint or test tooling. Changes are verified by playing the game in a browser.

- Open directly: `start index.html` (Windows)
- Or serve locally: `python -m http.server 8000` or `npx serve .`, then open `http://localhost:8000`

## Architecture

All logic lives in `game.js`: a classic script (not a module) with global mutable state, started by `init()` at the end of the file.

- **Color index is the shared key.** A piece type (1-7) indexes both `PIECES` and `COLORS`, and the same number fills the cells of the piece matrix and of `board` (`0` = empty). Adding or changing a piece means keeping all of these aligned.
- **Collision is the single rule check.** Movement, rotation (with horizontal wall kicks in `tryRotate`), gravity, ghost piece and game-over detection all go through `collide(shape, x, y)`.
- **Piece lifecycle:** `lockPiece()` → `merge()` → `clearLines()` → `spawn()`; `spawn()` calls `endGame()` if the new piece already collides.
- **Hold:** `holdPiece()` stores only the piece type in `holdType`; `holdUsed` blocks a second hold until `lockPiece()`.
- **Loop control:** `loop()` is a `requestAnimationFrame` loop that accumulates time against `dropInterval`. Pause, game over and restart control it through `animId`. `lockPiece()` can run from inside `loop()`, so cancelling `animId` there does not stop the current frame from scheduling the next one.
- **HUD updates are manual:** call `updateHUD()` after changing `score`, `lines` or `level`.

## Coupled values

- `COLS`, `ROWS` and `BLOCK` must match the `width`/`height` of `<canvas id="board">` in `index.html` (`COLS × BLOCK` by `ROWS × BLOCK`).
- `drawPreview()` uses its own cell size (30) and a 4×4 grid, matching the 120×120 `#next-canvas` and `#hold-canvas`.
- The drop speed formula is in `clearLines()`; the initial `dropInterval` is set in `init()`.
- Controls are listed in three places: the `keydown` handler, the side panel in `index.html` and `README.md`.
