import { Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { askProjectNeeds, deleteProject } from '../api';
import { useBusy, useRunningJob } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import NeedsList from './NeedsList';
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

  useRunningJob<{ project: Project }>({ 'project-needs': 'ask' }, (id) => id === project.id, runAsk, (result) =>
    onChanged(result.project),
  );

  const remove = async () => {
    if (await confirmFirst(`Delete "${project.title}"? Its list goes too. Your gear stays.`)) {
      run('delete', async () => {
        await deleteProject(project.id);
        await onDeleted();
      });
    }
  };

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
        <NeedsList
          needs={project.needs}
          askedAt={project.askedAt}
          model={project.askModel}
          usedFor={project.title}
          gear={gear}
          onNeedChanged={onNeedChanged}
          onGearAdded={onGearAdded}
          fail={fail}
        />
      )}
    </article>
  );
}
