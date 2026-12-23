import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { deleteDividend, deleteEntry, deleteFlow, getEntries, getFinanceOverview, setFlowActive } from '../api';
import { money } from '../format';
import { useApiError, useBusy } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import Page from '../ui/Page';
import { EntryForm, LedgerCard } from './FinanceLedger';
import { DividendForm, FlowForm, FlowList } from './FinanceRecurring';
import { CADENCE_LABELS, FlowKinds } from '../types';
import type { FinanceFlow, FinanceOverview, LedgerEntry } from '../types';

/** What moved, beside what is supposed to: the ledger and the plan. */
export default function FinanceCash({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { busy, run } = useBusy(fail, () => setError(null));
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[] | null>(null);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState<'entry' | 'flow' | 'dividend' | null>(null);

  const loadOverview = useCallback(() => getFinanceOverview().then(setOverview).catch(fail), [fail]);

  const loadEntries = useCallback(
    () => getEntries(null, null, search).then(setEntries).catch(fail),
    [fail, search],
  );

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const saved = () => {
    setAdding(null);
    loadOverview();
    loadEntries();
  };

  const onDeleteEntry = async (entry: LedgerEntry) => {
    if (await confirmFirst(`Delete "${entry.name}"? This changes your cash balance.`)) {
      run(entry.id, async () => {
        await deleteEntry(entry.id);
        await loadEntries();
      });
    }
  };

  const onToggleFlow = (flow: FinanceFlow) =>
    run(flow.id, async () => {
      await setFlowActive(flow.id, !flow.isActive);
      await loadOverview();
    });

  const onDeleteFlow = async (flow: FinanceFlow) => {
    if (await confirmFirst(`Delete "${flow.name}"? Entries already logged from it are kept.`)) {
      run(flow.id, async () => {
        await deleteFlow(flow.id);
        await loadOverview();
      });
    }
  };

  const onDeleteDividend = (id: string) =>
    run(id, async () => {
      await deleteDividend(id);
      await loadOverview();
    });

  const flowsOf = (kind: number) => overview!.flows.filter((flow) => flow.kind === kind);

  return (
    <Page
      error={error}
      loading={overview === null || entries === null}
      actions={
        <>
          <button type="button" disabled={overview === null} onClick={() => setAdding('entry')}>
            <Plus /> Log money
          </button>
          <button type="button" className="ghost" disabled={overview === null} onClick={() => setAdding('flow')}>
            <Plus /> Add recurring
          </button>
        </>
      }
    >
      {overview && entries && (
        <div className="board">
          <LedgerCard
            entries={entries}
            accounts={overview.accounts}
            search={search}
            busy={busy}
            onSearch={setSearch}
            onDelete={onDeleteEntry}
          />

          <div className="stack">
            <FlowList
              title="Regularly in"
              flows={flowsOf(FlowKinds.Income)}
              busy={busy}
              onToggle={onToggleFlow}
              onDelete={onDeleteFlow}
            />
            <FlowList
              title="Regularly out"
              flows={flowsOf(FlowKinds.Expense)}
              busy={busy}
              onToggle={onToggleFlow}
              onDelete={onDeleteFlow}
            />

            <section className="card">
              <header className="card-head">
                <h2>Expected dividends</h2>
                <button type="button" className="ghost" onClick={() => setAdding('dividend')}>
                  <Plus /> Add dividend
                </button>
              </header>

              {overview.dividends.length === 0 ? (
                <p className="empty">None. These feed the projection; one that has landed is a ledger entry.</p>
              ) : (
                <ul className="rows">
                  {overview.dividends.map((dividend) => (
                    <li key={dividend.id}>
                      <span className="grow">
                        {dividend.name}
                        <small>{CADENCE_LABELS[dividend.cadence]}</small>
                      </span>
                      <span className="amount">{money(dividend.amount, dividend.currency)}</span>
                      <button
                        type="button"
                        className="ghost icon"
                        aria-label={`Delete ${dividend.name}`}
                        title="Delete"
                        disabled={busy === dividend.id}
                        onClick={() => onDeleteDividend(dividend.id)}
                      >
                        <Trash2 />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {overview && adding === 'entry' && (
        <EntryForm
          accounts={overview.accounts}
          flows={overview.flows}
          currencies={overview.currencies}
          baseCurrency={overview.baseCurrency}
          onSaved={saved}
          onCancel={() => setAdding(null)}
        />
      )}

      {overview && adding === 'flow' && (
        <FlowForm
          currencies={overview.currencies}
          baseCurrency={overview.baseCurrency}
          onSaved={saved}
          onCancel={() => setAdding(null)}
        />
      )}

      {overview && adding === 'dividend' && (
        <DividendForm
          positions={overview.positions}
          currencies={overview.currencies}
          baseCurrency={overview.baseCurrency}
          onSaved={saved}
          onCancel={() => setAdding(null)}
        />
      )}
    </Page>
  );
}
