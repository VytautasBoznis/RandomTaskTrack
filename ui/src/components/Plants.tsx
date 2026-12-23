import { useCallback, useEffect, useState } from 'react';
import { Plus, Sprout } from 'lucide-react';
import { getPlants } from '../api';
import { dayLabel, lateBy, todayIso } from '../format';
import { useApiError } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item } from '../ui/Split';
import PlantCard from './PlantCard';
import PlantForm from './PlantForm';
import PlantPhotoImg from './PlantPhotoImg';
import { PlantKinds } from '../types';
import type { Plant } from '../types';

const LIST = href('plants', 'all');

export default function Plants({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [plants, setPlants] = useState<Plant[] | null>(null);
  const [editing, setEditing] = useState<Plant | 'new' | null>(null);
  // A lookup that failed is not an error the section is in — the plant is there
  // and can be retried — so it says so once and gets out of the way.
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(() => getPlants().then(setPlants).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  // The write already returned the whole plant. Swapping it in beats re-reading
  // the list: a lookup takes seconds, and the screen should not blank while one
  // plant catches up.
  const replace = (saved: Plant) => {
    setError(null);
    setNotice(null);
    setPlants((current) => (current ?? []).map((plant) => (plant.id === saved.id ? saved : plant)));
  };

  async function saved(plant: Plant, researchError: string | null) {
    setEditing(null);
    setNotice(researchError === null ? null : `Added "${plant.name}", but the lookup failed: ${researchError}`);
    setError(null);

    // Not replace(): a new plant is not in the list yet, and a renamed one
    // moves, since the list is alphabetical.
    await reload();
    navigate(href('plants', 'all', plant.id));
  }

  const picked = plants?.find((plant) => plant.id === item);
  const shown = picked ?? plants?.[0];
  const today = todayIso();

  return (
    <Page
      error={error ?? notice}
      loading={plants === null}
      actions={
        <button type="button" onClick={() => setEditing('new')}>
          <Plus /> Add plant
        </button>
      }
    >
      {shown === undefined ? (
        <p className="empty">
          No plants yet. Photograph a plant or a seed packet, and it gets looked up: what it is, and what it needs.
        </p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All plants"
          onBack={() => navigate(LIST)}
          list={plants!.map((plant) => {
            // Soonest first from the server, so the first is the one that matters.
            const next = plant.tasks[0];

            return (
              <Item
                key={plant.id}
                href={href('plants', 'all', plant.id)}
                active={plant === shown}
                lead={
                  <span className="thumb">
                    {plant.photos.length > 0 ? <PlantPhotoImg photoId={plant.photos[0].id} alt="" /> : <Sprout />}
                  </span>
                }
                title={plant.name}
                sub={[plant.kind === PlantKinds.SeedPacket && 'Seed packet', plant.location].filter(Boolean).join(', ')}
                trail={
                  next && (
                    <span className={next.dueOn < today ? 'late' : undefined}>
                      {next.dueOn < today ? lateBy(next.dueOn, today) : dayLabel(next.dueOn, today)}
                    </span>
                  )
                }
              />
            );
          })}
        >
          <PlantCard
            key={shown.id}
            plant={shown}
            onChanged={replace}
            onReload={reload}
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
        <PlantForm plant={editing === 'new' ? null : editing} onSaved={saved} onCancel={() => setEditing(null)} />
      )}
    </Page>
  );
}
