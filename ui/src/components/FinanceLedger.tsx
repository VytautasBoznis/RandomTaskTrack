import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { createEntry } from '../api';
import { money, monthLabel, shortDate, todayIso } from '../format';
import { FormSheet } from '../ui/Sheet';
import { FlowKinds } from '../types';
import type { Account, Currency, FinanceFlow, FlowKind, LedgerEntry } from '../types';

/** The ledger only grows. This much answers "did I log that", the rest is a press away. */
const PAGE = 20;

/**
 * The ledger is cash only — what actually moved. Current cash is derived from
 * it, so a balance that looks wrong means an entry is missing rather than a
 * number needing adjustment.
 */
export function LedgerCard({
  entries,
  accounts,
  search,
  busy,
  onSearch,
  onDelete,
}: {
  entries: LedgerEntry[];
  accounts: Account[];
  search: string;
  busy: string | null;
  onSearch: (value: string) => void;
  onDelete: (entry: LedgerEntry) => void;
}) {
  const [limit, setLimit] = useState(PAGE);

  const shown = entries.slice(0, limit);
  const months = [...new Set(shown.map((entry) => entry.occurredOn.slice(0, 7)))];

  return (
    <section className="card">
      <header className="card-head">
        <h2>What moved</h2>
        <input
          type="search"
          aria-label="Search the ledger"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search the ledger"
        />
      </header>

      {entries.length === 0 && (
        <p className="empty">
          {search === ''
            ? 'Nothing logged. Start with one entry for what is in the account right now, and call it “Opening balance”.'
            : `Nothing logged matches "${search}".`}
        </p>
      )}

      {months.map((month) => (
        <div key={month}>
          <h3>{monthLabel(month)}</h3>
          <ul className="rows">
            {shown
              .filter((entry) => entry.occurredOn.startsWith(month))
              .map((entry) => (
                <li key={entry.id}>
                  <span className="grow">
                    {entry.name}
                    <small>
                      {[
                        shortDate(entry.occurredOn),
                        accounts.find((a) => a.id === entry.accountId)?.name ?? 'Unknown account',
                        entry.category,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </span>
                  <span className={entry.kind === FlowKinds.Income ? 'amount in' : 'amount'}>
                    {entry.kind === FlowKinds.Income ? '+' : '−'}
                    {money(entry.amount, entry.currency)}
                  </span>
                  <button
                    type="button"
                    className="ghost icon"
                    aria-label={`Delete ${entry.name}`}
                    title="Delete"
                    disabled={busy === entry.id}
                    onClick={() => onDelete(entry)}
                  >
                    <Trash2 />
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}

      {entries.length > limit && (
        <button type="button" className="ghost more" onClick={() => setLimit(limit + PAGE)}>
          Show {Math.min(PAGE, entries.length - limit)} more of {entries.length - limit}
        </button>
      )}
    </section>
  );
}

export function EntryForm({
  accounts,
  flows,
  currencies,
  baseCurrency,
  onSaved,
  onCancel,
}: {
  accounts: Account[];
  flows: FinanceFlow[];
  currencies: Currency[];
  baseCurrency: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  // The first account, which is the first cash one — the usual answer, and
  // still one tap to change.
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [kind, setKind] = useState<FlowKind>(FlowKinds.Expense);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(baseCurrency);
  const [occurredOn, setOccurredOn] = useState(todayIso());
  const [flowId, setFlowId] = useState('');
  const [category, setCategory] = useState('');

  // Picking the flow fills the rest in: most entries are an instance of
  // something already defined, and retyping it is how they stop getting logged.
  function pickFlow(id: string) {
    setFlowId(id);

    const flow = flows.find((f) => f.id === id);

    if (flow) {
      setKind(flow.kind);
      setName(flow.name);
      setAmount(String(flow.amount));
      setCurrency(flow.currency);
      setCategory(flow.category ?? '');
    }
  }

  async function submit() {
    await createEntry({
      accountId,
      kind,
      name,
      amount: Number(amount),
      currency,
      occurredOn,
      flowId: flowId === '' ? null : flowId,
      category: category === '' ? null : category,
      note: null,
    });

    onSaved();
  }

  return (
    <FormSheet title="Log money" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Account
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          From a recurring one
          <select value={flowId} onChange={(e) => pickFlow(e.target.value)}>
            <option value="">One-off</option>
            {flows.map((flow) => (
              <option key={flow.id} value={flow.id}>
                {flow.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Kind
          <select value={kind} onChange={(e) => setKind(Number(e.target.value) as FlowKind)}>
            <option value={1}>Income</option>
            <option value={2}>Expense</option>
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
        </label>

        <label>
          Happened on
          <input type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} required />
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
          Category
          <input value={category} onChange={(e) => setCategory(e.target.value)} maxLength={100} />
        </label>
      </div>

    </FormSheet>
  );
}
