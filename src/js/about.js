// About dialog — shows the app version and Adam's details.

const overlay = document.getElementById('about-overlay');
const versionEl = document.getElementById('about-version');

export async function showAbout() {
  try {
    const v = await window.__TAURI__?.app?.getVersion?.();
    if (v) versionEl.textContent = `v${v}`;
  } catch (e) {}
  overlay.hidden = false;
}

function hide() { overlay.hidden = true; }

document.getElementById('about-close').addEventListener('click', hide);
overlay.addEventListener('click', (e) => { if (e.target === overlay) hide(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !overlay.hidden) hide();
});

// Links open in the system browser / mail app, never inside the window.
overlay.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  window.__TAURI__?.opener?.openUrl(a.getAttribute('href'));
});
