// Banners, the save-changes modal, and small shared helpers.

const bannersEl = document.getElementById('banners');

// Optional action: { label, onClick } adds a button under the message.
// onClick gets the button so callers can disable/relabel it while working.
export function banner(kind, title, message, timeoutMs = 5000, action = null) {
  const el = document.createElement('div');
  el.className = `banner ${kind}`;
  el.innerHTML = `<span class="dot"></span><span class="body"><b></b><p></p></span><button class="x" title="Dismiss">✕</button>`;
  el.querySelector('b').textContent = title;
  el.querySelector('p').textContent = message;
  if (action) {
    const btn = document.createElement('button');
    btn.className = 'btn primary action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => action.onClick(btn));
    el.querySelector('.body').appendChild(btn);
  }
  el.querySelector('.x').addEventListener('click', () => el.remove());
  bannersEl.appendChild(el);
  if (timeoutMs) setTimeout(() => el.remove(), timeoutMs);
}

const overlay = document.getElementById('modal-overlay');
const modalBody = document.getElementById('modal-body');
const btnSave = document.getElementById('modal-save');
const btnDiscard = document.getElementById('modal-discard');
const btnCancel = document.getElementById('modal-cancel');

// Resolves to 'save' | 'discard' | 'cancel'. Only one modal at a time.
export function askSaveChanges(fileName) {
  modalBody.textContent = `“${fileName}” has unsaved changes. What would you like to do?`;
  overlay.hidden = false;
  btnSave.focus();
  return new Promise((resolve) => {
    const done = (answer) => {
      overlay.hidden = true;
      btnSave.onclick = btnDiscard.onclick = btnCancel.onclick = null;
      document.removeEventListener('keydown', onKey);
      resolve(answer);
    };
    const onKey = (e) => { if (e.key === 'Escape') done('cancel'); };
    btnSave.onclick = () => done('save');
    btnDiscard.onclick = () => done('discard');
    btnCancel.onclick = () => done('cancel');
    document.addEventListener('keydown', onKey);
  });
}

export function middleTruncate(str, max = 60) {
  if (str.length <= max) return str;
  const keep = Math.floor((max - 1) / 2);
  return `${str.slice(0, keep)}…${str.slice(-keep)}`;
}

export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
