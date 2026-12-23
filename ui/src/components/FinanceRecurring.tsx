import { useState } from 'react';
import { Pause, Play, Trash2 } from 'lucide-react';
import { createDividend, createFlow } from '../api';
import { money, todayIso } from '../format';
import { FormSheet } from '../ui/Sheet';
import { CADENCE_LABELS, FlowKinds } from '../types';
import type { Cadence, Currency, FinanceFlow, FlowKind, Position } from '../types';

/** What is supposed to happen, as opposed to the ledger beside it. */
export function FlowList({
  title,
  flows,
  busy,
  onToggle,
  onDelete,
}: {
  title: string;
  flows: FinanceFlow[];
  busy: string | null;
  onToggle: (flow: FinanceFlow) => void;
  onDelete: (flow: FinanceFlow) => void;
}) {
  return (
    <section className="card">
      <h2>{title}</h2>

      {flows.length === 0 ? (
        <p className="empty">Nothing yet.</p>
      ) : (
        <ul className="rows">
          {flows.map((flow) => (
            <li key={flow.id} className={flow.isActive ? undefined : 'paused'}>
              <span className="grow">
                {flow.name}
                <small>
                  {[
                    !flow.isActive && 'Paused',
                    CADENCE_LABELS[flow.cadence],
                    flow.dayOfMonth !== null && `day ${flow.dayOfMonth}`,
                    flow.category,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </span>
              <span className="amount">{money(flow.amount, flow.currency)}</span>
              <span className="row-actions compact">
                <button
                  type="button"
                  className="ghost icon"
                  aria-label={`${flow.isActive ? 'Pause' : 'Resume'} ${flow.name}`}
                  title={flow.isActive ? 'Pause' : 'Resume'}
                  disabled={busy === flow.id}
                  onClick={() => onToggle(flow)}
                >
                  {flow.isActive ? <Pause /> : <Play />}
                </button>
                <button
                  type="button"
                  className="ghost icon"
                  aria-label={`Delete ${flow.name}`}
                  title="Delete"
                  disabled={busy === flow.id}
                  onClick={() => onDelete(flow)}
                >
                  <Trash2 />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function FlowForm({
  currencies,
  baseCurrency,
  onSaved,
  onCancel,
}: {
  currencies: Currency[];
  baseCurrency: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<FlowKind>(FlowKinds.Expense);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(baseCurrency);
  const [cadence, setCadence] = useState<Cadence>(2);
  const [dayOfMonth, setDayOfMonth] = useState('');
  const [startsOn, setStartsOn] = useState(todayIso());
  const [category, setCategory] = useState('');

  async function submit() {
    await createFlow({
      kind,
      name,
      amount: Number(amount),
      currency,
      cadence,
      dayOfMonth: dayOfMonth === '' ? null : Number(dayOfMonth),
      monthOfYear: null,
      startsOn,
      endsOn: null,
      category: category === '' ? null : category,
    });

    onSaved();
  }

  return (
    <FormSheet title="New recurring" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Kind
          <select value={kind} onChange={(e) => setKind(Number(e.target.value) as FlowKind)}>
            <option value={1}>Income</option>
            <option value={2}>Expense</option>
          </select>
        </label>

        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
        </label>
      </div>

      <div className="row">
        <label>
          Amount
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        <label>
          Currency
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          How often
          <select value={cadence} onChange={(e) => setCadence(Number(e.target.value) as Cadence)}>
            <option value={1}>Weekly</option>
            <option value={2}>Monthly</option>
            <option value={3}>Quarterly</option>
            <option value={4}>Yearly</option>
          </select>
        </label>

        <label>
          Day of month
          <input
            type="number"
            min="1"
            max="31"
            value={dayOfMonth}
            onChange={(e) => setDayOfMonth(e.target.value)}
            placeholder="same as start"
          />
        </label>
      </div>

      <div className="row">
        <label>
          Starts on
          <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
        </label>

        <label>
          Category
          <input value={category} onChange={(e) => setCategory(e.target.value)} maxLength={100} />
        </label>
      </div>

    </FormSheet>
  );
}

export function DividendForm({
  positions,
  currencies,
  baseCurrency,
  onSaved,
  onCancel,
}: {
  positions: Position[];
  currencies: Currency[];
  baseCurrency: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [holdingId, setHoldingId] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(baseCurrency);
  const [cadence, setCadence] = useState<Cadence>(3);
  const [startsOn, setStartsOn] = useState(todayIso());

  async function submit() {
    await createDividend({
      holdingId: holdingId === '' ? null : holdingId,
      name,
      amount: Number(amount),
      currency,
      cadence,
      dayOfMonth: null,
      monthOfYear: null,
      startsOn,
      endsOn: null,
    });

    onSaved();
  }

  return (
    <FormSheet title="New expected dividend" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          From
          <select value={holdingId} onChange={(e) => setHoldingId(e.target.value)}>
            <option value="">Not tracked as a holding</option>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.symbol}
              </option>
            ))}
          </select>
        </label>

        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
        </label>
      </div>

      <div className="row">
        <label>
          Per payment
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        <label>
          Currency
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>
        </label>

        <label>
          How often
          <select value={cadence} onChange={(e) => setCadence(Number(e.target.value) as Cadence)}>
            <option value={1}>Weekly</option>
            <option value={2}>Monthly</option>
            <option value={3}>Quarterly</option>
            <option value={4}>Yearly</option>
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          First payment
          <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
        </label>
      </div>

    </FormSheet>
  );
}
