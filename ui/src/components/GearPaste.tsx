import { useState } from 'react';
import { createGear } from '../api';
import { GEAR_KINDS, gearQuantity, parseGear, pastedAmount } from '../gear';
import { FormSheet } from '../ui/Sheet';
import { GearKinds } from '../types';
import type { GearKind } from '../types';

function KindSelect({ value, label, onPick }: { value: GearKind; label?: string; onPick: (kind: GearKind) => void }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onPick(Number(e.target.value) as GearKind)}>
      {GEAR_KINDS.map((kind) => (
        <option key={kind.id} value={kind.id}>
          {kind.label}
        </option>
      ))}
    </select>
  );
}

/** Many items at once, shown as they were understood before any is saved. */
export default function GearPaste({ onSaved, onCancel }: { onSaved: () => void; onCancel: () => void }) {
  const [text, setText] = useState('');
  const [kind, setKind] = useState<GearKind>(GearKinds.Tool);
  const [location, setLocation] = useState('');

  // The ones that differ, by name: a line keeps its kind when others are edited.
  const [kinds, setKinds] = useState<Record<string, GearKind>>({});

  const items = parseGear(text).map((item) => {
    const itsKind = kinds[item.name] ?? kind;
    const left = itsKind === GearKinds.Consumable ? pastedAmount(item) : { amount: null, unit: null };

    return { ...item, ...left, lowAt: null, kind: itsKind, location, usedFor: '' };
  });

  async function submit() {
    await createGear(items);
    onSaved();
  }

  return (
    <FormSheet
      title="Paste a list"
      wide
      submitLabel={items.length === 0 ? 'Add' : `Add ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
      disabled={items.length === 0}
      onSubmit={submit}
      onClose={onCancel}
    >
      <label>
        One item per line
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder={'Humidifier, 4 L, up to 70%\n2x Peristaltic pump, 12 V\nCordless drill'}
        />
        <small>
          What comes after the first comma is the specs. Start with "2x" for how many. For a
          consumable the amount is read from the line, so "2x Perlite, 5 L" is 10 l.
        </small>
      </label>

      <label>
        Kind
        <KindSelect value={kind} onPick={setKind} />
        <small>For all of them. Change the odd ones out below.</small>
      </label>

      <label>
        Location
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          maxLength={200}
          placeholder="If they are all in one place"
        />
      </label>

      {items.length > 0 && (
        <ul className="rows">
          {items.map((item, index) => (
            <li key={index}>
              <span className="grow">
                {item.kind !== GearKinds.Consumable && item.quantity !== '' && `${item.quantity} × `}
                {item.name}
                {item.specs !== '' && <small>{item.specs}</small>}
              </span>
              {item.kind === GearKinds.Consumable && <span className="muted">{gearQuantity(item)}</span>}
              <KindSelect
                value={item.kind}
                label={`Kind of ${item.name}`}
                onPick={(picked) => setKinds((current) => ({ ...current, [item.name]: picked }))}
              />
            </li>
          ))}
        </ul>
      )}
    </FormSheet>
  );
}
