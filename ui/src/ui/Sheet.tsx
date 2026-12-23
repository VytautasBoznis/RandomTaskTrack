import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';

/**
 * A panel over the current screen. Every form opens in one, so it is always in
 * view: a form at the top of a page is invisible to somebody who pressed Edit
 * three screens down.
 *
 * A native modal dialog, which brings the focus trap and Escape with it. A tap
 * on the backdrop does nothing on purpose — it would throw away what was typed.
 */
export default function Sheet({
  title,
  wide = false,
  onClose,
  children,
}: {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;

    dialog.showModal();

    // Straight into the first field with a mouse and keyboard. On a tablet that
    // would throw the on-screen keyboard over the form before it has been read.
    const field = dialog.querySelector<HTMLElement>('.sheet-body :is(input, select, textarea)');

    if (field !== null && window.matchMedia('(pointer: fine)').matches) {
      field.focus();
    } else {
      dialog.focus();
    }

    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={wide ? 'sheet wide' : 'sheet'}
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(e) => {
        // A file input's picker fires cancel too, and it bubbles.
        if (e.target === ref.current) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <header className="sheet-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="ghost icon" aria-label="Close" onClick={onClose}>
          <X />
        </button>
      </header>

      {children}
    </dialog>
  );
}

/**
 * The form every add and edit goes through. `onSubmit` throwing is how a form
 * says it failed: the message shows beside the buttons and nothing typed is
 * lost. On success the caller unmounts it.
 */
export function FormSheet({
  title,
  wide,
  submitLabel = 'Save',
  busyLabel = 'Saving…',
  disabled = false,
  onSubmit,
  onClose,
  onDelete,
  deleteLabel = 'Delete',
  children,
}: {
  title: string;
  wide?: boolean;
  submitLabel?: string;
  busyLabel?: string;
  disabled?: boolean;
  onSubmit: () => Promise<unknown>;
  onClose: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await onSubmit();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title={title} wide={wide} onClose={onClose}>
      <form className="sheet-form" onSubmit={submit}>
        <div className="sheet-body">{children}</div>

        <footer className="sheet-foot">
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy || disabled}>
            {busy ? busyLabel : submitLabel}
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>

          {onDelete && (
            <button type="button" className="danger push" disabled={busy} onClick={onDelete}>
              {deleteLabel}
            </button>
          )}
        </footer>
      </form>
    </Sheet>
  );
}
