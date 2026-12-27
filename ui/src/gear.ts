import { GearKinds } from './types';
import type { GearItem, GearKind, GearUnit } from './types';

export const GEAR_KINDS: { id: GearKind; label: string; plural: string }[] = [
  { id: GearKinds.Tool, label: 'Tool', plural: 'Tools' },
  { id: GearKinds.Equipment, label: 'Equipment', plural: 'Equipment' },
  { id: GearKinds.Part, label: 'Part', plural: 'Parts' },
  { id: GearKinds.Consumable, label: 'Consumable', plural: 'Consumables' },
];

export const GEAR_UNITS: GearUnit[] = ['ml', 'l', 'g', 'kg', 'm', 'pcs'];

/** One added from a photo has no name until it has been read. */
export const gearName = (item: GearItem) => item.name || 'Unnamed item';

export const isLow = (item: GearItem) => item.amount !== null && item.lowAt !== null && item.amount <= item.lowAt;

/** What is left of a consumable, or how many there are of anything else. */
export function gearQuantity(item: Pick<GearItem, 'kind' | 'quantity' | 'amount' | 'unit'>) {
  if (item.kind !== GearKinds.Consumable) {
    return item.quantity;
  }

  return item.amount === null ? 'No amount yet' : `${item.amount} ${item.unit}`;
}

export interface PastedItem {
  name: string;
  quantity: string;
  specs: string;
}

/**
 * One item per line: "2x Humidifier, 4 L, up to 70%". A list mark in front is
 * dropped, and what follows the first comma or tab is the specs. A comma between
 * two digits is a decimal one.
 */
export const parseGear = (text: string): PastedItem[] =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s+/, '').trim())
    .filter((line) => line !== '')
    .map((line) => {
      const [, quantity = '', rest] = /^(?:(\d+)\s*[x×]\s+)?(.*)$/i.exec(line)!;
      const cut = rest.search(/\t|(?<!\d),|,(?!\d)/);

      return cut === -1
        ? { name: rest, quantity, specs: '' }
        : { name: rest.slice(0, cut).trim(), quantity, specs: rest.slice(cut + 1).trim() };
    })
    .filter((item) => item.name !== '');

/**
 * How much a pasted consumable comes to: two bags of "Perlite, 5 L" are 10 l.
 * A rate, like 20 g/l, is not an amount.
 */
export function pastedAmount({ name, quantity, specs }: PastedItem): { amount: number | null; unit: GearUnit | null } {
  const size = /(?<![\p{L}\d.,])(\d+(?:[.,]\d+)?)\s*(ml|l|g|kg|m|pcs)(?![\p{L}\d²³]|\s*\/)/iu.exec(`${name}, ${specs}`);
  const count = quantity === '' ? 1 : Number(quantity);

  if (size !== null) {
    // Rounded because 3 × 0.1 is not quite 0.3 here.
    const amount = Number((count * Number(size[1].replace(',', '.'))).toFixed(3));

    return { amount, unit: size[2].toLowerCase() as GearUnit };
  }

  return quantity === '' ? { amount: null, unit: null } : { amount: count, unit: 'pcs' };
}

/** Without accents, so "zirkles" finds "žirklės". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/** Every word has to be somewhere in the item, in any order. */
export function matchesGear(item: GearItem, search: string) {
  const kind = GEAR_KINDS.find(({ id }) => id === item.kind)!;
  const all = plain(
    [
      gearName(item),
      item.specs,
      item.location,
      item.usedFor,
      kind.label,
      kind.plural,
      item.reading?.summary,
      item.reading?.contents,
      item.reading?.goodFor,
    ].join(' '),
  );

  return plain(search)
    .split(/\s+/)
    .every((word) => all.includes(word));
}
