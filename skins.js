'use strict';

// Visual skins: a colour array aligned with COLORS plus a cell painter for each one.
// Painters get the cell's top-left corner in pixels; drawBlock() owns alpha and icons.
const SKINS = {
  retro: { colors: COLORS, draw: drawRetroCell },
  neon: {
    colors: [
      null,
      '#00f0ff', '#ffe600', '#c84bff', '#39ff6a', '#ff3355', '#3d8bff', '#ff9500', // I O T S Z J L
      '#ff2fb3', '#ff7a45', '#c6ff00', '#7a5cff', '#ff0080', // + U Y single hollow
      '#8a93c8', '#00d6b4', // garbage, wildcard
      '#4f86a8', '#4f86a8', '#4f86a8', '#4f86a8', '#4f86a8', // power-ups
    ],
    draw: drawNeonCell,
  },
  pastel: {
    colors: [
      null,
      '#8fd8e8', '#f7d880', '#c9a7e8', '#a3d9a8', '#f2a3a3', '#a6c1f5', '#f8c194',
      '#f5adcb', '#c9b0a3', '#d5de85', '#a7aee6', '#d98fb2',
      '#bcc0cd', '#82cdc1',
      '#a3b6c3', '#a3b6c3', '#a3b6c3', '#a3b6c3', '#a3b6c3',
    ],
    draw: drawPastelCell,
    iconColor: '#2f3142', // white would wash out on soft colours
  },
  pixel: {
    colors: [
      null,
      '#29b6d8', '#f2c12e', '#9c4fc4', '#4caf50', '#d9453d', '#4a78d6', '#ef8a17',
      '#e0518a', '#8d6e63', '#a4b424', '#4453b0', '#a0134f',
      '#7b8094', '#00796b',
      '#455a64', '#455a64', '#455a64', '#455a64', '#455a64',
    ],
    draw: drawPixelCell,
  },
};

const skinSelect = document.getElementById('skin-select');
const spriteCache = new Map();
let skin = SKINS.retro;

function drawRetroCell(context, px, py, color, size) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

// Paints a cell once on an offscreen canvas; `pad` leaves room around it for glows.
function cachedSprite(key, size, pad, paint) {
  let sprite = spriteCache.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = size + pad * 2;
    paint(sprite.getContext('2d'));
    spriteCache.set(key, sprite);
  }
  return sprite;
}

// shadowBlur is too slow for 200 cells per frame, so the glow is baked into a sprite.
function drawNeonCell(context, px, py, color, size) {
  const pad = Math.ceil(size * 0.4);
  const sprite = cachedSprite(`neon|${color}|${size}`, size, pad, g => {
    g.shadowColor = color;
    g.shadowBlur = size * 0.4;
    g.fillStyle = color;
    g.fillRect(pad + 2, pad + 2, size - 4, size - 4);
    g.shadowBlur = 0;
    // dark core, so the cell reads as a lit tube
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(pad + 5, pad + 5, size - 10, size - 10);
  });
  context.drawImage(sprite, px - pad, py - pad);
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
  context.fill();
}

function drawPastelCell(context, px, py, color, size) {
  context.fillStyle = color;
  roundedRect(context, px + 1, py + 1, size - 2, size - 2, size * 0.28);
  context.fillStyle = 'rgba(255,255,255,0.35)';
  roundedRect(context, px + size * 0.18, py + size * 0.12, size * 0.64, size * 0.2, size * 0.1);
}

// A 10×10 grid of "pixels": bevelled edges around a dithered face.
function drawPixelCell(context, px, py, color, size) {
  const sprite = cachedSprite(`pixel|${color}|${size}`, size, 0, g => {
    const unit = size / 10;
    const dot = (x, y, w, h, style) => {
      g.fillStyle = style;
      g.fillRect(x * unit, y * unit, w * unit, h * unit);
    };
    dot(0, 0, 10, 10, color);
    for (let y = 2; y < 8; y++)
      for (let x = 2 + (y % 2); x < 8; x += 2)
        dot(x, y, 1, 1, 'rgba(0,0,0,0.18)');
    dot(0, 0, 10, 1, 'rgba(255,255,255,0.45)');
    dot(0, 1, 1, 9, 'rgba(255,255,255,0.45)');
    dot(1, 9, 9, 1, 'rgba(0,0,0,0.45)');
    dot(9, 1, 1, 8, 'rgba(0,0,0,0.45)');
    dot(2, 2, 2, 1, 'rgba(255,255,255,0.6)');
    dot(2, 3, 1, 1, 'rgba(255,255,255,0.6)');
  });
  context.drawImage(sprite, px, py);
}

// An unknown name falls back to Retro.
function applySkin(name, persist) {
  const id = Object.hasOwn(SKINS, name) ? name : 'retro';
  skin = SKINS[id];
  document.documentElement.setAttribute('data-skin', id);
  skinSelect.value = id;
  // Neon is always black; the saved theme comes back with any other skin
  themeBtn.disabled = id === 'neon';
  themeBtn.title = themeBtn.disabled ? 'La skin Neon siempre es oscura' : '';
  if (persist) {
    try { localStorage.setItem('skin', id); } catch (e) {}
  }
  refreshCanvases();
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value, true);
  skinSelect.blur(); // hands the keyboard back to the game
});

// Keys that only mean something to the game. The selector can keep focus without a `change`
// (list closed on the same option), so they release it instead of driving its type-ahead.
const SELECT_RELEASE_KEYS = ['Escape', 'Space', 'KeyP', 'KeyC', 'KeyE', 'KeyX'];

// The game listens on document: keys used on the selector must not move pieces.
skinSelect.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.ctrlKey || e.metaKey || !SELECT_RELEASE_KEYS.includes(e.code)) return;
  e.preventDefault();
  skinSelect.blur();
});
