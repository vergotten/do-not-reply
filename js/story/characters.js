export const CHARACTERS = Object.freeze({
  M: { id: 'u_4471', color: '#b48cff' }, // Марина
  D: { id: 'u_0912', color: '#ff9f5a' }, // Денис
  S: { id: 'u_2208', color: '#5ab4ff' }, // Саша, студент
  V: { id: 'u_1950', color: '#c9a27a' }, // Валентин Петрович
  X: { id: 'u_0000', color: '#888888' }, // проверка СБ
});

const EXTRA_COLOR = '#556';

export const COLLECTORS = 'Коллекторское агентство «Финпульс»';

/** Пары улик, которые вместе открывают связь между людьми. */
export const LINKS = Object.freeze([
  {
    id: 'link_MD',
    requires: ['M_olga', 'D_wife'],
    title: 'u_4471 ↔ u_0912',
    text: 'Это муж и жена. Марина подозревает Дениса, Денис что-то скрывает от Марины.',
    revealsNames: { M: 'Марина', D: 'Денис' },
  },
  {
    id: 'link_olga',
    requires: ['M_olga', 'D_olga'],
    title: 'Кто такая Ольга',
    text: 'Ольга — рекрутер из кадрового агентства, а не любовница. Марина думает об измене, а Денис скрывает увольнение.',
  },
]);

/** Улики, которые сами раскрывают имя. */
export const CLUE_NAME_REVEALS = Object.freeze({
  V1: { V: 'Валентин Петрович' },
});

/** Как показывать отправителя: ключ персонажа или «случайный» id вроде 'u_3317'. */
export function getProfile(userKey, knownNames) {
  const character = CHARACTERS[userKey];
  if (!character) return { id: userKey, color: EXTRA_COLOR, name: null };
  return { id: character.id, color: character.color, name: knownNames[userKey] ?? null };
}

export const displayName = (profile) => profile.name ?? profile.id;
