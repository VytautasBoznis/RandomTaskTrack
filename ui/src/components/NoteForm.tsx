import { useState } from 'react';
import { createNote, updateNote } from '../api';
import { FormSheet } from '../ui/Sheet';
import type { Note } from '../types';

export default function NoteForm({
  note,
  onSaved,
  onCancel,
}: {
  note: Note | null;
  onSaved: (saved: Note) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(note?.title ?? '');
  const [content, setContent] = useState(note?.content ?? '');

  async function submit() {
    // Both fields always go, so emptying a note's body actually empties it —
    // null is what the server reads as "leave alone".
    const draft = { title: title.trim(), content };

    const { note: saved } = await (note ? updateNote(note.id, draft) : createNote(draft));

    onSaved(saved);
  }

  return (
    <FormSheet title={note ? 'Edit note' : 'New note'} wide onSubmit={submit} onClose={onCancel}>
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={500} />
      </label>

      <label className="fill">
        Body
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={12} />
        <small>
          Markdown: **bold**, # headings, - lists, [text](https://example.com). Bare links become links too.
        </small>
      </label>
    </FormSheet>
  );
}
