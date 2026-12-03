const MAX_VISIBLE = 2;
const LIFETIME_MS = 2700;

/** tone: '' | 'info' | 'danger' */
export function toast(text, tone = '') {
  const box = document.getElementById('toasts');
  while (box.children.length >= MAX_VISIBLE) box.firstChild.remove();
  const el = document.createElement('div');
  el.className = `toast ${{ info: 'y', danger: 'r' }[tone] ?? ''}`;
  el.textContent = text;
  box.appendChild(el);
  setTimeout(() => el.remove(), LIFETIME_MS);
}
