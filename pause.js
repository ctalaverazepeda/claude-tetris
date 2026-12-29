'use strict';

// Pause menu: controls view, start level selector and blocking of keys held through a pause.
const MAX_START_LEVEL = 10; // dropSpeed() is at its cap from level 11

const pauseMenuEl = document.getElementById('pause-menu');
const pauseControlsEl = document.getElementById('pause-controls');
const startLevelEl = document.getElementById('start-level');
const startLevelNoteEl = document.getElementById('start-level-note');

let chosenLevel = 1; // kept in memory only
const armedKeys = new Set(); // keys pressed during play since the last pause

// view: 'main', 'controls' or null when the overlay is not the pause menu.
function setPauseView(view) {
  pauseMenuEl.classList.toggle('hidden', view !== 'main');
  pauseControlsEl.classList.toggle('hidden', view !== 'controls');
  if (!view) return;
  actionsEl.classList.toggle('hidden', view === 'controls');
  startLevelNoteEl.textContent = challenge
    ? 'Los desafíos usan su propio nivel. Se aplica a Clásico y Extra.'
    : 'Se aplica a la próxima partida.';
}

// P toggles pause; Escape does too, except in the controls view, where it goes back.
function handlePauseKey(code) {
  if (code === 'Escape' && paused && !pauseControlsEl.classList.contains('hidden')) setPauseView('main');
  else togglePause();
}

// Called when play pauses, resumes or starts, so no held key or focused control carries over.
function resetPauseInput() {
  armedKeys.clear();
  document.activeElement?.blur();
}

// An auto-repeat only counts if the key was first pressed during the current stretch of play.
function acceptKey(e) {
  if (!e.repeat) armedKeys.add(e.code);
  return armedKeys.has(e.code);
}

for (let n = 1; n <= MAX_START_LEVEL; n++) startLevelEl.add(new Option(n, n));
startLevelEl.addEventListener('change', () => {
  chosenLevel = Number(startLevelEl.value);
});

// Copied from the side panel so the key list is written only once.
pauseControlsEl.prepend(document.querySelector('.controls ul').cloneNode(true));

for (const [id, onClick] of [
  ['resume-btn', () => togglePause()],
  ['controls-btn', () => setPauseView('controls')],
  ['back-btn', () => setPauseView('main')],
]) {
  const button = document.getElementById(id);
  button.addEventListener('click', () => {
    button.blur();
    onClick();
  });
}
