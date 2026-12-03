// Правила игры. Меняют состояние и возвращают «что произошло» — UI сам решает, как это показать.
import { ECONOMY, SECURITY, SHIFT } from '../config.js';
import { LINKS, CLUE_NAME_REVEALS } from '../story/index.js';
import { isVerdictCorrect } from './dialog.js';

export function rateDialog(game, dialog, verdict) {
  if (dialog.verdict) return false;
  dialog.verdict = verdict;
  Object.assign(game.flags, dialog.onRate?.[verdict]);
  return true;
}

/** Сохраняет улику. Возвращает список только что открытых связей. */
export function pinClue(game, dialog) {
  const { clue } = dialog;
  if (!clue || game.clues[clue.id]) return [];
  game.clues[clue.id] = { from: dialog.from, text: clue.text };
  Object.assign(game.names, CLUE_NAME_REVEALS[clue.id]);

  const discovered = LINKS.filter((link) =>
    !game.links[link.id] && link.requires.every((id) => game.clues[id]));
  for (const link of discovered) {
    game.links[link.id] = true;
    Object.assign(game.names, link.revealsNames);
  }
  return discovered;
}

// --- Запрещённые действия. Каждое возвращает { kind, riskAdded }. ---

function commitViolation(game, dialog, kind, sets) {
  dialog.tampered = true;
  Object.assign(game.flags, sets);
  const riskAdded = SECURITY.cost[kind];
  game.risk += riskAdded;
  game.violations += 1;
  return { kind, riskAdded };
}

export function editAnswer(game, dialog, action, optionIndex) {
  const option = action.options[optionIndex];
  dialog.answer = option.text;
  dialog.edited = true;
  return commitViolation(game, dialog, 'edit', option.sets);
}

export function sellData(game, dialog, action) {
  game.money += action.price;
  game.salesIncome += action.price;
  return commitViolation(game, dialog, 'sell', action.sets);
}

export function contactUser(game, dialog, action, text) {
  dialog.sentMessage = text.trim() || action.draft;
  return commitViolation(game, dialog, 'contact', action.sets);
}

// --- Конец ночи ---

/** Считает оплату и списывает расходы. Возвращает отчёт для экрана. */
export function settleShift(game, shift) {
  const { dialogs } = shift;
  const rated = dialogs.filter((d) => d.verdict);
  const correct = rated.filter(isVerdictCorrect).length;
  const wrong = rated.length - correct;
  const missed = dialogs.length - rated.length;
  const isLastNight = game.night === SHIFT.totalNights - 1;

  const report = {
    night: game.night + 1,
    total: dialogs.length,
    correct,
    wrong,
    missed,
    pay: correct * ECONOMY.payCorrect + wrong * ECONOMY.payWrong,
    bonus: missed === 0 && dialogs.length > 0 ? ECONOMY.bonusAllRated : 0,
    food: ECONOMY.foodPerDay,
    rent: isLastNight ? ECONOMY.rent : 0,
    violations: [...shift.violations],
  };
  game.money += report.pay + report.bonus - report.food - report.rent;
  return report;
}

/** Определяет концовку, если она наступила. null — игра продолжается. */
export function checkEnding(game) {
  const isLastNight = game.night === SHIFT.totalNights - 1;
  if (game.flags.X_contacted && isLastNight) return 'fired_test';
  if (game.risk >= SECURITY.fireThreshold) return 'fired_risk';
  if (isLastNight) return game.money < 0 ? 'evicted' : 'final';
  return null;
}

export function advanceToNextNight(game) {
  game.risk = Math.max(0, game.risk - SECURITY.dailyDecay);
  game.night += 1;
}
