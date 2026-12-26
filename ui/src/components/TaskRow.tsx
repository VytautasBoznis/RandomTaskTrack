import { CalendarArrowUp, Check, Pencil, SkipForward, Trash2 } from 'lucide-react';
import { dayLabel, lateBy } from '../format';
import { domainHue, hueStyle } from '../hues';
import { TaskStatus } from '../types';
import type { TaskItemStatus, TaskListItem } from '../types';

/**
 * A task, the same on the board as on the plant it came from. Ticking it is the
 * big target on the left; the date only shows where the heading above has not
 * already said it.
 */
export default function TaskRow({
  task,
  today,
  busy,
  dated = false,
  onComplete,
  onTomorrow,
  onEdit,
  onDelete,
}: {
  task: TaskListItem;
  today: string;
  busy: boolean;
  dated?: boolean;
  onComplete: (task: TaskListItem, status: TaskItemStatus) => void;
  /** Not today, but still to do. Skipping instead waits out the whole interval. */
  onTomorrow?: () => void;
  onEdit?: (task: TaskListItem) => void;
  /** Only offered on the row once a task is finished; before that it is in the edit sheet. */
  onDelete?: (task: TaskListItem) => void;
}) {
  const pending = task.status === TaskStatus.Pending;
  const late = pending && task.dueOn < today;

  return (
    <li className={pending ? 'task' : 'task finished'} style={hueStyle(domainHue(task.domainCode))}>
      {pending ? (
        <button
          type="button"
          className="check"
          aria-label={`Done: ${task.title}`}
          title="Done"
          disabled={busy}
          onClick={() => onComplete(task, TaskStatus.Done)}
        >
          <Check />
        </button>
      ) : (
        <span className="check on">{task.status === TaskStatus.Skipped ? <SkipForward /> : <Check />}</span>
      )}

      <span className="task-main">
        <span className="task-title">{task.title}</span>
        {task.notes && <span className="task-notes">{task.notes}</span>}
        <span className="task-meta">
          <span className="domain">{task.domainName}</span>
          {task.status === TaskStatus.Skipped && <span>Skipped</span>}
          {late ? (
            <span className="late">{lateBy(task.dueOn, today)}</span>
          ) : (
            dated && <span>{dayLabel(task.dueOn, today)}</span>
          )}
          {task.dueTime && <span className="time">{task.dueTime.slice(0, 5)}</span>}
        </span>
      </span>

      <span className="row-actions">
        {pending ? (
          <>
            <button
              type="button"
              className="ghost"
              title="Skip"
              disabled={busy}
              onClick={() => onComplete(task, TaskStatus.Skipped)}
            >
              <SkipForward /> <span>Skip</span>
            </button>
            {onTomorrow && (
              <button type="button" className="ghost" title="Tomorrow" disabled={busy} onClick={onTomorrow}>
                <CalendarArrowUp /> <span>Tomorrow</span>
              </button>
            )}
            {onEdit && (
              <button type="button" className="ghost" title="Edit" onClick={() => onEdit(task)}>
                <Pencil /> <span>Edit</span>
              </button>
            )}
          </>
        ) : (
          onDelete && (
            <button type="button" className="ghost" title="Delete" disabled={busy} onClick={() => onDelete(task)}>
              <Trash2 /> <span>Delete</span>
            </button>
          )
        )}
      </span>
    </li>
  );
}
