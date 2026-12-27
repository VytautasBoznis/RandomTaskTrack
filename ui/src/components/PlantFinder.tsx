import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { createPlantSearch, getGear, getPlantSearches } from '../api';
import { useApiError } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import { FormSheet } from '../ui/Sheet';
import Split, { Item } from '../ui/Split';
import PlantSearchCard from './PlantSearchCard';
import type { GearItem, Plant, PlantSearch } from '../types';

const LIST = href('plants', 'find');

/** "Low light, safe for cats, trailing": which plants would that be? */
export default function PlantFinder({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [searches, setSearches] = useState<PlantSearch[] | null>(null);
  const [gear, setGear] = useState<GearItem[]>([]);
  const [asking, setAsking] = useState(false);
  const [query, setQuery] = useState('');

  const reload = useCallback(() => getPlantSearches().then(setSearches).catch(fail), [fail]);
  const reloadGear = useCallback(() => getGear().then(setGear).catch(fail), [fail]);

  useEffect(() => {
    reload();
    reloadGear();
  }, [reload, reloadGear]);

  const change = (apply: (search: PlantSearch) => PlantSearch) => {
    setError(null);
    setSearches((current) => (current ?? []).map(apply));
  };

  const changePlant = (id: string | null, apply: (plant: Plant) => Plant) =>
    change((search) => ({ ...search, plants: search.plants.map((plant) => (plant.id === id ? apply(plant) : plant)) }));

  const picked = searches?.find((search) => search.id === item);
  const shown = picked ?? searches?.[0];

  return (
    <Page
      error={error}
      loading={searches === null}
      actions={
        <button type="button" onClick={() => setAsking(true)}>
          <Search /> Find a plant
        </button>
      }
    >
      {shown === undefined ? (
        <p className="empty">
          Nothing here yet. Say what kind of plant you would like, and get a handful to choose from.
        </p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All searches"
          onBack={() => navigate(LIST)}
          list={searches!.map((search) => (
            <Item
              key={search.id}
              href={href('plants', 'find', search.id)}
              active={search === shown}
              title={search.query}
              trail={search.askedAt === null ? 'No answer yet' : `${search.plants.length} found`}
            />
          ))}
        >
          <PlantSearchCard
            key={shown.id}
            search={shown}
            gear={gear}
            onChanged={(saved) => change((search) => (search.id === saved.id ? saved : search))}
            onPlantChanged={(saved) => changePlant(saved.id, () => saved)}
            onNeedChanged={(need) =>
              changePlant(need.plantId, (plant) => ({
                ...plant,
                needs: plant.needs.map((other) => (other.id === need.id ? need : other)),
              }))
            }
            onGearAdded={reloadGear}
            onReload={reload}
            onDeleted={async () => {
              await reload();
              redirect(LIST);
            }}
            fail={fail}
          />
        </Split>
      )}

      {asking && (
        <FormSheet
          title="Find a plant"
          submitLabel="Find"
          disabled={query.trim() === ''}
          onSubmit={async () => {
            const search = await createPlantSearch(query);

            setAsking(false);
            setQuery('');
            await reload();
            navigate(href('plants', 'find', search.id));
          }}
          onClose={() => setAsking(false)}
        >
          <label>
            What are you looking for?
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={4}
              required
              maxLength={1000}
              placeholder="Low light, safe for cats, trailing"
            />
            <small>Where it would stand, what it should look like, how much work it may be.</small>
          </label>

          <p className="muted">
            The AI also goes by the conditions at home and the country in Settings. This takes a minute or two.
          </p>
        </FormSheet>
      )}
    </Page>
  );
}
