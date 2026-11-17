import { useEffect } from 'react';

const DEFAULT_INTERVAL_MS = 20000;

/**
 * Periodically reloads data while the page is visible and when the tab regains focus.
 * @param {() => void} reload
 * @param {{ intervalMs?: number, enabled?: boolean }} [options]
 */
export function useRealtimeReload(reload, options = {}) {
  const { intervalMs = DEFAULT_INTERVAL_MS, enabled = true } = options;

  useEffect(() => {
    if (!enabled || typeof reload !== 'function') return undefined;

    const run = () => {
      if (document.visibilityState === 'visible') {
        reload();
      }
    };

    const intervalId = window.setInterval(run, intervalMs);
    document.addEventListener('visibilitychange', run);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', run);
    };
  }, [reload, intervalMs, enabled]);
}
