import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { deleteNote, getNotes } from '../api';
import { shortDate } from '../format';
import { useApiError, useBusy } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import { confirmFirst } from '../ui/confirm';
import Page from '../ui/Page';
import Split, { Item } from '../ui/Split';
import Markdown from './Markdown';
import NoteForm from './NoteForm';
import type { Note } from '../types';

/** The first words of the body without the markup, enough to recognise it by. */
const excerpt = (content: string) =>
  content
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>|~]|^\s*[-+] (\[.\] )?|-{3,}/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90);

const LIST = href('notes', 'all');

export default function Notes({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { busy, run } = useBusy(fail, () => setError(null));
  const { item } = useRoute();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [editing, setEditing] = useState<Note | 'new' | null>(null);

  const reload = useCallback(() => getNotes().then(setNotes).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const picked = notes?.find((note) => note.id === item);
  const shown = picked ?? notes?.[0];

  async function onDelete(note: Note) {
    if (await confirmFirst(`Delete "${note.title}"?`)) {
      run('delete', async () => {
        await deleteNote(note.id);
        await reload();
        redirect(LIST);
      });
    }
  }

  return (
    <Page
      error={error}
      loading={notes === null}
      actions={
        <button type="button" onClick={() => setEditing('new')}>
          <Plus /> New note
        </button>
      }
    >
      {shown === undefined ? (
        <p className="empty">No notes yet.</p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All notes"
          onBack={() => navigate(LIST)}
          list={notes!.map((note) => (
            <Item
              key={note.id}
              href={href('notes', 'all', note.id)}
              active={note === shown}
              title={note.title}
              sub={excerpt(note.content)}
              trail={shortDate(note.updatedAt)}
            />
          ))}
        >
          <article className="detail">
            <header className="detail-head">
              <h2>{shown.title}</h2>
              <p className="muted">Edited {new Date(shown.updatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              <div className="actions">
                <button type="button" className="ghost" onClick={() => setEditing(shown)}>
                  <Pencil /> Edit
                </button>
                <button type="button" className="danger" disabled={busy !== null} onClick={() => onDelete(shown)}>
                  <Trash2 /> Delete
                </button>
              </div>
            </header>

            {shown.content.trim() === '' ? <p className="empty">Empty.</p> : <Markdown>{shown.content}</Markdown>}
          </article>
        </Split>
      )}

      {editing && (
        <NoteForm
          note={editing === 'new' ? null : editing}
          onSaved={async (saved) => {
            setEditing(null);
            await reload();
            navigate(href('notes', 'all', saved.id));
          }}
          onCancel={() => setEditing(null)}
        />
      )}
    </Page>
  );
}
