import { useMemo, useSyncExternalStore } from 'react';
import { itemOfLink } from './labels';

/**
 * Where you are, as `#/section/view/item`. In the hash rather than the path so
 * it needs nothing from nginx, and in the URL at all so that Back works and a
 * reload on the wall tablet comes back to the same plant.
 */
export interface Route {
  section: string | null;
  view: string | null;
  item: string | null;
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);

  return () => window.removeEventListener('hashchange', onChange);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);

  return useMemo(() => {
    const [section, view, item] = hash.replace(/^#\/?/, '').split('/');

    return { section: section || null, view: view || null, item: item || null };
  }, [hash]);
}

export const href = (section: string, view?: string, item?: string) =>
  `#/${[section, view, item].filter(Boolean).join('/')}`;

export function navigate(to: string) {
  window.location.hash = to;
}

/**
 * A pot label's link is a real path, so a camera app can open it. Turned into a
 * route before anything renders, and in the URL rather than in memory, which is
 * what carries it through signing in.
 */
export function adoptLabelLink() {
  const item = itemOfLink(window.location.href);

  if (item !== null) {
    window.history.replaceState(null, '', `/${href('plants', 'all', item)}`);
  }
}

/** For landing somewhere Back should not return from, like a deleted item. */
export function redirect(to: string) {
  window.history.replaceState(null, '', to);
  // replaceState is silent, and useRoute only listens.
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}
