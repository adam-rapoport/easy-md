// Runs before first paint (blocking script in <head>).
// tokens.css defines no colors on bare :root, so the theme class must be on
// <html> before the body renders or the window flashes unstyled.
// localStorage mirrors the store-backed preference so this stays synchronous.
(function () {
  var saved = null;
  try { saved = localStorage.getItem('easymd.theme'); } catch (e) {}
  var theme = saved === 'light' || saved === 'dark'
    ? saved
    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.className = 'theme-' + theme;
})();
