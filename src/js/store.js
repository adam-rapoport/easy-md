// Persistence via tauri-plugin-store (settings.json in Application Support).
// Falls back to localStorage when running outside Tauri (browser preview).

let store = null;

export async function initStore() {
  const tauriStore = window.__TAURI__?.store;
  if (tauriStore) {
    store = await tauriStore.load('settings.json', { autoSave: true });
  }
}

export async function getPref(key, fallback) {
  if (store) {
    const v = await store.get(key);
    return v === undefined || v === null ? fallback : v;
  }
  try {
    const raw = localStorage.getItem(`easymd.pref.${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (e) { return fallback; }
}

export async function setPref(key, value) {
  if (store) {
    await store.set(key, value);
    return;
  }
  try { localStorage.setItem(`easymd.pref.${key}`, JSON.stringify(value)); } catch (e) {}
}
