import { useCallback, useEffect, useState } from 'react';
import { Check, ChevronRight, Sprout } from 'lucide-react';
import { getPlants } from '../api';
import { useApiError, useBusy } from '../hooks';
import { href } from '../routes';
import Page from '../ui/Page';
import PlantCheckIn, { needsCheckIn } from './PlantCheckIn';
import { HealthBadge, healthOf } from './PlantHealth';
import PlantPhotoImg from './PlantPhotoImg';
import PlantTraits from './PlantTraits';
import ScanButton from './ScanButton';
import { PlantHealthStatuses } from '../types';
import type { Plant } from '../types';

/** By where they live, so the list is walked in the order the rooms are. */
const byPlace = (a: Plant, b: Plant) =>
  (a.location ?? '').localeCompare(b.location ?? '') || a.name.localeCompare(b.name);

/**
 * The daily round: every plant that still wants looking at, each with its own
 * confirm. There is deliberately no button for all of them at once.
 */
export default function PlantCheckIns({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const [plants, setPlants] = useState<Plant[] | null>(null);

  const reload = useCallback(() => getPlants().then(setPlants).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const replace = (saved: Plant) =>
    setPlants((current) => (current ?? []).map((plant) => (plant.id === saved.id ? saved : plant)));

  const tracked = (plants ?? []).filter((plant) => plant.checkinsFrom !== null).sort(byPlace);
  const left = tracked.filter(needsCheckIn);
  const done = tracked.filter((plant) => !needsCheckIn(plant));

  return (
    <Page
      sub={tracked.length > 0 && (left.length === 0 ? 'All checked in today' : `${left.length} of ${tracked.length} left today`)}
      error={error}
      loading={plants === null}
      actions={<ScanButton primary fail={fail} />}
    >
      {tracked.length === 0 && (
        <p className="empty">No plant has daily check-ins on. Switch them on with Edit on the plant.</p>
      )}

      {left.length > 0 && (
        <div className="columns">
          {left.map((plant) => (
            <CheckInCard
              key={plant.id}
              plant={plant}
              fail={fail}
              onStart={() => setError(null)}
              onChanged={replace}
              onReload={reload}
            />
          ))}
        </div>
      )}

      {done.length > 0 && (
        <section className="card">
          <h2>
            Done today <span className="count">{done.length}</span>
          </h2>

          <ul className="links">
            {done.map((plant) => (
              <li key={plant.id}>
                <a href={href('plants', 'all', plant.id)}>
                  <Check />
                  <span className="grow">{plant.name}</span>
                  {plant.location && <span className="muted">{plant.location}</span>}
                  <ChevronRight />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}

function CheckInCard({
  plant,
  fail,
  onStart,
  onChanged,
  onReload,
}: {
  plant: Plant;
  fail: (e: unknown) => void;
  onStart: () => void;
  onChanged: (plant: Plant) => void;
  onReload: () => Promise<void>;
}) {
  // Its own, so one plant being saved does not hold up the next.
  const { busy, run } = useBusy(fail, onStart);
  const health = healthOf(plant);

  return (
    <section className="card check-in">
      <a className="check-in-head" href={href('plants', 'all', plant.id)}>
        <span className="thumb">
          {plant.photos.length > 0 ? <PlantPhotoImg photoId={plant.photos[0].id} alt="" /> : <Sprout />}
        </span>
        <span className="grow">
          <strong>{plant.name}</strong>
          {plant.location && <small>{plant.location}</small>}
        </span>
        {health !== PlantHealthStatuses.Healthy && <HealthBadge status={health} />}
        <ChevronRight />
      </a>

      <PlantTraits plant={plant} brief />

      <PlantCheckIn plant={plant} busy={busy} run={run} onChanged={onChanged} onReload={onReload} />
    </section>
  );
}
