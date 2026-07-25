// All file open/save flows funnel through here — openFile() is the single
// entry point (recents, Cmd+O, drag-drop, Finder), so the unsaved-changes
// guard in one place covers every path.

import { state, emit } from './state.js';
import * as editor from './editor.js';
import { banner, askSaveChanges } from './ui.js';

const invoke = (...args) => window.__TAURI__.core.invoke(...args);
const inTauri = () => !!window.__TAURI__;

const MD_EXTENSIONS = ['md', 'markdown', 'mdown', 'mkd'];

export function isMarkdownPath(path) {
  const ext = path.split('.').pop().toLowerCase();
  return MD_EXTENSIONS.includes(ext);
}

function splitPath(path) {
  const i = path.lastIndexOf('/');
  return { name: path.slice(i + 1), dir: path.slice(0, i) || '/' };
}

// Returns true if it's safe to continue (saved or discarded), false on cancel.
export async function confirmDiscardIfDirty() {
  if (!state.dirty) return true;
  const answer = await askSaveChanges(state.file ? state.file.name : 'Untitled');
  if (answer === 'cancel') return false;
  if (answer === 'save') return saveFile();
  return true; // discard
}

export async function openFile(path) {
  if (!inTauri()) return;
  if (!(await confirmDiscardIfDirty())) return;
  let content;
  try {
    content = await invoke('read_file', { path });
  } catch (err) {
    banner('error', 'Couldn’t open file', String(err));
    emit('open-failed', path);
    return;
  }
  const { name, dir } = splitPath(path);
  state.file = { path, name, dir };
  state.savedContent = content;
  state.dirty = false;
  editor.setValue(content);
  emit('file-opened', state.file);
}

export async function openDialog() {
  if (!inTauri()) return;
  const selected = await window.__TAURI__.dialog.open({
    multiple: false,
    filters: [{ name: 'Markdown', extensions: MD_EXTENSIONS }],
  });
  if (typeof selected === 'string') await openFile(selected);
}

// Returns true when the file is safely on disk.
export async function saveFile() {
  if (!inTauri()) return false;
  if (!state.file) {
    banner('info', 'Nothing to save', 'Open a Markdown file first — the welcome page isn’t a file on disk.');
    return false;
  }
  const contents = editor.getValue();
  try {
    await invoke('write_file', { path: state.file.path, contents });
  } catch (err) {
    banner('error', 'Couldn’t save', String(err));
    return false;
  }
  state.savedContent = contents;
  state.dirty = false;
  emit('file-saved', state.file);
  return true;
}
