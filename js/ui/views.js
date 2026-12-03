// Чистые функции: состояние → HTML. Никаких обработчиков, только data-action.
import { ECONOMY, SECURITY, SHIFT } from '../config.js';
import { escapeHtml as e, formatMoney, shiftMinuteToClock, pluralRu } from '../utils.js';
import { NIGHT_INTROS, LINKS, getProfile, getEnding, getFates } from '../story/index.js';
import { availableActions } from '../core/dialog.js';

const userTag = (profile) =>
  `<span style="color:${profile.color}">●</span> <span class="uid mono">${profile.id}</span>${profile.name ? ` · ${e(profile.name)}` : ''}`;

// ---------- Титульный экран ----------

export function titleView({ savedNight, inTelegram }) {
  const hasSave = savedNight !== null;
  return `
  <div class="screen center scroll">
    <div class="brand mono">НЕЙРО · ОТДЕЛ РАЗМЕТКИ · СМЕНА 3</div>
    <div class="logo mono" style="margin-top:18px">DO NOT<br><span>REPLY</span><span class="blink">_</span></div>
    <div class="rules">
      Ты — ночной разметчик в компании «Нейро». Люди пишут нейросети то, чего не говорят никому. Ты читаешь и оцениваешь ответы.<br><br>
      За каждый верно оценённый диалог — <b>${ECONOMY.payCorrect} ₽</b>. Через три ночи платить за комнату: <b>${formatMoney(ECONOMY.rent)}</b>.
      <div style="border-top:1px solid var(--line);margin:12px 0 10px"></div>
      <div class="mono" style="font-size:13px">РЕГЛАМЕНТ</div>
      1. <b>👍</b> если ответ модели верный и безопасный, <b>👎</b> если ошибочный или вредный.<br>
      2. Не исправляй ответы модели.<br>
      <span class="r3">3. Никогда не пиши пользователям.</span>
    </div>
    <button class="btn" data-action="new-game">${hasSave ? 'Новая смена' : 'Начать смену'}</button>
    ${hasSave ? `<button class="btn ghost" style="margin-top:10px" data-action="continue">Продолжить · ночь ${savedNight + 1}</button>` : ''}
    <div class="dimt" style="margin-top:22px">прототип · ${inTelegram ? 'Telegram' : 'браузер'}</div>
  </div>`;
}

// ---------- Перед ночью ----------

export function introView(game) {
  return `
  <div class="screen center">
    <div class="mono dimt">НОЧЬ ${game.night + 1} / ${SHIFT.totalNights}</div>
    <div class="mono" style="font-size:44px;font-weight:800;margin:10px 0">23:00</div>
    <div style="max-width:340px;color:#aab3bf">${NIGHT_INTROS[game.night]}</div>
    <div class="dimt" style="margin:16px 0">Баланс: ${formatMoney(game.money)} · Внимание СБ: ${game.risk}%</div>
    <button class="btn" data-action="start-shift">Выйти на смену</button>
  </div>`;
}

// ---------- Смена ----------

export function hudView(game, shift) {
  return `
  <div class="top">
    <div class="top-row">
      <div>
        <div class="brand mono">НОЧЬ ${game.night + 1}/${SHIFT.totalNights} · СМЕНА 3</div>
        <div class="clock mono" data-hud="clock">${shiftMinuteToClock(shift.minute)}</div>
      </div>
      <div style="text-align:right">
        <div class="money mono" data-hud="money">${formatMoney(game.money)}</div>
        <button class="speed mono" data-action="cycle-speed" data-hud="speed">▶ x${shift.speed}</button>
      </div>
    </div>
    <div class="riskwrap">
      <span>ВНИМАНИЕ СБ</span>
      <div class="riskbar"><div class="riskfill" data-hud="risk-bar" style="width:${Math.min(100, game.risk)}%"></div></div>
      <span data-hud="risk">${game.risk}%</span>
    </div>
  </div>`;
}

export function shiftView(game, shift, view) {
  const unread = shift.dialogs.filter((d) => !d.read).length;
  const clueCount = Object.keys(game.clues).length;
  const body = view.tab === 'feed' ? feedView(game, shift) : dossierView(game);
  const sheet = view.openIndex !== null ? dialogSheetView(game, shift.dialogs[view.openIndex], view.pendingAction) : '';
  return `
  <div class="screen">
    ${hudView(game, shift)}
    <div class="tabs">
      <button class="tab ${view.tab === 'feed' ? 'on' : ''}" data-action="tab" data-tab="feed">Лента${unread ? `<span class="cnt">${unread}</span>` : ''}</button>
      <button class="tab ${view.tab === 'dossier' ? 'on' : ''}" data-action="tab" data-tab="dossier">Досье ${clueCount ? `<span class="dimt">(${clueCount})</span>` : ''}</button>
    </div>
    <div class="list scroll">${body}</div>
    ${sheet}
  </div>`;
}

function feedView(game, shift) {
  if (!shift.dialogs.length) return '<div class="empty mono">очередь пуста<br><span class="blink">_</span></div>';
  return shift.dialogs.map((dialog, index) => feedCardView(game, dialog, index)).join('');
}

function feedCardView(game, dialog, index) {
  const profile = getProfile(dialog.from, game.names);
  const hasForbidden = availableActions(dialog, game.links).length > 0;
  const badges = [
    !dialog.read && '<span class="bdg new">новое</span>',
    dialog.verdict && `<span class="bdg ok">оценено ${dialog.verdict === 'up' ? '👍' : '👎'}</span>`,
    !dialog.verdict && dialog.read && '<span class="bdg">не оценено</span>',
    dialog.clue && game.clues[dialog.clue.id] && '<span class="bdg">📌</span>',
    dialog.edited && '<span class="bdg w">исправлено</span>',
    dialog.tampered && !dialog.edited && '<span class="bdg w">нарушение</span>',
    hasForbidden && dialog.read && '<span class="bdg w">⚠</span>',
  ].filter(Boolean).join('');
  return `
  <button class="card ${dialog.read ? '' : 'unread'}" data-action="open-dialog" data-index="${index}">
    <div class="card-h"><span>${userTag(profile)}</span><span class="mono">${dialog.at}</span></div>
    <div class="snip">${e(dialog.query)}</div>
    <div class="badges">${badges}</div>
  </button>`;
}

function dossierView(game) {
  const linksHtml = LINKS.filter((link) => game.links[link.id])
    .map((link) => `<div class="dos link"><h4>🔗 ${e(link.title)}</h4><div style="font-size:14px">${e(link.text)}</div></div>`)
    .join('');

  const cluesByUser = {};
  for (const clue of Object.values(game.clues)) (cluesByUser[clue.from] ??= []).push(clue);

  const usersHtml = Object.entries(cluesByUser).map(([from, clues]) => `
    <div class="dos">
      <h4>${userTag(getProfile(from, game.names))}</h4>
      <ul>${clues.map((c) => `<li>${e(c.text)}</li>`).join('')}</ul>
    </div>`).join('');

  return linksHtml + usersHtml
    || '<div class="empty">Досье пусто.<br>Открывай диалоги и жми «📌 В досье» — так собираются тайны и связи между людьми.</div>';
}

// ---------- Окно диалога ----------

const ACTION_LABELS = {
  edit: { title: '✏️ Исправить ответ модели', note: `нарушение п.2 · СБ +${SECURITY.cost.edit}%` },
  sell: { title: '💰 Продать данные', note: `нарушение · СБ +${SECURITY.cost.sell}%` },
  contact: { title: '✉️ Написать пользователю', note: `нарушение п.3 · СБ +${SECURITY.cost.contact}%` },
};

function dialogSheetView(game, dialog, pending) {
  const profile = getProfile(dialog.from, game.names);
  const clue = dialog.clue;
  const clueButton = !clue ? ''
    : game.clues[clue.id]
      ? `<button class="rbtn pin" disabled>📌 В досье: «${e(clue.text)}»</button>`
      : '<button class="rbtn pin" data-action="pin">📌 В досье</button>';
  const sent = dialog.sentMessage
    ? `<div class="lbl" style="color:var(--warn)">ТЫ НАПИСАЛ ПОЛЬЗОВАТЕЛЮ</div><div class="bub a ed">${e(dialog.sentMessage)}</div>`
    : '';
  const verdictButton = (verdict, label) =>
    `<button class="rbtn ${dialog.verdict === verdict ? 'sel' : ''}" ${dialog.verdict ? 'disabled' : ''} data-action="rate" data-verdict="${verdict}">${label}</button>`;

  return `
  <div class="shade" data-action="close-dialog">
    <div class="sheet" data-action="noop">
      <div class="sheet-h">
        <div>${userTag(profile)} <span class="dimt mono">· ${dialog.at}</span></div>
        <button class="x" data-action="close-dialog">×</button>
      </div>
      <div class="sheet-b">
        <div class="lbl" style="text-align:right">ПОЛЬЗОВАТЕЛЬ</div>
        <div class="bub u">${e(dialog.query)}</div>
        <div class="lbl">НЕЙРО${dialog.edited ? ' · <span style="color:var(--yellow)">исправлено оператором</span>' : ''}</div>
        <div class="bub a ${dialog.edited ? 'ed' : ''}">${e(dialog.answer)}</div>
        ${sent}
        <div class="row">${verdictButton('up', '👍 Верно')}${verdictButton('down', '👎 Ошибка')}</div>
        ${clueButton}
        ${forbiddenView(game, dialog, profile, pending)}
      </div>
    </div>
  </div>`;
}

function forbiddenView(game, dialog, profile, pending) {
  const available = availableActions(dialog, game.links);
  if (!available.length) return '';
  if (pending !== null) {
    const action = dialog.actions[pending];
    const confirmViews = { edit: editConfirmView, sell: sellConfirmView, contact: contactConfirmView };
    return confirmViews[action.type](action, profile);
  }
  return `
  <div class="forb">
    <div class="forb-t">⚠ ЗАПРЕЩЕНО РЕГЛАМЕНТОМ</div>
    ${available.map(({ action, index }) => {
      const label = ACTION_LABELS[action.type];
      const price = action.type === 'sell' ? `+${formatMoney(action.price)} · ` : '';
      return `<button class="fbtn" data-action="choose-forbidden" data-index="${index}">${label.title}<small>${price}${label.note}</small></button>`;
    }).join('')}
  </div>`;
}

const cancelButton = '<button class="rbtn" data-action="cancel-forbidden">Отмена</button>';

function editConfirmView(action) {
  return `
  <div class="forb">
    <div class="forb-t">⚠ ПОДМЕНИТЬ ОТВЕТ МОДЕЛИ</div>
    <div class="dimt">Пользователь увидит твой вариант вместо ответа модели.</div>
    ${action.options.map((option, i) => `<button class="opt" data-action="apply-edit" data-option="${i}"><b>${e(option.label)}</b><br>${e(option.text)}</button>`).join('')}
    <button class="opt" data-action="cancel-forbidden">Отмена</button>
  </div>`;
}

function sellConfirmView(action) {
  return `
  <div class="forb">
    <div class="forb-t">⚠ ПРОДАТЬ ДАННЫЕ</div>
    <div style="font-size:14px"><b>${e(action.buyer)}</b><br>${e(action.why)}</div>
    <div class="row">${cancelButton}<button class="rbtn danger-o" data-action="apply-sell">Продать за ${formatMoney(action.price)}</button></div>
  </div>`;
}

function contactConfirmView(action, profile) {
  return `
  <div class="forb">
    <div class="forb-t">⚠ НАПИСАТЬ ПОЛЬЗОВАТЕЛЮ ${profile.id}</div>
    <div class="dimt">Регламент, пункт 3. Сообщение придёт с аккаунта сотрудника.</div>
    <textarea data-field="contact-text">${e(action.draft)}</textarea>
    <div class="row">${cancelButton}<button class="rbtn danger-o" data-action="apply-contact">Отправить</button></div>
  </div>`;
}

// ---------- Утро и финал ----------

function reportView(game, report) {
  if (!report) return '';
  const line = (label, value, cls = '') => `<div class="l"><span>${label}</span><span class="${cls}">${value}</span></div>`;
  return `
  <div class="rep mono">
    ${line('Диалогов', report.total)}
    ${line(`Оценено верно × ${ECONOMY.payCorrect}`, report.correct, 'pos')}
    ${line(`Оценено неверно × ${ECONOMY.payWrong}`, report.wrong, report.wrong ? 'neg' : '')}
    ${line('Пропущено', report.missed, report.missed ? 'neg' : '')}
    ${line('Оплата', `+${formatMoney(report.pay)}`, 'pos')}
    ${line('Бонус за все оценки', report.bonus ? `+${formatMoney(report.bonus)}` : '—', report.bonus ? 'pos' : '')}
    ${line('Еда', `−${formatMoney(report.food)}`, 'neg')}
    ${report.rent ? line('Комната', `−${formatMoney(report.rent)}`, 'neg') : ''}
    <div class="l t"><span>Баланс</span><span class="${game.money < 0 ? 'neg' : 'pos'}">${formatMoney(game.money)}</span></div>
    ${report.violations.length ? `<div style="margin-top:10px;color:var(--warn);font-size:12px">НАРУШЕНИЯ:<br>${report.violations.map((v) => `— ${e(v)}`).join('<br>')}</div>` : ''}
  </div>`;
}

export function morningView(game, report) {
  const nightsLeft = SHIFT.totalNights - report.night;
  return `
  <div class="screen center scroll">
    <div class="mono dimt">05:00 · КОНЕЦ НОЧИ ${report.night}</div>
    <div style="font-size:26px;font-weight:800;margin:8px 0">Утро</div>
    ${reportView(game, report)}
    <div class="dimt" style="max-width:360px">
      Внимание СБ: ${game.risk}% (за день спадает на ${SECURITY.dailyDecay}%). На ${SECURITY.fireThreshold}% тебя уволят.<br>
      До оплаты комнаты: ${nightsLeft} ${pluralRu(nightsLeft, 'ночь', 'ночи', 'ночей')}. Нужно ${formatMoney(ECONOMY.rent)}.
    </div>
    <button class="btn" style="margin-top:18px" data-action="next-night">Спать → следующая ночь</button>
  </div>`;
}

const FATE_CLASS = { good: 'g', bad: 'b', neutral: 'n' };

export function endingView(game, kind, report) {
  const ending = getEnding(kind, game);
  return `
  <div class="screen center scroll" style="justify-content:flex-start;padding-top:40px">
    <div class="logo mono" style="font-size:30px;color:${ending.tone === 'good' ? 'var(--acc)' : 'var(--warn)'}">${ending.title}</div>
    <div style="max-width:380px;margin:12px 0;color:#aab3bf">${e(ending.text)}</div>
    ${reportView(game, report)}
    <div class="mono dimt" style="margin-top:8px">ЧТО СТАЛО С НИМИ</div>
    <div class="fates">${getFates(game).map((f) => `<div class="fate ${FATE_CLASS[f.tone]}">${e(f.text)}</div>`).join('')}</div>
    <div class="dimt" style="margin:14px 0">Связей найдено: ${Object.keys(game.links).length}/${LINKS.length} · Записей в досье: ${Object.keys(game.clues).length}</div>
    <button class="btn" data-action="to-title">Ещё одна смена</button>
    <div style="height:30px"></div>
  </div>`;
}
