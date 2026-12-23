import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getLearning } from '../api';
import { countdown } from '../format';
import { useApiError } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item, ItemGroup } from '../ui/Split';
import CredentialCard from './CredentialCard';
import CredentialForm from './CredentialForm';
import { RenewalKinds } from '../types';
import type { HeldCredential, LearningGoal } from '../types';

const LIST = href('learning', 'credentials');

// Three groups, because a permanent credential is not a quiet expiring one and
// should never be read as "expires: never checked". The server sorts by expiry
// already, so each group keeps that order.
const GROUPS = [
  { title: 'On a clock', kind: RenewalKinds.Expires },
  { title: 'Renewal not checked', kind: RenewalKinds.Unknown },
  { title: 'Permanent', kind: RenewalKinds.Permanent },
];

export default function Credentials({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [credentials, setCredentials] = useState<HeldCredential[] | null>(null);
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [editing, setEditing] = useState<HeldCredential | 'new' | null>(null);

  const reload = useCallback(
    () =>
      getLearning()
        .then((overview) => {
          setCredentials(overview.credentials);
          setGoals(overview.goals);
        })
        .catch(fail),
    [fail],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  const replace = (saved: HeldCredential) => {
    setError(null);
    setCredentials((current) => (current ?? []).map((held) => (held.id === saved.id ? saved : held)));
  };

  async function saved(credential: HeldCredential) {
    setEditing(null);
    setError(null);

    // Not replace(): a new credential is not in the list, and one whose expiry
    // moved sorts somewhere else.
    await reload();
    navigate(href('learning', 'credentials', credential.id));
  }

  const groups = GROUPS.map((group) => ({
    ...group,
    items: (credentials ?? []).filter((held) => held.renewalKind === group.kind),
  })).filter((group) => group.items.length > 0);

  const picked = credentials?.find((held) => held.id === item);
  const shown = picked ?? groups[0]?.items[0];

  return (
    <Page
      error={error}
      loading={credentials === null}
      actions={
        <button type="button" onClick={() => setEditing('new')}>
          <Plus /> Add credential
        </button>
      }
    >
      {shown === undefined ? (
        <p className="empty">
          Nothing recorded yet. Renewal rules differ by issuer and change over time, so they get looked up per
          credential rather than assumed.
        </p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All credentials"
          onBack={() => navigate(LIST)}
          list={groups.map((group) => (
            <ItemGroup key={group.title} title={group.title}>
              {group.items.map((held) => (
                <Item
                  key={held.id}
                  href={href('learning', 'credentials', held.id)}
                  active={held === shown}
                  title={held.name}
                  sub={held.issuer}
                  trail={
                    held.daysUntilExpiry !== null && (
                      <span className={held.isRenewable || held.daysUntilExpiry < 0 ? 'late' : undefined}>
                        {countdown(held.daysUntilExpiry)}
                      </span>
                    )
                  }
                />
              ))}
            </ItemGroup>
          ))}
        >
          <CredentialCard
            key={shown.id}
            credential={shown}
            goals={goals}
            onChanged={replace}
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
        <CredentialForm
          credential={editing === 'new' ? null : editing}
          goals={goals}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}
    </Page>
  );
}
