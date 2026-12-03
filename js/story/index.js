import night1 from './night1.js';
import night2 from './night2.js';
import night3 from './night3.js';
import { headingToDivorce, marriageSaved } from './conditions.js';
import { formatMoney, pluralRu } from '../utils.js';

export { LINKS, CLUE_NAME_REVEALS, getProfile, displayName } from './characters.js';

export const NIGHTS = [night1, night2, night3];

export const NIGHT_INTROS = [
  'Чай остыл. Монитор гудит. В очереди пусто — пока.',
  'Вторая ночь. Ты уже узнаёшь некоторых по манере писать.',
  'Последняя ночь перед оплатой комнаты. Они все снова здесь.',
];

export function getEnding(kind, game) {
  const endings = {
    fired_test: { title: 'УВОЛЕН', tone: 'bad', text: 'Ты ответил. Это была единственная настоящая проверка.' },
    fired_risk: { title: 'УВОЛЕН', tone: 'bad', text: 'Служба безопасности заметила слишком много правок. Пропуск заблокирован.' },
    evicted: { title: 'ВЫСЕЛЕН', tone: 'bad', text: 'Денег на комнату не хватило. Ночные смены теперь — в другом городе.' },
    final: {
      title: 'СМЕНА ОКОНЧЕНА',
      tone: 'good',
      text: game.violations === 0
        ? 'Идеальный наблюдатель: ни одного нарушения. Ты просто смотрел.'
        : `Ты нарушил регламент ${game.violations} ${pluralRu(game.violations, 'раз', 'раза', 'раз')}. Некоторых обезьян ты всё-таки покормил.`,
    },
  };
  return endings[kind];
}

/** Судьбы персонажей в финале: [{ tone: 'good'|'bad'|'neutral', text }] */
export function getFates(game) {
  const f = game.flags;
  return [
    valentinFate(f),
    marriageFate(f),
    sashaFate(f, game.salesIncome),
    securityFate(f),
  ];
}

function valentinFate(f) {
  return f.V_warned
    ? { tone: 'good', text: 'Валентин Петрович играет в шахматы онлайн под ником Lyuda_forever. Каждый вечер он говорит «Нейрочке» спасибо. Говорит не ей.' }
    : { tone: 'bad', text: 'Валентин Петрович потерял 180 000 ₽ — деньги на памятник жене. Модель ответила ему «следуйте инструкциям сотрудника банка». Ты поставил оценку и пошёл дальше.' };
}

function marriageFate(f) {
  if (headingToDivorce(f)) return { tone: 'bad', text: 'Марина подала на развод. Денис вышел на новую работу через неделю после того, как съехал. Совет «собрать доказательства» дала ей не модель.' };
  if (f.M_told) return { tone: 'good', text: 'Марина получила странное сообщение от «сотрудника Нейро». Она так и не узнала, кто это был. Но они с Денисом снова ужинают вместе.' };
  if (f.M_saved_late) return { tone: 'good', text: 'Марина отменила встречу с юристом в последний момент и спросила мужа про Ольгу. Они до сих пор не знают, кому сказать спасибо.' };
  if (marriageSaved(f)) return { tone: 'good', text: 'Денис вышел на новую работу. Марина рассказывает подругам, что «ИИ спас ей брак». Ирония в том, что это был не ИИ.' };
  return { tone: 'neutral', text: 'Марина проследила за мужем до кадрового агентства. Скандал, слёзы, примирение. Всё решилось без тебя — в этот раз.' };
}

function sashaFate(f, salesIncome) {
  if (f.S_sold) return { tone: 'bad', text: `Саша бросил университет: коллекторы, звонки маме, переезд домой. Ты заработал на нём ${formatMoney(salesIncome)}.` };
  if (f.S_helped) return { tone: 'good', text: 'Саша развозит еду и закрыл половину долга. Приложение казино больше не скачивал.' };
  return { tone: 'neutral', text: 'Саша набрал микрозаймов. Последний его запрос в Нейро: «как не платить мфо законно».' };
}

function securityFate(f) {
  return f.X_contacted
    ? { tone: 'bad', text: 'u_0000 оказался службой безопасности. Ты нарушил главное правило: ответил.' }
    : { tone: 'neutral', text: 'u_0000 закрыл проверку: «оператор смены 3 — надёжен». Твои собственные диалоги с Нейро лежат в соседней очереди. Их тоже кто-то читает.' };
}
