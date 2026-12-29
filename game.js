'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const GARBAGE = 13; // cell index of garbage and fixed blocks
const MAX_DT = 100; // a hidden tab must not consume challenge time

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
];
COLORS[GARBAGE] = '#8d93a5';

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeBtn = document.getElementById('theme-toggle');

let gridColor = '#22222e';

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let holdType, holdUsed;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function makePiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function randomPiece() {
  return makePiece(Math.floor(Math.random() * 7) + 1);
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  let rotated = rotateCW(current.shape);
  if (rotationReversed()) rotated = rotateCW(rotateCW(rotated)); // counter-clockwise
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      current.rotated = true;
      return;
    }
  }
}

// Returns false if part of the piece stayed above the board (possible after rising garbage).
function merge() {
  let inside = true;
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++) {
      if (!current.shape[r][c]) continue;
      const row = board[current.y + r];
      if (!row) {
        inside = false;
        continue;
      }
      row[current.x + c] = current.shape[r][c];
      rememberLocked(row, current.x + c);
    }
  return inside;
}

// A T piece locked right after a rotation with 3 of its 4 box corners filled (walls count).
function isTSpin() {
  if (current.type !== 3 || !current.rotated) return false;
  const corners = [[0, 0], [2, 0], [0, 2], [2, 2]];
  return corners.filter(([dx, dy]) => collide([[1]], current.x + dx, current.y + dy)).length >= 3;
}

// Removes full rows and returns their positions before removal.
function clearLines() {
  const rows = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      const originalRow = r - rows.length;
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      rows.push(originalRow);
      r++;
    }
  }
  if (rows.length) {
    lines += rows.length;
    level = startLevel() + Math.floor(lines / 10);
    dropInterval = dropSpeed(level);
  }
  return rows;
}

function dropSpeed(atLevel) {
  return Math.max(100, 1000 - (atLevel - 1) * 90);
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  if (gy > current.y) current.rotated = false;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    current.rotated = false;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  const tSpin = isTSpin(); // checked before the piece becomes part of the board
  const lockLevel = level;
  if (!merge()) {
    endGame();
    return;
  }
  const rows = clearLines();
  const perfect = rows.length > 0 && board.every(row => row.every(v => v === 0));
  const { points, labels } = scoreLock(rows.length, tSpin, perfect, lockLevel);
  score += points;
  addEffects(rows, labels, points);
  updateHUD();
  if (finishChallenge()) return;
  holdUsed = false;
  spawn();
  drawHold();
}

// Stores the current piece and brings back the held one (once per locked piece).
function holdPiece() {
  if (holdUsed) return;
  const incoming = holdType;
  holdType = current.type;
  holdUsed = true;
  dropAccum = 0;
  if (incoming) {
    current = makePiece(incoming);
    if (collide(current.shape, current.x, current.y)) endGame();
  } else {
    spawn();
  }
  drawHold();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK, boardAlpha(board[r], c));

  // on game over the spawned piece overlaps the stack, so show the board only
  if (gameOver) return;

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);

  drawEffects();
}

// Draws a piece type centred on a 4×4 side canvas; an empty type just clears it.
function drawPreview(context, type) {
  const NB = 30;
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  if (!type) return;
  const shape = PIECES[type];
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(context, offX + c, offY + r, shape[r][c], NB);
}

function drawNext() {
  drawPreview(nextCtx, next.type);
}

function drawHold() {
  drawPreview(holdCtx, holdType);
  holdCanvas.classList.toggle('locked', holdUsed);
}

function endGame(won = false) {
  gameOver = true;
  cancelAnimationFrame(animId);
  draw();
  const name = challenge ? `${challenge.name} · ` : '';
  showOverlay(won ? '¡COMPLETADO!' : 'GAME OVER', `${name}Puntuación: ${score.toLocaleString()}`, { won });
}

function togglePause() {
  if (gameOver || inMenu) return;
  paused = !paused;
  if (!paused) {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    showOverlay('PAUSA', '');
  }
}

function loop(ts) {
  const dt = Math.min(Math.max(ts - lastTime, 0), MAX_DT);
  lastTime = ts;
  dropAccum += dt;
  updateEffects(dt);
  tickMode(dt);
  if (gameOver) return;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      current.rotated = false;
    } else {
      lockPiece();
      if (gameOver) return; // don't schedule another frame
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = startLevel();
  paused = false;
  gameOver = false;
  dropInterval = dropSpeed(level);
  dropAccum = 0;
  holdType = null;
  holdUsed = false;
  resetScoring();
  resetEffects();
  setupMode();
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  drawHold();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (inMenu) return;
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) {
        current.x--;
        current.rotated = false;
      }
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) {
        current.x++;
        current.rotated = false;
      }
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      // leave browser shortcuts such as Ctrl/Cmd+C alone
      if (!e.repeat && !e.ctrlKey && !e.metaKey) holdPiece();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

function applyTheme(theme, persist) {
  const light = theme === 'light';
  document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
  themeBtn.textContent = light ? '☾ Oscuro' : '☀ Claro';
  themeBtn.setAttribute('aria-pressed', String(light));
  themeBtn.setAttribute('aria-label', light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || gridColor;
  if (persist) {
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
  }
  if (current) draw(); // refresca el canvas aunque el juego esté en pausa o terminado
}

themeBtn.addEventListener('click', () => {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  applyTheme(isLight ? 'dark' : 'light', true);
  themeBtn.blur(); // evita que Space reactive el botón
});

applyTheme(document.documentElement.getAttribute('data-theme'), false);

showMenu();
