import { pastedAmount } from './gear';
import { GearKinds } from './types';
import type { GearDraft, Need } from './types';

/** The list in the parts it is shown in. Something you have is that, optional or not. */
export function needsOf(needs: Need[]) {
  const wanted = needs.filter((need) => !need.notNeeded);
  const open = wanted.filter((need) => need.gearId === null);

  return {
    missing: open.filter((need) => !need.optional),
    have: wanted.filter((need) => need.gearId !== null),
    optional: open.filter((need) => need.optional),
    notNeeded: needs.filter((need) => need.notNeeded),
  };
}

/** How the list stands, for the row in a list of projects or plants. */
export function needsProgress(needs: Need[], askedAt: string | null) {
  const missing = needsOf(needs).missing.length;

  return askedAt === null ? 'No list yet' : missing === 0 ? 'Have it all' : `${missing} missing`;
}

/** What a need becomes in the gear, to be checked before it is saved. */
export function needToGear(need: Need, usedFor: string): GearDraft {
  const consumable = need.kind === GearKinds.Consumable;
  const count = /^\d+$/.test(need.quantity) ? need.quantity : '';
  const left = consumable
    ? pastedAmount({ name: '', quantity: count, specs: need.quantity })
    : { amount: null, unit: null };

  return {
    kind: need.kind,
    name: need.name,
    quantity: consumable ? '' : need.quantity,
    ...left,
    lowAt: null,
    location: '',
    specs: need.specs,
    usedFor,
  };
}
