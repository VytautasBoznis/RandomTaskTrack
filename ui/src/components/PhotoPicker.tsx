import { useState, type Dispatch, type SetStateAction } from 'react';
import { Camera, Images, Trash2 } from 'lucide-react';
import { prepare, type CapturedPhoto } from '../photo';

/** Matches the server's validators. */
const MAX_PHOTOS = 4;

/** Often photographed before the app is opened, so the gallery counts too. */
const SOURCES = [
  { label: 'Take photo', Icon: Camera, capture: 'environment' as const },
  { label: 'Choose photos', Icon: Images, capture: undefined },
];

/** Up to four photos for a form to send along. */
export default function PhotoPicker({
  photos,
  onChange,
  hint,
}: {
  photos: CapturedPhoto[];
  /** A state setter: shrinking a photo takes a moment, and another can be picked meanwhile. */
  onChange: Dispatch<SetStateAction<CapturedPhoto[]>>;
  /** What to photograph. */
  hint: string;
}) {
  const [error, setError] = useState<string | null>(null);

  async function pick(files: File[]) {
    setError(null);

    try {
      const added = await Promise.all(files.map(prepare));

      onChange((current) => [...current, ...added].slice(0, MAX_PHOTOS));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that photo');
    }
  }

  return (
    <>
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
          Up to {MAX_PHOTOS}. {hint}
        </small>
      </div>

      {error && <p className="error">{error}</p>}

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
                onClick={() => onChange(photos.filter((other) => other !== photo))}
              >
                <Trash2 />
              </button>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
