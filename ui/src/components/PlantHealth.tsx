import { useState } from 'react';
import { MessageSquarePlus, Stethoscope, Trash2 } from 'lucide-react';
import { addPlantHealthCheck, createTreatmentPlan, deletePlantHealthCheck, diagnosePlant } from '../api';
import { shortDate } from '../format';
import { confirmFirst } from '../ui/confirm';
import HealthCheckForm from './HealthCheckForm';
import PlantPhotoImg from './PlantPhotoImg';
import { PlantHealthStatuses } from '../types';
import type { Plant, PlantHealthCheck, PlantHealthDraft, PlantHealthStatus, PlantTreatmentStep } from '../types';

export const HEALTH_LABELS: { id: PlantHealthStatus; label: string; className: string }[] = [
  { id: PlantHealthStatuses.Healthy, label: 'Healthy', className: 'badge' },
  { id: PlantHealthStatuses.Watch, label: 'Keep an eye on it', className: 'badge watch' },
  { id: PlantHealthStatuses.Sick, label: 'Sick', className: 'badge sick' },
];

const TRENDS: Record<string, string> = {
  better: 'Better than last time',
  same: 'No change since last time',
  worse: 'Worse than last time',
};

/** The newest verdict. A comment without one does not change how it is doing. */
export const healthOf = (plant: Plant) => plant.healthChecks.find((check) => check.status !== null)?.status ?? null;

export function HealthBadge({ status }: { status: PlantHealthStatus | null }) {
  const known = HEALTH_LABELS.find((label) => label.id === status);

  return known === undefined ? null : <span className={known.className}>{known.label}</span>;
}

/** Which of the two ways in opened the form. They differ only in what is ticked. */
export type HealthEntry = 'diagnose' | 'comment';

/**
 * The health log: what was noticed, what it looked like, what the AI made of it
 * and what to do. Everything back to the newest diagnosis is on show, and the
 * rest is history.
 */
export default function PlantHealth({
  plant,
  adding,
  onAdding,
  busy,
  run,
  onChanged,
  onReload,
}: {
  plant: Plant;
  /** Held by the card, whose header has a button for it too. */
  adding: HealthEntry | null;
  onAdding: (entry: HealthEntry | null) => void;
  busy: string | null;
  run: (what: string, action: () => Promise<unknown>) => Promise<void>;
  onChanged: (plant: Plant) => void;
  onReload: () => Promise<void>;
}) {
  const checks = plant.healthChecks;
  const diagnosed = checks.findIndex((check) => check.analysis !== null);
  const recent = diagnosed === -1 ? checks : checks.slice(0, diagnosed + 1);
  const earlier = checks.slice(recent.length);

  const diagnose = (checkId: string) => run('diagnose', async () => onChanged(await diagnosePlant(checkId)));

  // Saved first, asked second. The sheet closes once the entry is safe, and a
  // failed answer leaves it there with a button to ask again.
  async function save(draft: PlantHealthDraft, ask: boolean) {
    const saved = await addPlantHealthCheck(plant.id, draft);

    onAdding(null);
    onChanged(saved);

    if (ask) {
      diagnose(saved.healthChecks[0].id);
    }
  }

  const plan = (checkId: string, steps: PlantTreatmentStep[]) =>
    run('treatment', async () => onChanged((await createTreatmentPlan(checkId, steps)).plant));

  const remove = async (check: PlantHealthCheck) => {
    const question = `Delete the check from ${shortDate(check.checkedOn)}? Its photos go too. Tasks already on the board stay.`;

    if (!(await confirmFirst(question))) {
      return;
    }

    run('health', async () => {
      await deletePlantHealthCheck(check.id);
      await onReload();
    });
  };

  const entry = (check: PlantHealthCheck) => (
    <li key={check.id}>
      <header>
        <strong>{shortDate(check.checkedOn)}</strong>
        <HealthBadge status={check.status} />
        {check.analysis && TRENDS[check.analysis.trend] && (
          <span className="muted">{TRENDS[check.analysis.trend]}</span>
        )}
        <button
          type="button"
          className="ghost icon push"
          aria-label={`Delete the check from ${shortDate(check.checkedOn)}`}
          title="Delete"
          disabled={busy !== null}
          onClick={() => remove(check)}
        >
          <Trash2 />
        </button>
      </header>

      {check.comment !== '' && <p className="own-note">{check.comment}</p>}

      {check.photoIds.length > 0 && (
        <div className="stages">
          {check.photoIds.map((photoId, index) => (
            <figure key={photoId}>
              <PlantPhotoImg photoId={photoId} alt={`${shortDate(check.checkedOn)}, photo ${index + 1}`} />
            </figure>
          ))}
        </div>
      )}

      {check.analysis === null && check === checks[0] && check.status !== PlantHealthStatuses.Healthy && (
        <div className="actions">
          <button type="button" disabled={busy !== null} onClick={() => diagnose(check.id)}>
            <Stethoscope /> {busy === 'diagnose' ? 'Working out what is wrong…' : 'Ask what is wrong'}
          </button>
        </div>
      )}

      {check.analysis && (
        <Diagnosis
          check={check}
          current={check === checks[diagnosed]}
          busy={busy}
          onPlan={(steps) => plan(check.id, steps)}
          onAnswer={() => onAdding('diagnose')}
        />
      )}
    </li>
  );

  return (
    <section className="block">
      <header>
        <h3>Health</h3>
        <button type="button" className="ghost" disabled={busy !== null} onClick={() => onAdding('comment')}>
          <MessageSquarePlus /> Add comment
        </button>
      </header>

      {checks.length === 0 ? (
        <p className="empty">
          Nothing logged. If something looks wrong, photograph it with Health check and it tells you what it is and what
          to do.
        </p>
      ) : (
        <ul className="health-log">{recent.map(entry)}</ul>
      )}

      {earlier.length > 0 && (
        <details>
          <summary>Earlier checks ({earlier.length})</summary>
          <ul className="health-log">{earlier.map(entry)}</ul>
        </details>
      )}

      {adding && (
        <HealthCheckForm
          plantName={plant.name}
          askFirst={adding === 'diagnose'}
          onSubmit={save}
          onClose={() => onAdding(null)}
        />
      )}
    </section>
  );
}

function Diagnosis({
  check,
  current,
  busy,
  onPlan,
  onAnswer,
}: {
  check: PlantHealthCheck;
  /** The one being acted on. The ones before it are read, not offered. */
  current: boolean;
  busy: string | null;
  onPlan: (steps: PlantTreatmentStep[]) => void;
  onAnswer: () => void;
}) {
  const analysis = check.analysis!;
  // By position: two sprays can share a title.
  const [skipped, setSkipped] = useState<number[]>([]);

  const offered = current && check.plannedAt === null;
  const chosen = analysis.steps.filter((_, index) => !skipped.includes(index));

  const toggle = (index: number) =>
    setSkipped(skipped.includes(index) ? skipped.filter((other) => other !== index) : [...skipped, index]);

  return (
    <>
      <p>
        <strong>{analysis.diagnosis}</strong>
        {analysis.confidence !== '' && analysis.confidence !== 'high' && (
          <span className="muted"> Best guess, {analysis.confidence} confidence.</span>
        )}
      </p>

      {analysis.explanation && <p>{analysis.explanation}</p>}
      {analysis.evidence && <p className="muted">{analysis.evidence}</p>}

      {analysis.toConfirm && (
        <div className="callout">
          <p>
            <strong>To be sure:</strong> {analysis.toConfirm}
          </p>
          {current && (
            <div className="actions">
              <button type="button" className="ghost" disabled={busy !== null} onClick={onAnswer}>
                Say what you found
              </button>
            </div>
          )}
        </div>
      )}

      {analysis.steps.length > 0 && (
        <div className="offer">
          <p>{check.plannedAt === null ? 'What to do about it' : `What to do about it. The steps you picked went on the board ${shortDate(check.plannedAt)}.`}</p>

          <ul className="rows">
            {analysis.steps.map((step, index) => {
              const text = (
                <span className="grow">
                  {step.title}
                  {step.notes && <small>{step.notes}</small>}
                </span>
              );

              return (
                <li key={index}>
                  {offered ? (
                    <label className="checkbox">
                      <input type="checkbox" checked={!skipped.includes(index)} onChange={() => toggle(index)} />
                      {text}
                    </label>
                  ) : (
                    text
                  )}
                  <span className="muted">{step.dayOffset === 0 ? 'Right away' : `Day ${step.dayOffset}`}</span>
                </li>
              );
            })}
          </ul>

          {offered && (
            <div className="actions">
              <button type="button" disabled={busy !== null || chosen.length === 0} onClick={() => onPlan(chosen)}>
                {busy === 'treatment' ? 'Adding…' : 'Put it on the board'}
              </button>
              <span className="muted">Days count from today.</span>
            </div>
          )}
        </div>
      )}

      {analysis.avoid.length > 0 && (
        <div>
          <strong>Avoid</strong>
          <ul className="bullets">
            {analysis.avoid.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {check.analyzedAt && (
        <p className="muted">
          Diagnosed {shortDate(check.analyzedAt)}
          {check.analysisModel && ` by ${check.analysisModel}`}
        </p>
      )}
    </>
  );
}
