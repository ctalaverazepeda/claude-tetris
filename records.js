'use strict';

// Local high score table (top 5) plus best combo and most lines, kept in localStorage.
const RECORDS_KEY = 'tetris-records';
const MAX_RECORDS = 5;
const DEFAULT_NAME = 'Anónimo';

const recordsEl = document.getElementById('records');
const recordsListEl = document.getElementById('records-list');
const recordsStatsEl = document.getElementById('records-stats');
const recordBadgeEl = document.getElementById('record-badge');
const nameFormEl = document.getElementById('name-form');
const nameInputEl = document.getElementById('name-input');
const resetRecordsBtn = document.getElementById('reset-records');

let records = loadRecords();
let currentRecord = null; // entry of the finished game, if it made the table

function emptyRecords() {
  return { top: [], bestCombo: 0, maxLines: 0 };
}

function loadRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(RECORDS_KEY));
    if (!data) return emptyRecords();
    return {
      top: data.top.filter(e => Number.isFinite(e?.score)).slice(0, MAX_RECORDS),
      bestCombo: Number(data.bestCombo) || 0,
      maxLines: Number(data.maxLines) || 0,
    };
  } catch (e) {
    return emptyRecords(); // blocked storage or corrupt data
  }
}

function saveRecords() {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch (e) {}
}

// Called once by endGame(). The entry is stored right away so leaving the overlay cannot lose it.
function recordGame({ score, lines, combo, modeName }) {
  records.bestCombo = Math.max(records.bestCombo, combo);
  records.maxLines = Math.max(records.maxLines, lines);
  const entry = { name: DEFAULT_NAME, score, mode: modeName };
  if (score > 0) {
    // the sort is stable, so a tie ranks below the older score
    records.top = [...records.top, entry].sort((a, b) => b.score - a.score).slice(0, MAX_RECORDS);
  }
  currentRecord = records.top.includes(entry) ? entry : null;
  nameInputEl.value = '';
  saveRecords();
  // focus on the next frame, so the key that ended the game is not typed into the field
  if (currentRecord) requestAnimationFrame(() => nameInputEl.focus());
}

// Called by showOverlay(): the table appears on the start menu and on game over.
function showRecords(visible, finished) {
  if (!finished) currentRecord = null;
  recordsEl.classList.toggle('hidden', !visible);
  renderRecords();
}

function renderRecords() {
  const rank = records.top.indexOf(currentRecord) + 1;
  recordBadgeEl.classList.toggle('hidden', !rank);
  recordBadgeEl.textContent = rank ? `★ ¡NUEVO RÉCORD! Puesto ${rank} ★` : '';
  nameFormEl.classList.toggle('hidden', !rank);
  const combo = records.bestCombo ? `x${records.bestCombo}` : '—';
  recordsStatsEl.textContent = `Mejor combo: ${combo} · Máx. líneas: ${records.maxLines}`;
  renderRecordList();
}

function renderRecordList() {
  const items = records.top.map(entry => {
    const item = document.createElement('li');
    item.classList.toggle('current', entry === currentRecord);
    for (const text of [entry.name, entry.mode, entry.score.toLocaleString()]) {
      const cell = document.createElement('span');
      cell.textContent = text;
      item.appendChild(cell);
    }
    return item;
  });
  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'Sin récords todavía';
    items.push(empty);
  }
  recordsListEl.replaceChildren(...items);
}

nameInputEl.addEventListener('input', () => {
  if (!currentRecord) return;
  currentRecord.name = nameInputEl.value.trim() || DEFAULT_NAME;
  saveRecords();
  renderRecordList();
});

nameFormEl.addEventListener('submit', e => {
  e.preventDefault();
  nameFormEl.classList.add('hidden');
});

resetRecordsBtn.addEventListener('click', () => {
  resetRecordsBtn.blur();
  if (!confirm('¿Borrar todos los récords?')) return;
  records = emptyRecords();
  currentRecord = null;
  saveRecords();
  renderRecords();
});
