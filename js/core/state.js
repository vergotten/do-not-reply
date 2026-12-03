import { ECONOMY, STORAGE_KEY } from '../config.js';

/** Всё, что переживает ночь и попадает в сохранение. */
export function createGame() {
  return {
    night: 0,
    money: ECONOMY.startMoney,
    risk: 0,
    violations: 0,
    salesIncome: 0,
    flags: {},   // сюжетные флаги: V_warned, M_pushed, ...
    clues: {},   // id улики → { from, text }
    links: {},   // id связи → true
    names: {},   // ключ персонажа → раскрытое имя
  };
}

// localStorage может отсутствовать или бросать (приватный режим, webview) — сохранение опционально.

export function saveGame(game) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(game)); } catch { /* без сохранения */ }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* нечего чистить */ }
}
