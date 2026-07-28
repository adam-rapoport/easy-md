// Quiet update check on launch. If a newer release exists, offer a one-click
// "Restart to update". Every failure is swallowed on purpose: until the first
// GitHub release exists the endpoint 404s, and an update check should never
// nag someone who's just trying to write.

import { banner } from './ui.js';

export async function checkForUpdates() {
  try {
    const update = await window.__TAURI__.updater.check();
    if (!update) return;
    banner(
      'info',
      `Easy MD ${update.version} is available`,
      'The update downloads in the background, then the app restarts.',
      0, // sticky — an update offer shouldn't vanish mid-thought
      {
        label: 'Restart to update',
        onClick: async (btn) => {
          btn.disabled = true;
          btn.textContent = 'Updating…';
          try {
            await update.downloadAndInstall();
            await window.__TAURI__.process.relaunch();
          } catch (e) {
            // Download hiccup (offline, GitHub blip) — reset so they can retry.
            btn.disabled = false;
            btn.textContent = 'Restart to update';
          }
        },
      }
    );
  } catch (e) {
    // No release yet or no network — silently skip.
  }
}
