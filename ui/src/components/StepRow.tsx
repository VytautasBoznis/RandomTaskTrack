import { useState } from 'react';
import { CalendarPlus, Check, Minus, Pencil } from 'lucide-react';
import { deleteStep, putStepOnBoard, updateStep } from '../api';
import { shortDate, todayIso } from '../format';
import { useBusy } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import StepForm from './StepForm';
import { STEP_KIND_LABELS, STEP_STATUS_LABELS, StepStatus } from '../types';
import type { LearningGoal, LearningStep, StepEdit } from '../types';

/** The server takes a whole step, not a patch, so every write starts from this. */
const toEdit = (step: LearningStep): StepEdit => ({
  title: step.title,
  kind: step.kind,
  status: step.status,
  targetOn: step.targetOn,
  notes: step.notes,
  outcome: step.outcome,
  provider: step.provider,
  url: step.url,
  cost: step.cost,
  hours: step.hours,
  sortOrder: step.sortOrder,
});

export default function StepRow({
  step,
  onChanged,
  onReload,
  fail,
}: {
  step: LearningStep;
  onChanged: (goal: LearningGoal) => void;
  onReload: () => Promise<void>;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);
  const [editing, setEditing] = useState(false);

  const finished = step.status === StepStatus.Done || step.status === StepStatus.Dropped;

  const markDone = () =>
    run('status', async () => onChanged(await updateStep(step.id, { ...toEdit(step), status: StepStatus.Done })));

  async function save(edit: StepEdit) {
    onChanged(await updateStep(step.id, edit));
    setEditing(false);
  }

  const onBoard = () => run('board', async () => onChanged(await putStepOnBoard(step.id, step.targetOn)));

  const remove = async () => {
    if (!(await confirmFirst(`Remove "${step.title}" from the path?`, 'Remove'))) {
      return;
    }

    setEditing(false);
    run('delete', async () => {
      await deleteStep(step.id);
      await onReload();
    });
  };

  return (
    <li className={finished ? 'task finished' : 'task'}>
      {step.status === StepStatus.Done ? (
        <span className="check on">
          <Check />
        </span>
      ) : (
        <button
          type="button"
          className="check"
          aria-label={`Mark done: ${step.title}`}
          title="Mark done"
          disabled={busy !== null}
          onClick={markDone}
        >
          {step.status === StepStatus.Dropped ? <Minus /> : <Check />}
        </button>
      )}

      <span className="task-main">
        <span className="task-title">{step.title}</span>
        {step.notes !== '' && <span className="task-notes">{step.notes}</span>}

        <span className="task-meta">
          <span className="badge">{STEP_KIND_LABELS[step.kind]}</span>
          {step.status !== StepStatus.Planned && step.status !== StepStatus.Done && (
            <strong>{STEP_STATUS_LABELS[step.status]}</strong>
          )}
          {step.provider && <span>{step.provider}</span>}
          {step.cost && <span>{step.cost}</span>}
          {step.targetOn && (
            <span className={!finished && step.targetOn < todayIso() ? 'late' : undefined}>
              {shortDate(step.targetOn)}
            </span>
          )}
          {step.task && <span>On the board for {shortDate(step.task.dueOn)}</span>}
          {step.url && (
            <a href={step.url} target="_blank" rel="noreferrer">
              Open link
            </a>
          )}
        </span>

        {/* A step with an outcome says so on the row and opens on a press. That
            is what makes an assignment's grade findable later without opening
            the form. */}
        {step.outcome !== '' && (
          <details className="outcome">
            <summary>{step.outcome.split('\n')[0].slice(0, 90)}</summary>
            <p>{step.outcome}</p>
          </details>
        )}
      </span>

      <span className="row-actions">
        {!step.task && !finished && (
          <button type="button" className="ghost" title="Put on the board" onClick={onBoard} disabled={busy !== null}>
            <CalendarPlus /> <span>Put on board</span>
          </button>
        )}

        <button type="button" className="ghost" title="Edit" onClick={() => setEditing(true)} disabled={busy !== null}>
          <Pencil /> <span>Edit</span>
        </button>
      </span>

      {editing && <StepForm step={step} onSave={save} onDelete={remove} onCancel={() => setEditing(false)} />}
    </li>
  );
}
