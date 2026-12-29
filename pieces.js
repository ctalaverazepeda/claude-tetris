'use strict';

// Piece data, piece creation and the queue of upcoming pieces.
const SINGLE = 11;
const GARBAGE = 13; // cell index of garbage and fixed blocks
const QUEUE_SIZE = 5;
const SPECIAL_CHANCE = 0.1;
// Extra mode only; repeated entries make the hollow 3×3 the rarest.
const SPECIAL_TYPES = [8, 8, 8, 9, 9, 9, 10, 10, 10, 12];

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
  '#f06292', // + - pink
  '#a1887f', // U - brown
  '#c0ca33', // Y - lime
  '#5c6bc0', // single - indigo
  '#ad1457', // hollow 3×3 - crimson
  '#8d93a5', // garbage and fixed blocks - gray
  '#00897b', // wildcard - teal
  '#546e7a', // bomb
  '#546e7a', // lightning
  '#546e7a', // tint
  '#546e7a', // gravity
  '#546e7a', // freeze
];

// Drawn on top of the cell colour.
const BLOCK_ICONS = { 14: '★', 15: '💣', 16: '⚡', 17: '🎨', 18: '⬇', 19: '❄' };

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],     // I
  [[2,2],[2,2]],                                   // O
  [[0,3,0],[3,3,3],[0,0,0]],                      // T
  [[0,4,4],[4,4,0],[0,0,0]],                      // S
  [[5,5,0],[0,5,5],[0,0,0]],                      // Z
  [[6,0,0],[6,6,6],[0,0,0]],                      // J
  [[0,0,7],[7,7,7],[0,0,0]],                      // L
  [[0,8,0],[8,8,8],[0,8,0]],                      // +
  [[9,0,9],[9,9,9],[0,0,0]],                      // U
  [[0,0,0,0],[10,10,10,10],[0,10,0,0],[0,0,0,0]], // Y
  [[11]],                                          // single
  [[12,12,12],[12,0,12],[12,12,12]],              // hollow 3×3
  null,                                            // garbage, no piece
  null,                                            // wildcard, no piece
  [[15]], [[16]], [[17]], [[18]], [[19]],          // power-ups
];

let queue = [];

function makePiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function randomType() {
  if (mode === 'extra' && Math.random() < SPECIAL_CHANCE) {
    return SPECIAL_TYPES[Math.floor(Math.random() * SPECIAL_TYPES.length)];
  }
  return Math.floor(Math.random() * 7) + 1;
}

function fillQueue() {
  while (queue.length < QUEUE_SIZE) queue.push(randomType());
}

function resetQueue() {
  queue = [];
  fillQueue();
}

function takeType() {
  const type = queue.shift();
  fillQueue();
  return type;
}

// Called before spawn(): index 1 becomes NEXT once the current NEXT enters the board.
function awardPieces(cleared) {
  if (mode === 'extra' && cleared === 4) queue.splice(1, 0, SINGLE);
}
