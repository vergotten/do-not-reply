import { SHIFT } from '../config.js';
import { clockToShiftMinute } from '../utils.js';
import { createDialog, isVisible } from './dialog.js';

/**
 * Одна ночная смена: игровые часы и очередь входящих диалогов.
 * Ничего не знает про DOM — сообщает о событиях через колбэки.
 */
export class Shift {
  constructor(script, { getFlags, onDialog, onTick, onEnd }, speed = SHIFT.speeds[0]) {
    this.queue = [...script].sort((a, b) => clockToShiftMinute(a.at) - clockToShiftMinute(b.at));
    this.cursor = 0;
    this.minute = 0;
    this.speed = speed;
    this.dialogs = [];      // новые сверху
    this.violations = [];   // подписи нарушений за ночь
    this.timer = null;
    this.callbacks = { getFlags, onDialog, onTick, onEnd };
  }

  start() { this.scheduleNext(); }

  stop() { clearTimeout(this.timer); this.timer = null; }

  get finished() { return this.minute >= SHIFT.lengthMin; }

  cycleSpeed() {
    const { speeds } = SHIFT;
    this.speed = speeds[(speeds.indexOf(this.speed) + 1) % speeds.length];
    if (this.timer) { this.stop(); this.scheduleNext(); }
  }

  scheduleNext() {
    this.timer = setTimeout(() => {
      this.advance();
      if (!this.finished && this.timer) this.scheduleNext();
    }, SHIFT.tickMs / this.speed);
  }

  /** Одна игровая минута. Публичный — удобно для тестов. */
  advance() {
    this.minute += 1;
    this.deliverDue();
    if (this.finished) {
      this.stop();
      this.callbacks.onEnd();
    } else {
      this.callbacks.onTick();
    }
  }

  deliverDue() {
    while (this.cursor < this.queue.length
      && clockToShiftMinute(this.queue[this.cursor].at) <= this.minute) {
      const entry = this.queue[this.cursor++];
      const flags = this.callbacks.getFlags();
      if (!isVisible(entry, flags)) continue;
      const dialog = createDialog(entry, flags);
      this.dialogs.unshift(dialog);
      this.callbacks.onDialog(dialog);
    }
  }
}
