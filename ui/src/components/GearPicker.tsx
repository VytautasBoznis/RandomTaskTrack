import { useState } from 'react';
import { gearName, gearQuantity, matchesGear } from '../gear';
import Sheet from '../ui/Sheet';
import { Item } from '../ui/Split';
import type { GearItem } from '../types';

/** Which of the gear something is. */
export default function GearPicker({
  title,
  gear,
  onPick,
  onClose,
}: {
  title: string;
  gear: GearItem[];
  onPick: (item: GearItem) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const found = gear.filter((item) => matchesGear(item, search));

  return (
    <Sheet title={title} onClose={onClose}>
      <div className="sheet-body">
        <input
          type="search"
          aria-label="Search the gear"
          placeholder="Name, specs or place"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div>
          {found.map((item) => (
            <Item
              key={item.id}
              onPick={() => onPick(item)}
              active={false}
              title={gearName(item)}
              sub={[item.specs, item.location].filter(Boolean).join(' · ')}
              trail={gearQuantity(item)}
            />
          ))}
        </div>

        {found.length === 0 && <p className="empty">Nothing matches "{search.trim()}".</p>}
      </div>
    </Sheet>
  );
}
