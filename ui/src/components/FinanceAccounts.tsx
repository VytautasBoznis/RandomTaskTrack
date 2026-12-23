import { useState } from 'react';
import { ChevronRight, Pencil, Scale, Trash2 } from 'lucide-react';
import { createAccount, deleteAccount, setAccountBalance, updateAccount } from '../api';
import { money, shortDate } from '../format';
import { useBusy } from '../hooks';
import { href } from '../routes';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import { ACCOUNT_KIND_LABELS, AccountKinds } from '../types';
import type { Account, AccountKind, Currency } from '../types';
import type { AssetDetailProps } from './FinanceAssets';

/**
 * Where the money sits. The balance is derived from the ledger and the
 * deposits, never stored — "Set balance" types the number the bank app shows
 * and logs the difference as an entry, so the total always has something behind
 * it.
 */
export function AccountDetail({
  item: account,
  overview,
  onChanged,
  onDeleted,
  fail,
}: AssetDetailProps<Account>) {
  const { busy, run } = useBusy(fail);
  const [open, setOpen] = useState<'balance' | 'edit' | null>(null);

  const base = overview.baseCurrency;
  const held = overview.positions.filter((position) => position.accountId === account.id);

  async function onDelete() {
    if (await confirmFirst(`Delete "${account.name}"?`)) {
      // An account with entries, holdings or deposits attached is refused with
      // a sentence saying how many. Nothing to do here but show it.
      run('delete', async () => {
        await deleteAccount(account.id);
        await onDeleted();
      });
    }
  }

  async function saved() {
    setOpen(null);
    await onChanged();
  }

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>
          {account.name}
          <span className="badge">{ACCOUNT_KIND_LABELS[account.kind]}</span>
        </h2>
        <p className="figure">{money(account.valueBase, base)}</p>

        <div className="actions">
          <button type="button" onClick={() => setOpen('balance')}>
            <Scale /> Set balance
          </button>
          <button type="button" className="ghost" onClick={() => setOpen('edit')}>
            <Pencil /> Edit
          </button>
          <button type="button" className="danger" disabled={busy !== null} onClick={onDelete}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      <dl className="facts">
        {/* The breakdown only earns its place when there is something to break
            down — a plain bank account in the base currency would just be the
            same number twice. */}
        {account.holdingsBase !== 0 && (
          <>
            <div>
              <dt>Cash</dt>
              <dd>{money(account.balanceBase, base)}</dd>
            </div>
            <div>
              <dt>In shares</dt>
              <dd>{money(account.holdingsBase, base)}</dd>
            </div>
          </>
        )}
        {account.currency !== base && (
          <div>
            <dt>In its own currency</dt>
            <dd>{money(account.balance, account.currency)}</dd>
          </div>
        )}
        {account.maturingBase !== 0 && (
          <div>
            <dt>Maturing into it</dt>
            <dd>
              {money(account.maturingBase, base)}
              {account.nextMaturityOn !== null && `, next on ${shortDate(account.nextMaturityOn)}`}
            </dd>
          </div>
        )}
      </dl>

      {account.note !== null && <p className="own-note">{account.note}</p>}

      {held.length > 0 && (
        <section className="block">
          <h3>Held here</h3>
          <ul className="links">
            {held.map((position) => (
              <li key={position.id}>
                <a href={href('finance', 'assets', position.id)}>
                  <span className="grow">
                    {position.symbol} <span className="muted">{position.name}</span>
                  </span>
                  <span>{position.marketValueBase === null ? 'No price' : money(position.marketValueBase, base, 0)}</span>
                  <ChevronRight />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {open === 'balance' && <BalanceForm account={account} onSaved={saved} onCancel={() => setOpen(null)} />}

      {open === 'edit' && (
        <AccountForm
          account={account}
          currencies={overview.currencies}
          baseCurrency={base}
          onSaved={saved}
          onCancel={() => setOpen(null)}
        />
      )}
    </article>
  );
}

/**
 * The number on the bank app, not a delta. The server works out the difference
 * and logs it, which is what keeps the balance derived.
 */
function BalanceForm({
  account,
  onSaved,
  onCancel,
}: {
  account: Account;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [balance, setBalance] = useState(String(account.balance));
  const [note, setNote] = useState('');

  async function submit() {
    await setAccountBalance(account.id, Number(balance), note === '' ? null : note);
    onSaved();
  }

  return (
    <FormSheet title={`Set the balance of ${account.name}`} submitLabel="Set balance" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          What it should read, {account.currency}
          <input
            type="number"
            step="0.01"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            required
          />
        </label>

        <label>
          Why
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            placeholder="Optional — it lands in the ledger"
          />
        </label>
      </div>

      <p className="muted">
        The difference is logged as a &ldquo;Balance adjustment&rdquo; entry. A run of them means
        entries are being missed.
      </p>

    </FormSheet>
  );
}

export function AccountForm({
  account,
  currencies,
  baseCurrency,
  onSaved,
  onCancel,
}: {
  account?: Account;
  currencies: Currency[];
  baseCurrency: string;
  onSaved: (id: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(account?.name ?? '');
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? AccountKinds.Cash);
  const [currency, setCurrency] = useState(account?.currency ?? baseCurrency);
  const [note, setNote] = useState(account?.note ?? '');

  async function submit() {
    const draft = { name, kind, currency, note: note === '' ? null : note };

    const { account: saved } = await (account ? updateAccount(account.id, draft) : createAccount(draft));

    onSaved(saved.id);
  }

  return (
    <FormSheet title={account ? `Edit ${account.name}` : 'New account'} onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
        </label>

        <label>
          Holds
          <select value={kind} onChange={(e) => setKind(Number(e.target.value) as AccountKind)}>
            <option value={1}>Cash — a bank account</option>
            <option value={2}>Stocks — a brokerage or pension</option>
          </select>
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
          Note
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
      </div>

    </FormSheet>
  );
}
