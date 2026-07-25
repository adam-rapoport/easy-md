// Edit / Preview / Split segmented control.

import { state, emit } from './state.js';

const panes = document.getElementById('panes');
const buttons = [...document.querySelectorAll('#mode-switch button')];

export function setMode(mode) {
  if (!['edit', 'preview', 'split'].includes(mode)) mode = 'preview';
  state.viewMode = mode;
  panes.className = `panes mode-${mode}`;
  buttons.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  emit('viewmode-changed', mode);
}

buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
