import { useState } from 'react';
import { createProject, updateProject } from '../api';
import { FormSheet } from '../ui/Sheet';
import type { Project } from '../types';

export default function ProjectForm({
  project,
  onSaved,
  onCancel,
}: {
  project: Project | null;
  onSaved: (saved: Project) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(project?.title ?? '');
  const [details, setDetails] = useState(project?.details ?? '');

  async function submit() {
    const draft = { title, details };

    onSaved(await (project ? updateProject(project.id, draft) : createProject(draft)));
  }

  return (
    <FormSheet
      title={project ? 'Edit project' : 'New project'}
      submitLabel={project ? 'Save' : 'Save and ask'}
      disabled={title.trim() === ''}
      onSubmit={submit}
      onClose={onCancel}
    >
      <label>
        What do you want to build?
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={200}
          placeholder="Automatic watering for the balcony"
        />
      </label>

      <label>
        Details
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={5}
          maxLength={4000}
          placeholder="Eight pots, no tap outside, away for two weeks at most. Under €80."
        />
        <small>Size, budget, what you have decided already. The more it says, the less the AI has to guess.</small>
      </label>

      <p className="muted">
        {project
          ? 'The list stays as it is until you ask again.'
          : 'The AI lists what it takes and checks that against your gear. That takes a minute or two.'}
      </p>
    </FormSheet>
  );
}
