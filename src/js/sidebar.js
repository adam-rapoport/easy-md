// Recents sidebar: render, select, collapse.

import { state, emit, on } from './state.js';
import { openFile, openDialog, newFile } from './files.js';
import { setPref } from './store.js';

const rowsEl = document.getElementById('recents');
const emptyEl = document.getElementById('recents-empty');
const toggleBtn = document.getElementById('sidebar-toggle');

const MAX_RECENTS = 20;

export function renderRecents() {
  rowsEl.innerHTML = '';
  emptyEl.hidden = state.recents.length > 0;
  for (const item of state.recents) {
    const row = document.createElement('div');
    row.className = 'rowitem';
    row.textContent = item.name;
    row.title = item.path;
    if (state.file && state.file.path === item.path) row.classList.add('active');
    row.addEventListener('click', () => openFile(item.path));
    rowsEl.appendChild(row);
  }
}

export function upsertRecent(file) {
  state.recents = [
    { path: file.path, name: file.name, lastOpenedAt: Date.now() },
    ...state.recents.filter((r) => r.path !== file.path),
  ].slice(0, MAX_RECENTS);
  setPref('recents', state.recents);
  renderRecents();
}

export function removeRecent(path) {
  state.recents = state.recents.filter((r) => r.path !== path);
  setPref('recents', state.recents);
  renderRecents();
}

export function setSidebarVisible(visible, persist = true) {
  state.sidebarVisible = visible;
  document.body.classList.toggle('sidebar-hidden', !visible);
  if (persist) setPref('sidebarVisible', visible);
}

export function toggleSidebar() {
  setSidebarVisible(!state.sidebarVisible);
}

toggleBtn.addEventListener('click', toggleSidebar);
document.getElementById('new-file-btn').addEventListener('click', () => newFile());
document.getElementById('open-file-btn').addEventListener('click', () => openDialog());

on('file-opened', (file) => upsertRecent(file));
on('open-failed', (path) => removeRecent(path));
