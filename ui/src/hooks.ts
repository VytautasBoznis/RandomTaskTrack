import { useCallback, useEffect, useState } from 'react';
import { ApiError, getDomains, getRunningJobs, jobResult } from './api';
import { useRoute } from './routes';
import type { AiJobKind, TaskDomain } from './types';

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

/**
 * Picks up a question asked before this card was on screen: the page was
 * reloaded, or something else was looked at meanwhile. The button goes back to
 * saying it is busy, so nobody asks — and pays — again.
 */
export function useRunningJob<T>(
  /** What `run` calls each kind of job this card can start. */
  labels: Partial<Record<AiJobKind, string>>,
  isMine: (targetId: string) => boolean,
  run: (what: string, action: () => Promise<unknown>) => Promise<void>,
  onDone: (result: T) => void,
) {
  useEffect(() => {
    let gone = false;

    getRunningJobs()
      .then((jobs) => {
        const job = jobs.find((other) => labels[other.kind] !== undefined && isMine(other.targetId));

        if (job && !gone) {
          run(labels[job.kind]!, async () => onDone(await jobResult<T>(job)));
        }
      })
      // Nobody asked for this, so there is nobody to tell. The button still
      // works, and pressing it joins the job that is running.
      .catch(() => {});

    return () => {
      gone = true;
    };
    // Once, when the card appears. Anything it starts later it already follows.
  }, []);
}

export function useDomains(fail: (e: unknown) => void) {
  const [domains, setDomains] = useState<TaskDomain[]>([]);

  useEffect(() => {
    getDomains().then(setDomains).catch(fail);
  }, [fail]);

  return domains;
}
