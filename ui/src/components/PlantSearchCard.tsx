import { RefreshCw, Trash2 } from 'lucide-react';
import { answerPlantSearch, deletePlantSearch } from '../api';
import { shortDate } from '../format';
import { useBusy, useRunningJob } from '../hooks';
import { confirmFirst } from '../ui/confirm';
import PlantCandidate from './PlantCandidate';
import type { GearItem, Need, Plant, PlantSearch } from '../types';

export default function PlantSearchCard({
  search,
  gear,
  onChanged,
  onPlantChanged,
  onNeedChanged,
  onGearAdded,
  onReload,
  onDeleted,
  fail,
}: {
  search: PlantSearch;
  gear: GearItem[];
  onChanged: (search: PlantSearch) => void;
  onPlantChanged: (plant: Plant) => void;
  onNeedChanged: (need: Need) => void;
  onGearAdded: () => Promise<void>;
  onReload: () => Promise<void>;
  onDeleted: () => Promise<void>;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);

  useRunningJob<{ search: PlantSearch }>({ 'plant-search': 'ask' }, (id) => id === search.id, run, (result) =>
    onChanged(result.search),
  );

  const remove = async () => {
    if (await confirmFirst('Delete this search and what it found? Plants you added to wanted stay.')) {
      run('delete', async () => {
        await deletePlantSearch(search.id);
        await onDeleted();
      });
    }
  };

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>{search.query}</h2>
        {search.askedAt !== null && (
          <p className="muted">
            Found {shortDate(search.askedAt)}
            {search.model && ` by ${search.model}`}
          </p>
        )}

        <div className="actions">
          {search.askedAt === null && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run('ask', async () => onChanged(await answerPlantSearch(search.id)))}
            >
              <RefreshCw /> {busy === 'ask' ? 'Looking for plants…' : 'Try again'}
            </button>
          )}
          <button type="button" className="danger" disabled={busy !== null} onClick={remove}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {search.askedAt === null ? (
        <p className="empty">
          {busy === 'ask' ? 'This takes a minute or two. You can leave this page.' : 'No answer yet.'}
        </p>
      ) : (
        <ul className="candidates">
          {search.plants.map((plant) => (
            <PlantCandidate
              key={plant.id}
              plant={plant}
              gear={gear}
              onChanged={onPlantChanged}
              onNeedChanged={onNeedChanged}
              onGearAdded={onGearAdded}
              onReload={onReload}
              fail={fail}
            />
          ))}
        </ul>
      )}
    </article>
  );
}
