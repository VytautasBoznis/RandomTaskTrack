import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { getFinanceOverview, refreshPrices } from '../api';
import { money, shortDate } from '../format';
import { useApiError, useBusy } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item, ItemGroup } from '../ui/Split';
import { AccountDetail, AccountForm } from './FinanceAccounts';
import { DebtDetail, DebtForm, debtState } from './FinanceDebts';
import { DepositDetail, DepositForm, statusOf } from './FinanceDeposits';
import { HoldingForm, PositionDetail } from './FinanceInvestments';
import { AccountKinds } from '../types';
import type { FinanceOverview } from '../types';

/** What every detail here takes. All of them derive from the one overview. */
export interface AssetDetailProps<T> {
  item: T;
  overview: FinanceOverview;
  onChanged: () => Promise<void>;
  onDeleted: () => Promise<void>;
  fail: (e: unknown) => void;
}

const LIST = href('finance', 'assets');

/**
 * Everything with a balance, in one list: the accounts, the shares in them, the
 * deposits and the debts. They are one question — "what is there" — and as
 * separate screens it took four to answer it.
 */
export default function FinanceAssets({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { busy, run } = useBusy(fail, () => setError(null));
  const { item } = useRoute();
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [adding, setAdding] = useState<'account' | 'holding' | 'deposit' | 'debt' | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const reload = useCallback(() => getFinanceOverview().then(setOverview).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const onRefresh = () =>
    run('prices', async () => {
      const result = await refreshPrices();

      // A dead ticker is reported rather than thrown, so say which one instead
      // of leaving a stale price looking fresh.
      setNote(
        result.failed.length === 0
          ? `Updated ${result.updatedHoldings} prices and ${result.updatedCurrencies} rates.`
          : `Updated ${result.updatedHoldings} prices. No price for: ${result.failed.join(', ')}.`,
      );

      await reload();
    });

  if (!overview) {
    return <Page error={error} loading />;
  }

  const { accounts, positions, deposits, debts, currencies, baseCurrency } = overview;
  const stockAccounts = accounts.filter((account) => account.kind === AccountKinds.Stock);
  const value = (amount: number) => money(amount, baseCurrency, 0);

  // Ids are unique across all four, so the URL needs no "which kind".
  const all = [...accounts, ...positions, ...deposits, ...debts];
  const picked = all.find((thing) => thing.id === item);
  const shown = picked ?? all[0];

  const detail = {
    overview,
    onChanged: () => {
      setError(null);

      return reload();
    },
    onDeleted: async () => {
      setError(null);
      await reload();
      redirect(LIST);
    },
    fail,
  };

  const account = accounts.find((thing) => thing === shown);
  const position = positions.find((thing) => thing === shown);
  const deposit = deposits.find((thing) => thing === shown);
  const debt = debts.find((thing) => thing === shown);

  const add = (what: NonNullable<typeof adding>) => (
    <button type="button" className="ghost" aria-label={`Add ${what}`} onClick={() => setAdding(what)}>
      <Plus /> Add
    </button>
  );

  const link = (id: string) => ({ href: href('finance', 'assets', id), active: shown?.id === id });

  const forms = { currencies, baseCurrency, onCancel: () => setAdding(null) };

  async function saved(id: string) {
    setAdding(null);
    await reload();
    navigate(href('finance', 'assets', id));
  }

  return (
    <Page
      sub={note}
      error={error}
      actions={
        <button type="button" className="ghost" onClick={onRefresh} disabled={busy !== null}>
          <RefreshCw /> {busy === 'prices' ? 'Refreshing…' : 'Refresh prices'}
        </button>
      }
    >
      <Split
        open={picked !== undefined}
        detailKey={shown?.id ?? 'none'}
        backLabel="Everything"
        onBack={() => navigate(LIST)}
        list={
          <>
            <ItemGroup title="Accounts" action={add('account')}>
              {accounts.length === 0 && <p className="empty">Add one for each pot you want to see separately.</p>}
              {accounts.map((a) => (
                <Item key={a.id} {...link(a.id)} title={a.name} trail={value(a.valueBase)} />
              ))}
            </ItemGroup>

            <ItemGroup title="Holdings" action={stockAccounts.length > 0 && add('holding')}>
              {stockAccounts.length === 0 && (
                <p className="empty">Shares are held in an account. Add one that holds stocks first.</p>
              )}
              {positions.map((p) => (
                <Item
                  key={p.id}
                  {...link(p.id)}
                  title={p.symbol}
                  sub={accounts.find((a) => a.id === p.accountId)?.name}
                  trail={p.marketValueBase === null ? 'No price' : value(p.marketValueBase)}
                />
              ))}
            </ItemGroup>

            <ItemGroup title="Deposits" action={add('deposit')}>
              {deposits.length === 0 && <p className="empty">No deposits.</p>}
              {deposits.map((d) => (
                <Item
                  key={d.id}
                  {...link(d.id)}
                  title={d.name}
                  sub={
                    d.maturesOn === null ? 'Open-ended' : `${statusOf(d, overview.today)} ${shortDate(d.maturesOn)}`
                  }
                  trail={money(d.principal, d.currency, 0)}
                />
              ))}
            </ItemGroup>

            <ItemGroup title="Debts" action={add('debt')}>
              {debts.length === 0 && <p className="empty">Nothing owed.</p>}
              {debts.map((d) => {
                const state = debtState(d, overview.today);

                return (
                  <Item
                    key={d.id}
                    {...link(d.id)}
                    title={d.name}
                    sub={state === 'upcoming' ? `Starts ${shortDate(d.startsOn)}` : undefined}
                    trail={
                      state === 'cleared' ? 'Cleared' : state === 'running' ? `−${value(d.outstandingBase)}` : undefined
                    }
                  />
                );
              })}
            </ItemGroup>
          </>
        }
      >
        {account && <AccountDetail item={account} {...detail} />}
        {position && <PositionDetail item={position} {...detail} />}
        {deposit && <DepositDetail item={deposit} {...detail} />}
        {debt && <DebtDetail item={debt} {...detail} />}
        {!shown && <p className="empty">Nothing here yet. Start with an account.</p>}
      </Split>

      {adding === 'account' && <AccountForm {...forms} onSaved={saved} />}
      {adding === 'holding' && <HoldingForm {...forms} accounts={stockAccounts} onSaved={saved} />}
      {adding === 'deposit' && <DepositForm {...forms} accounts={accounts} onSaved={saved} />}
      {adding === 'debt' && <DebtForm {...forms} accounts={accounts} onSaved={saved} />}
    </Page>
  );
}
