// Proportional scroll sync between editor and preview in split mode.
// The origin lock stops the two scroll handlers feeding back into each other.

import { state } from './state.js';

const ta = document.getElementById('editor');
const preview = document.getElementById('pane-preview');

let lockedBy = null;
let unlockTimer = null;

function ratio(el) {
  const range = el.scrollHeight - el.clientHeight;
  return range > 0 ? el.scrollTop / range : 0;
}

function follow(target, r) {
  target.scrollTop = r * (target.scrollHeight - target.clientHeight);
}

function sync(fromName, fromEl, toEl) {
  if (state.viewMode !== 'split') return;
  if (lockedBy && lockedBy !== fromName) return;
  lockedBy = fromName;
  follow(toEl, ratio(fromEl));
  clearTimeout(unlockTimer);
  unlockTimer = setTimeout(() => { lockedBy = null; }, 150);
}

ta.addEventListener('scroll', () => sync('editor', ta, preview));
preview.addEventListener('scroll', () => sync('preview', preview, ta));
