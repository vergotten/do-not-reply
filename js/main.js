import { initTelegram } from './telegram.js';
import { App } from './ui/app.js';

initTelegram();

const app = new App(document.getElementById('root'));
app.showTitle();

// Отладка: откройте страницу с ?debug и используйте window.app в консоли.
if (new URLSearchParams(location.search).has('debug')) window.app = app;
