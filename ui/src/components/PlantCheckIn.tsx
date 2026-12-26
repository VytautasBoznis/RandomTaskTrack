import { useState } from 'react';
import { Check, MessageSquarePlus } from 'lucide-react';
import { checkInPlant, completeTask, moveTask } from '../api';
import { addDays, dayLabel, localDay, todayIso } from '../format';
import { careTitleOf } from '../tasks';
import TaskRow from './TaskRow';
import { TaskStatus } from '../types';
import type { Plant, TaskListItem } from '../types';

/** The server sends a month; this leaves a day's slack around midnight. */
const HISTORY_DAYS = 30;

export const dueNow = (plant: Plant) => plant.tasks.filter((task) => task.dueOn <= todayIso());

const checkedInToday = (plant: Plant) => plant.checkIns.some((checkIn) => checkIn.checkedOn === todayIso());

/** Care that came due after confirming brings the plant back. */
export const needsCheckIn = (plant: Plant) =>
  plant.checkinsFrom !== null && !(checkedInToday(plant) && dueNow(plant).length === 0);

/**
 * Today for one plant: what is due, and the button that says somebody looked.
 * With nothing due the button is still the point, so it is still pressed.
 */
export default function PlantCheckIn({
  plant,
  busy,
  run,
  onChanged,
  onReload,
}: {
  plant: Plant;
  busy: string | null;
  run: (what: string, action: () => Promise<unknown>) => Promise<void>;
  onChanged: (plant: Plant) => void;
  /** Finishing care can put the next one on the board, so that is a re-read. */
  onReload: () => Promise<void>;
}) {
  const [note, setNote] = useState<string | null>(null);

  const today = todayIso();
  const tomorrow = addDays(today, 1);
  const due = dueNow(plant);
  const confirmed = plant.checkIns.find((checkIn) => checkIn.checkedOn === today);

  const act = (action: () => Promise<unknown>) =>
    run('task', async () => {
      await action();
      await onReload();
    });

  // A fixed schedule may already have its own one tomorrow, and there is only
  // one per day. Skipping today's comes to the same thing there.
  const canMove = (task: TaskListItem) =>
    !plant.tasks.some(
      (other) => task.recurrenceId !== null && other.recurrenceId === task.recurrenceId && other.dueOn === tomorrow,
    );

  const confirm = () =>
    run('checkin', async () => {
      onChanged(await checkInPlant(plant.id, note));
      setNote(null);
    });

  return (
    <>
      {due.length > 0 ? (
        <ul className="tasks due">
          {due.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              busy={busy !== null}
              onComplete={(done, status) => act(() => completeTask(done.id, status))}
              onTomorrow={canMove(task) ? () => act(() => moveTask(task.id, tomorrow)) : undefined}
            />
          ))}
        </ul>
      ) : (
        !confirmed && <p className="empty">Nothing due today. Have a look at it and confirm.</p>
      )}

      {confirmed ? (
        <p className="checked-in">
          <Check /> Checked in today
          {confirmed.note !== '' && <span className="muted">{confirmed.note}</span>}
        </p>
      ) : (
        <>
          {note !== null && (
            <label>
              Note
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                placeholder="Soil still damp, new leaf coming…"
              />
            </label>
          )}

          <div className="actions">
            <button type="button" disabled={busy !== null || due.length > 0} onClick={confirm}>
              <Check /> {busy === 'checkin' ? 'Confirming…' : 'Confirm check-in'}
            </button>
            {note === null && (
              <button type="button" className="ghost" onClick={() => setNote('')}>
                <MessageSquarePlus /> Add note
              </button>
            )}
            {due.length > 0 && <span className="muted">Do, skip or move what is due first.</span>}
          </div>
        </>
      )}
    </>
  );
}

/** What each of the last days came to: confirmed or missed, and what was done. */
export function CheckInHistory({ plant }: { plant: Plant }) {
  const today = todayIso();
  const from = plant.checkinsFrom ?? today;

  const days = Array.from({ length: HISTORY_DAYS }, (_, back) => addDays(today, -back))
    .map((day) => ({
      day,
      checkIn: plant.checkIns.find((checkIn) => checkIn.checkedOn === day),
      care: plant.careLog.filter((task) => task.completedAt !== null && localDay(task.completedAt) === day),
    }))
    // Today is not missed until it is over. A day from before check-ins were
    // last switched on counts only if it was confirmed.
    .filter(({ day, checkIn }) => checkIn !== undefined || (day >= from && day < today));

  if (days.length === 0) {
    return null;
  }

  return (
    <details>
      <summary>
        History
        <span className="muted">
          {days.filter(({ checkIn }) => checkIn !== undefined).length} of the last {days.length}{' '}
          {days.length === 1 ? 'day' : 'days'} confirmed
        </span>
      </summary>

      <ul className="rows">
        {days.map(({ day, checkIn, care }) => (
          <li key={day}>
            <span className="grow">
              {dayLabel(day, today)}
              {care.length > 0 && (
                <small>
                  {care
                    .map((task) => {
                      const title = careTitleOf(task.data) ?? task.title;

                      return task.status === TaskStatus.Skipped ? `${title} (skipped)` : title;
                    })
                    .join(', ')}
                </small>
              )}
              {checkIn !== undefined && checkIn.note !== '' && <small>{checkIn.note}</small>}
            </span>
            <span className={checkIn === undefined ? 'late' : 'muted'}>
              {checkIn === undefined ? 'Missed' : 'Confirmed'}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
