/** Registers the service worker (production only) so the browser treats the game as an installable app. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* installability is a nice-to-have; never break the game over it */
    });
  });
}
