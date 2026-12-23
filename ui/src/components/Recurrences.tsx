import { useCallback, useEffect, useState } from 'react';
import { Pause, Pencil, Play, Plus } from 'lucide-react';
import { deleteRecurrence, getRecurrences, setRecurrenceActive } from '../api';
import { shortDate } from '../format';
import { useApiError, useBusy, useDomains } from '../hooks';
import { domainHue, hueStyle } from '../hues';
import { confirmFirst } from '../ui/confirm';
import Page from '../ui/Page';
import RecurrenceForm, { WEEKDAYS } from './RecurrenceForm';
import { AnchorMode, RuleType } from '../types';
import type { Recurrence } from '../types';

function describeRule(recurrence: Recurrence) {
  const cadence =
    recurrence.ruleType === RuleType.IntervalDays
      ? `Every ${recurrence.intervalDays} day${recurrence.intervalDays === 1 ? '' : 's'}`
      : recurrence.ruleType === RuleType.DaysOfWeek
        ? `Weekly on ${(recurrence.daysOfWeek ?? []).map((day) => WEEKDAYS[day]).join(', ')}`
        : `Monthly on day ${recurrence.dayOfMonth}`;

  const anchor = recurrence.anchorMode === AnchorMode.FromCompletion ? ', from completion' : '';
  const time = recurrence.timeOfDay ? ` at ${recurrence.timeOfDay.slice(0, 5)}` : '';
  const until = recurrence.endsOn ? ` until ${shortDate(recurrence.endsOn)}` : '';

  return `${cadence}${anchor}${time}${until}`;
}

export default function Recurrences({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { busy, run } = useBusy(fail, () => setError(null));
  const domains = useDomains(fail);
  const [recurrences, setRecurrences] = useState<Recurrence[] | null>(null);
  const [editing, setEditing] = useState<Recurrence | 'new' | null>(null);

  const reload = useCallback(() => getRecurrences().then(setRecurrences).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const onToggle = (recurrence: Recurrence) =>
    run(recurrence.id, async () => {
      await setRecurrenceActive(recurrence.id, !recurrence.isActive);
      await reload();
    });

  const onDelete = async (recurrence: Recurrence) => {
    if (await confirmFirst(`Delete "${recurrence.title}" and its pending tasks? Completed history is kept.`)) {
      setEditing(null);
      run(recurrence.id, async () => {
        await deleteRecurrence(recurrence.id);
        await reload();
      });
    }
  };

  const codes = [...new Set((recurrences ?? []).map((recurrence) => recurrence.domainCode))];

  return (
    <Page
      sub="Changing a schedule rebuilds its pending tasks. History is never touched."
      error={error}
      loading={recurrences === null}
      actions={
        <button type="button" onClick={() => setEditing('new')}>
          <Plus /> Add recurring
        </button>
      }
    >
      {recurrences?.length === 0 && <p className="empty">Nothing repeats yet.</p>}

      {/* A card per domain: "what does the flat need" is the question, and one
          long list of everything does not answer it. */}
      <div className="columns">
        {codes.map((code) => (
          <section key={code} className="card" style={hueStyle(domainHue(code))}>
            <h2>
              <span className="domain">{domains.find((domain) => domain.code === code)?.name ?? code}</span>
            </h2>

            <ul className="rows">
              {recurrences!
                .filter((recurrence) => recurrence.domainCode === code)
                .map((recurrence) => (
                  <li key={recurrence.id} className={recurrence.isActive ? undefined : 'paused'}>
                    <span className="grow">
                      {recurrence.title}
                      <small>
                        {!recurrence.isActive && 'Paused. '}
                        {describeRule(recurrence)}
                      </small>
                    </span>

                    <span className="row-actions">
                      <button
                        type="button"
                        className="ghost"
                        title={recurrence.isActive ? 'Pause' : 'Resume'}
                        disabled={busy === recurrence.id}
                        onClick={() => onToggle(recurrence)}
                      >
                        {recurrence.isActive ? <Pause /> : <Play />}{' '}
                        <span>{recurrence.isActive ? 'Pause' : 'Resume'}</span>
                      </button>
                      <button type="button" className="ghost" title="Edit" onClick={() => setEditing(recurrence)}>
                        <Pencil /> <span>Edit</span>
                      </button>
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>

      {editing && (
        <RecurrenceForm
          domains={domains}
          recurrence={editing === 'new' ? null : editing}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
          onDelete={editing === 'new' ? undefined : () => onDelete(editing)}
          onCancel={() => setEditing(null)}
        />
      )}
    </Page>
  );
}
