// Markdown → sanitized HTML → .prose container.
// Security-sensitive path: files can come from anywhere, and this webview
// has IPC access, so everything marked produces goes through DOMPurify.

import { marked } from '../vendor/marked.esm.js';
import DOMPurify from '../vendor/purify.es.mjs';

const proseEl = document.getElementById('prose');
const paneEl = document.getElementById('pane-preview');

marked.use({ gfm: true, breaks: false });

const tauri = () => window.__TAURI__;

export function render(md, baseDir) {
  const html = marked.parse(md);
  proseEl.innerHTML = DOMPurify.sanitize(html, { FORBID_ATTR: ['style'] });
  addHeadingIds();
  resolveImages(baseDir);
}

// marked no longer adds heading ids, so in-document #links need a slug pass.
function addHeadingIds() {
  const seen = new Map();
  proseEl.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    let slug = h.textContent.trim().toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
    const n = seen.get(slug) || 0;
    seen.set(slug, n + 1);
    if (n > 0) slug = `${slug}-${n}`;
    h.id = slug;
  });
}

// Relative image paths only make sense relative to the open file's folder;
// rewrite them through Tauri's asset protocol so the webview can load them.
function resolveImages(baseDir) {
  if (!tauri() || !baseDir) return;
  const { convertFileSrc } = tauri().core;
  proseEl.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (/^(https?:|data:|asset:)/i.test(src) || src.startsWith('http://asset.localhost')) return;
    img.src = convertFileSrc(joinPath(baseDir, src));
  });
}

function joinPath(dir, rel) {
  if (rel.startsWith('/')) return rel;
  const parts = dir.split('/').concat(rel.split('/'));
  const out = [];
  for (const p of parts) {
    if (p === '' && out.length) continue;
    if (p === '.') continue;
    if (p === '..') { out.pop(); continue; }
    out.push(p);
  }
  return out.join('/') || '/';
}

// One delegated click handler: external links open in the system browser,
// #anchors scroll the preview, everything else is swallowed — the webview
// itself must never navigate.
proseEl.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  const href = a.getAttribute('href') || '';
  if (href.startsWith('#')) {
    const target = proseEl.querySelector(`#${CSS.escape(href.slice(1))}`);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (/^https?:/i.test(href) && tauri()?.opener) {
    tauri().opener.openUrl(href);
  }
});

export function previewPane() { return paneEl; }
