import type { CSSProperties } from 'react';

/**
 * One chalk colour per scope, and the same one everywhere that scope turns up:
 * its button in the rail, its own screens, and its tasks on the Today board.
 * Always beside a name or an icon — never the only thing telling two apart.
 */
export const HUES = {
  today: '#f0c95c',
  house: '#79bdf0',
  cooking: '#f5a463',
  plants: '#8fd072',
  finance: '#4fcdb5',
  learning: '#b9a5f7',
  notes: '#f0a0c6',
  chat: '#a4bccb',
  general: '#b6c0bb',
};

/** Everything tinted reads `--hue`, so setting it re-colours a whole subtree. */
export const hueStyle = (hue: string) => ({ '--hue': hue }) as CSSProperties;

/** Domains are rows in the database, so one this has never heard of is normal. */
export const domainHue = (code: string) => HUES[code as keyof typeof HUES] ?? HUES.general;
