import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getLearning } from '../api';
import { countdown } from '../format';
import { useApiError } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item, ItemGroup } from '../ui/Split';
import GoalCard, { progressOf } from './GoalCard';
import GoalForm from './GoalForm';
import { GOAL_STATUS_LABELS, TIER_LABELS } from '../types';
import type { LearningGoal } from '../types';

const LIST = href('learning', 'paths');

export default function LearningPaths({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [goals, setGoals] = useState<LearningGoal[] | null>(null);
  const [editing, setEditing] = useState<LearningGoal | 'new' | null>(null);

  // Credentials come back on the same call and are needed here for nothing —
  // their own view reads them itself. Dropping them costs one field.
  const reload = useCallback(
    () => getLearning().then(({ goals: loaded }) => setGoals(loaded)).catch(fail),
    [fail],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  // The write already returned the whole goal. Swapping it in beats re-reading
  // the list: a draft takes the better part of a minute, and the screen should
  // not blank while one path catches up.
  const replace = (saved: LearningGoal) => {
    setError(null);
    setGoals((current) => (current ?? []).map((goal) => (goal.id === saved.id ? saved : goal)));
  };

  async function saved(goal: LearningGoal) {
    setEditing(null);
    setError(null);

    // Not replace(): a new goal is not in the list yet, and a re-tiered one
    // moves, since the list is ordered by tier.
    await reload();
    navigate(href('learning', 'paths', goal.id));
  }

  const picked = goals?.find((goal) => goal.id === item);
  const shown = picked ?? goals?.[0];
  const tiers = [...new Set((goals ?? []).map((goal) => goal.tier))];

  return (
    <Page
      error={error}
      loading={goals === null}
      actions={
        <button type="button" onClick={() => setEditing('new')}>
          <Plus /> Add path
        </button>
      }
    >
      {shown === undefined ? (
        <p className="empty">
          No paths yet. Say where you want to get to and why, and the path gets researched: the phases, the
          certifications worth sitting, what to study with, and projects to build.
        </p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All paths"
          onBack={() => navigate(LIST)}
          list={tiers.map((tier) => (
            <ItemGroup key={tier} title={TIER_LABELS[tier]}>
              {goals!
                .filter((goal) => goal.tier === tier)
                .map((goal) => {
                  const { done, total } = progressOf(goal);

                  return (
                    <Item
                      key={goal.id}
                      href={href('learning', 'paths', goal.id)}
                      active={goal === shown}
                      title={goal.title}
                      sub={
                        <>
                          {total === 0 ? 'Nothing committed to yet' : `${done} of ${total} steps done`}
                          {total > 0 && <progress value={done} max={total} />}
                        </>
                      }
                      trail={
                        goal.status !== 1
                          ? GOAL_STATUS_LABELS[goal.status]
                          : goal.daysUntilTarget !== null && (
                              <span className={goal.daysUntilTarget < 0 ? 'late' : undefined}>
                                {countdown(goal.daysUntilTarget)}
                              </span>
                            )
                      }
                    />
                  );
                })}
            </ItemGroup>
          ))}
        >
          <GoalCard
            key={shown.id}
            goal={shown}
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
        <GoalForm goal={editing === 'new' ? null : editing} onSaved={saved} onCancel={() => setEditing(null)} />
      )}
    </Page>
  );
}
