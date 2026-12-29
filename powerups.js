'use strict';

// Extra mode power-ups: 1×1 pieces that trigger an effect on landing instead of being merged.
const LINES_PER_POWERUP = 5;
const FREEZE_MS = 5000;
const WILDCARD = 14;

const POWERUPS = {
  15: { name: 'BOMBA', apply: bomb },
  16: { name: 'RAYO', apply: lightning },
  17: { name: 'TINTE', apply: tint },
  18: { name: 'GRAVEDAD', apply: compact },
  19: { name: 'CONGELAR', apply: freeze },
};

const powerEl = document.getElementById('powerup');
const powerStatusEl = document.getElementById('powerup-status');

let powerLines = 0, freezeLeft = 0;

function isPowerUp(type) {
  return type in POWERUPS;
}

// Runs the effect at the landing cell and returns its name for the popup.
function applyPowerUp(type, x, y) {
  POWERUPS[type].apply(x, y);
  return POWERUPS[type].name;
}

function bomb(x, y) {
  for (let r = Math.max(0, y - 1); r <= Math.min(ROWS - 1, y + 1); r++)
    for (let c = Math.max(0, x - 1); c <= Math.min(COLS - 1, x + 1); c++)
      board[r][c] = 0;
}

function lightning(x, y) {
  board[y].fill(0);
  for (const row of board) row[x] = 0;
}

// Every block sharing the colour directly below becomes a wildcard.
function tint(x, y) {
  const target = board[y + 1]?.[x];
  if (!target) return;
  for (const row of board)
    row.forEach((v, c) => { if (v === target) row[c] = WILDCARD; });
}

function compact() {
  for (let c = 0; c < COLS; c++) {
    const blocks = board.map(row => row[c]).filter(v => v !== 0);
    const gap = ROWS - blocks.length;
    for (let r = 0; r < ROWS; r++) board[r][c] = r < gap ? 0 : blocks[r - gap];
  }
}

function freeze() {
  freezeLeft = FREEZE_MS;
}

function isFrozen() {
  return freezeLeft > 0;
}

// A wildcard lets its row clear with one gap.
function isRowComplete(row) {
  const gaps = row.filter(v => v === 0).length;
  return gaps === 0 || (gaps === 1 && row.includes(WILDCARD));
}

function resetPowerUps() {
  powerLines = 0;
  freezeLeft = 0;
  powerEl.classList.toggle('hidden', mode !== 'extra');
  updatePowerStatus();
}

// Called before spawn(), like awardPieces(): index 1 becomes NEXT.
function awardPowerUps(cleared) {
  if (mode !== 'extra') return;
  powerLines += cleared;
  while (powerLines >= LINES_PER_POWERUP) {
    powerLines -= LINES_PER_POWERUP;
    const types = Object.keys(POWERUPS).map(Number);
    queue.splice(1, 0, types[Math.floor(Math.random() * types.length)]);
  }
  updatePowerStatus();
}

// Advanced from the game loop, so the freeze stops while paused.
function tickPowerUps(dt) {
  if (!isFrozen()) return;
  freezeLeft -= dt;
  updatePowerStatus();
}

function updatePowerStatus() {
  powerStatusEl.textContent = isFrozen()
    ? `Congelado ${Math.ceil(freezeLeft / 1000)} s`
    : `Faltan ${LINES_PER_POWERUP - powerLines} líneas`;
}
