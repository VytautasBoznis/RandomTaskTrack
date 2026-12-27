import type { Plant, PlantHarm } from '../types';

const WHO = [
  { key: 'cats', label: 'Cats' },
  { key: 'dogs', label: 'Dogs' },
  { key: 'people', label: 'People' },
] as const;

const SEVERITIES: Record<PlantHarm['severity'], { label: string; className: string }> = {
  none: { label: 'not toxic', className: 'badge' },
  mild: { label: 'mildly harmful', className: 'badge watch' },
  serious: { label: 'harmful', className: 'badge sick' },
  deadly: { label: 'can be deadly', className: 'badge sick' },
  unknown: { label: 'not known', className: 'badge' },
};

/**
 * Who the plant harms and what is odd about it. Always says something about
 * harm, because saying nothing would read as safe.
 */
export default function PlantTraits({ plant, brief = false }: { plant: Plant; brief?: boolean }) {
  const quirks = plant.profile?.quirks ?? [];
  const warnings = (plant.profile ? plant.profile.warnings : plant.suggestion?.warnings) ?? null;
  const known = warnings !== null && WHO.some(({ key }) => warnings[key].severity !== 'unknown');

  return (
    <div className="traits">
      {known ? (
        <ul className={brief ? 'brief' : undefined}>
          {WHO.map(({ key, label }) => {
            const { severity, how } = warnings[key];

            return (
              <li key={key}>
                <span className={SEVERITIES[severity].className}>
                  {label}: {SEVERITIES[severity].label}
                </span>
                {!brief && how !== '' && ` ${how}`}
              </li>
            );
          })}
        </ul>
      ) : warnings === null && plant.profile?.toxicity ? (
        <p>{plant.profile.toxicity}</p>
      ) : (
        <p className="muted">Not known if it harms cats, dogs or people.</p>
      )}

      {quirks.length > 0 && <p>{quirks.map((quirk) => quirk.replace(/\.$/, '')).join('. ')}.</p>}
    </div>
  );
}
