// Тонкая обёртка над Telegram Mini App API. Вне Telegram всё молча не делает ничего.

const webApp = window.Telegram?.WebApp ?? null;
export const inTelegram = Boolean(webApp?.initData);

export function initTelegram() {
  if (!webApp) return;
  try {
    webApp.ready();
    webApp.expand();
    webApp.setHeaderColor?.('#0a0c0f');
    webApp.setBackgroundColor?.('#0a0c0f');
  } catch { /* старый клиент — не критично */ }
}

/** kind: 'tap' | 'success' | 'warning' | 'error' */
export function haptic(kind) {
  if (!inTelegram) return;
  try {
    if (kind === 'tap') webApp.HapticFeedback.impactOccurred('light');
    else webApp.HapticFeedback.notificationOccurred(kind);
  } catch { /* нет вибро — нет вибро */ }
}
