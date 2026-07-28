// Boot order matters: theme (already applied pre-paint by boot.js) → store
// prefs → UI wiring → event listeners → pending Finder-opened files last,
// so nothing arrives before the app can handle it.

import { state, on } from './state.js';
import * as editor from './editor.js';
import { render } from './preview.js';
import { setMode } from './viewmode.js';
import { applyTheme } from './theme.js';
import { initStore, getPref, setPref } from './store.js';
import { openFile, saveFile, newFile, confirmDiscardIfDirty, isMarkdownPath } from './files.js';
import { renderRecents, setSidebarVisible } from './sidebar.js';
import { banner, middleTruncate, debounce } from './ui.js';
import { setupMenu } from './menu.js';
import { onPreviewRendered } from './find.js';
import './scrollsync.js';
import { checkForUpdates } from './updater.js';

const WELCOME = `# Welcome to Easy MD

A fast, lightweight home for your Markdown files.

- **Open a file** with \`⌘O\`, drag one onto this window, or double-click a \`.md\` in Finder
- **Switch views** with the toggle above — Edit, Preview, or Split (\`⌘1\` / \`⌘2\` / \`⌘3\`)
- **Save** with \`⌘S\` — the green dot in the toolbar means unsaved changes

---

## What renders here

All the GitHub-flavored basics:

### Task lists

- [x] Plan the app
- [x] Build it
- [ ] Open your first real file

### Tables

| View | Shortcut | Good for |
| ---- | -------- | -------- |
| Edit | ⌘1 | Raw Markdown |
| Preview | ⌘2 | Reading |
| Split | ⌘3 | Writing with live preview |

### Code

Inline \`code\` looks like this, and blocks like:

\`\`\`js
function hello(name) {
  return \`Hi, \${name}! Welcome to Easy MD.\`;
}
\`\`\`

> Blockquotes, **bold**, *italics*, ~~strikethrough~~, and [links](https://www.markdownguide.org) all work too.

---

This welcome page is just a demo — it isn't a file on disk, so feel free to type in it. Open a real file and your edits will save.`;

const fileNameEl = document.getElementById('file-name');
const dirtyDotEl = document.getElementById('dirty-dot');
const statusPathEl = document.getElementById('status-path');
const statusCountsEl = document.getElementById('status-counts');
const dropOverlay = document.getElementById('drop-overlay');

const tauri = () => window.__TAURI__;
const currentWindow = () => tauri()?.window?.getCurrentWindow?.();

function updateTitleAndDot() {
  dirtyDotEl.hidden = !state.dirty;
  const name = state.file ? state.file.name : (state.untitled ? 'Untitled' : 'Welcome');
  fileNameEl.textContent = name;
  fileNameEl.classList.toggle('untitled', !state.file);
  const win = currentWindow();
  if (win) {
    const title = state.file || state.untitled
      ? `${name}${state.dirty ? ' — Edited' : ''}`
      : 'Easy MD';
    win.setTitle(title).catch(() => {});
  }
}

function updateStatus() {
  const text = editor.getValue();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  statusCountsEl.textContent = `${words.toLocaleString()} words · ${text.length.toLocaleString()} chars`;
  statusPathEl.textContent = state.file
    ? middleTruncate(state.file.path, 70)
    : (state.untitled ? 'Not saved yet — ⌘S to choose where' : 'No file open');
  statusPathEl.title = state.file ? state.file.path : '';
}

function refreshPreview() {
  render(editor.getValue(), state.file ? state.file.dir : null);
  onPreviewRendered(); // re-apply find marks — render() just wiped them
  updateStatus();
}

const debouncedRefresh = debounce(refreshPreview, 120);

editor.onInput(() => {
  // Real files: dirty when edited. New untitled buffers: dirty once non-empty.
  // The welcome page stays a throwaway demo buffer — never dirty.
  state.dirty = state.file
    ? editor.getValue() !== state.savedContent
    : state.untitled && editor.getValue() !== '';
  updateTitleAndDot();
  debouncedRefresh();
});

on('file-opened', () => {
  updateTitleAndDot();
  refreshPreview();
  renderRecents();
});

on('file-saved', () => updateTitleAndDot());

on('file-new', () => {
  // A blank preview is useless — put new files somewhere typeable.
  if (state.viewMode === 'preview') setMode('split');
  updateTitleAndDot();
  refreshPreview();
  renderRecents();
  editor.focus();
});

function wireDragDrop() {
  const webview = tauri()?.webview?.getCurrentWebview?.();
  if (!webview) return;
  webview.onDragDropEvent((event) => {
    const { type, paths } = event.payload;
    if (type === 'enter' || type === 'over') {
      const hasMd = (event.payload.paths || []).some(isMarkdownPath);
      if (type === 'enter') dropOverlay.hidden = !hasMd;
    } else if (type === 'drop') {
      dropOverlay.hidden = true;
      const md = (paths || []).find(isMarkdownPath);
      if (md) openFile(md);
      else if (paths && paths.length) banner('warning', 'Not a Markdown file', 'Easy MD opens .md and .markdown files.');
    } else {
      dropOverlay.hidden = true;
    }
  });
}

function wireCloseGuard() {
  const win = currentWindow();
  if (!win) return;
  win.onCloseRequested(async (event) => {
    if (!state.dirty) return;
    event.preventDefault();
    if (await confirmDiscardIfDirty()) win.destroy();
  });
}

async function wireFinderOpens() {
  if (!tauri()) return [];
  await tauri().event.listen('open-file', (e) => {
    if (typeof e.payload === 'string') openFile(e.payload);
  });
  try {
    return await tauri().core.invoke('take_pending_files');
  } catch (e) {
    return [];
  }
}

async function boot() {
  await initStore();

  state.themePref = await getPref('theme', 'system');
  applyTheme();
  on('pref-changed', ({ key, value }) => setPref(key, value));

  state.recents = await getPref('recents', []);
  renderRecents();
  setSidebarVisible(await getPref('sidebarVisible', true), false);
  setMode(await getPref('viewMode', 'preview'));
  on('viewmode-changed', (m) => setPref('viewMode', m));

  wireDragDrop();
  wireCloseGuard();
  await setupMenu();

  const pending = await wireFinderOpens();
  if (pending.length) await openFile(pending[0]);

  if (!state.file) {
    editor.setValue(WELCOME);
    refreshPreview();
    updateTitleAndDot();
  }

  checkForUpdates(); // fire-and-forget; only surfaces if an update exists
}

boot();

// Later steps (native menu) call these; exposing them keeps one import site.
export { saveFile, refreshPreview };
