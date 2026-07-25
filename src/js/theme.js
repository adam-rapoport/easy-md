// Theme: follows macOS automatically in 'system' mode, with a manual
// override that persists. tokens.css is class-driven (no media query),
// so this module owns the <html> class.

import { state, emit } from './state.js';

const mq = window.matchMedia('(prefers-color-scheme: dark)');
const toggleBtn = document.getElementById('theme-toggle');
const iconEl = document.getElementById('theme-icon');

// 9×9 crisp-edge pixel glyphs, matching the design system's icon style.
const ICONS = {
  system: '<rect x="1" y="0" width="7" height="1"/><rect x="0" y="1" width="1" height="6"/><rect x="8" y="1" width="1" height="6"/><rect x="1" y="7" width="7" height="1"/><rect x="4" y="1" width="1" height="6"/><rect x="5" y="2" width="3" height="1"/><rect x="5" y="4" width="3" height="1"/><rect x="5" y="6" width="3" height="1"/>',
  light: '<rect x="4" y="0" width="1" height="2"/><rect x="4" y="7" width="1" height="2"/><rect x="0" y="4" width="2" height="1"/><rect x="7" y="4" width="2" height="1"/><rect x="3" y="3" width="3" height="3"/><rect x="1" y="1" width="1" height="1"/><rect x="7" y="1" width="1" height="1"/><rect x="1" y="7" width="1" height="1"/><rect x="7" y="7" width="1" height="1"/>',
  dark: '<rect x="3" y="0" width="3" height="1"/><rect x="2" y="1" width="1" height="1"/><rect x="1" y="2" width="1" height="5"/><rect x="2" y="7" width="1" height="1"/><rect x="3" y="8" width="3" height="1"/><rect x="6" y="7" width="2" height="1"/><rect x="7" y="6" width="1" height="1"/><rect x="5" y="1" width="1" height="1"/><rect x="6" y="2" width="1" height="1"/>',
};

const LABELS = { system: 'Theme: System', light: 'Theme: Light', dark: 'Theme: Dark' };

export function effectiveTheme() {
  return state.themePref === 'system' ? (mq.matches ? 'dark' : 'light') : state.themePref;
}

export function applyTheme() {
  const theme = effectiveTheme();
  document.documentElement.className = `theme-${theme}`;
  iconEl.innerHTML = ICONS[state.themePref];
  toggleBtn.title = LABELS[state.themePref];
  try {
    // Mirror for boot.js so the next launch paints the right theme instantly.
    if (state.themePref === 'system') localStorage.removeItem('easymd.theme');
    else localStorage.setItem('easymd.theme', state.themePref);
  } catch (e) {}
  // Keep the native titlebar (traffic-light area) in step with an override.
  const win = window.__TAURI__?.window?.getCurrentWindow?.();
  if (win) win.setTheme(state.themePref === 'system' ? null : state.themePref).catch(() => {});
  emit('theme-changed', theme);
}

export function setThemePref(pref) {
  state.themePref = pref;
  applyTheme();
  emit('pref-changed', { key: 'theme', value: pref });
}

export function cycleTheme() {
  const order = ['system', 'light', 'dark'];
  setThemePref(order[(order.indexOf(state.themePref) + 1) % order.length]);
}

mq.addEventListener('change', () => {
  if (state.themePref === 'system') applyTheme();
});

toggleBtn.addEventListener('click', cycleTheme);
