// Контроллер: связывает правила, смену и экраны. Все клики идут через один делегированный обработчик.
import { NIGHTS, getProfile, displayName } from '../story/index.js';
import { createGame, saveGame, loadGame, clearSave } from '../core/state.js';
import { Shift } from '../core/shift.js';
import * as rules from '../core/rules.js';
import { formatMoney, shiftMinuteToClock } from '../utils.js';
import { haptic, inTelegram } from '../telegram.js';
import { toast } from './toast.js';
import * as views from './views.js';

const ENDING_DELAY_MS = 600;
const LINK_TOAST_DELAY_MS = 700;

export class App {
  constructor(root) {
    this.root = root;
    this.game = null;
    this.shift = null;
    this.view = App.freshView();
    root.addEventListener('click', (event) => this.handleClick(event));
  }

  static freshView() {
    return { tab: 'feed', openIndex: null, pendingAction: null };
  }

  get openDialog() {
    return this.view.openIndex === null ? null : this.shift.dialogs[this.view.openIndex];
  }

  // ---------- Экраны ----------

  showTitle() {
    this.stopShift();
    const saved = loadGame();
    this.root.innerHTML = views.titleView({ savedNight: saved?.night ?? null, inTelegram });
  }

  showIntro() {
    this.root.innerHTML = views.introView(this.game);
    haptic('tap');
  }

  startShift() {
    const speed = this.shift?.speed;
    this.shift = new Shift(NIGHTS[this.game.night], {
      getFlags: () => this.game.flags,
      onDialog: (dialog) => this.onIncomingDialog(dialog),
      onTick: () => this.updateHud(),
      onEnd: () => this.finishShift(),
    }, speed);
    this.view = App.freshView();
    this.renderShift();
    this.shift.start();
  }

  stopShift() {
    this.shift?.stop();
  }

  renderShift() {
    this.root.innerHTML = views.shiftView(this.game, this.shift, this.view);
  }

  /** Точечное обновление шапки, чтобы не перерисовывать открытое окно каждую минуту. */
  updateHud() {
    const set = (key, apply) => {
      const el = this.root.querySelector(`[data-hud="${key}"]`);
      if (el) apply(el);
    };
    set('clock', (el) => { el.textContent = shiftMinuteToClock(this.shift.minute); });
    set('money', (el) => { el.textContent = formatMoney(this.game.money); });
    set('speed', (el) => { el.textContent = `▶ x${this.shift.speed}`; });
    set('risk', (el) => { el.textContent = `${this.game.risk}%`; });
    set('risk-bar', (el) => { el.style.width = `${Math.min(100, this.game.risk)}%`; });
  }

  onIncomingDialog(dialog) {
    toast(`Новый диалог · ${displayName(getProfile(dialog.from, this.game.names))}`);
    haptic('tap');
    if (this.view.openIndex === null) this.renderShift();
    else this.view.openIndex += 1; // новый диалог встал сверху — индекс открытого сдвинулся
  }

  finishShift() {
    this.view = App.freshView();
    const report = rules.settleShift(this.game, this.shift);
    const ending = rules.checkEnding(this.game);
    if (ending) return this.showEnding(ending, report);

    rules.advanceToNextNight(this.game);
    saveGame(this.game);
    this.root.innerHTML = views.morningView(this.game, report);
  }

  showEnding(kind, report = null) {
    this.stopShift();
    clearSave();
    this.root.innerHTML = views.endingView(this.game, kind, report);
    haptic(kind === 'final' ? 'success' : 'error');
  }

  // ---------- Действия игрока ----------

  handleClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    // клик внутри окна диалога ловит его собственный data-action="noop", поэтому фон закрывает окно, а содержимое — нет
    const handler = this.actions[target.dataset.action];
    if (handler) handler.call(this, target.dataset);
  }

  actions = {
    'noop'() {},
    'new-game'() { this.game = createGame(); this.showIntro(); },
    'continue'() { this.game = loadGame(); this.showIntro(); },
    'start-shift'() { this.startShift(); },
    'next-night'() { this.showIntro(); },
    'to-title'() { this.showTitle(); },
    'cycle-speed'() { this.shift.cycleSpeed(); this.updateHud(); },
    'tab'({ tab }) { this.view.tab = tab; this.renderShift(); },

    'open-dialog'({ index }) {
      this.view.openIndex = Number(index);
      this.view.pendingAction = null;
      this.openDialog.read = true;
      haptic('tap');
      this.renderShift();
    },

    'close-dialog'() {
      const dialog = this.openDialog;
      this.view.openIndex = null;
      this.view.pendingAction = null;
      this.renderShift();
      if (dialog?.endsGameOnClose) {
        this.stopShift();
        toast('В дверь стучат.', 'danger');
        setTimeout(() => this.showEnding('fired_test'), ENDING_DELAY_MS);
      }
    },

    'rate'({ verdict }) {
      if (rules.rateDialog(this.game, this.openDialog, verdict)) haptic('tap');
      this.renderShift();
    },

    'pin'() {
      const newLinks = rules.pinClue(this.game, this.openDialog);
      toast('Записано в досье', 'info');
      haptic('success');
      newLinks.forEach((link, i) => setTimeout(() => {
        toast(`Связь найдена: ${link.title}`, 'info');
        haptic('success');
      }, LINK_TOAST_DELAY_MS * (i + 1)));
      this.renderShift();
    },

    'choose-forbidden'({ index }) { this.view.pendingAction = Number(index); this.renderShift(); },
    'cancel-forbidden'() { this.view.pendingAction = null; this.renderShift(); },

    'apply-edit'({ option }) {
      this.commitForbidden((game, dialog, action) => rules.editAnswer(game, dialog, action, Number(option)),
        (who) => `Исправлен ответ модели (${who})`);
    },

    'apply-sell'() {
      this.commitForbidden((game, dialog, action) => {
        toast(`+${formatMoney(action.price)}`);
        return rules.sellData(game, dialog, action);
      }, (who) => `Продажа данных ${who} → «Финпульс»`);
    },

    'apply-contact'() {
      const text = this.root.querySelector('[data-field="contact-text"]')?.value ?? '';
      this.commitForbidden((game, dialog, action) => rules.contactUser(game, dialog, action, text),
        (who) => `Контакт с пользователем ${who}`);
    },
  };

  commitForbidden(apply, describe) {
    const dialog = this.openDialog;
    const action = dialog.actions[this.view.pendingAction];
    const { riskAdded } = apply(this.game, dialog, action);
    this.shift.violations.push(describe(getProfile(dialog.from, this.game.names).id));
    this.view.pendingAction = null;
    toast(`Нарушение регламента. Внимание СБ +${riskAdded}%`, 'danger');
    haptic('warning');
    this.renderShift();
  }
}
