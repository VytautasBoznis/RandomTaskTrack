import { useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { addSteps, deleteGoal, draftPlan } from '../api';
import { countdown, shortDate } from '../format';
import { useBusy, useRunningJob } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import PlanPanel from './PlanPanel';
import StepRow from './StepRow';
import StepForm from './StepForm';
import { StepStatus } from '../types';
import type { LearningGoal, StepInput } from '../types';

/**
 * Dropped steps are decisions, not work: they stay visible but they are not
 * part of what "done" is measured against.
 */
export function progressOf(goal: LearningGoal) {
  const live = goal.steps.filter((step) => step.status !== StepStatus.Dropped);

  return { done: live.filter((step) => step.status === StepStatus.Done).length, total: live.length };
}

export default function GoalCard({
  goal,
  onChanged,
  onReload,
  onDeleted,
  onEdit,
  fail,
}: {
  goal: LearningGoal;
  /** The write returned the whole goal, so the card can swap itself out. */
  onChanged: (goal: LearningGoal) => void;
  /** For writes whose blast radius is wider than this card. */
  onReload: () => Promise<void>;
  onDeleted: () => Promise<void>;
  onEdit: () => void;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);
  const [asking, setAsking] = useState(false);
  const [context, setContext] = useState(goal.context);
  const [adding, setAdding] = useState(false);

  useRunningJob<{ goal: LearningGoal }>({ 'learning-plan': 'draft' }, (id) => id === goal.id, run, (result) =>
    onChanged(result.goal),
  );

  const { done, total } = progressOf(goal);
  const open = goal.steps.filter((step) => step.status === StepStatus.Planned || step.status === StepStatus.Doing);
  const finished = goal.steps.filter((step) => !open.includes(step));

  // The sheet closes before the answer is in: a draft takes the better part of
  // a minute, and the button says so for as long as it does.
  async function draft() {
    setAsking(false);
    run('draft', async () => onChanged(await draftPlan(goal.id, context.trim() === '' ? null : context.trim())));
  }

  async function addStep(step: StepInput) {
    onChanged(await addSteps(goal.id, [step]));
    setAdding(false);
  }

  const commit = (steps: StepInput[]) => run('steps', async () => onChanged(await addSteps(goal.id, steps)));

  const remove = async () => {
    if (!(await confirmFirst(`Delete "${goal.title}", its steps and anything they have on the board?`))) {
      return;
    }

    run('delete', async () => {
      await deleteGoal(goal.id);
      await onDeleted();
    });
  };

  const rows = (steps: typeof goal.steps) => (
    <ul className="tasks">
      {steps.map((step) => (
        <StepRow key={step.id} step={step} onChanged={onChanged} onReload={onReload} fail={fail} />
      ))}
    </ul>
  );

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>{goal.title}</h2>

        <p className="muted">
          {goal.targetOn && (
            <>
              Prepared by {shortDate(goal.targetOn)}, {countdown(goal.daysUntilTarget ?? 0)}.{' '}
            </>
          )}
          {total > 0 && `${done} of ${total} steps done.`}
        </p>

        <div className="actions">
          <button type="button" onClick={() => setAdding(true)}>
            <Plus /> Add step
          </button>
          <button type="button" className="ghost" onClick={() => setAsking(true)} disabled={busy !== null}>
            <Sparkles /> {busy === 'draft' ? 'Researching…' : goal.plan ? 'Draft it again' : 'Draft the path'}
          </button>
          <button type="button" className="ghost" onClick={onEdit}>
            <Pencil /> Edit
          </button>
          <button type="button" className="danger" onClick={remove} disabled={busy !== null}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {/* The motivation leads, before any of the work does. It is the reason
          this gets opened on a morning when none of it feels worth it. */}
      {(goal.why !== '' || goal.benefits !== '') && (
        <div className="callout">
          {goal.why !== '' && <p>{goal.why}</p>}
          {goal.benefits !== '' && <p className="muted">{goal.benefits}</p>}
        </div>
      )}
      {goal.notes !== '' && <p className="own-note">{goal.notes}</p>}

      <section className="block">
        <h3>Steps</h3>

        {goal.steps.length === 0 && (
          <p className="empty">
            Nothing committed to yet. Draft the path, then add the lines you actually mean to do.
          </p>
        )}

        {open.length > 0 && rows(open)}

        {finished.length > 0 && (
          <details>
            <summary>
              Finished and dropped <span className="count">{finished.length}</span>
            </summary>
            {rows(finished)}
          </details>
        )}
      </section>

      {goal.plan && (
        <PlanPanel
          plan={goal.plan}
          researchedAt={goal.researchedAt}
          taken={new Set(goal.steps.map((step) => step.title.toLowerCase()))}
          onAdd={commit}
          busy={busy === 'steps'}
        />
      )}

      {asking && (
        <FormSheet title="Draft the path" submitLabel="Draft it" onSubmit={draft} onClose={() => setAsking(false)}>
          <label>
            Where you are starting from
            <textarea value={context} onChange={(e) => setContext(e.target.value)} rows={6} maxLength={4000} />
          </label>

          <p className="muted">
            This replaces the drafted plan. The steps you have already committed to are left alone.
          </p>
        </FormSheet>
      )}

      {adding && <StepForm step={null} onSave={addStep} onCancel={() => setAdding(false)} />}
    </article>
  );
}
