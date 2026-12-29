'use strict';

// Local records: one Top 5 shared by all modes, plus the best combo and most lines ever.
const RECORDS_KEY = 'records';
const NAME_KEY = 'playerName';
const TOP_SIZE = 5;
const NAME_MAX = 12; // also the maxlength of #record-name
const DEFAULT_NAME = 'Jugador';
const GRACE_MS = 500; // keys ignored in the name field while the player may still be playing
const RESET_LABEL = 'Borrar récords';

const recordsEl = document.getElementById('records');
const recordForm = document.getElementById('record-form');
const nameInput = document.getElementById('record-name');
const recordsListEl = document.getElementById('records-list');
const recordsEmptyEl = document.getElementById('records-empty');
const recordsStatsEl = document.getElementById('records-stats');
const resetBtn = document.getElementById('records-reset');

let records = emptyRecords();
let gameBestCombo = 0;
let gameRecorded = false;
let pendingEntry = null; // stored entry still waiting for its name
let highlighted = null;
let resetArmed = false;
let formShownAt = 0;
let typedKey = null; // last key pressed afresh in the name field

function emptyRecords() {
  return { top: [], bestCombo: 0, maxLines: 0 };
}

function isCount(value) {
  return Number.isInteger(value) && value >= 0;
}

function isEntry(e) {
  return Boolean(e) && typeof e.name === 'string' && typeof e.mode === 'string'
    && isCount(e.score) && e.score > 0 && isCount(e.lines);
}

// Missing or corrupt data gives an empty table. Without storage, the session's records are kept.
function loadRecords() {
  let raw;
  try { raw = localStorage.getItem(RECORDS_KEY); } catch (e) { return records; }
  try {
    const data = JSON.parse(raw);
    return {
      top: data.top.filter(isEntry).sort((a, b) => b.score - a.score).slice(0, TOP_SIZE),
      bestCombo: isCount(data.bestCombo) ? data.bestCombo : 0,
      maxLines: isCount(data.maxLines) ? data.maxLines : 0,
    };
  } catch (e) {
    return emptyRecords();
  }
}

function saveRecords() {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch (e) {}
}

function lastName() {
  try { return (localStorage.getItem(NAME_KEY) ?? '').slice(0, NAME_MAX); } catch (e) { return ''; }
}

// Called by init().
function resetGameRecord() {
  gameBestCombo = 0;
  gameRecorded = false;
}

// Called by endGame(). A qualifying score is stored at once, so it cannot be lost; the name comes later.
function recordGame() {
  if (gameRecorded) return;
  gameRecorded = true;
  records = loadRecords();
  records.bestCombo = Math.max(records.bestCombo, gameBestCombo);
  records.maxLines = Math.max(records.maxLines, lines);
  const beaten = records.top.findIndex(e => score > e.score);
  const rank = beaten === -1 ? records.top.length : beaten; // a tie goes below the older score
  if (score > 0 && rank < TOP_SIZE) {
    const entry = { name: lastName() || DEFAULT_NAME, score, lines, mode: challenge?.id ?? mode };
    records.top.splice(rank, 0, entry);
    records.top.length = Math.min(records.top.length, TOP_SIZE);
    pendingEntry = highlighted = entry;
    nameInput.value = lastName();
    formShownAt = performance.now();
    typedKey = null;
  }
  saveRecords();
}

// Writes the typed name into the pending entry, if there is one.
function savePendingName() {
  if (!pendingEntry) return;
  const typed = nameInput.value.trim().slice(0, NAME_MAX);
  records = loadRecords(); // another tab may have changed the table
  const entry = records.top.findLast(e => // a tie sits below the older one
    ['name', 'score', 'lines', 'mode'].every(k => e[k] === pendingEntry[k]));
  pendingEntry = null;
  highlighted = entry ?? null;
  if (typed) {
    try { localStorage.setItem(NAME_KEY, typed); } catch (e) {}
  }
  if (entry) {
    entry.name = typed || DEFAULT_NAME;
    saveRecords();
  }
}

// Called when the game over screen is left (restart or menu).
function closeRecord() {
  savePendingName();
  highlighted = null;
  nameInput.blur();
}

// Called by showOverlay().
function showRecords(visible) {
  recordsEl.classList.toggle('hidden', !visible);
  if (!visible) return;
  if (!pendingEntry && !highlighted) records = loadRecords();
  disarmReset();
  renderRecords();
  // focused on the next frame, so the key that ended the game is not typed into the field
  if (pendingEntry) requestAnimationFrame(() => nameInput.select());
}

function modeName(id) {
  if (id === 'classic') return 'Clásico';
  if (id === 'extra') return 'Extra';
  return CHALLENGES.find(c => c.id === id)?.name ?? id;
}

function textElement(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

function renderRecords() {
  recordForm.classList.toggle('hidden', !pendingEntry);
  recordsEmptyEl.classList.toggle('hidden', records.top.length > 0);
  recordsListEl.replaceChildren(...records.top.map((entry, i) => {
    const row = document.createElement('li');
    row.classList.toggle('highlight', entry === highlighted);
    const who = textElement('span', 'record-who', entry.name);
    who.appendChild(textElement('small', '', `${modeName(entry.mode)} · ${entry.lines} líneas`));
    row.append(
      textElement('span', 'record-rank', `${i + 1}.`),
      who,
      textElement('span', 'record-score', entry.score.toLocaleString()),
    );
    return row;
  }));
  recordsStatsEl.textContent = `Mejor combo: x${records.bestCombo} · Líneas máx.: ${records.maxLines}`;
}

function disarmReset() {
  resetArmed = false;
  resetBtn.textContent = RESET_LABEL;
}

resetBtn.addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    resetBtn.focus(); // not every browser focuses on click; blur disarms
    resetBtn.textContent = '¿Seguro? Pulsa otra vez';
    return;
  }
  records = emptyRecords();
  pendingEntry = highlighted = null;
  saveRecords();
  disarmReset();
  renderRecords();
  resetBtn.blur();
});
resetBtn.addEventListener('blur', disarmReset);

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  savePendingName();
  renderRecords();
});

// Keeps typing away from the game's key handlers on document.
recordForm.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.target !== nameInput) return;
  // keys still held or mashed from the game must not end up in the name
  const replacesAll = nameInput.selectionStart === 0 && nameInput.selectionEnd === nameInput.value.length;
  if (e.timeStamp - formShownAt < GRACE_MS || (e.repeat && e.code !== typedKey) || (e.code === 'Space' && replacesAll)) {
    e.preventDefault();
  } else {
    typedKey = e.code;
  }
});

// a page restored from the back/forward cache must not show a form that no longer saves
window.addEventListener('pagehide', () => {
  savePendingName();
  renderRecords();
});

records = loadRecords();
