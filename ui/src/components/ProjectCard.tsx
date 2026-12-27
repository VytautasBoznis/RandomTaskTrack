import { useState, type ReactNode } from 'react';
import { Check, Pencil, RefreshCw, Trash2, Undo2, Wrench, X } from 'lucide-react';
import { askProjectNeeds, correctNeed, deleteProject, fulfilNeed } from '../api';
import { money, shortDate } from '../format';
import { gearName } from '../gear';
import { useBusy, useRunningJob } from '../hooks';
import { needToGear, needsOf } from '../projects';
import { href } from '../routes';
import { confirmFirst } from '../ui/confirm';
import GearForm from './GearForm';
import GearPicker from './GearPicker';
import type { GearItem, Need, Project } from '../types';

export default function ProjectCard({
  project,
  gear,
  onChanged,
  onNeedChanged,
  onGearAdded,
  onDeleted,
  onEdit,
  fail,
}: {
  project: Project;
  gear: GearItem[];
  onChanged: (project: Project) => void;
  onNeedChanged: (need: Need) => void;
  onGearAdded: () => Promise<void>;
  onDeleted: () => Promise<void>;
  onEdit: () => void;
  fail: (e: unknown) => void;
}) {
  // Apart, because the list can be corrected while the AI is still thinking.
  const { busy: asking, run: runAsk } = useBusy(fail);
  const { busy, run } = useBusy(fail);
  const [getting, setGetting] = useState<Need | null>(null);
  const [picking, setPicking] = useState<Need | null>(null);

  useRunningJob<{ project: Project }>({ 'project-needs': 'ask' }, (id) => id === project.id, runAsk, (result) =>
    onChanged(result.project),
  );

  const { missing, have, optional, notNeeded } = needsOf(project);

  const correct = (need: Need, change: { gearId: string | null; notNeeded: boolean }) =>
    run(need.id, async () => onNeedChanged(await correctNeed(need.id, change)));

  const remove = async () => {
    if (await confirmFirst(`Delete "${project.title}"? Its list goes too. Your gear stays.`)) {
      run('delete', async () => {
        await deleteProject(project.id);
        await onDeleted();
      });
    }
  };

  const row = (need: Need, buttons: ReactNode) => {
    const item = gear.find((other) => other.id === need.gearId);
    const elsewhere = item !== undefined && item.usedFor !== '' && item.usedFor !== project.title;

    return (
      <li key={need.id}>
        <div className="grow">
          <strong>{need.name}</strong>
          <span className="muted">
            {[need.quantity, item === undefined && need.price !== null && `about ${money(need.price, 'EUR', 0)}`]
              .filter(Boolean)
              .map((fact) => ` · ${fact}`)}
          </span>
          {need.specs !== '' && <p>{need.specs}</p>}
          {item !== undefined && (
            <p>
              You have <a href={href('gear', 'all', item.id)}>{gearName(item)}</a>
              {elsewhere && <span className="badge watch">Already used for {item.usedFor}</span>}
            </p>
          )}
          {need.note !== '' && <p>{need.note}</p>}
          {need.why !== '' && <small>{need.why}</small>}
        </div>

        <div className="row-actions">{buttons}</div>
      </li>
    );
  };

  const toGet = (need: Need) =>
    row(
      need,
      <>
        <button type="button" disabled={busy !== null} onClick={() => setGetting(need)}>
          <Check /> Got it
        </button>
        {gear.length > 0 && (
          <button type="button" className="ghost" disabled={busy !== null} onClick={() => setPicking(need)}>
            <Wrench /> Pick from gear
          </button>
        )}
        <button
          type="button"
          className="ghost"
          disabled={busy !== null}
          onClick={() => correct(need, { gearId: null, notNeeded: true })}
        >
          <X /> Not needed
        </button>
      </>,
    );

  const unpriced = missing.filter((need) => need.price === null).length;
  const total = missing.reduce((sum, need) => sum + (need.price ?? 0), 0);

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>{project.title}</h2>
        {project.details !== '' && <p className="muted">{project.details}</p>}

        <div className="actions">
          <button
            type="button"
            className={project.askedAt === null ? undefined : 'ghost'}
            disabled={asking !== null}
            onClick={() => runAsk('ask', async () => onChanged(await askProjectNeeds(project.id)))}
          >
            <RefreshCw />
            {asking ? 'Working out what it takes…' : project.askedAt === null ? 'Ask what it takes' : 'Ask again'}
          </button>
          <button type="button" className="ghost" onClick={onEdit}>
            <Pencil /> Edit
          </button>
          <button type="button" className="danger" disabled={asking !== null || busy !== null} onClick={remove}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {project.askedAt === null && !asking && <p className="empty">No list yet. The AI has not answered.</p>}

      {project.summary !== '' && (
        <section className="block">
          <h3>How to build it</h3>
          <p>{project.summary}</p>
        </section>
      )}

      {project.askedAt !== null && (
        <section className="block">
          <h3>
            Still missing <span className="count">{missing.length}</span>
          </h3>

          {missing.length === 0 ? (
            <p className="muted">You have everything it takes.</p>
          ) : (
            <>
              {total > 0 && (
                <p>
                  About {money(total, 'EUR', 0)} in all
                  {unpriced > 0 && `, not counting ${unpriced} without a price`}.
                </p>
              )}
              <ul className="rows needs">{missing.map(toGet)}</ul>
            </>
          )}
        </section>
      )}

      {have.length > 0 && (
        <section className="block">
          <h3>
            You have <span className="count">{have.length}</span>
          </h3>
          <ul className="rows needs">
            {have.map((need) =>
              row(
                need,
                <button
                  type="button"
                  className="ghost"
                  disabled={busy !== null}
                  onClick={() => correct(need, { gearId: null, notNeeded: false })}
                >
                  <X /> Not this one
                </button>,
              ),
            )}
          </ul>
        </section>
      )}

      {optional.length > 0 && (
        <section className="block">
          <h3>
            Optional <span className="count">{optional.length}</span>
          </h3>
          <ul className="rows needs">{optional.map(toGet)}</ul>
        </section>
      )}

      {notNeeded.length > 0 && (
        <details>
          <summary>
            Not needed <span className="count">{notNeeded.length}</span>
          </summary>
          <ul className="rows needs">
            {notNeeded.map((need) =>
              row(
                need,
                <button
                  type="button"
                  className="ghost"
                  disabled={busy !== null}
                  onClick={() => correct(need, { gearId: need.gearId, notNeeded: false })}
                >
                  <Undo2 /> Put it back
                </button>,
              ),
            )}
          </ul>
        </details>
      )}

      {project.askedAt !== null && (
        <p className="muted">
          Asked {shortDate(project.askedAt)}
          {project.askModel && `, answered by ${project.askModel}`}. Prices are rough. What you changed stays when you
          ask again.
        </p>
      )}

      {getting && (
        <GearForm
          item={null}
          suggested={needToGear(getting, project)}
          onSave={async (draft) => {
            const need = await fulfilNeed(getting.id, draft);

            await onGearAdded();
            onNeedChanged(need);
            setGetting(null);
          }}
          onCancel={() => setGetting(null)}
        />
      )}

      {picking && (
        <GearPicker
          title={`Pick from gear: ${picking.name}`}
          gear={gear}
          onPick={(item) => {
            setPicking(null);
            correct(picking, { gearId: item.id, notNeeded: false });
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </article>
  );
}
