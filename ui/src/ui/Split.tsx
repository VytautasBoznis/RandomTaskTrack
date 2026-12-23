import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';

/**
 * A list on the left and the one thing picked from it on the right. This is
 * what keeps a scope with thirty plants the same height as one with three.
 *
 * Where there is no room for both, it is the list until `open`, then the detail
 * with a way back. The widths live in the stylesheet: they are measured against
 * the space this gets, not against the screen.
 */
export default function Split({
  list,
  open,
  detailKey,
  backLabel,
  onBack,
  children,
}: {
  list: ReactNode;
  /** Whether something was picked, as opposed to shown because there is room. */
  open: boolean;
  /** Changes with the item, so the next one starts at its top. */
  detailKey: string;
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className="split" data-open={open}>
      <div className="split-list">{list}</div>

      <div className="split-detail" key={detailKey}>
        <button type="button" className="ghost split-back" onClick={onBack}>
          <ChevronLeft /> {backLabel}
        </button>
        {children}
      </div>
    </div>
  );
}

/** One row of the list. A link where the choice lives in the URL. */
export function Item({
  href,
  onPick,
  active,
  lead,
  title,
  sub,
  trail,
}: {
  href?: string;
  onPick?: () => void;
  active: boolean;
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  trail?: ReactNode;
}) {
  const body = (
    <>
      {lead}
      <span className="item-main">
        <span className="item-title">{title}</span>
        {sub && <span className="item-sub">{sub}</span>}
      </span>
      {trail && <span className="item-trail">{trail}</span>}
    </>
  );

  return href !== undefined ? (
    <a className="item" href={href} aria-current={active || undefined}>
      {body}
    </a>
  ) : (
    <button type="button" className="item" aria-current={active || undefined} onClick={onPick}>
      {body}
    </button>
  );
}

/** The heading over a run of items, with the button that adds one to it. */
export function ItemGroup({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="item-group">
      <header>
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
