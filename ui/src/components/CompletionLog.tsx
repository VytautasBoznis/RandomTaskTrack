import { useEffect, useState } from 'react';
import { Check, SkipForward } from 'lucide-react';
import { getCompletionLog } from '../api';
import { dayLabel, todayIso } from '../format';
import { useApiError, useDomains } from '../hooks';
import { domainHue, hueStyle } from '../hues';
import Page from '../ui/Page';
import { TaskStatus } from '../types';
import type { CompletionLogItem } from '../types';

/** The local day it happened on, which is what the headings are. */
const dayOf = (entry: CompletionLogItem) => new Date(entry.completedAt).toLocaleDateString('sv-SE');

const timeOf = (entry: CompletionLogItem) =>
  new Date(entry.completedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export default function CompletionLog({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, fail } = useApiError(onUnauthorized);
  const domains = useDomains(fail);
  const [domainId, setDomainId] = useState<number | null>(null);
  const [entries, setEntries] = useState<CompletionLogItem[] | null>(null);

  useEffect(() => {
    getCompletionLog(domainId).then(setEntries).catch(fail);
  }, [domainId, fail]);

  const today = todayIso();
  const days = [...new Set((entries ?? []).map(dayOf))];

  return (
    <Page
      sub="What actually happened, newest first."
      error={error}
      loading={entries === null}
      actions={
        <select
          aria-label="Domain"
          value={domainId ?? ''}
          onChange={(e) => setDomainId(e.target.value === '' ? null : Number(e.target.value))}
        >
          <option value="">All domains</option>
          {domains.map((domain) => (
            <option key={domain.id} value={domain.id}>
              {domain.name}
            </option>
          ))}
        </select>
      }
    >
      {entries?.length === 0 && <p className="empty">Nothing logged yet.</p>}

      <div className="columns">
        {days.map((day) => (
          <section key={day} className="card">
            <h2>{dayLabel(day, today)}</h2>

            <ul className="rows">
              {entries!
                .filter((entry) => dayOf(entry) === day)
                .map((entry) => (
                  <li key={entry.id} style={hueStyle(domainHue(entry.domainCode))}>
                    <span className="tick">{entry.status === TaskStatus.Skipped ? <SkipForward /> : <Check />}</span>
                    <span className="grow">
                      {entry.title}
                      {entry.note && <small>{entry.note}</small>}
                      {/* planned vs actual is the point of this table, so show the
                          payload whenever there is one rather than only the tick. */}
                      {entry.actualData !== '{}' && (
                        <small>
                          <code>{entry.actualData}</code>
                          {entry.actualData !== entry.plannedData && ' adjusted from plan'}
                        </small>
                      )}
                    </span>
                    <span className="muted">
                      {entry.status === TaskStatus.Skipped && 'Skipped '}
                      {timeOf(entry)}
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
