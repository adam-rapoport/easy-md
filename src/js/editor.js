// Thin wrapper around the textarea so a fancier editor (CodeMirror)
// can be swapped in later without touching the rest of the app.

const ta = document.getElementById('editor');

export function getValue() { return ta.value; }

export function setValue(v) { ta.value = v; }

export function onInput(fn) { ta.addEventListener('input', fn); }

export function focus() { ta.focus(); }

export function scrollInfo() {
  return { el: ta, top: ta.scrollTop, height: ta.scrollHeight, client: ta.clientHeight };
}

// Tab indents instead of moving focus; setRangeText keeps native undo intact.
ta.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
    e.preventDefault();
    ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
