import { useState } from 'react';
import { createTask, updateTask } from '../api';
import { FormSheet } from '../ui/Sheet';
import type { TaskDomain, TaskListItem } from '../types';

export default function TaskForm({
  domains,
  task,
  today,
  onSaved,
  onDelete,
  onCancel,
}: {
  domains: TaskDomain[];
  task: TaskListItem | null;
  today: string;
  onSaved: () => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [domainId, setDomainId] = useState(task?.domainId ?? domains[0]?.id ?? 0);
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [dueOn, setDueOn] = useState(task?.dueOn ?? today);
  // <input type="time"> speaks "HH:mm"; TimeOnly wants "HH:mm:ss".
  const [dueTime, setDueTime] = useState(task?.dueTime?.slice(0, 5) ?? '');

  async function submit() {
    const draft = {
      domainId,
      title,
      // Update reads null as "leave alone", so clearing notes has to send "".
      notes: notes.trim() === '' && task === null ? null : notes.trim(),
      dueOn,
      dueTime: dueTime === '' ? null : `${dueTime}:00`,
    };

    await (task ? updateTask(task.id, draft) : createTask(draft));
    onSaved();
  }

  return (
    <FormSheet
      title={task ? 'Edit task' : 'New task'}
      disabled={domainId === 0}
      onSubmit={submit}
      onClose={onCancel}
      onDelete={onDelete}
    >
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={500} />
      </label>

      <label>
        Domain
        <select value={domainId} onChange={(e) => setDomainId(Number(e.target.value))}>
          {domains.map((domain) => (
            <option key={domain.id} value={domain.id}>
              {domain.name}
            </option>
          ))}
        </select>
      </label>

      <div className="row">
        <label>
          Due date
          <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} required />
        </label>

        <label>
          Time (optional)
          <input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
        </label>
      </div>

      <label>
        Notes
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </label>
    </FormSheet>
  );
}
