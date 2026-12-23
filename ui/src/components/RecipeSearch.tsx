import { useCallback, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { clearWeeklyDish, saveRecipes, searchRecipes, setWeeklyDish } from '../api';
import { useApiError } from '../hooks';
import Page from '../ui/Page';
import Split, { Item } from '../ui/Split';
import RecipeCatalog from './RecipeCatalog';
import type { RecipeCandidate, RecipeHistoryItem } from '../types';

/**
 * Overriding the rotation: search a dish by name, keep the ones worth keeping,
 * cook one of them this week. The rest stay in the library and turn up under
 * History as "not cooked yet", so nothing found here is wasted.
 */
export default function RecipeSearch({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const [query, setQuery] = useState('');
  // The query the results on screen came from. Paging has to run on this rather
  // than on whatever is half-typed in the box.
  const [submitted, setSubmitted] = useState('');
  const [candidates, setCandidates] = useState<RecipeCandidate[] | null>(null);
  // Whole candidates, not ids: page two replaces the list on screen, and the
  // save has to still know what was ticked on page one.
  const [selected, setSelected] = useState<RecipeCandidate[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [pageSize, setPageSize] = useState(0);
  const [saved, setSaved] = useState<RecipeHistoryItem[]>([]);
  // Which saved dish is now this week's — separate from `busy`, so changing
  // your mind and cooking a different one instead still works.
  const [cooked, setCooked] = useState<string | null>(null);
  // Which result is picked to read: its full ingredients and method.
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** One page of one query. Both the form and the pager come through here. */
  async function run(term: string, at: number) {
    setBusy(true);
    setError(null);

    try {
      const page = await searchRecipes(term, at);

      setCandidates(page.candidates);
      setHasMore(page.hasMore);
      setPageSize(page.pageSize);
      setOffset(at);
      setSubmitted(term);
      // Whatever was open belonged to the page being replaced.
      setOpen(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();

    if (query.trim() === '') {
      return;
    }

    setSaved([]);
    setSelected([]);

    await run(query.trim(), 0);
  }

  function toggle(candidate: RecipeCandidate) {
    setSelected((current) =>
      current.some((c) => c.externalId === candidate.externalId)
        ? current.filter((c) => c.externalId !== candidate.externalId)
        : [...current, candidate],
    );
  }

  async function save() {
    setBusy(true);
    setError(null);

    try {
      setSaved(await saveRecipes(selected));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function cook(recipeId: string) {
    setBusy(true);
    setError(null);

    try {
      await setWeeklyDish(recipeId);
      setCooked(recipeId);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    setBusy(true);
    setError(null);

    try {
      await clearWeeklyDish();
      setCooked(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  // pageSize is 0 until the first response, which is also the only time this is
  // not on screen.
  const pageNumber = pageSize > 0 ? Math.floor(offset / pageSize) + 1 : 1;

  // An import that has just finished changes what a search would return, so
  // clear the old results rather than leaving stale ones on screen.
  const onCatalogLoaded = useCallback(() => {
    setCandidates(null);
    setSelected([]);
  }, []);

  const picked = candidates?.find((c) => c.externalId === open);
  const shown = picked ?? candidates?.[0];
  const isSelected = (candidate: RecipeCandidate) => selected.some((c) => c.externalId === candidate.externalId);

  const list = (
    <>
      <form className="search" onSubmit={search}>
        <input
          type="search"
          aria-label="Search a dish"
          placeholder="Ramen, katsu curry, dal…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <button type="submit" disabled={busy || query.trim() === ''}>
          <Search /> {busy ? 'Looking…' : 'Search'}
        </button>
      </form>

      {saved.length > 0 && (
        <section className="offer">
          <h3>Saved to the library</h3>

          <ul className="rows">
            {saved.map((recipe) => (
              <li key={recipe.recipeId}>
                <span className="grow">
                  {recipe.title}
                  {cooked === recipe.recipeId && <small>Now this week's dish.</small>}
                </span>

                {cooked === recipe.recipeId ? (
                  <button type="button" className="ghost" disabled={busy} onClick={undo}>
                    Undo
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => cook(recipe.recipeId)}>
                    Cook this week
                  </button>
                )}
              </li>
            ))}
          </ul>

          <p className="muted">The ones you do not cook stay in the library, under Not cooked yet.</p>
        </section>
      )}

      {candidates?.length === 0 && <p className="empty">Nothing came back for "{submitted}".</p>}

      {candidates?.map((candidate) => (
        <div key={candidate.externalId} className="pickable">
          <label className="checkbox">
            <input
              type="checkbox"
              aria-label={`Select ${candidate.title}`}
              checked={isSelected(candidate)}
              onChange={() => toggle(candidate)}
            />
          </label>

          {/* The ingredients are the whole point of the second line: the corpus
              has three dishes all called "Chicken Ramen", and nothing else
              tells them apart. */}
          <Item
            active={candidate === shown}
            onPick={() => setOpen(candidate.externalId)}
            title={candidate.title}
            sub={candidate.ingredients
              .slice(0, 6)
              .map((i) => i.item)
              .join(', ')}
          />
        </div>
      ))}

      {/* Selections survive paging, so wandering off page one to look for
          something better costs nothing. */}
      {candidates !== null && candidates.length > 0 && (
        <div className="pager">
          <button
            type="button"
            className="ghost"
            disabled={busy || offset === 0}
            onClick={() => run(submitted, Math.max(0, offset - pageSize))}
          >
            <ChevronLeft /> Previous
          </button>

          <span className="muted">Page {pageNumber}</span>

          <button
            type="button"
            className="ghost"
            disabled={busy || !hasMore}
            onClick={() => run(submitted, offset + pageSize)}
          >
            Next <ChevronRight />
          </button>
        </div>
      )}

      <RecipeCatalog onLoaded={onCatalogLoaded} />
    </>
  );

  return (
    <Page
      error={error}
      actions={
        candidates !== null &&
        candidates.length > 0 && (
          <button type="button" disabled={busy || selected.length === 0} onClick={save}>
            {selected.length === 0 ? 'Tick the ones to save' : `Save ${selected.length} to library`}
          </button>
        )
      }
    >
      <Split
        open={picked !== undefined}
        detailKey={shown?.externalId ?? 'none'}
        backLabel="All results"
        onBack={() => setOpen(null)}
        list={list}
      >
        {shown === undefined ? (
          <p className="empty">Search for a dish to override this week's rotation.</p>
        ) : (
          <article className="detail">
            <header className="detail-head">
              <h2>{shown.title}</h2>

              {/* Joined rather than concatenated: catalog dishes have no time
                  or servings, and the old version left a dangling "·". */}
              <p className="muted">
                {[
                  shown.readyMinutes !== null ? `${shown.readyMinutes} min` : null,
                  shown.servings !== null ? `serves ${shown.servings}` : null,
                  `${shown.ingredients.length} ingredients`,
                  `${shown.steps.length} steps`,
                ]
                  .filter((part) => part !== null)
                  .join(' · ')}
              </p>

              <div className="actions">
                <button type="button" className="ghost" onClick={() => toggle(shown)}>
                  {isSelected(shown) ? <Check /> : <Plus />} {isSelected(shown) ? 'Selected' : 'Select to save'}
                </button>
              </div>
            </header>

            {shown.imageUrl && <img className="dish-image" src={shown.imageUrl} alt="" />}

            <div className="columns">
              <section className="block">
                <h3>Ingredients</h3>
                <ul className="bullets">
                  {shown.ingredients.map((ingredient, index) => (
                    <li key={index}>{ingredient.item}</li>
                  ))}
                </ul>
              </section>

              <section className="block">
                <h3>Method</h3>
                <ol className="method">
                  {shown.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </section>
            </div>
          </article>
        )}
      </Split>
    </Page>
  );
}
