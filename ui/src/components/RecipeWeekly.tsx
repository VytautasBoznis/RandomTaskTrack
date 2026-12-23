import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Dices, X } from 'lucide-react';
import { clearWeeklyDish, createDishTask, getWeeklyDish, rerollDish, updateRecipe } from '../api';
import { shortDate } from '../format';
import { useApiError } from '../hooks';
import { href } from '../routes';
import { confirmFirst } from '../ui/confirm';
import Page from '../ui/Page';
import RecipeMeta from './RecipeMeta';
import type { RecipeFamily, RecipeMetaDraft, WeeklyDish } from '../types';

/** Ticked-off shopping lines, per dish. Local: it is a shopping aid, not history. */
const checkedKey = (pickId: string) => `rtt.shopping.${pickId}`;

function loadChecked(pickId: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(checkedKey(pickId)) ?? '[]') as string[];
  } catch {
    return [];
  }
}

export default function RecipeWeekly({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const [dish, setDish] = useState<WeeklyDish | null>(null);
  // Distinct from `dish === null`, which is also the state before the first
  // load has come back. Without this the empty week flashes the spinner.
  const [loaded, setLoaded] = useState(false);
  const [families, setFamilies] = useState<RecipeFamily[]>([]);
  const [familyId, setFamilyId] = useState<number | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [dueOn, setDueOn] = useState('');
  const [busy, setBusy] = useState(false);

  const show = useCallback((next: WeeklyDish | null) => {
    setDish(next);
    setChecked(next === null ? [] : loadChecked(next.pickId));
    setLoaded(true);
  }, []);

  useEffect(() => {
    getWeeklyDish()
      .then((response) => {
        show(response.dish);
        setFamilies(response.families);
      })
      .catch(fail);
  }, [fail, show]);

  async function clear() {
    if (dish === null) {
      return;
    }

    // It bins the cooking task too, so it gets the same confirm every other
    // delete in the app gets.
    const warning = dish.taskId === null
      ? `Cancel "${dish.title}" for this week?`
      : `Cancel "${dish.title}" for this week and take it off the board?`;

    if (!(await confirmFirst(warning, 'Cancel dish'))) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await clearWeeklyDish();
      show(null);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  function toggle(item: string) {
    if (dish === null) {
      return;
    }

    const next = checked.includes(item) ? checked.filter((c) => c !== item) : [...checked, item];

    setChecked(next);
    localStorage.setItem(checkedKey(dish.pickId), JSON.stringify(next));
  }

  async function reroll() {
    setBusy(true);
    setError(null);

    try {
      show(await rerollDish(familyId));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function addToTasks() {
    if (dish === null) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const { task } = await createDishTask(dish.pickId, dueOn === '' ? null : dueOn);
      setDish({ ...dish, taskId: task.id });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function saveMeta(draft: RecipeMetaDraft) {
    if (dish === null) {
      return;
    }

    setError(null);

    try {
      const saved = await updateRecipe(dish.recipeId, draft);
      setDish({ ...dish, rating: saved.rating, notes: saved.notes, tags: saved.tags });
    } catch (e) {
      fail(e);
    }
  }

  const family = (
    <select
      aria-label="Which kitchen"
      value={familyId ?? ''}
      onChange={(e) => setFamilyId(e.target.value === '' ? null : Number(e.target.value))}
    >
      <option value="">Next in rotation</option>
      {families.map((f) => (
        <option key={f.id} value={f.id}>
          {f.name}
        </option>
      ))}
    </select>
  );

  // Nothing on the board. Reached by clearing a dish, or by the rotation coming
  // up empty — either way it is a normal state with three ways out, not an
  // error, and it stays cleared until something is chosen.
  if (dish === null) {
    return (
      <Page
        error={error}
        loading={!loaded}
        actions={
          loaded && (
            <>
              {family}
              <button type="button" disabled={busy} onClick={reroll}>
                <Dices /> {busy ? 'Rolling…' : 'Pick one for me'}
              </button>
            </>
          )
        }
      >
        <section className="card">
          <h2>No dish this week</h2>
          <p>Have one picked for you, or choose it yourself. Neither of these needs any online quota:</p>
          <div className="actions">
            <a className="button ghost" href={href('recipes', 'find')}>
              Find a dish by name
            </a>
            <a className="button ghost" href={href('recipes', 'library')}>
              Look through the library
            </a>
          </div>
        </section>
      </Page>
    );
  }

  const facts = [
    dish.familyName,
    dish.readyMinutes !== null && `${dish.readyMinutes} min`,
    dish.servings !== null && `Serves ${dish.servings}`,
  ].filter(Boolean);

  return (
    <Page
      sub={`Week of ${shortDate(dish.weekOf)}`}
      error={error}
      actions={
        <>
          {family}
          <button type="button" className="ghost" disabled={busy} onClick={reroll}>
            <Dices /> {busy ? 'Rolling…' : 'Reroll'}
          </button>

          {/* Next to Reroll rather than buried in the card: the two ways off a
              dish you did not want belong together, and this one has to be
              findable without scrolling past the recipe to reach it. */}
          <button type="button" className="danger" disabled={busy} onClick={clear}>
            <X /> Cancel dish
          </button>
        </>
      }
    >
      <section className={dish.imageUrl ? 'card dish pictured' : 'card dish'}>
        {dish.imageUrl && <img src={dish.imageUrl} alt="" />}

        <div className="dish-main">
          <h2>{dish.title}</h2>
          <p className="muted">{facts.join(' · ')}</p>

          <div className="actions">
            {dish.taskId === null ? (
              <>
                <label className="inline">
                  Cook on
                  <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
                </label>
                <button type="button" disabled={busy} onClick={addToTasks}>
                  <CalendarPlus /> Add to tasks
                </button>
                <span className="muted">Without a date, the end of this week.</span>
              </>
            ) : (
              <span className="muted">On the board. It shows up under Today when it is due.</span>
            )}
          </div>

          {dish.sourceUrl && (
            <a href={dish.sourceUrl} target="_blank" rel="noreferrer">
              Original recipe
            </a>
          )}
        </div>
      </section>

      <div className="cook">
        <section className="card">
          <h2>
            Shopping list{' '}
            <span className="count">{dish.ingredients.filter((i) => !checked.includes(i.item)).length}</span>
          </h2>

          <ul className="rows">
            {dish.ingredients.map((ingredient) => (
              <li key={ingredient.item}>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={checked.includes(ingredient.item)}
                    onChange={() => toggle(ingredient.item)}
                  />
                  <span className={checked.includes(ingredient.item) ? 'done' : undefined}>{ingredient.item}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>Method</h2>

          <ol className="method">
            {dish.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="card">
          <h2>How was it?</h2>

          {/* Keyed on the recipe so a reroll resets the editor rather than
              carrying the previous dish's half-typed notes over. */}
          <RecipeMeta
            key={dish.recipeId}
            rating={dish.rating}
            notes={dish.notes}
            tags={dish.tags}
            onSave={saveMeta}
          />
        </section>
      </div>
    </Page>
  );
}
