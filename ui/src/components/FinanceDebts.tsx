import { useState } from 'react';
import { Banknote, Trash2 } from 'lucide-react';
import { createDebt, createDebtPayment, deleteDebt, deleteDebtPayment } from '../api';
import { money, monthLabel, shortDate, todayIso } from '../format';
import { useBusy } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import type { Account, Currency, Debt } from '../types';
import type { AssetDetailProps } from './FinanceAssets';

/**
 * The gap between the contract and the projection, in words. This is the number
 * the overpayments are for, so it gets a sentence rather than a second date the
 * reader has to subtract themselves.
 */
const earlyBy = (endsOn: string | null, paidOffOn: string | null) => {
  if (endsOn === null || paidOffOn === null) {
    return null;
  }

  const end = new Date(`${endsOn.slice(0, 7)}-01T00:00:00`);
  const off = new Date(`${paidOffOn.slice(0, 7)}-01T00:00:00`);
  const months = (end.getFullYear() - off.getFullYear()) * 12 + end.getMonth() - off.getMonth();

  if (months <= 0) {
    return null;
  }

  const years = Math.floor(months / 12);
  const rest = months % 12;

  if (years === 0) {
    return `${rest} month${rest === 1 ? '' : 's'} early`;
  }

  return rest === 0
    ? `${years} year${years === 1 ? '' : 's'} early`
    : `${years}y ${rest}m early`;
};

/**
 * The monthly payment that clears a principal at a rate over a term — the
 * standard annuity formula, so the form can fill in the box rather than making
 * somebody find a mortgage calculator and type the answer back in.
 *
 * A zero rate is the degenerate case the formula divides by zero on, and it is
 * also the easy one: the payment is just the principal spread over the term.
 */
const annuityPayment = (principal: number, annualRate: number, months: number) => {
  if (months <= 0 || principal <= 0) {
    return null;
  }

  const monthly = annualRate / 100 / 12;

  if (monthly === 0) {
    return principal / months;
  }

  const growth = Math.pow(1 + monthly, months);

  return (principal * monthly * growth) / (growth - 1);
};

const monthsBetween = (from: string, to: string) => {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);

  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1;
};

/**
 * Nothing owed means one of two opposite things. A mortgage signed next June
 * owes nothing in March either, and calling that "Cleared" would be the most
 * cheerful wrong label on the page.
 */
export const debtState = (debt: Debt, asOf: string) =>
  debt.startsOn > asOf ? 'upcoming' : debt.outstanding === 0 ? 'cleared' : 'running';

export function DebtDetail({ item: debt, overview, onChanged, onDeleted, fail }: AssetDetailProps<Debt>) {
  const { busy, run } = useBusy(fail);
  const [paying, setPaying] = useState(false);

  const { accounts, baseCurrency } = overview;
  const state = debtState(debt, overview.today);
  const early = earlyBy(debt.endsOn, debt.paidOffOn);
  const downFrom = accounts.find((a) => a.id === debt.downPaymentAccountId);
  const landsIn = accounts.find((a) => a.id === debt.disbursesToAccountId);

  async function onDelete() {
    if (await confirmFirst(`Delete "${debt.name}"? Its overpayments go with it.`)) {
      run('delete', async () => {
        await deleteDebt(debt.id);
        await onDeleted();
      });
    }
  }

  async function onDeletePayment(id: string) {
    if (await confirmFirst('Remove this payment? The payoff date moves back out.', 'Remove')) {
      run(id, async () => {
        await deleteDebtPayment(id);
        await onChanged();
      });
    }
  }

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>{debt.name}</h2>
        <p className="figure">
          {state === 'upcoming'
            ? `Starts ${shortDate(debt.startsOn)}`
            : state === 'cleared'
              ? 'Cleared'
              : `${money(debt.outstanding, debt.currency, 0)} owed`}
        </p>

        <div className="actions">
          {/* Offered on a debt not taken out yet too: dating a chunk in the
              future is how you try one on before committing to it. */}
          {state !== 'cleared' && (
            <button type="button" onClick={() => setPaying(true)}>
              <Banknote /> Pay off a chunk
            </button>
          )}
          <button type="button" className="danger" disabled={busy !== null} onClick={onDelete}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {/* The two dates together, because the distance between them is the entire
          argument for making an overpayment. */}
      <div className="callout">
        {debt.paidOffOn === null ? (
          <p className="late">
            This payment never clears the balance: the interest outruns it. Raise it, or check whether the rate is a
            yearly percentage.
          </p>
        ) : (
          <p>
            Paid off in <strong>{monthLabel(debt.paidOffOn)}</strong>
            {early !== null && `, ${early}`}.
            {debt.endsOn !== null && <span className="muted"> The contract runs to {monthLabel(debt.endsOn)}.</span>}
          </p>
        )}
      </div>

      <dl className="facts">
        <div>
          <dt>Borrowed</dt>
          <dd>
            {money(debt.principal, debt.currency, 0)} at {debt.annualRate}%
          </dd>
        </div>
        <div>
          <dt>Payment</dt>
          <dd>
            {money(debt.payment, debt.currency, 0)} a month from {shortDate(debt.startsOn)}
          </dd>
        </div>
        {debt.interestRemainingBase > 0 && (
          <div>
            <dt>Interest still to pay</dt>
            <dd>{money(debt.interestRemainingBase, baseCurrency, 0)}</dd>
          </div>
        )}
        {debt.balloonBase > 0 && (
          <div>
            <dt>Left when the contract ends</dt>
            <dd>{money(debt.balloonBase, baseCurrency, 0)}, a residual somebody has to settle</dd>
          </div>
        )}
        {debt.assetValue !== null && (
          <div>
            <dt>{state === 'upcoming' ? 'Buys' : 'Bought'}</dt>
            <dd>
              Something worth {money(debt.assetValue, debt.currency, 0)}, held flat in the projection
              {state === 'upcoming' && '. Neither it nor the debt counts until then'}
            </dd>
          </div>
        )}
        {downFrom !== undefined && (
          <div>
            <dt>Down payment</dt>
            <dd>
              {money(debt.downPayment ?? 0, debt.currency, 0)} out of {downFrom.name}
            </dd>
          </div>
        )}
        {landsIn !== undefined && (
          <div>
            <dt>Borrowing lands in</dt>
            <dd>{landsIn.name}</dd>
          </div>
        )}
      </dl>

      {debt.payments.length > 0 && (
        <section className="block">
          <h3>Paid off early</h3>
          <ul className="rows">
            {debt.payments.map((payment) => (
              <li key={payment.id}>
                <span className="grow">
                  {money(payment.amount, debt.currency, 0)} off the principal
                  {payment.note !== null && <small>{payment.note}</small>}
                </span>
                <span className="muted">{shortDate(payment.paidOn)}</span>
                <button
                  type="button"
                  className="ghost icon"
                  aria-label="Remove payment"
                  title="Remove payment"
                  disabled={busy !== null}
                  onClick={() => onDeletePayment(payment.id)}
                >
                  <Trash2 />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {paying && (
        <PaymentForm
          debt={debt}
          accounts={accounts}
          onSaved={async () => {
            setPaying(false);
            await onChanged();
          }}
          onCancel={() => setPaying(false)}
        />
      )}
    </article>
  );
}

export function DebtForm({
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
  const [principal, setPrincipal] = useState('');
  const [currency, setCurrency] = useState(baseCurrency);
  const [annualRate, setAnnualRate] = useState('');
  const [payment, setPayment] = useState('');
  const [startsOn, setStartsOn] = useState(todayIso());
  const [endsOn, setEndsOn] = useState('');
  const [assetValue, setAssetValue] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [downPaymentAccountId, setDownPaymentAccountId] = useState('');
  const [disbursesToAccountId, setDisbursesToAccountId] = useState('');

  // "A set amount until X date" is how anyone thinks about this, but the amount
  // that actually clears a balance by a date is an annuity nobody works out in
  // their head. Type the date, press the button, get the payment.
  const suggestion =
    endsOn === '' || principal === ''
      ? null
      : annuityPayment(Number(principal), Number(annualRate || 0), monthsBetween(startsOn, endsOn));

  async function submit() {
    const { debt } = await createDebt({
      name,
      principal: Number(principal),
      currency,
      annualRate: Number(annualRate || 0),
      payment: Number(payment),
      startsOn,
      endsOn: endsOn === '' ? null : endsOn,
      assetValue: assetValue === '' ? null : Number(assetValue),
      downPayment: downPayment === '' ? null : Number(downPayment),
      downPaymentAccountId:
        downPayment === '' || downPaymentAccountId === '' ? null : downPaymentAccountId,
      disbursesToAccountId: disbursesToAccountId === '' ? null : disbursesToAccountId,
      note: null,
    });

    onSaved(debt.id);
  }

  return (
    <FormSheet title="New debt" onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} />
        </label>

        <label>
          Borrowed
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
          {/* As the lender writes it: 3.25 means 3.25%. Zero is a real answer —
              an interest-free instalment plan. */}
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
          First payment
          <input
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
            required
          />
        </label>

        <label>
          Until
          <input type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </label>
      </div>

      <div className="row">
        <label>
          Payment a month
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
            required
          />
        </label>

        {suggestion !== null && (
          <button type="button" className="ghost" onClick={() => setPayment(suggestion.toFixed(2))}>
            Use {suggestion.toFixed(2)} — clears it by then
          </button>
        )}
      </div>

      <div className="row">
        <label>
          {/* Without this a mortgage reads as a loss the size of itself. */}
          What it buys, worth
          <input
            type="number"
            step="0.01"
            min="0"
            value={assetValue}
            onChange={(e) => setAssetValue(e.target.value)}
          />
        </label>

        <label>
          Downpayment
          <input
            type="number"
            step="0.01"
            min="0"
            value={downPayment}
            onChange={(e) => setDownPayment(e.target.value)}
          />
        </label>

        {downPayment !== '' && (
          <label>
            Out of
            <select
              value={downPaymentAccountId}
              onChange={(e) => setDownPaymentAccountId(e.target.value)}
            >
              <option value="">Already paid — do not touch a balance</option>
              {accounts.map((account) => (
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
          Borrowing lands in
          <select
            value={disbursesToAccountId}
            onChange={(e) => setDisbursesToAccountId(e.target.value)}
          >
            {/* A mortgage: the bank pays the seller and the money never passes
                through an account of yours. */}
            <option value="">Nowhere — it goes straight to the seller</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="muted">
        A debt pays itself: the monthly payment shows up in the projection until the balance clears, so do not also
        add it as a recurring expense.
      </p>

      <p className="muted">
        Naming accounts here moves the money on the first payment date. Leave them unset for a debt
        you already have — that cash moved long ago and is already in your balances.
      </p>

    </FormSheet>
  );
}

function PaymentForm({
  debt,
  accounts,
  onSaved,
  onCancel,
}: {
  debt: Debt;
  accounts: Account[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState('');

  // A chunk cannot land before the debt exists, and the server says so. For a
  // debt that starts next June, offering today's date would just be an error
  // waiting for the user to press Save.
  const [paidOn, setPaidOn] = useState(debt.startsOn > todayIso() ? debt.startsOn : todayIso());
  const [accountId, setAccountId] = useState('');
  const [note, setNote] = useState('');

  async function submit() {
    await createDebtPayment(debt.id, {
      amount: Number(amount),
      paidOn,
      accountId: accountId === '' ? null : accountId,
      note: note === '' ? null : note,
    });

    onSaved();
  }

  return (
    <FormSheet title={`Pay a chunk off ${debt.name}`} onSubmit={submit} onClose={onCancel}>
      <div className="row">
        <label>
          Off the principal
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
          On
          {/* Future dates are the point: this is how you try one on before
              you make it. */}
          <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} required />
        </label>

        <label>
          Out of
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">Already logged it myself</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          Note
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
        </label>
      </div>

    </FormSheet>
  );
}
