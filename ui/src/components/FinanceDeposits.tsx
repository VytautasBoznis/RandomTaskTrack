import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { createDeposit, deleteDeposit } from '../api';
import { money, shortDate, todayIso } from '../format';
import { useBusy } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import { COMPOUNDING_LABELS } from '../types';
import type { Account, Compounding, Currency, Deposit } from '../types';
import type { AssetDetailProps } from './FinanceAssets';

/**
 * ISO dates compare as strings. A dated deposit that has not reached its date
 * is money in flight — the balance it came out of is already down by the
 * principal, and the account it lands in has not been credited yet.
 */
export const statusOf = (deposit: Deposit, asOf: string) =>
  deposit.maturesOn === null ? 'Open-ended' : deposit.maturesOn > asOf ? 'Maturing' : 'Matured';

export function DepositDetail({ item: deposit, overview, onDeleted, fail }: AssetDetailProps<Deposit>) {
  const { busy, run } = useBusy(fail);

  const status = statusOf(deposit, overview.today);
  const source = overview.accounts.find((a) => a.id === deposit.sourceAccountId);
  const target = overview.accounts.find((a) => a.id === deposit.targetAccountId);

  async function onDelete() {
    if (await confirmFirst(`Delete "${deposit.name}"? The principal goes back to the account it came out of.`)) {
      run('delete', async () => {
        await deleteDeposit(deposit.id);
        await onDeleted();
      });
    }
  }

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>
          {deposit.name}
          <span className="badge">{status}</span>
        </h2>
        <p className="figure">{money(deposit.principal, deposit.currency)}</p>

        <div className="actions">
          <button type="button" className="danger" disabled={busy !== null} onClick={onDelete}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      <dl className="facts">
        <div>
          <dt>Rate</dt>
          <dd>{deposit.annualRate}% a year</dd>
        </div>
        <div>
          <dt>Compounding</dt>
          <dd>{COMPOUNDING_LABELS[deposit.compounding]}</dd>
        </div>
        <div>
          <dt>Opened</dt>
          <dd>{shortDate(deposit.openedOn)}</dd>
        </div>
        {deposit.maturesOn !== null && (
          <div>
            <dt>{status === 'Maturing' ? 'Matures' : 'Matured'}</dt>
            <dd>{shortDate(deposit.maturesOn)}</dd>
          </div>
        )}
      </dl>

      <p className="muted">
        {source === undefined
          ? 'Not tied to an account. Its transfer was logged by hand.'
          : `Comes out of ${source.name} and goes back into ${target?.name ?? source.name}, with the interest, on the day it matures.`}
      </p>
    </article>
  );
}

export function DepositForm({
  accounts,
  currencies,
  baseCurrency,
  onSaved,
  onCancel,
}: {
  accounts: Account[];
  currencies: Currency[];
  baseCurrency: string;
  onSaved: (id: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [sourceAccountId, setSourceAccountId] = useState(accounts[0]?.id ?? '');

  // Empty means "same as the source", which is what most deposits do. Only
  // the ones that roll into a different pot need the second box.
  const [targetAccountId, setTargetAccountId] = useState('');
  const [principal, setPrincipal] = useState('');
  const [currency, setCurrency] = useState(baseCurrency);
  const [annualRate, setAnnualRate] = useState('');
  const [compounding, setCompounding] = useState<Compounding>(3);
  const [openedOn, setOpenedOn] = useState(todayIso());
  const [maturesOn, setMaturesOn] = useState('');

  async function submit() {
    const { deposit } = await createDeposit({
      name,
      principal: Number(principal),
      currency,
      annualRate: Number(annualRate),
      compounding,
      openedOn,
      maturesOn: maturesOn === '' ? null : maturesOn,
      sourceAccountId: sourceAccountId === '' ? null : sourceAccountId,
      targetAccountId:
        sourceAccountId === '' || targetAccountId === '' ? null : targetAccountId,
      note: null,
    });

    onSaved(deposit.id);
  }

  return (
    <FormSheet title="New deposit" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Out of
          <select
            value={sourceAccountId}
            onChange={(e) => setSourceAccountId(e.target.value)}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
            <option value="">Not tied to an account</option>
          </select>
        </label>

        {sourceAccountId !== '' && (
          <label>
            Back into
            <select value={targetAccountId} onChange={(e) => setTargetAccountId(e.target.value)}>
              <option value="">The same account</option>
              {accounts
                .filter((account) => account.id !== sourceAccountId)
                .map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
            </select>
          </label>
        )}
      </div>

      <div className="row">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
        </label>

        <label>
          Principal
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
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
          {/* As the bank writes it: 4.25 means 4.25%. */}
          Rate, % a year
          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={annualRate}
            onChange={(e) => setAnnualRate(e.target.value)}
            required
          />
        </label>

        <label>
          Compounding
          <select
            value={compounding}
            onChange={(e) => setCompounding(Number(e.target.value) as Compounding)}
          >
            <option value={3}>Annual</option>
            <option value={2}>Monthly</option>
            <option value={1}>Simple</option>
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          Opened
          <input type="date" value={openedOn} onChange={(e) => setOpenedOn(e.target.value)} required />
        </label>

        <label>
          Matures
          <input type="date" value={maturesOn} onChange={(e) => setMaturesOn(e.target.value)} />
        </label>
      </div>

    </FormSheet>
  );
}
