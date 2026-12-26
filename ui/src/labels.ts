import { encodeQR } from 'qr';
import type { Plant } from './types';

/**
 * The link on a pot: `<address>/plant/<latin-name>?p=<plant id>&n=<common name>`.
 *
 * The id finds the pot. The names are for when it is not known: a plant that was
 * deleted, or a label from somebody else's collection. Only names go in, since
 * anybody can read a label.
 *
 * nginx answers that path with the app, which routes on the hash, so the link
 * becomes `#/plants/all/<item>` with the same three things in the item.
 */
export interface PotLabel {
  id: string | null;
  latinName: string;
  name: string;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function labelLink(plant: Plant, address: string) {
  const latin = plant.latinName?.trim().replace(/\s+/g, '_') ?? '';
  // The species rather than what the plant is called here: "Tomato 'Sungold'"
  // means something to a stranger, and "the big one" does not.
  const query = new URLSearchParams({ p: plant.id, n: plant.species?.trim() || plant.name });

  return `${address}/plant${latin && `/${encodeURIComponent(latin)}`}?${query}`;
}

/** The route item for a link, or null when it is not one of ours. Any address will do. */
export function itemOfLink(link: string): string | null {
  try {
    const { pathname, searchParams } = new URL(link);
    const path = /^\/plant(?:\/([^/]*))?\/?$/.exec(pathname);

    if (path === null) {
      return null;
    }

    const label = {
      p: searchParams.get('p') ?? '',
      l: decodeURIComponent(path[1] ?? '').replace(/_/g, ' '),
      n: searchParams.get('n') ?? '',
    };

    return label.p || label.l ? new URLSearchParams(label).toString() : null;
  } catch {
    return null;
  }
}

/** Null for an ordinary item, which is a plant's id. */
export function labelOfItem(item: string | null): PotLabel | null {
  if (item === null || !item.includes('=')) {
    return null;
  }

  const query = new URLSearchParams(item);
  const id = query.get('p') ?? '';

  return { id: UUID.test(id) ? id : null, latinName: query.get('l') ?? '', name: query.get('n') ?? '' };
}

// ── Drawing ──────────────────────────────────────────────────────────────────
// One picture is the preview, the printout and the download. 60 by 30 mm, which
// is three across on A4, at 20 pixels to the millimetre.

const WIDTH = 1200;
const HEIGHT = 600;
const MARGIN = 30;
const FONT = '"Inter Variable", sans-serif';
const NAME = { font: `600 76px ${FONT}`, line: 88, max: 3 };
const LATIN = { font: `italic 400 52px ${FONT}`, line: 64, max: 3 };

export async function drawLabel(plant: Plant, address: string): Promise<string> {
  const latin = plant.latinName?.trim() ?? '';

  // A canvas does not wait for a web font, it draws in another one.
  await Promise.all([document.fonts.load(NAME.font, plant.name), document.fonts.load(LATIN.font, latin)]);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const context = canvas.getContext('2d')!;

  context.fillStyle = '#fff';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = '#000';

  // The border is the blank edge a reader needs to find the code. Whole pixels
  // per module, or the edges blur.
  const modules = encodeQR(labelLink(plant, address), 'raw', { ecc: 'medium', border: 4 });
  const size = Math.floor(HEIGHT / modules.length);
  const inset = Math.floor((HEIGHT - size * modules.length) / 2);

  modules.forEach((row, y) =>
    row.forEach((dark, x) => dark && context.fillRect(inset + x * size, inset + y * size, size, size)),
  );

  const left = HEIGHT;
  const room = WIDTH - left - MARGIN;

  context.font = NAME.font;
  const name = wrap(context, plant.name, room, NAME.max);
  context.font = LATIN.font;
  const species = latin === '' ? [] : wrap(context, latin, room, LATIN.max);

  let y = (HEIGHT - name.length * NAME.line - species.length * LATIN.line) / 2;

  context.textBaseline = 'top';
  context.font = NAME.font;
  name.forEach((line) => {
    context.fillText(line, left, y);
    y += NAME.line;
  });

  y += 8;
  context.font = LATIN.font;
  species.forEach((line) => {
    context.fillText(line, left, y);
    y += LATIN.line;
  });

  return canvas.toDataURL('image/png');
}

function wrap(context: CanvasRenderingContext2D, text: string, width: number, max: number) {
  const fits = (line: string) => context.measureText(line).width <= width;
  const lines: string[] = [];

  for (const word of text.trim().split(/\s+/)) {
    const joined = lines.length === 0 ? word : `${lines[lines.length - 1]} ${word}`;

    if (lines.length > 0 && fits(joined)) {
      lines[lines.length - 1] = joined;
    } else {
      lines.push(word);
    }
  }

  // Too long for a line, or the last of too many: cut short, and visibly so.
  return lines.slice(0, max).map((line, index) => {
    const cut = index === max - 1 && lines.length > max;

    if (!cut && fits(line)) {
      return line;
    }

    let short = line;

    while (short !== '' && !fits(`${short}…`)) {
      short = short.slice(0, -1);
    }

    return `${short}…`;
  });
}
