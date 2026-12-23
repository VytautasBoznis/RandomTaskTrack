import { createContext, useContext, type ReactNode } from 'react';
import { href } from '../routes';
import type { Section } from '../sections';

/** Which section and view is on screen. Set by App, read by Page. */
export const PageContext = createContext<{ section: Section; viewId: string } | null>(null);

/**
 * The frame every view sits in: what this is, the other views of the same
 * scope, and the actions, always in the same place. Views fill in the rest.
 */
export default function Page({
  title,
  sub,
  actions,
  error,
  loading = false,
  children,
}: {
  /** Defaults to the section's name. */
  title?: string;
  sub?: ReactNode;
  actions?: ReactNode;
  error?: string | null;
  /** Holds the children back until there is something to show. */
  loading?: boolean;
  children?: ReactNode;
}) {
  const { section, viewId } = useContext(PageContext)!;

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-title">
          <h1>{title ?? section.label}</h1>
          {sub && <p>{sub}</p>}
        </div>

        {section.views.length > 1 && (
          <nav className="segments" aria-label={section.label}>
            {section.views.map((view) => (
              <a
                key={view.id}
                href={href(section.id, view.id)}
                aria-current={view.id === viewId ? 'page' : undefined}
              >
                {view.label}
              </a>
            ))}
          </nav>
        )}

        {actions && <div className="page-actions">{actions}</div>}
      </header>

      {error && (
        <p className="error banner" role="alert">
          {error}
        </p>
      )}

      {/* With an error up, a spinner under it would be a lie. */}
      {loading ? !error && <p className="empty">Loading…</p> : children}
    </div>
  );
}
