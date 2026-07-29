// In-document find (Cmd+F): case-insensitive literal search over the open
// document. One module owns the bar and both per-pane behaviors — textarea
// selection in edit mode, <mark> painting in the preview, both in split.
// Keys here live on the bar's input only; the native menu accelerators are
// the app's global shortcuts (Cmd+F / Cmd+G / Shift+Cmd+G).

import { state, on } from './state.js';
import * as editor from './editor.js';
import { debounce } from './ui.js';

const bar = document.getElementById('findbar');
const input = document.getElementById('find-input');
const countEl = document.getElementById('find-count');
const prose = document.getElementById('prose');
const ta = document.getElementById('editor');
const mirror = document.getElementById('editor-highlights');

let query = '';
let sourceMatches = []; // match start offsets into the editor text
let marks = [];         // <mark> elements in the preview, document order
let editorMarks = [];   // <mark> elements in the editor mirror, same order as sourceMatches
let current = 0;        // one index drives all three lists

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

const editorVisible = () => state.viewMode !== 'preview';
const previewVisible = () => state.viewMode !== 'edit';

function findOffsets(text, q) {
  const hay = text.toLowerCase();
  const needle = q.toLowerCase();
  const out = [];
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) out.push(i);
  return out;
}

// The two lists can disagree (a match in a link URL never renders), so the
// counter follows whichever surface the current mode navigates by.
function primaryCount() {
  return state.viewMode === 'preview' ? marks.length : sourceMatches.length;
}

function updateCount() {
  if (!query) { countEl.textContent = ''; return; }
  const n = primaryCount();
  countEl.textContent = n ? `${Math.min(current, n - 1) + 1} of ${n}` : 'No matches';
}

// Marks are display-only decoration on already-sanitized content; they must
// unwrap without a trace, so parents get their text nodes re-normalized.
function clearMarks() {
  for (const m of marks) {
    const parent = m.parentNode;
    if (!parent) continue; // a re-render already threw this mark away
    parent.replaceChild(document.createTextNode(m.textContent), m);
    parent.normalize();
  }
  marks = [];
}

function applyMarks() {
  const needle = query.toLowerCase();
  const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  for (const node of nodes) {
    const text = node.nodeValue;
    const hay = text.toLowerCase();
    let i = hay.indexOf(needle);
    if (i === -1) continue;
    const frag = document.createDocumentFragment();
    let last = 0;
    while (i !== -1) {
      if (i > last) frag.appendChild(document.createTextNode(text.slice(last, i)));
      const m = document.createElement('mark');
      m.className = 'find-mark';
      m.textContent = text.slice(i, i + needle.length);
      frag.appendChild(m);
      marks.push(m);
      last = i + needle.length;
      i = hay.indexOf(needle, last);
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
}

function setCurrentMark(scroll) {
  for (const m of marks) m.classList.remove('current');
  if (!marks.length) return;
  const m = marks[Math.min(current, marks.length - 1)];
  m.classList.add('current');
  if (scroll) m.scrollIntoView({ block: 'center' });
}

// Rebuild the editor mirror: the full text, transparent, with the matches
// wrapped in <mark>s. The mirror is what makes matches visible while focus
// sits in the find input — a textarea hides both selection and any styling
// when unfocused.
function renderEditorHighlights() {
  editorMarks = [];
  if (bar.hidden || !query || !editorVisible() || !sourceMatches.length) {
    mirror.hidden = true;
    mirror.textContent = '';
    return;
  }
  // The textarea's writing width shrinks when a classic (non-overlay)
  // scrollbar is showing; the mirror has no scrollbar, so it must copy the
  // textarea's clientWidth or the two wrap long lines at different points.
  mirror.style.width = ta.clientWidth + 'px';
  const text = editor.getValue();
  let html = '';
  let last = 0;
  for (const start of sourceMatches) {
    html += esc(text.slice(last, start))
      + '<mark class="find-mark">' + esc(text.slice(start, start + query.length)) + '</mark>';
    last = start + query.length;
  }
  html += esc(text.slice(last));
  mirror.innerHTML = html;
  editorMarks = Array.from(mirror.querySelectorAll('mark'));
  mirror.hidden = false;
  mirror.scrollTop = ta.scrollTop;
}

function setCurrentEditorMark() {
  for (const m of editorMarks) m.classList.remove('current');
  const m = editorMarks[Math.min(current, editorMarks.length - 1)];
  if (m) m.classList.add('current');
}

// The mirror shares the textarea's metrics, so the current mark's offsetTop
// IS the match's true y-position — exact even across wrapped lines. The
// selection is still set so Esc drops the user on the match.
function revealEditorMatch(start, end) {
  ta.setSelectionRange(start, end);
  const m = editorMarks[Math.min(current, editorMarks.length - 1)];
  if (m) ta.scrollTop = Math.max(0, m.offsetTop - ta.clientHeight / 2);
}

function goToCurrent(scroll = true) {
  if (editorVisible() && sourceMatches.length) {
    const i = Math.min(current, sourceMatches.length - 1);
    setCurrentEditorMark();
    revealEditorMatch(sourceMatches[i], sourceMatches[i] + query.length);
  }
  if (previewVisible()) setCurrentMark(scroll);
  updateCount();
}

function research(jump) {
  clearMarks();
  query = input.value;
  current = 0;
  sourceMatches = query ? findOffsets(editor.getValue(), query) : [];
  if (query) applyMarks();
  renderEditorHighlights();
  updateCount();
  if (jump && primaryCount()) goToCurrent();
}

function step(dir) {
  const n = primaryCount();
  if (!n) return;
  current = (current + n + dir) % n;
  goToCurrent();
}

export function openFind() {
  // Cmd+F over an editor selection searches for it (single-line only).
  if (editorVisible()) {
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (sel && !sel.includes('\n')) input.value = sel;
  }
  bar.hidden = false;
  input.focus();
  input.select();
  research(true);
}

// Menu Find Next/Previous with the bar closed just reopen it — the input
// keeps the previous query, so reopening re-runs that search.
export function findNext() { bar.hidden ? openFind() : step(1); }
export function findPrev() { bar.hidden ? openFind() : step(-1); }

export function closeFind() {
  bar.hidden = true;
  clearMarks();
  mirror.hidden = true;
  mirror.textContent = '';
  editorMarks = [];
  countEl.textContent = '';
  if (editorVisible()) editor.focus();
}

// main.js calls this right after every preview render: the innerHTML swap
// destroys the old marks, and the source may be what changed.
export function onPreviewRendered() {
  marks = [];
  if (bar.hidden || !query) return;
  sourceMatches = findOffsets(editor.getValue(), query);
  applyMarks();
  renderEditorHighlights();
  if (current >= primaryCount()) current = Math.max(0, primaryCount() - 1);
  setCurrentMark(false);
  setCurrentEditorMark();
  updateCount();
}

input.addEventListener('input', debounce(() => research(true), 100));

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
  else if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
  else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'g') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
});

// Refocus the input first so the reveal's focus dance hands focus back here.
document.getElementById('find-prev').addEventListener('click', () => { input.focus(); step(-1); });
document.getElementById('find-next').addEventListener('click', () => { input.focus(); step(1); });
document.getElementById('find-close').addEventListener('click', () => closeFind());

// The mirror only scrolls by following the textarea; it has no scrollbar of
// its own (pointer-events: none).
ta.addEventListener('scroll', () => {
  if (!mirror.hidden) mirror.scrollTop = ta.scrollTop;
});

// Pane resizes (window resize, sidebar/view-mode toggles, a scrollbar
// appearing) move every wrap point, so the marks must be laid out again.
new ResizeObserver(() => {
  if (bar.hidden || !query) return;
  renderEditorHighlights();
  setCurrentEditorMark();
}).observe(ta);

// Switching modes changes which surface is navigated; keep the counter, the
// current-mark classes, and the mirror's visibility in step without
// scrolling anything.
on('viewmode-changed', () => {
  if (bar.hidden || !query) return;
  renderEditorHighlights();
  setCurrentMark(false);
  setCurrentEditorMark();
  updateCount();
});
