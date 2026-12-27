import { useCallback, useEffect, useState } from 'react';
import { Plus, Sprout } from 'lucide-react';
import { getGear, getPlants, jobResult } from '../api';
import { dayLabel, lateBy, todayIso } from '../format';
import { useApiError } from '../hooks';
import { labelOfItem } from '../labels';
import { needsProgress } from '../projects';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item, ItemGroup } from '../ui/Split';
import PlantCard from './PlantCard';
import { needsCheckIn } from './PlantCheckIn';
import PlantForm from './PlantForm';
import PlantFromLabel from './PlantFromLabel';
import { HealthBadge, healthOf } from './PlantHealth';
import PlantPhotoImg from './PlantPhotoImg';
import ScanButton from './ScanButton';
import { PlantHealthStatuses, PlantKinds } from '../types';
import type { AiJob, GearItem, Plant } from '../types';

const LIST = href('plants', 'all');

export default function Plants({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [plants, setPlants] = useState<Plant[] | null>(null);
  const [gear, setGear] = useState<GearItem[]>([]);
  const [editing, setEditing] = useState<Plant | 'new' | null>(null);

  const reload = useCallback(() => getPlants().then(setPlants).catch(fail), [fail]);

  // Apart from the plants: finishing care re-reads those, and gear stays as it is.
  const reloadGear = useCallback(() => getGear().then(setGear).catch(fail), [fail]);

  useEffect(() => {
    reload();
    reloadGear();
  }, [reload, reloadGear]);

  // The write already returned the whole plant. Swapping it in beats re-reading
  // the list: a lookup takes seconds, and the screen should not blank while one
  // plant catches up.
  const replace = (saved: Plant) => {
    setError(null);
    setPlants((current) => (current ?? []).map((plant) => (plant.id === saved.id ? saved : plant)));
  };

  async function saved(plant: Plant, lookup: AiJob | null) {
    setEditing(null);
    setError(null);

    // Not replace(): a new plant is not in the list yet, and a renamed one
    // moves, since the list is alphabetical.
    await reload();
    navigate(href('plants', 'all', plant.id));

    // The card follows it too, but only if it is still going by the time the
    // card is there. Without an API key it has failed long before.
    if (lookup) {
      jobResult<{ plant: Plant }>(lookup)
        .then((found) => replace(found.plant))
        .catch(fail);
    }
  }

  const label = labelOfItem(item);
  const picked = plants?.find((plant) => plant.id === item);
  const owned = (plants ?? []).filter((plant) => plant.kind !== PlantKinds.Wanted);
  const wanted = (plants ?? []).filter((plant) => plant.kind === PlantKinds.Wanted);
  const shown = picked ?? owned[0] ?? wanted[0];
  const today = todayIso();

  const row = (plant: Plant) => {
    // Soonest first from the server, so the first is the one that matters.
    const next = plant.tasks[0];
    const health = healthOf(plant);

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
        title={
          <>
            {plant.name}
            {/* Only trouble is worth a mark in the list. */}
            {health !== PlantHealthStatuses.Healthy && <HealthBadge status={health} />}
          </>
        }
        sub={[plant.kind === PlantKinds.SeedPacket && 'Seed packet', plant.location].filter(Boolean).join(', ')}
        trail={
          plant.kind === PlantKinds.Wanted ? (
            needsProgress(plant.needs, plant.needsAskedAt)
          ) : (
            next && (
              <span className={next.dueOn < today ? 'late' : undefined}>
                {next.dueOn < today ? lateBy(next.dueOn, today) : dayLabel(next.dueOn, today)}
              </span>
            )
          )
        }
      />
    );
  };

  return (
    <Page
      error={error}
      loading={plants === null}
      actions={
        <>
          <ScanButton fail={fail} />
          <button type="button" onClick={() => setEditing('new')}>
            <Plus /> Add plant
          </button>
        </>
      }
    >
      {label !== null ? (
        <PlantFromLabel
          key={item}
          label={label}
          plants={plants ?? []}
          onFound={async (id) => {
            // The tablet may have been on this screen since yesterday.
            await reload();
            redirect(href('plants', 'all', id));
          }}
          onSaved={saved}
          onCancel={() => redirect(LIST)}
          fail={fail}
        />
      ) : shown === undefined ? (
        <p className="empty">
          No plants yet. Photograph a plant or a seed packet, and it gets looked up: what it is, and what it needs.
        </p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All plants"
          onBack={() => navigate(LIST)}
          list={
            wanted.length === 0 ? (
              owned.map(row)
            ) : (
              <>
                {owned.length > 0 && <ItemGroup title="Yours">{owned.map(row)}</ItemGroup>}
                <ItemGroup title="Wanted">{wanted.map(row)}</ItemGroup>
              </>
            )
          }
        >
          <PlantCard
            key={shown.id}
            plant={shown}
            left={plants!.filter(needsCheckIn).length}
            gear={gear}
            onChanged={replace}
            onNeedChanged={(need) => {
              setError(null);
              setPlants((current) =>
                (current ?? []).map((plant) =>
                  plant.id === need.plantId
                    ? { ...plant, needs: plant.needs.map((other) => (other.id === need.id ? need : other)) }
                    : plant,
                ),
              );
            }}
            onReload={reload}
            onGearAdded={reloadGear}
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
