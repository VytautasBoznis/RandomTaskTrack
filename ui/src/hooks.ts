import { useCallback, useEffect, useState } from 'react';
import { ApiError, getDomains } from './api';
import { useRoute } from './routes';
import type { TaskDomain } from './types';

/**
 * Every view needs the same two things from a failed call: sign out on 401,
 * show the message otherwise.
 */
export function useApiError(onUnauthorized: () => void) {
  const [error, setError] = useState<string | null>(null);
  const route = useRoute();

  // What went wrong with one plant is not news about the next one.
  useEffect(() => setError(null), [route]);

  const fail = useCallback(
    (e: unknown) => {
      // A 30-day token outlives most things, but not a rotated Jwt:SecretKey.
      if (e instanceof ApiError && e.status === 401) {
        onUnauthorized();
        return;
      }

      setError(e instanceof Error ? e.message : 'Something went wrong');
    },
    [onUnauthorized],
  );

  return { error, setError, fail };
}

/**
 * One write at a time, and which one it is: `busy` holds whatever key the
 * caller passed, so a row can disable itself and a button can say what it is
 * waiting for.
 */
export function useBusy(fail: (e: unknown) => void, onStart?: () => void) {
  const [busy, setBusy] = useState<string | null>(null);

  async function run(what: string, action: () => Promise<unknown>) {
    setBusy(what);
    onStart?.();

    try {
      await action();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  return { busy, run };
}

export function useDomains(fail: (e: unknown) => void) {
  const [domains, setDomains] = useState<TaskDomain[]>([]);

  useEffect(() => {
    getDomains().then(setDomains).catch(fail);
  }, [fail]);

  return domains;
}
