'use strict';

// Visual skins: each one owns a palette, a board background and a cell draw function.
const skinSelect = document.getElementById('skin-select');

function drawRetro(context, x, y, size, color) {
  context.fillStyle = color;
  context.fillRect(x + 1, y + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x + 1, y + 1, size - 2, 4);
}

function drawNeon(context, x, y, size, color) {
  context.save();
  context.shadowColor = color;
  context.shadowBlur = size * 0.4;
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.strokeRect(x + 3, y + 3, size - 6, size - 6);
  context.shadowBlur = 0;
  context.globalAlpha *= 0.25;
  context.fillStyle = color;
  context.fillRect(x + 3, y + 3, size - 6, size - 6);
  context.restore();
}

function fillRounded(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.fill();
}

function drawPastel(context, x, y, size, color) {
  context.fillStyle = color;
  fillRounded(context, x + 1, y + 1, size - 2, size - 2, size * 0.25);
  context.fillStyle = 'rgba(255,255,255,0.35)';
  fillRounded(context, x + 4, y + 4, size - 8, size * 0.22, size * 0.1);
}

// A 6×6 pixel texture: lit top/left edge, shaded bottom/right edge, dithered middle.
function drawPixel(context, x, y, size, color) {
  const step = (size - 2) / 6;
  context.fillStyle = color;
  context.fillRect(x + 1, y + 1, size - 2, size - 2);
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++) {
      if (r === 0 || c === 0) context.fillStyle = 'rgba(255,255,255,0.35)';
      else if (r === 5 || c === 5) context.fillStyle = 'rgba(0,0,0,0.35)';
      else if ((r + c) % 2) context.fillStyle = 'rgba(0,0,0,0.12)';
      else continue;
      context.fillRect(x + 1 + c * step, y + 1 + r * step, step, step);
    }
}

// Palettes share the indexes of COLORS. An empty background or grid keeps the theme's one.
const SKINS = {
  retro: { colors: COLORS, draw: drawRetro, background: '', grid: '', ink: '#fff' },
  neon: {
    colors: [
      null,
      '#00f0ff', '#fff01f', '#d500ff', '#39ff14', '#ff073a', '#2d7dff', '#ff8c00',
      '#ff2bd6', '#ff9e7a', '#ccff00', '#7b61ff', '#ff0066',
      '#b8c0d8', '#00ffc3',
      '#7df9ff', '#7df9ff', '#7df9ff', '#7df9ff', '#7df9ff',
    ],
    draw: drawNeon, background: '#000', grid: '#14141f', ink: '#fff',
  },
  pastel: {
    colors: [
      null,
      '#a8e6ef', '#ffeaa7', '#d7bde2', '#b8e0b8', '#f5b7b1', '#bcd4f6', '#fdd0a2',
      '#f8c1d9', '#d7c4b7', '#e2ebae', '#c3c7f0', '#e8a0bf',
      '#c9ccd6', '#a3d9d1',
      '#b8c9d1', '#b8c9d1', '#b8c9d1', '#b8c9d1', '#b8c9d1',
    ],
    draw: drawPastel, background: '', grid: '', ink: '#2b2b3a',
  },
  pixel: { colors: COLORS, draw: drawPixel, background: '', grid: '', ink: '#fff' },
};

let skin = SKINS.retro;

function applySkin(id, persist) {
  const known = Object.hasOwn(SKINS, id) ? id : 'retro';
  skin = SKINS[known];
  skinSelect.value = known;
  for (const el of document.querySelectorAll('canvas')) el.style.background = skin.background;
  if (persist) {
    try { localStorage.setItem('skin', known); } catch (e) {}
  }
  if (!current) return; // no game drawn yet
  draw(); // repaints even while paused or over
  drawNext();
  drawHold();
}

function savedSkin() {
  try { return localStorage.getItem('skin'); } catch (e) { return null; }
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value, true);
  skinSelect.blur(); // gives the arrow keys back to the game
});
