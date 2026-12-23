import { useState } from 'react';
import { Camera, Images, Trash2 } from 'lucide-react';
import { prepare, type CapturedPhoto } from '../photo';
import { FormSheet } from '../ui/Sheet';
import { HEALTH_LABELS } from './PlantHealth';
import type { PlantHealthDraft, PlantHealthStatus } from '../types';

/** Matches AddPlantHealthCheckRequestValidator. */
const MAX_PHOTOS = 4;

/** Trouble is often photographed when it is spotted, so the gallery counts too. */
const SOURCES = [
  { label: 'Take photo', Icon: Camera, capture: 'environment' as const },
  { label: 'Choose photos', Icon: Images, capture: undefined },
];

/** One entry in the health log, with or without asking what is wrong. */
export default function HealthCheckForm({
  plantName,
  askFirst,
  onSubmit,
  onClose,
}: {
  plantName: string;
  /** Whether asking for a diagnosis starts ticked. */
  askFirst: boolean;
  onSubmit: (draft: PlantHealthDraft, ask: boolean) => Promise<void>;
  onClose: () => void;
}) {
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [ask, setAsk] = useState(askFirst);
  const [status, setStatus] = useState<PlantHealthStatus | null>(null);

  async function pick(files: File[]) {
    setPhotoError(null);

    try {
      const added = await Promise.all(files.map(prepare));

      setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : 'Could not read that photo');
    }
  }

  // The verdict is the diagnosis's to give when there is going to be one.
  const verdict = ask ? null : status;
  const empty = comment.trim() === '' && photos.length === 0 && verdict === null;

  return (
    <FormSheet
      title={`How is ${plantName}?`}
      submitLabel={ask ? 'Save and ask' : 'Save'}
      disabled={empty}
      onSubmit={() =>
        onSubmit(
          {
            comment: comment.trim() === '' ? null : comment.trim(),
            status: verdict,
            photos: photos.map((photo) => ({ imageBase64: photo.base64, mediaType: photo.mediaType })),
          },
          ask,
        )
      }
      onClose={onClose}
    >
      <label>
        What have you noticed, or done?
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Lower leaves went yellow this week, and the soil is still wet."
        />
      </label>

      <div className="actions">
        {photos.length < MAX_PHOTOS &&
          SOURCES.map(({ label, Icon, capture }) => (
            <label key={label} className="file-button">
              <Icon /> {label}
              <input
                type="file"
                accept="image/*"
                capture={capture}
                multiple={capture === undefined}
                onChange={(e) => {
                  pick([...(e.target.files ?? [])]);
                  e.target.value = '';
                }}
              />
            </label>
          ))}
        <small>
          Up to {MAX_PHOTOS}. The whole plant, the bad part up close, the underside of a leaf, and the soil.
        </small>
      </div>

      {photoError && <p className="error">{photoError}</p>}

      {photos.length > 0 && (
        <div className="stages">
          {photos.map((photo, index) => (
            <figure key={photo.previewUrl}>
              <img className="photo" src={photo.previewUrl} alt={`Photo ${index + 1}`} />
              <button
                type="button"
                className="ghost icon"
                aria-label={`Remove photo ${index + 1}`}
                title="Remove photo"
                onClick={() => setPhotos(photos.filter((other) => other !== photo))}
              >
                <Trash2 />
              </button>
            </figure>
          ))}
        </div>
      )}

      {/* In a box of its own, or it stretches to fill the sheet. */}
      <div>
        <label className="checkbox">
          <input type="checkbox" checked={ask} onChange={(e) => setAsk(e.target.checked)} />
          <span className="grow">
            Ask what is wrong and how to fix it
            <small>It also looks at the earlier checks and the care this plant has had. Takes a minute or two.</small>
          </span>
        </label>
      </div>

      {!ask && (
        <div className="segments">
          {HEALTH_LABELS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={status === id}
              // Pressing it again takes it back: a comment needs no verdict.
              onClick={() => setStatus(status === id ? null : id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </FormSheet>
  );
}
