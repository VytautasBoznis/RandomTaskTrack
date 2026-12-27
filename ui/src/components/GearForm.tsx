import { useState } from 'react';
import { createGear, updateGearItem } from '../api';
import { GEAR_KINDS, GEAR_UNITS } from '../gear';
import { toDraft, type CapturedPhoto } from '../photo';
import { FormSheet } from '../ui/Sheet';
import { PHOTO_HINT } from './GearCard';
import PhotoPicker from './PhotoPicker';
import { GearKinds } from '../types';
import type { GearDraft, GearItem, GearKind, GearUnit } from '../types';

const toNumber = (text: string) => (text === '' ? null : Number(text));

export default function GearForm({
  item,
  onSaved,
  onCancel,
}: {
  item: GearItem | null;
  onSaved: (saved: GearItem) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState({
    kind: item?.kind ?? (GearKinds.Tool as GearKind),
    name: item?.name ?? '',
    quantity: item?.quantity ?? '',
    location: item?.location ?? '',
    specs: item?.specs ?? '',
    usedFor: item?.usedFor ?? '',
  });

  // As typed, because a number field is empty halfway through a number.
  const [amount, setAmount] = useState(item?.amount?.toString() ?? '');
  const [lowAt, setLowAt] = useState(item?.lowAt?.toString() ?? '');
  const [unit, setUnit] = useState<GearUnit>(item?.unit ?? 'ml');
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);

  const set = (change: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...change }));

  const consumable = draft.kind === GearKinds.Consumable;
  const readable = photos.length > 0;

  async function submit() {
    const left = consumable ? toNumber(amount) : null;
    const whole: GearDraft = {
      ...draft,
      amount: left,
      unit: left === null ? null : unit,
      lowAt: left === null ? null : toNumber(lowAt),
    };

    onSaved(item ? await updateGearItem(item.id, whole) : (await createGear([whole], photos.map(toDraft)))[0]);
  }

  return (
    <FormSheet title={item ? 'Edit item' : 'Add item'} onSubmit={submit} onClose={onCancel}>
      {!item && (
        <>
          <PhotoPicker photos={photos} onChange={setPhotos} hint={PHOTO_HINT} />
          {readable && (
            <p className="muted">
              The AI reads them once this is saved, and fills in what you leave empty. Without a name it picks the kind
              too.
            </p>
          )}
        </>
      )}

      <label>
        Name
        <input
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
          required={!readable}
          maxLength={200}
        />
      </label>

      <label>
        Kind
        <select value={draft.kind} onChange={(e) => set({ kind: Number(e.target.value) as GearKind })}>
          {GEAR_KINDS.map((kind) => (
            <option key={kind.id} value={kind.id}>
              {kind.label}
            </option>
          ))}
        </select>
      </label>

      {consumable ? (
        <>
          <div className="row">
            <label>
              How much is left
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={1000000}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required={!readable}
              />
            </label>

            <label>
              Unit
              <select value={unit} onChange={(e) => setUnit(e.target.value as GearUnit)}>
                {GEAR_UNITS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Running low at
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={1000000}
              step="any"
              value={lowAt}
              onChange={(e) => setLowAt(e.target.value)}
            />
            <small>In the same unit. Leave it empty for a fifth of what is left now.</small>
          </label>
        </>
      ) : (
        <label>
          Quantity
          <input
            value={draft.quantity}
            onChange={(e) => set({ quantity: e.target.value })}
            maxLength={100}
            placeholder="2, a pair, one box"
          />
        </label>
      )}

      <label>
        Specs
        <textarea
          value={draft.specs}
          onChange={(e) => set({ specs: e.target.value })}
          rows={3}
          maxLength={2000}
          placeholder="4 L, up to 70%"
        />
      </label>

      <label>
        Location
        <input
          value={draft.location}
          onChange={(e) => set({ location: e.target.value })}
          maxLength={200}
          placeholder="Garage, top shelf"
        />
      </label>

      <label>
        Already used for
        <input
          value={draft.usedFor}
          onChange={(e) => set({ usedFor: e.target.value })}
          maxLength={500}
          placeholder="The calathea"
        />
        <small>It still counts as something you have. This only warns that it is taken.</small>
      </label>
    </FormSheet>
  );
}
