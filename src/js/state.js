// Central app state + a tiny pub/sub so modules stay decoupled.

export const state = {
  file: null,            // { path, name, dir } — null until a real file is open
  untitled: false,       // true for a New File buffer not yet saved to disk
  savedContent: '',      // last content read from / written to disk
  dirty: false,
  viewMode: 'preview',   // 'edit' | 'preview' | 'split'
  themePref: 'system',   // 'system' | 'light' | 'dark'
  sidebarVisible: true,
  recents: [],           // [{ path, name, lastOpenedAt }]
};

const listeners = new Map();

export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, []);
  listeners.get(event).push(fn);
}

export function emit(event, payload) {
  (listeners.get(event) || []).forEach((fn) => fn(payload));
}
