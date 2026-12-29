'use strict';

// Row flash, score popups and Web Audio sounds.
const FLASH_MS = 250;
const POPUP_MS = 1200;

const soundBtn = document.getElementById('sound-toggle');

let flashRows = [], flashAge = 0, popup = null;
let audioCtx = null;
let muted = false;
try { muted = localStorage.getItem('muted') === 'true'; } catch (e) {}

function resetEffects() {
  flashRows = [];
  popup = null;
}

function addEffects(rows, labels, points) {
  if (rows.length) {
    flashRows = rows;
    flashAge = 0;
  }
  const texts = points ? [...labels, `+${points.toLocaleString()}`] : labels;
  if (labels.length) popup = { texts, age: 0 };
  if (rows.length || labels.length) playClearSound(rows.length, labels.length);
}

// Advanced from the game loop, so effects freeze while paused.
function updateEffects(dt) {
  flashAge += dt;
  if (flashAge >= FLASH_MS) flashRows = [];
  if (popup && (popup.age += dt) >= POPUP_MS) popup = null;
}

function drawEffects() {
  if (flashRows.length) {
    const alpha = Math.max(0, 1 - flashAge / FLASH_MS) * 0.8;
    ctx.fillStyle = `rgba(255, 213, 79, ${alpha})`;
    for (const r of flashRows) ctx.fillRect(0, r * BLOCK, COLS * BLOCK, BLOCK);
  }
  if (!popup) return;
  const t = popup.age / POPUP_MS;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - t) * 2);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillStyle = '#fff';
  popup.texts.forEach((text, i) => {
    const x = COLS * BLOCK / 2;
    const y = ROWS * BLOCK * 0.35 + i * 28 - t * 30;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  });
  ctx.restore();
}

// Browsers only allow audio after a user gesture.
function unlockAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AudioContextClass) audioCtx = new AudioContextClass();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

// A short rising arpeggio: more notes for more lines, higher pitch for more bonuses.
function playClearSound(cleared, bonuses) {
  if (muted || !audioCtx) return;
  const base = 330 * Math.pow(2, bonuses / 6);
  [1, 1.25, 1.5, 2, 2.5].slice(0, cleared + 1).forEach((ratio, i) => {
    const start = audioCtx.currentTime + i * 0.07;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = base * ratio;
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.12);
  });
}

function updateSoundButton() {
  soundBtn.textContent = muted ? '♪ Sonido: no' : '♪ Sonido: sí';
}

soundBtn.addEventListener('click', () => {
  muted = !muted;
  try { localStorage.setItem('muted', String(muted)); } catch (e) {}
  updateSoundButton();
  soundBtn.blur(); // keeps Space from re-triggering the button
});

document.addEventListener('keydown', unlockAudio);
document.addEventListener('pointerdown', unlockAudio);
updateSoundButton();
