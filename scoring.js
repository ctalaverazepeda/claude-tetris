'use strict';

// Combo, T-spin, back-to-back and Perfect Clear scoring. All values are multiplied by level.
const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];
const PERFECT_SCORES = [0, 800, 1200, 1800, 2000];
const B2B_MULTIPLIER = 1.5;

let combo, maxCombo, backToBack;

function resetScoring() {
  combo = 0;
  maxCombo = 0;
  backToBack = false;
}

// Points and popup labels for one locked piece. Updates the combo and back-to-back chains.
function scoreLock(cleared, tSpin, perfect, level) {
  const labels = [];
  let points = (tSpin ? TSPIN_SCORES[cleared] : LINE_SCORES[cleared]) || 0;
  if (tSpin) labels.push(['T-SPIN', 'T-SPIN SIMPLE', 'T-SPIN DOBLE', 'T-SPIN TRIPLE'][cleared]);
  else if (cleared === 4) labels.push('TETRIS');

  if (!cleared) {
    combo = 0; // back-to-back survives a lock without lines
    return { points: points * level, labels };
  }

  combo++;
  maxCombo = Math.max(maxCombo, combo);
  points *= combo;
  if (combo > 1) labels.push(`COMBO x${combo}`);

  const difficult = tSpin || cleared === 4;
  if (difficult && backToBack) {
    points *= B2B_MULTIPLIER;
    labels.push('BACK-TO-BACK');
  }
  backToBack = difficult;

  if (perfect) {
    points += PERFECT_SCORES[cleared];
    labels.push('¡TABLERO LIMPIO!');
  }
  return { points: points * level, labels };
}
