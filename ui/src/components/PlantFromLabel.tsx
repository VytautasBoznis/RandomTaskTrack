import { useEffect, useState } from 'react';
import { Plus, Sprout } from 'lucide-react';
import { findPlants } from '../api';
import type { PotLabel } from '../labels';
import { href } from '../routes';
import { Item } from '../ui/Split';
import PlantForm from './PlantForm';
import PlantPhotoImg from './PlantPhotoImg';
import { PlantKinds } from '../types';
import type { AiJob, Plant } from '../types';

/**
 * Where a label leads: to its plant, to a choice when several could be meant, or
 * to the add form with the names filled in.
 */
export default function PlantFromLabel({
  label,
  plants,
  onFound,
  onSaved,
  onCancel,
  fail,
}: {
  label: PotLabel;
  plants: Plant[];
  onFound: (id: string) => void;
  onSaved: (saved: Plant, lookup: AiJob | null) => void;
  onCancel: () => void;
  fail: (e: unknown) => void;
}) {
  const [found, setFound] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let gone = false;

    findPlants(label)
      .then((ids) => {
        if (gone) {
          return;
        }

        if (ids.length === 1) {
          onFound(ids[0]);
        } else {
          setFound(ids);
        }
      })
      .catch((e) => {
        if (!gone) {
          setFailed(true);
          fail(e);
        }
      });

    return () => {
      gone = true;
    };
    // Once: the next label gets a new one of these.
  }, []);

  if (failed) {
    return null;
  }

  if (found === null) {
    return <p className="empty">Looking up the label…</p>;
  }

  const none = found.length === 0;

  return (
    <>
      {!none && (
        <section className="card">
          <h2>Which one is it?</h2>
          <p className="muted">
            The label says {[label.name, label.latinName].filter(Boolean).join(', ')}. That fits {found.length} of your plants.
          </p>

          <div className="choices">
            {plants
              .filter((plant) => found.includes(plant.id))
              .map((plant) => (
                <Item
                  key={plant.id}
                  href={href('plants', 'all', plant.id)}
                  active={false}
                  lead={
                    <span className="thumb">
                      {plant.photos.length > 0 ? <PlantPhotoImg photoId={plant.photos[0].id} alt="" /> : <Sprout />}
                    </span>
                  }
                  title={plant.name}
                  sub={[plant.kind === PlantKinds.Wanted && 'Wanted', plant.species, plant.location].filter(Boolean).join(', ')}
                />
              ))}
          </div>

          <button type="button" className="ghost" onClick={() => setAdding(true)}>
            <Plus /> None of these, add it
          </button>
        </section>
      )}

      {(none || adding) && (
        <PlantForm
          plant={null}
          label={label}
          onSaved={onSaved}
          onCancel={none ? onCancel : () => setAdding(false)}
        />
      )}
    </>
  );
}
