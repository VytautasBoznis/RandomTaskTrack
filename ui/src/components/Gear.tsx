import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import { createGear, getGear, updateGearItem } from '../api';
import { GEAR_KINDS, gearName, gearQuantity, isLow, matchesGear } from '../gear';
import { useApiError } from '../hooks';
import { href, navigate, redirect, useRoute } from '../routes';
import Page from '../ui/Page';
import Split, { Item, ItemGroup } from '../ui/Split';
import GearCard from './GearCard';
import GearForm from './GearForm';
import GearPaste from './GearPaste';
import type { GearItem } from '../types';

const LIST = href('gear', 'all');

export default function Gear({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { item: route } = useRoute();
  const [gear, setGear] = useState<GearItem[] | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<GearItem | 'new' | null>(null);
  const [pasting, setPasting] = useState(false);

  const reload = useCallback(() => getGear().then(setGear).catch(fail), [fail]);

  useEffect(() => {
    reload();
  }, [reload]);

  const replace = (saved: GearItem) => {
    setError(null);
    setGear((current) => (current ?? []).map((item) => (item.id === saved.id ? saved : item)));
  };

  // What is running low is moved to the top rather than listed twice.
  const found = (gear ?? []).filter((item) => matchesGear(item, search));
  const groups = [
    { title: 'Running low', items: found.filter(isLow) },
    ...GEAR_KINDS.map((kind) => ({
      title: kind.plural,
      items: found.filter((item) => item.kind === kind.id && !isLow(item)),
    })),
  ].filter((group) => group.items.length > 0);

  const picked = gear?.find((item) => item.id === route);
  const shown = picked ?? groups[0]?.items[0] ?? gear?.[0];

  return (
    <Page
      error={error}
      loading={gear === null}
      actions={
        <>
          <button type="button" className="ghost" onClick={() => setPasting(true)}>
            <ClipboardList /> Paste a list
          </button>
          <button type="button" onClick={() => setEditing('new')}>
            <Plus /> Add item
          </button>
        </>
      }
    >
      {shown === undefined ? (
        <p className="empty">Nothing here yet. Add one item, or paste a whole list at once.</p>
      ) : (
        <Split
          open={picked !== undefined}
          detailKey={shown.id}
          backLabel="All gear"
          onBack={() => navigate(LIST)}
          list={
            <>
              <div className="search">
                <input
                  type="search"
                  aria-label="Search the gear"
                  placeholder="Name, specs or place"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {groups.length === 0 && <p className="empty">Nothing matches "{search.trim()}".</p>}

              {groups.map((group) => (
                <ItemGroup key={group.title} title={group.title}>
                  {group.items.map((item) => (
                    <Item
                      key={item.id}
                      href={href('gear', 'all', item.id)}
                      active={item === shown}
                      title={gearName(item)}
                      sub={[item.specs, item.location].filter(Boolean).join(' · ')}
                      trail={<span className={isLow(item) ? 'late' : undefined}>{gearQuantity(item)}</span>}
                    />
                  ))}
                </ItemGroup>
              ))}
            </>
          }
        >
          <GearCard
            key={shown.id}
            item={shown}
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
        <GearForm
          item={editing === 'new' ? null : editing}
          onSave={async (draft, photos) => {
            const saved =
              editing === 'new' ? (await createGear([draft], photos))[0] : await updateGearItem(editing.id, draft);

            setEditing(null);
            await reload();
            navigate(href('gear', 'all', saved.id));
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {pasting && (
        <GearPaste
          onSaved={async () => {
            setPasting(false);
            setSearch('');
            await reload();
            navigate(LIST);
          }}
          onCancel={() => setPasting(false)}
        />
      )}
    </Page>
  );
}
