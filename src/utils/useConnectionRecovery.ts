import { useEffect, useRef } from 'react';
import { isAxiosError } from 'axios';

export function canRecover(error: unknown) {
    if (!isAxiosError(error)) return false;
    const status = error.response?.status;
    return status === undefined || status === 408 || status === 429 || status >= 500;
}

/** Retry in the foreground with backoff, and reconnect immediately when the device comes online. */
export function useConnectionRecovery(enabled: boolean, refresh: () => Promise<void>) {
    const latest = useRef(refresh);
    useEffect(() => { latest.current = refresh; }, [refresh]);

    useEffect(() => {
        if (!enabled) return;
        let timer: number | undefined;
        let delay = 2000;
        let active = true;
        let running = false;

        function schedule() {
            window.clearTimeout(timer);
            if (active && navigator.onLine && !document.hidden) {
                timer = window.setTimeout(run, delay);
            }
        }
        async function run() {
            window.clearTimeout(timer);
            if (!active || running || !navigator.onLine || document.hidden) return;
            running = true;
            try {
                await latest.current();
            } finally {
                running = false;
                delay = Math.min(delay * 2, 30000);
                schedule();
            }
        }

        schedule();
        window.addEventListener('online', run);
        document.addEventListener('visibilitychange', run);
        return () => {
            active = false;
            window.clearTimeout(timer);
            window.removeEventListener('online', run);
            document.removeEventListener('visibilitychange', run);
        };
    }, [enabled]);
}
