// Все числа баланса — здесь. Сюжет и логика их только читают.

export const ECONOMY = Object.freeze({
  startMoney: 2000,
  payCorrect: 150,     // за верную оценку
  payWrong: 30,        // за неверную
  bonusAllRated: 300,  // если оценены все диалоги ночи
  foodPerDay: 400,
  rent: 6000,          // списывается после последней ночи
});

export const SECURITY = Object.freeze({
  cost: { edit: 30, sell: 20, contact: 45 }, // прирост «внимания СБ» за нарушение
  dailyDecay: 15,
  fireThreshold: 100,
});

export const SHIFT = Object.freeze({
  totalNights: 3,
  lengthMin: 360,      // 23:00 → 05:00
  startHour: 23,
  tickMs: 450,         // реальных мс на игровую минуту при x1
  speeds: [1, 2, 4],
});

export const STORAGE_KEY = 'dnr_save_v1';
