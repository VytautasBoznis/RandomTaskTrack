import { useCallback, useEffect, useState } from 'react';
import { ChefHat, Search } from 'lucide-react';
import { clearWeeklyDish, getRecipeHistory, setWeeklyDish, updateRecipe } from '../api';
import { shortDate } from '../format';
import { useApiError } from '../hooks';
import { href, navigate, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item } from '../ui/Split';
import RecipeMeta from './RecipeMeta';
import { NOT_PICKED } from '../types';
import type { RecipeHistoryItem, RecipeMetaDraft } from '../types';

/** null is "everything", which is also the only place this week's dish shows. */
const FILTERS: { label: string; cooked: boolean | null }[] = [
  { label: 'All', cooked: null },
  { label: 'Cooked', cooked: true },
  { label: 'Not cooked', cooked: false },
];

const parseTags = (value: string) =>
  value
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag !== '');

const LIST = href('recipes', 'library');

export default function RecipeHistory({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [entries, setEntries] = useState<RecipeHistoryItem[] | null>(null);
  const [search, setSearch] = useState('');
  const [tags, setTags] = useState('');
  const [cooking, setCooking] = useState<string | null>(null);
  // Which dish this visit put on the board. The reload takes its "Cook this
  // week" away, so without this a misclick has nothing left to click.
  const [justCooked, setJustCooked] = useState<string | null>(null);

  // The text filters are applied on submit rather than per keystroke: this is a
  // wall tablet, and every keystroke would be a round trip.
  const [applied, setApplied] = useState({ search: '', tags: [] as string[], cooked: null as boolean | null });

  const reload = useCallback(() => {
    getRecipeHistory(applied.search, applied.tags, applied.cooked).then(setEntries).catch(fail);
  }, [applied, fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    setApplied({ ...applied, search: search.trim(), tags: parseTags(tags) });
  }

  async function saveMeta(recipeId: string, draft: RecipeMetaDraft) {
    setError(null);

    try {
      const updated = await updateRecipe(recipeId, draft);

      setEntries((current) =>
        (current ?? []).map((entry) => (entry.recipeId === recipeId ? updated : entry)),
      );
    } catch (e) {
      fail(e);
    }
  }

  async function cook(recipeId: string) {
    setCooking(recipeId);
    setError(null);

    try {
      await setWeeklyDish(recipeId);
      setJustCooked(recipeId);

      // Under "Not cooked" it would vanish from the list, and the Undo with it.
      if (applied.cooked === false) {
        setApplied({ ...applied, cooked: null });
      } else {
        reload();
      }
    } catch (e) {
      fail(e);
    } finally {
      setCooking(null);
    }
  }

  async function undo(recipeId: string) {
    setCooking(recipeId);
    setError(null);

    try {
      await clearWeeklyDish();
      setJustCooked(null);
      reload();
    } catch (e) {
      fail(e);
    } finally {
      setCooking(null);
    }
  }

  const picked = entries?.find((entry) => entry.recipeId === item);
  const shown = picked ?? entries?.[0];

  const list = (
    <>
      <form className="search" onSubmit={apply}>
        <input
          type="search"
          aria-label="Search title or notes"
          placeholder="Title or notes"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <input
          type="text"
          aria-label="Tags, comma separated"
          placeholder="Tags: quick, one pot"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />

        <button type="submit">
          <Search /> Filter
        </button>
      </form>

      <div className="segments">
        {FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={filter.cooked === applied.cooked}
            onClick={() => setApplied({ ...applied, cooked: filter.cooked })}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {entries?.length === 0 && <p className="empty">Nothing matches. Dishes land here once their week is over.</p>}

      {entries?.map((entry) => (
        <Item
          key={entry.recipeId}
          href={href('recipes', 'library', entry.recipeId)}
          active={entry === shown}
          title={entry.title}
          sub={[
            entry.familyName,
            entry.weekOf === null ? 'Not cooked yet' : `Week of ${shortDate(entry.weekOf)}`,
            entry.tags.includes(NOT_PICKED) && 'Not in rotation',
          ]
            .filter(Boolean)
            .join(' · ')}
          trail={
            entry.rating !== null && (
              <span className="stars-read" aria-label={`${entry.rating} out of 5`}>
                {'★'.repeat(entry.rating)}
              </span>
            )
          }
        />
      ))}
    </>
  );

  return (
    <Page error={error} loading={entries === null}>
      <Split
        open={picked !== undefined}
        detailKey={shown?.recipeId ?? 'none'}
        backLabel="The library"
        onBack={() => navigate(LIST)}
        list={list}
      >
        {shown === undefined ? (
          <p className="empty">Pick a dish to rate it or cook it again.</p>
        ) : (
          <article className="detail">
            <header className="detail-head">
              <h2>{shown.title}</h2>

              <p className="muted">
                {[
                  shown.familyName,
                  shown.readyMinutes !== null && `${shown.readyMinutes} min`,
                  shown.servings !== null && `Serves ${shown.servings}`,
                  shown.weekOf === null ? 'Not cooked yet' : `Week of ${shortDate(shown.weekOf)}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>

              <div className="actions">
                {shown.weekOf === null && (
                  <button type="button" disabled={cooking !== null} onClick={() => cook(shown.recipeId)}>
                    <ChefHat /> Cook this week
                  </button>
                )}

                {justCooked === shown.recipeId && (
                  <>
                    <span>Now this week's dish.</span>
                    <button
                      type="button"
                      className="ghost"
                      disabled={cooking !== null}
                      onClick={() => undo(shown.recipeId)}
                    >
                      Undo
                    </button>
                  </>
                )}

                {shown.sourceUrl && (
                  <a className="button ghost" href={shown.sourceUrl} target="_blank" rel="noreferrer">
                    Original recipe
                  </a>
                )}
              </div>
            </header>

            <RecipeMeta
              key={shown.recipeId}
              rating={shown.rating}
              notes={shown.notes}
              tags={shown.tags}
              onSave={(draft) => saveMeta(shown.recipeId, draft)}
            />
          </article>
        )}
      </Split>
    </Page>
  );
}
