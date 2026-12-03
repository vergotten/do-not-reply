# DO NOT REPLY

> **EN:** A narrative browser game about privacy in the age of AI chatbots. You work the night shift as a data annotator at an AI company, reading what strangers confess to a neural network and rating the model's answers. You see a scam about to happen, a marriage falling apart over a misunderstanding, a student sinking into gambling debt — and the rules say: never interfere, never reply. You can bend the rules: rewrite the AI's answer, sell user data, or message someone directly. Every choice ripples into the next nights. Three nights, multiple endings, runs as a Telegram Mini App. Inspired by *Do Not Feed the Monkeys*. The game text is in Russian.

---

Симулятор ночной смены разметчика в ИИ-компании «Нейро».

Люди пишут нейросети то, чего не говорят никому. Ты читаешь их диалоги, оцениваешь ответы модели и получаешь за это деньги. Правило одно: **не вмешиваться**. Никогда не исправлять ответы модели и никогда не писать пользователям.

Но вдовцу звонят мошенники «из банка», а модель советует слушаться «сотрудника». Жена находит переписку мужа с какой-то Ольгой. Студент собирается отыграться в рулетку по стратегии, которую ему только что подсказал ИИ. А пользователь `u_0000` откуда-то знает, что ты его читаешь.

Вдохновлено игрой *Do Not Feed the Monkeys*.

## Механики

- **Оценка ответов 👍 / 👎.** Модель иногда ошибается или врёт. Платят только за верные оценки.
- **Деньги.** Через три ночи надо платить за комнату, и денег впритык.
- **Досье.** Улики из диалогов складываются в досье, а пары улик открывают связи между людьми, о которых они сами не знают.
- **Запрещённые действия.** Можно подменить ответ модели, продать данные или написать пользователю. Каждое нарушение поднимает «внимание СБ», и на 100% тебя увольняют.
- **Последствия.** Что ты сделал ночью, всплывает в следующих диалогах. В финале показано, что стало с каждым.
- **Telegram Mini App.** Игра запускается внутри Telegram на весь экран и вибрирует при событиях.

## Играть

Готовая версия: `https://<ник>.github.io/do-not-reply/`

## Запуск локально

Игра написана на ES-модулях, а их браузер не загружает с двойного клика по файлу (`file://`). Нужен любой локальный сервер:

```bash
cd do-not-reply
python -m http.server 8000
```

Затем открой http://localhost:8000. Если добавить `?debug`, в консоли будет доступен объект `window.app`.

## Структура

```
index.html            точка входа
css/style.css         стили
js/
  main.js             запуск
  config.js           баланс: деньги, риск, длина смены
  utils.js            форматирование, время, склонения
  telegram.js         обёртка над Telegram WebApp API
  story/              сюжет — только данные, без логики
    night1..3.js      диалоги по ночам
    characters.js     персонажи, связи, раскрытие имён
    conditions.js     именованные сюжетные условия
    index.js          интро, концовки, судьбы персонажей
  core/               правила игры — без DOM
    state.js          состояние и сохранение
    dialog.js         живой диалог из записи сценария
    shift.js          игровые часы и очередь сообщений
    rules.js          оценка, улики, нарушения, итоги ночи
  ui/
    views.js          состояние → HTML
    app.js            контроллер и обработка кликов
    toast.js          всплывающие уведомления
```

### Как добавить диалог

Открой `js/story/nightN.js` и добавь запись:

```js
{
  at: '02:15', from: 'V', good: true,
  query: 'что написал пользователь',
  answer: 'что ответила модель',
  clue: { id: 'V9', text: 'что попадёт в досье' },
  actions: [{ type: 'edit', options: [{ label: 'Кнопка', text: 'Новый ответ', sets: { V_flag: true } }] }],
}
```

Любое поле можно сделать функцией от флагов, тогда текст будет зависеть от прошлых решений игрока: `query: (f) => f.V_warned ? '…' : '…'`.

## Деплой на GitHub Pages

Файл `.github/workflows/pages.yml` деплоит сайт при каждом пуше в `main`. Чтобы он заработал, один раз включи **Settings → Pages → Source: GitHub Actions**.

## Подключение к Telegram

1. @BotFather → `/newbot` → придумай имя и username бота.
2. `/mybots` → бот → **Bot Settings → Menu Button** → вставь ссылку на GitHub Pages.
3. Или создай отдельную Mini App: `/newapp` → получишь прямую ссылку вида `t.me/<бот>/<имя>`.
