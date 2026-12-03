import { resolve } from '../utils.js';

/** Превращает запись сценария в живой диалог, зафиксировав ветки по текущим флагам. */
export function createDialog(entry, flags) {
  const r = (value) => resolve(value, flags);
  return {
    from: entry.from,
    at: entry.at,
    query: r(entry.query),
    answer: r(entry.answer),
    modelIsRight: Boolean(r(entry.good)),
    clue: r(entry.clue) ?? null,
    actions: r(entry.actions) ?? [],
    onRate: entry.onRate ?? null,
    endsGameOnClose: Boolean(r(entry.endsGameOnClose)),

    read: false,
    verdict: null,       // 'up' | 'down'
    edited: false,
    tampered: false,     // было ли запрещённое действие
    sentMessage: null,
  };
}

export const isVisible = (entry, flags) => !entry.showIf || entry.showIf(flags);

/** После правки оператора «правильный» ответ — тот, что подставлен. */
export const isVerdictCorrect = (dialog) =>
  (dialog.verdict === 'up') === (dialog.edited || dialog.modelIsRight);

/** Запрещённые действия, доступные прямо сейчас, с их индексами в dialog.actions. */
export function availableActions(dialog, links) {
  if (dialog.tampered) return [];
  return dialog.actions
    .map((action, index) => ({ action, index }))
    .filter(({ action }) => !action.requiresLink || links[action.requiresLink]);
}
