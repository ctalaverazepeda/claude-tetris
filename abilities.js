'use strict';

// Extra mode abilities: an energy bar filled by clearing lines, spent on one of four powers.
const ENERGY_MAX = 100;
const ENERGY_PER_LINE = 10;
const PREVIEW_PLACEMENTS = 10;
const SLOW_MS = 10000;
const SLOW_FACTOR = 2.5;
const PIECE_NAMES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']; // types 1-7

const energyEl = document.getElementById('energy');
const energyFillEl = document.getElementById('energy-fill');
const energyStatusEl = document.getElementById('energy-status');
const upcomingEl = document.getElementById('upcoming');
const upcomingCtx = document.getElementById('upcoming-canvas').getContext('2d');

let energy = 0, previewLeft = 0, slowLeft = 0, snapshot = null;
let picker = null; // null, 'abilities' or 'swap'

function resetAbilities() {
  energy = 0;
  previewLeft = 0;
  slowLeft = 0;
  snapshot = null;
  picker = null;
  energyEl.classList.toggle('hidden', mode !== 'extra');
  updateEnergyStatus();
  drawUpcoming();
}

function updateEnergyStatus() {
  energyFillEl.style.width = `${energy}%`;
  const ready = energy >= ENERGY_MAX ? '¡Lista! Pulsa E' : `${energy} %`;
  energyStatusEl.textContent = slowLeft > 0 ? `${ready} · Lento ${Math.ceil(slowLeft / 1000)} s` : ready;
}

// The next four pieces after NEXT, shown while the preview ability is active.
function drawUpcoming() {
  upcomingEl.classList.toggle('hidden', previewLeft === 0);
  upcomingCtx.clearRect(0, 0, 160, 160);
  if (previewLeft === 0) return;
  queue.slice(1, 5).forEach((type, i) => {
    const shape = PIECES[type];
    const offX = (4 - shape[0].length) / 2;
    const offY = (4 - shape.length) / 2;
    upcomingCtx.save();
    upcomingCtx.translate((i % 2) * 80, Math.floor(i / 2) * 80);
    shape.forEach((row, r) => row.forEach((v, c) => drawBlock(upcomingCtx, offX + c, offY + r, v, 20)));
    upcomingCtx.restore();
  });
}

// Taken by lockPiece() before the board changes. Drop points of this piece are undone too.
function takeSnapshot() {
  if (mode !== 'extra') return;
  snapshot = {
    board: board.map(row => [...row]),
    type: current.type,
    queue: [...queue],
    holdType, holdUsed, lines, level, dropInterval, combo, backToBack, powerLines, freezeLeft, gameBestCombo,
    score: score - (current.dropPoints ?? 0),
  };
}

// Called by lockPiece() for every locked piece.
function chargeAbilities(cleared) {
  if (mode !== 'extra') return;
  if (previewLeft > 0) previewLeft--;
  energy = Math.min(ENERGY_MAX, energy + cleared * ENERGY_PER_LINE);
  updateEnergyStatus();
}

// Advanced from the game loop, so the slow-down stops while paused.
function tickAbilities(dt) {
  if (slowLeft <= 0) return;
  slowLeft -= dt;
  updateEnergyStatus();
}

function fallSpeedFactor() {
  return slowLeft > 0 ? 1 / SLOW_FACTOR : 1;
}

function openPicker() {
  if (mode !== 'extra' || energy < ENERGY_MAX) return;
  paused = true;
  cancelAnimationFrame(animId);
  showAbilityList();
}

function showPicker(title, text, options) {
  pickerEl.replaceChildren();
  for (const [label, onClick, disabled] of options) {
    addMenuButton(pickerEl, label, '', onClick).disabled = Boolean(disabled);
  }
  showOverlay(title, text, { picker: true });
}

function showAbilityList() {
  picker = 'abilities';
  showPicker('HABILIDAD', 'Esc para cerrar', [
    ['1 · Ver 5 piezas', () => chooseAbility(1)],
    ['2 · Cambiar pieza', () => chooseAbility(2)],
    ['3 · Ralentizar 10 s', () => chooseAbility(3)],
    ['4 · Deshacer', () => chooseAbility(4), !snapshot],
  ]);
}

function showSwapList(text = 'Esc para volver') {
  picker = 'swap';
  showPicker('CAMBIAR PIEZA', text, PIECE_NAMES.map((name, i) => [`${i + 1} · ${name}`, () => swapPiece(i + 1)]));
}

function chooseAbility(number) {
  if (number === 1) {
    previewLeft = PREVIEW_PLACEMENTS;
    drawUpcoming();
  } else if (number === 2) {
    showSwapList();
    return;
  } else if (number === 3) {
    slowLeft = SLOW_MS;
  } else if (number === 4 && snapshot) {
    undo();
  } else {
    return;
  }
  spendEnergy();
}

// A piece that does not fit is refused, so the ability can never end the game.
function swapPiece(type) {
  const piece = makePiece(type);
  if (collide(piece.shape, piece.x, piece.y)) {
    showSwapList('Esa pieza no cabe');
    return;
  }
  current = piece;
  dropAccum = 0;
  spendEnergy();
}

function undo() {
  const s = snapshot;
  snapshot = null;
  board = s.board;
  queue = s.queue;
  ({ holdType, holdUsed, score, lines, level, dropInterval, combo, backToBack, powerLines, freezeLeft, gameBestCombo } = s);
  current = makePiece(s.type);
  dropAccum = 0;
  resetEffects();
  updateHUD();
  updatePowerStatus();
  drawHold();
  drawNext();
}

function spendEnergy() {
  energy = 0;
  updateEnergyStatus();
  closePicker();
}

function closePicker() {
  picker = null;
  paused = false;
  overlay.classList.add('hidden');
  lastTime = performance.now();
  loop(lastTime);
}

// Keyboard control while the picker is open; every other key is ignored.
function handlePickerKey(e) {
  if (e.code === 'Escape') {
    if (picker === 'swap') showAbilityList();
    else closePicker();
    return;
  }
  const number = Number(/^(?:Digit|Numpad)([1-7])$/.exec(e.code)?.[1]);
  if (!number) return;
  if (picker === 'swap') swapPiece(number);
  else chooseAbility(number);
}
