import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getGear, getProjects } from '../api';
import { useApiError } from '../hooks';
import { needsOf } from '../projects';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item } from '../ui/Split';
import ProjectCard from './ProjectCard';
import ProjectForm from './ProjectForm';
import type { GearItem, Need, Project } from '../types';

const LIST = href('gear', 'projects');

function progress(project: Project) {
  const missing = needsOf(project).missing.length;

  return project.askedAt === null ? 'No list yet' : missing === 0 ? 'Have it all' : `${missing} missing`;
}

export default function Projects({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item: route } = useRoute();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [gear, setGear] = useState<GearItem[]>([]);
  const [editing, setEditing] = useState<Project | 'new' | null>(null);

  const reload = useCallback(async () => {
    try {
      const [items, all] = await Promise.all([getGear(), getProjects()]);

      setGear(items);
      setProjects(all);
    } catch (e) {
      fail(e);
    }
  }, [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const change = (id: string, apply: (project: Project) => Project) => {
    setError(null);
    setProjects((current) => (current ?? []).map((project) => (project.id === id ? apply(project) : project)));
  };

  const picked = projects?.find((project) => project.id === route);
  const shown = picked ?? projects?.[0];

  return (
    <Page
      error={error}
      loading={projects === null}
      actions={
        <button type="button" onClick={() => setEditing('new')}>
          <Plus /> New project
        </button>
      }
    >
      {shown === undefined ? (
        <p className="empty">
          Nothing here yet. Say what you want to build, and get a list of what it takes and what you have already.
        </p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All projects"
          onBack={() => navigate(LIST)}
          list={projects!.map((project) => (
            <Item
              key={project.id}
              href={href('gear', 'projects', project.id)}
              active={project === shown}
              title={project.title}
              sub={project.details}
              trail={progress(project)}
            />
          ))}
        >
          <ProjectCard
            key={shown.id}
            project={shown}
            gear={gear}
            onChanged={(saved) => change(saved.id, () => saved)}
            onNeedChanged={(need: Need) =>
              change(shown.id, (project) => ({
                ...project,
                needs: project.needs.map((other) => (other.id === need.id ? need : other)),
              }))
            }
            onGearAdded={async () => setGear(await getGear())}
            onDeleted={async () => {
              await reload();
              redirect(LIST);
            }}
            onEdit={() => setEditing(shown)}
            fail={fail}
          />
        </Split>
      )}

      {editing && (
        <ProjectForm
          project={editing === 'new' ? null : editing}
          onSaved={async (saved) => {
            setEditing(null);
            await reload();
            navigate(href('gear', 'projects', saved.id));
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </Page>
  );
}
