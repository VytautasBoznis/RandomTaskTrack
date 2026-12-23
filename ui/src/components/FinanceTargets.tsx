import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createTarget, deleteTarget } from '../api';
import { money, shortDate } from '../format';
import { useBusy } from '../hooks';
import { FormSheet } from '../ui/Sheet';
import type { FinanceTarget } from '../types';

/**
 * Marks on the projection, so they are kept next to it. Both fields are
 * optional but not both at once: an amount alone is a goal line, a date alone
 * is a milestone, both together is a point to hit.
 */
export default function FinanceTargets({
  targets,
  baseCurrency,
  onChanged,
  fail,
}: {
  targets: FinanceTarget[];
  baseCurrency: string;
  onChanged: () => void;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);
  const [adding, setAdding] = useState(false);

  const onDelete = (target: FinanceTarget) =>
    run(target.id, async () => {
      await deleteTarget(target.id);
      onChanged();
    });

  return (
    <section className="card">
      <header className="card-head">
        <h2>Targets</h2>
        <button type="button" className="ghost" onClick={() => setAdding(true)}>
          <Plus /> Add target
        </button>
      </header>

      {targets.length === 0 ? (
        <p className="empty">None yet. They are drawn on the net worth chart.</p>
      ) : (
        <ul className="rows">
          {targets.map((target) => (
            <li key={target.id}>
              <span className="grow">
                {target.label}
                <small>
                  {target.amount !== null && money(target.amount, baseCurrency, 0)}
                  {target.amount !== null && target.targetOn !== null && ' by '}
                  {target.targetOn !== null && shortDate(target.targetOn)}
                </small>
              </span>
              <button
                type="button"
                className="ghost icon"
                aria-label={`Delete ${target.label}`}
                title="Delete"
                disabled={busy === target.id}
                onClick={() => onDelete(target)}
              >
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <TargetForm
          baseCurrency={baseCurrency}
          onSaved={() => {
            setAdding(false);
            onChanged();
          }}
          onCancel={() => setAdding(false)}
        />
      )}
    </section>
  );
}

function TargetForm({
  baseCurrency,
  onSaved,
  onCancel,
}: {
  baseCurrency: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [targetOn, setTargetOn] = useState('');

  const nothingToDraw = amount === '' && targetOn === '';

  async function submit() {
    await createTarget({
      label,
      targetOn: targetOn === '' ? null : targetOn,
      amount: amount === '' ? null : Number(amount),
      note: null,
    });

    onSaved();
  }

  return (
    <FormSheet title="New target" disabled={nothingToDraw} onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Label
          <input value={label} onChange={(e) => setLabel(e.target.value)} required maxLength={200} />
        </label>

        <label>
          Amount, {baseCurrency}
          <input
            type="number"
            step="1"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="a goal line"
          />
        </label>

        <label>
          By
          <input type="date" value={targetOn} onChange={(e) => setTargetOn(e.target.value)} />
        </label>
      </div>

      {nothingToDraw && <p className="muted">Set an amount, a date, or both — otherwise there is nothing to draw.</p>}

    </FormSheet>
  );
}
