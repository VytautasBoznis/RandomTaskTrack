import { useState } from 'react';
import { Camera, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { addGearPhotos, deleteGearItem, deleteGearPhoto, jobResult, readGear } from '../api';
import { shortDate } from '../format';
import { GEAR_KINDS, gearName, gearQuantity, isLow } from '../gear';
import { useBusy, useRunningJob } from '../hooks';
import { toDraft, type CapturedPhoto } from '../photo';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import PhotoPicker from './PhotoPicker';
import PlantPhotoImg from './PlantPhotoImg';
import { GearKinds } from '../types';
import type { GearItem } from '../types';

export const PHOTO_HINT = 'The front, and the back with the small print. For loose soil, a close-up.';

function Facts({ facts }: { facts: [string, string][] }) {
  return (
    <dl className="facts">
      {facts
        .filter(([, value]) => value !== '')
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

export default function GearCard({
  item,
  onChanged,
  onReload,
  onDeleted,
  onEdit,
  fail,
}: {
  item: GearItem;
  onChanged: (item: GearItem) => void;
  onReload: () => Promise<void>;
  onDeleted: () => Promise<void>;
  onEdit: () => void;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);
  const [adding, setAdding] = useState(false);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);

  useRunningJob<{ item: GearItem }>({ 'gear-reading': 'read' }, (id) => id === item.id, run, (result) =>
    onChanged(result.item),
  );

  // Stored before the sheet closes, so a failed upload keeps the photos. The
  // reading takes a while and goes on behind it.
  async function addPhotos() {
    const { item: saved, job } = await addGearPhotos(item.id, photos.map(toDraft));

    setAdding(false);
    setPhotos([]);
    onChanged(saved);
    run('read', async () => onChanged((await jobResult<{ item: GearItem }>(job)).item));
  }

  const removePhoto = async (photoId: string) => {
    if (await confirmFirst('Delete this photo?')) {
      run('photo', async () => {
        await deleteGearPhoto(photoId);
        await onReload();
      });
    }
  };

  const remove = async () => {
    if (await confirmFirst(`Delete "${gearName(item)}"?${item.photoIds.length > 0 ? ' Its photos go too.' : ''}`)) {
      run('delete', async () => {
        await deleteGearItem(item.id);
        await onDeleted();
      });
    }
  };

  const reading = item.reading;
  const consumable = item.kind === GearKinds.Consumable;

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>
          {gearName(item)}
          <span className="badge">{GEAR_KINDS.find((kind) => kind.id === item.kind)!.label}</span>
          {isLow(item) && <span className="badge watch">Running low</span>}
        </h2>

        <div className="actions">
          <button type="button" disabled={busy !== null} onClick={() => setAdding(true)}>
            <Camera /> {busy === 'read' ? 'Looking at the photos…' : 'Add photos'}
          </button>
          {item.photoIds.length > 0 && (
            <button
              type="button"
              className="ghost"
              disabled={busy !== null}
              onClick={() => run('read', async () => onChanged(await readGear(item.id)))}
            >
              <RefreshCw /> {reading ? 'Read them again' : 'Read the photos'}
            </button>
          )}
          <button type="button" className="ghost" disabled={busy === 'read'} onClick={onEdit}>
            <Pencil /> Edit
          </button>
          <button type="button" className="danger" disabled={busy !== null} onClick={remove}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {item.usedFor !== '' && (
        <p className="callout">
          <strong>Already used for {item.usedFor}</strong>
        </p>
      )}

      <Facts
        facts={[
          [consumable ? 'Left' : 'Quantity', gearQuantity(item)],
          ['Warns at', item.lowAt === null ? '' : `${item.lowAt} ${item.unit}`],
          ['Location', item.location],
          ['Specs', item.specs],
        ]}
      />

      {reading && (
        <section className="block">
          <h3>From the photos</h3>

          {reading.confidence !== '' && reading.confidence !== 'high' && (
            <p className="callout">
              <strong>Best guess, {reading.confidence} confidence.</strong>
              {reading.reasoning && ` ${reading.reasoning}`}
            </p>
          )}

          {reading.summary && <p>{reading.summary}</p>}

          <Facts
            facts={[
              ['Contents', reading.contents],
              ['How to use it', reading.use],
              ['Good for', reading.goodFor],
              ['Watch out', reading.watchOut],
            ]}
          />

          {item.readAt && (
            <p className="muted">
              Read {shortDate(item.readAt)}
              {item.readingModel && ` by ${item.readingModel}`}
            </p>
          )}
        </section>
      )}

      {item.photoIds.length > 0 && (
        <section className="block">
          <h3>Photos</h3>

          <div className="stages">
            {item.photoIds.map((photoId, index) => (
              <figure key={photoId}>
                <PlantPhotoImg of="gear" photoId={photoId} alt={`Photo ${index + 1}`} />
                <button
                  type="button"
                  className="ghost icon"
                  aria-label={`Delete photo ${index + 1}`}
                  title="Delete photo"
                  disabled={busy !== null}
                  onClick={() => removePhoto(photoId)}
                >
                  <Trash2 />
                </button>
              </figure>
            ))}
          </div>
        </section>
      )}

      {adding && (
        <FormSheet
          title={`Photos of ${gearName(item)}`}
          submitLabel="Save and read"
          disabled={photos.length === 0}
          onSubmit={addPhotos}
          onClose={() => setAdding(false)}
        >
          <PhotoPicker photos={photos} onChange={setPhotos} hint={PHOTO_HINT} />
          <p className="muted">
            The AI says what it is, what is in it and how to use it. That takes a minute or two. It only fills in what
            you left empty.
          </p>
        </FormSheet>
      )}
    </article>
  );
}
