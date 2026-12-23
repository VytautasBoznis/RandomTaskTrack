import { useCallback, useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { getFinanceOverview, getProjection } from '../api';
import { money as format, shortDate } from '../format';
import { useApiError } from '../hooks';
import { href } from '../routes';
import Page from '../ui/Page';
import { CashFlowChart, NetWorthChart, ProjectionTable, SERIES } from './FinanceCharts';
import FinanceTargets from './FinanceTargets';
import type { FinanceOverview, ProjectionPoint } from '../types';

const HORIZONS = [
  { months: 12, label: '1y' },
  { months: 60, label: '5y' },
  { months: 120, label: '10y' },
  { months: 360, label: '30y' },
];

// Kept on the tablet rather than in the database: it is a way of looking at the
// numbers, not a fact about them.
const GROWTH_KEY = 'rtt.finance.growth';
const HORIZON_KEY = 'rtt.finance.horizon';

const readStored = (key: string, fallback: number) => {
  const raw = Number(localStorage.getItem(key));

  return Number.isFinite(raw) && raw !== 0 ? raw : fallback;
};

export default function FinanceOverviewPane({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, fail } = useApiError(onUnauthorized);
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [points, setPoints] = useState<ProjectionPoint[] | null>(null);
  const [months, setMonths] = useState(() => readStored(HORIZON_KEY, 60));

  // Zero is a real choice here — hold the portfolio at its last price — so it
  // cannot use the falsy-fallback trick the horizon does.
  const [growth, setGrowth] = useState(() => {
    const raw = localStorage.getItem(GROWTH_KEY);

    return raw === null ? 0 : Number(raw);
  });

  const reload = useCallback(() => {
    getFinanceOverview().then(setOverview).catch(fail);
    getProjection(months, 12, growth).then(setPoints).catch(fail);
  }, [fail, months, growth]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setHorizon = (value: number) => {
    localStorage.setItem(HORIZON_KEY, String(value));
    setMonths(value);
  };

  const setGrowthRate = (value: number) => {
    localStorage.setItem(GROWTH_KEY, String(value));
    setGrowth(value);
  };

  if (!overview) {
    return <Page error={error} loading />;
  }

  const currency = overview.baseCurrency;
  const money = (value: number) => format(value, currency, 0);

  const monthlyNet = overview.monthlyIncomeBase - overview.monthlyExpenseBase;
  const owing = overview.debts.filter((debt) => debt.outstandingBase > 0).length;

  // The same colour each of these has in the chart underneath.
  const parts = [
    { label: 'Cash', value: overview.cashBase, colour: SERIES.one },
    { label: 'Deposits', value: overview.depositsBase, colour: SERIES.two },
    { label: 'Holdings', value: overview.stocksBase, colour: SERIES.three },
    { label: 'Property', value: overview.assetsBase, colour: SERIES.four },
    { label: 'Owed', value: -overview.debtsBase, colour: SERIES.five },
  ];

  // Only once there is a debt. Two lines reading €0 would be furniture on the
  // screen that gets looked at most.
  const composition = parts.filter(
    (part) => part.value !== 0 || (part.label !== 'Property' && part.label !== 'Owed'),
  );
  const largest = Math.max(...composition.map((part) => Math.abs(part.value)), 1);

  return (
    <Page error={error}>
      <div className="money">
        <section className="card worth">
          <h2>Net worth</h2>
          <p className="figure hero">{money(overview.netWorthBase)}</p>

          <ul className="parts">
            {composition.map((part) => (
              <li key={part.label}>
                <span>{part.label}</span>
                <span className="part-track">
                  <span
                    style={{ width: `${(Math.abs(part.value) / largest) * 100}%`, background: part.colour }}
                  />
                </span>
                <span className="amount">{money(part.value)}</span>
              </li>
            ))}
          </ul>

          {overview.hasUnpricedHoldings && (
            <p className="muted">
              Short by any holding with no price yet. Refresh prices under Own and owe.
            </p>
          )}
          {overview.assetsBase !== 0 && (
            <p className="muted">Property is held flat, with no appreciation assumed.</p>
          )}
        </section>

        {/* What is in each pot, on the screen that gets looked at. Pressing one
            goes to where it can be changed. */}
        <section className="card">
          <h2>Accounts</h2>

          {overview.accounts.length === 0 ? (
            <p className="empty">
              None yet. <a href={href('finance', 'assets')}>Add the first one</a>.
            </p>
          ) : (
            <ul className="links">
              {overview.accounts.map((account) => (
                <li key={account.id}>
                  <a href={href('finance', 'assets', account.id)}>
                    <span className="grow">
                      {account.name}
                      {account.maturingBase !== 0 && (
                        <small>
                          {money(account.maturingBase)} maturing
                          {account.nextMaturityOn !== null && ` ${shortDate(account.nextMaturityOn)}`}
                        </small>
                      )}
                    </span>
                    <span className="amount">{money(account.valueBase)}</span>
                    <ChevronRight />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="stack">
          <section className="card">
            <h2>A typical month</h2>
            <p className="figure">{money(monthlyNet)}</p>
            <p className="muted">
              {money(overview.monthlyIncomeBase)} in, {money(overview.monthlyExpenseBase)} out
              {owing > 0 && `, payments on ${owing} debt${owing === 1 ? '' : 's'} included`}
            </p>
          </section>

          <FinanceTargets targets={overview.targets} baseCurrency={currency} onChanged={reload} fail={fail} />
        </div>
      </div>

      {/* One filter row above everything it scopes, not a control per card. */}
      <div className="filters">
        <h2>Looking ahead</h2>

        <div className="segments" role="group" aria-label="How far ahead">
          {HORIZONS.map((h) => (
            <button key={h.months} type="button" aria-pressed={h.months === months} onClick={() => setHorizon(h.months)}>
              {h.label}
            </button>
          ))}
        </div>

        <label className="inline">
          Assumed return, % a year
          <input
            type="number"
            step="0.5"
            value={growth}
            onChange={(e) => setGrowthRate(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="charts">
        <section className="card">
          <h2>Net worth, projected</h2>
          {points === null ? (
            <p className="empty">Loading…</p>
          ) : (
            <>
              <NetWorthChart points={points} targets={overview.targets} currency={currency} />
              <p className="muted">
                {growth === 0
                  ? 'Holdings held flat at their last price.'
                  : `Holdings assumed to return ${growth}% a year.`}{' '}
                Deposits use their actual rate.
                {overview.debtsBase !== 0 &&
                  ' What you owe hangs below the axis; the pale line is the difference.'}
              </p>
            </>
          )}
        </section>

        <section className="card">
          <h2>Money in and out</h2>
          {points === null ? (
            <p className="empty">Loading…</p>
          ) : (
            <>
              <CashFlowChart points={points} currency={currency} />
              <p className="muted">Left of the dashed line is the ledger; right of it is the forecast.</p>
              <ProjectionTable points={points} currency={currency} />
            </>
          )}
        </section>
      </div>
    </Page>
  );
}
