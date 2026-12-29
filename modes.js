'use strict';

// Start menu, game modes and the five challenges.
const GARBAGE_INTERVAL = 10000;
const INVISIBLE_DELAY = 500;
const INVISIBLE_FADE = 300;

// Bottom rows of the "fixed blocks" challenge (# = block).
const FIXED_LAYOUT = [
  '##......##',
  '#...##...#',
  '.###..###.',
  '###.##.###',
];

let mode = 'classic', challenge = null, inMenu = false;
let elapsed = 0, garbageTimer = 0, lockedCells = [];

const CHALLENGES = [
  {
    id: 'sprint', name: 'Sprint', goal: '40 líneas en 2 minutos',
    isWon: () => lines >= 40,
    isLost: () => elapsed >= 120000,
    status: () => `${lines}/40 líneas · ${clock(120000 - elapsed)}`,
  },
  {
    id: 'garbage', name: 'Basura', goal: 'Sobrevive 2 minutos',
    tick(dt) {
      garbageTimer += dt;
      if (garbageTimer < GARBAGE_INTERVAL) return;
      garbageTimer -= GARBAGE_INTERVAL;
      raiseGarbage();
    },
    isWon: () => elapsed >= 120000,
    status: () => `${clock(120000 - elapsed)} · sube en ${Math.ceil((GARBAGE_INTERVAL - garbageTimer) / 1000)} s`,
  },
  {
    id: 'fixed', name: 'Bloques fijos', goal: 'Elimina todos los grises',
    setup() {
      FIXED_LAYOUT.forEach((pattern, i) => {
        board[ROWS - FIXED_LAYOUT.length + i] = [...pattern].map(ch => ch === '#' ? GARBAGE : 0);
      });
    },
    isWon: () => !board.some(row => row.includes(GARBAGE)),
    status: () => `${board.flat().filter(v => v === GARBAGE).length} grises`,
  },
  {
    id: 'invisible', name: 'Invisible', goal: '20 líneas sin ver el tablero',
    isWon: () => lines >= 20,
    status: () => `${lines}/20 líneas`,
  },
  {
    id: 'reverse', name: 'Inversa', goal: '30 líneas, giro invertido desde nivel 5',
    startLevel: 4,
    isWon: () => lines >= 30,
    status: () => `${lines}/30 líneas${rotationReversed() ? ' · giro invertido' : ''}`,
  },
];

const menuEl = document.getElementById('menu');
const actionsEl = document.getElementById('overlay-actions');
const pickerEl = document.getElementById('picker');
const menuBtn = document.getElementById('menu-btn');
const challengeEl = document.getElementById('challenge');
const challengeNameEl = document.getElementById('challenge-name');
const challengeStatusEl = document.getElementById('challenge-status');

function clock(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function startLevel() {
  return challenge ? challenge.startLevel ?? 1 : chosenLevel;
}

function rotationReversed() {
  return challenge?.id === 'reverse' && level >= 5;
}

// Called by init() once the board is empty.
function setupMode() {
  elapsed = 0;
  garbageTimer = 0;
  lockedCells = [];
  challenge?.setup?.();
  challengeEl.classList.toggle('hidden', !challenge);
  challengeNameEl.textContent = challenge ? `${challenge.name}: ${challenge.goal}` : '';
  updateChallengeStatus();
}

function updateChallengeStatus() {
  challengeStatusEl.textContent = challenge ? challenge.status() : '';
}

// Ends the game if the challenge is decided. Returns true when it did.
function finishChallenge() {
  if (!challenge) return false;
  const won = challenge.isWon();
  if (!won && !challenge.isLost?.()) return false;
  updateChallengeStatus();
  endGame(won);
  return true;
}

// Advanced from the game loop, so every timer stops while paused.
function tickMode(dt) {
  elapsed += dt;
  challenge?.tick?.(dt);
  if (gameOver || finishChallenge()) return;
  updateChallengeStatus();
}

// Pushes a row with one gap in from the bottom, lifting the active piece if needed.
function raiseGarbage() {
  const overflow = board[0].some(v => v !== 0);
  const row = new Array(COLS).fill(GARBAGE);
  row[Math.floor(Math.random() * COLS)] = 0;
  board.shift();
  board.push(row);
  if (overflow) {
    endGame(false);
    return;
  }
  while (collide(current.shape, current.x, current.y)) {
    current.y--;
    current.rotated = false;
  }
}

// Cells are tracked by row array, which survives line clears and rising garbage.
function rememberLocked(row, col) {
  if (challenge?.id !== 'invisible') return;
  lockedCells = lockedCells.filter(cell => elapsed - cell.at < INVISIBLE_DELAY + INVISIBLE_FADE);
  lockedCells.push({ row, col, at: elapsed });
}

function boardAlpha(row, col) {
  if (challenge?.id !== 'invisible' || gameOver) return 1;
  const cell = lockedCells.find(c => c.row === row && c.col === col);
  if (!cell) return 0;
  return Math.max(0, Math.min(1, 1 - (elapsed - cell.at - INVISIBLE_DELAY) / INVISIBLE_FADE));
}

function showOverlay(title, text, { menu = false, won = false, picker = false, pause = false } = {}) {
  overlayTitle.textContent = title;
  overlayTitle.classList.toggle('accent', menu || won || picker);
  overlayScore.textContent = text;
  menuEl.classList.toggle('hidden', !menu);
  pickerEl.classList.toggle('hidden', !picker);
  actionsEl.classList.toggle('hidden', menu || picker);
  setPauseView(pause ? 'main' : null);
  overlay.classList.remove('hidden');
}

function showMenu() {
  cancelAnimationFrame(animId);
  inMenu = true;
  showOverlay('MODO DE JUEGO', '', { menu: true });
}

function startGame(modeId, challengeId) {
  mode = modeId;
  challenge = CHALLENGES.find(c => c.id === challengeId) ?? null;
  inMenu = false;
  init();
}

function addMenuButton(container, label, detail, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (detail) {
    const small = document.createElement('small');
    small.textContent = detail;
    button.appendChild(small);
  }
  button.addEventListener('click', () => {
    button.blur();
    onClick();
  });
  container.appendChild(button);
  return button;
}

addMenuButton(document.getElementById('mode-list'), 'Clásico', '', () => startGame('classic'));
addMenuButton(document.getElementById('mode-list'), 'Extra', 'Piezas especiales', () => startGame('extra'));
for (const c of CHALLENGES) {
  addMenuButton(document.getElementById('challenge-list'), c.name, c.goal, () => startGame('challenge', c.id));
}
menuBtn.addEventListener('click', () => {
  menuBtn.blur();
  showMenu();
});
