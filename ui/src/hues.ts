import type { CSSProperties } from 'react';

/**
 * One label colour per scope, for the small mark beside its name wherever scopes
 * are mixed: the board, the schedules, the log. Controls never take it; they are
 * all the one accent.
 */
const HUES = {
  house: '#5b9be0',
  cooking: '#d98a4e',
  plants: '#6fae5c',
  finance: '#3fae9c',
  learning: '#9a86dc',
  general: '#8b98a9',
};

/** The marks read `--hue`, so setting it colours every one in a subtree. */
export const hueStyle = (hue: string) => ({ '--hue': hue }) as CSSProperties;

/** Domains are rows in the database, so one this has never heard of is normal. */
export const domainHue = (code: string) => HUES[code as keyof typeof HUES] ?? HUES.general;
