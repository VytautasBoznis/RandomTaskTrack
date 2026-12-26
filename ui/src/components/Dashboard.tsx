import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { completeTask, deleteTask, getDashboard } from '../api';
import { dayLabel, lateBy, longDay } from '../format';
import { useApiError, useBusy, useDomains } from '../hooks';
import { domainHue, hueStyle } from '../hues';
import { href } from '../routes';
import { confirmFirst } from '../ui/confirm';
import Page from '../ui/Page';
import TaskForm from './TaskForm';
import TaskRow from './TaskRow';
import type {
  DashboardCheckIns,
  DashboardLearning,
  Dashboard as DashboardData,
  DomainStreak,
  TaskItemStatus,
  TaskListItem,
} from '../types';

/** A bucket longer than this folds, so a bad week cannot push today off the wall. */
const COLLAPSED_COUNT = 6;

/**
 * What the learning section has on the board, one row per path. Deliberately
 * not a bucket: there is nothing to do to these here. A step is finished on its
 * path, where the outcome and the next step are, so every row is a way through
 * to it and nothing else.
 */
function LearningCard({ rows, today }: { rows: DashboardLearning[]; today: string }) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <section className="card">
      <h2>Learning</h2>

      <ul className="links">
        {rows.map((row) => (
          <li key={row.goalId ?? row.title}>
            {/* A renewal sits on no path; it lives with the credentials. */}
            <a href={row.goalId === null ? href('learning', 'credentials') : href('learning', 'paths', row.goalId)}>
              <span className="grow">{row.title}</span>
              <span className={row.nextDueOn < today ? 'late' : 'muted'}>
                {row.count > 1 && `${row.count} · `}
                {row.nextDueOn < today ? lateBy(row.nextDueOn, today) : dayLabel(row.nextDueOn, today)}
              </span>
              <ChevronRight />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One line for all the plants. The check-in itself is on their own tab. */
function CheckInsCard({ total, left }: DashboardCheckIns) {
  if (total === 0) {
    return null;
  }

  return (
    <section className="card">
      <h2>Plants</h2>

      <ul className="links">
        <li>
          <a href={href('plants', 'checkin')}>
            <span className="grow">Daily check-in</span>
            <span className="muted">{left === 0 ? 'All done' : `${left} of ${total} left`}</span>
            <ChevronRight />
          </a>
        </li>
      </ul>
    </section>
  );
}

function StreaksCard({ streaks }: { streaks: DomainStreak[] }) {
  if (streaks.length === 0) {
    return null;
  }

  return (
    <section className="card">
      <h2>Last 7 days</h2>

      <table className="streaks">
        <thead>
          <tr>
            <th />
            <th>Done</th>
            <th>Skipped</th>
            <th>Late</th>
          </tr>
        </thead>
        <tbody>
          {streaks.map((streak) => (
            <tr key={streak.domainId} style={hueStyle(domainHue(streak.domainCode))}>
              <th scope="row">
                <span className="domain">{streak.domainName}</span>
              </th>
              <td>{streak.completedLast7Days}</td>
              <td className="muted">{streak.skippedLast7Days || '–'}</td>
              <td className={streak.pendingOverdue > 0 ? 'late' : 'muted'}>{streak.pendingOverdue || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Bucket({
  title,
  tasks,
  empty,
  tone,
  children,
}: {
  title: string;
  tasks: TaskListItem[];
  empty?: string;
  tone?: 'late';
  children: (shown: TaskListItem[]) => ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);

  if (tasks.length === 0 && empty === undefined) {
    return null;
  }

  return (
    <section className={tone === undefined ? 'card' : `card ${tone}-card`}>
      <h2>
        {title} {tasks.length > 0 && <span className="count">{tasks.length}</span>}
      </h2>

      {tasks.length === 0 ? <p className="empty">{empty}</p> : children(expanded ? tasks : tasks.slice(0, COLLAPSED_COUNT))}

      {tasks.length > COLLAPSED_COUNT && (
        <button type="button" className="ghost more" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show fewer' : `Show ${tasks.length - COLLAPSED_COUNT} more`}
        </button>
      )}
    </section>
  );
}

function summary(data: DashboardData) {
  const parts = [
    data.overdue.length > 0 && `${data.overdue.length} late`,
    data.dueToday.length > 0 && `${data.dueToday.length} to do today`,
    data.completedToday.length > 0 && `${data.completedToday.length} finished`,
  ].filter(Boolean);

  return parts.length === 0 ? 'Nothing on the board today' : parts.join(', ');
}

export default function Dashboard({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { busy, run } = useBusy(fail, () => setError(null));
  const domains = useDomains(fail);
  const [data, setData] = useState<DashboardData | null>(null);
  const [editing, setEditing] = useState<TaskListItem | 'new' | null>(null);

  // Every mutation re-reads the dashboard: completing can spawn the next
  // occurrence of a recurrence and always moves the streak counts, so
  // patching the buckets in place would only be a second, wronger, copy of
  // the server's bucketing.
  const reload = useCallback(() => getDashboard().then(setData).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const onComplete = (task: TaskListItem, status: TaskItemStatus) =>
    run(task.id, async () => {
      await completeTask(task.id, status);
      await reload();
    });

  const onDelete = async (task: TaskListItem) => {
    if (await confirmFirst(`Delete "${task.title}"?`)) {
      setEditing(null);
      run(task.id, async () => {
        await deleteTask(task.id);
        await reload();
      });
    }
  };

  const rows = (tasks: TaskListItem[]) =>
    data && (
      <ul className="tasks">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            today={data.today}
            busy={busy === task.id}
            onComplete={onComplete}
            onEdit={setEditing}
            onDelete={onDelete}
          />
        ))}
      </ul>
    );

  /** The same rows under a heading per day, so no row has to carry its date. */
  const byDay = (tasks: TaskListItem[]) =>
    data &&
    [...new Set(tasks.map((task) => task.dueOn))].map((day) => (
      <div key={day}>
        <h3>{dayLabel(day, data.today)}</h3>
        {rows(tasks.filter((task) => task.dueOn === day))}
      </div>
    ));

  return (
    <Page
      title={data ? longDay(data.today) : 'Today'}
      sub={data && summary(data)}
      error={error}
      loading={data === null}
      actions={
        <button type="button" disabled={data === null} onClick={() => setEditing('new')}>
          <Plus /> Add task
        </button>
      }
    >
      {data && (
        <div className="board">
          <div className="stack">
            <Bucket title="Late" tasks={data.overdue} tone="late">
              {rows}
            </Bucket>
            <Bucket title="Today" tasks={data.dueToday} empty="Nothing left for today.">
              {rows}
            </Bucket>
            <CheckInsCard {...data.checkIns} />
            <Bucket title="Finished today" tasks={data.completedToday}>
              {rows}
            </Bucket>
          </div>

          <div className="stack">
            <Bucket title="Coming up" tasks={data.upcoming} empty="Nothing coming up.">
              {byDay}
            </Bucket>
            <LearningCard rows={data.learning} today={data.today} />
            <StreaksCard streaks={data.streaks} />
          </div>
        </div>
      )}

      {data && editing && (
        <TaskForm
          domains={domains}
          task={editing === 'new' ? null : editing}
          today={data.today}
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
