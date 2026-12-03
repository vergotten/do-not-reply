import { SHIFT } from './config.js';

/** Значение в сценарии может быть константой или функцией от флагов. */
export const resolve = (value, flags) => (typeof value === 'function' ? value(flags) : value);

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

export const formatMoney = (amount) => `${amount.toLocaleString('ru-RU')} ₽`;

/** '00:25' → минута смены (0 = 23:00). */
export function clockToShiftMinute(clock) {
  const [h, m] = clock.split(':').map(Number);
  const hoursSinceStart = (h - SHIFT.startHour + 24) % 24;
  return hoursSinceStart * 60 + m;
}

/** минута смены → '00:25' */
export function shiftMinuteToClock(minute) {
  const h = (SHIFT.startHour + Math.floor(minute / 60)) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** pluralRu(3, 'раз', 'раза', 'раз') → 'раза' */
export function pluralRu(n, one, few, many) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
