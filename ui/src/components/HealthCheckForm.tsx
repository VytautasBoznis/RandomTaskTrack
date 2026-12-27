import { useState } from 'react';
import { toDraft, type CapturedPhoto } from '../photo';
import { FormSheet } from '../ui/Sheet';
import PhotoPicker from './PhotoPicker';
import { HEALTH_LABELS } from './PlantHealth';
import type { PlantHealthDraft, PlantHealthStatus } from '../types';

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
  const [ask, setAsk] = useState(askFirst);
  const [status, setStatus] = useState<PlantHealthStatus | null>(null);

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
            photos: photos.map(toDraft),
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

      <PhotoPicker
        photos={photos}
        onChange={setPhotos}
        hint="The whole plant, the bad part up close, the underside of a leaf, and the soil."
      />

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
