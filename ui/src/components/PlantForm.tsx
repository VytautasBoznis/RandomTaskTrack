import { useEffect, useState } from 'react';
import { createPlant, updatePlant } from '../api';
import { prepare, type CapturedPhoto } from '../photo';
import type { PotLabel } from '../labels';
import { FormSheet } from '../ui/Sheet';
import { PlantKinds } from '../types';
import type { AiJob, Plant, PlantKind } from '../types';

const KINDS: { id: PlantKind; label: string }[] = [
  { id: PlantKinds.Plant, label: 'A plant' },
  { id: PlantKinds.SeedPacket, label: 'A seed packet' },
  { id: PlantKinds.Wanted, label: 'A plant I want' },
];

/**
 * Add and edit in one form, but not the same fields: adding asks what the
 * plant is — a photo, a description, or both — because that is the question the
 * lookup answers. Editing offers the species instead; by then the lookup has
 * had its go and what is left is correcting it.
 */
export default function PlantForm({
  plant,
  label,
  onSaved,
  onCancel,
}: {
  plant: Plant | null;
  /** The pot label a new plant is added from. */
  label?: PotLabel;
  /** `lookup` is what a new plant sets going. */
  onSaved: (saved: Plant, lookup: AiJob | null) => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<PlantKind>(plant?.kind ?? PlantKinds.Plant);
  const [name, setName] = useState(plant?.name ?? label?.name ?? '');
  const [location, setLocation] = useState(plant?.location ?? '');
  const [description, setDescription] = useState('');
  const [species, setSpecies] = useState(plant?.species ?? '');
  const [latinName, setLatinName] = useState(plant?.latinName ?? label?.latinName ?? '');
  const [acquiredOn, setAcquiredOn] = useState(plant?.acquiredOn ?? '');
  const [notes, setNotes] = useState(plant?.notes ?? '');
  // A packet that has come up, or a wanted plant that is here, starts with them on.
  const [checkIns, setCheckIns] = useState(plant?.checkinsFrom != null || plant?.kind !== PlantKinds.Plant);
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // The preview is a data URL rather than an object URL, so there is nothing to
  // revoke — but a photo swapped out mid-form should not linger in state.
  useEffect(() => () => setPhoto(null), []);

  async function pick(file: File | undefined) {
    if (file === undefined) {
      return;
    }

    setPhotoError(null);

    try {
      setPhoto(await prepare(file));
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : 'Could not read that photo');
    }
  }

  async function submit() {
    if (plant) {
      const saved = await updatePlant(plant.id, {
        kind,
        name: name.trim(),
        location: location.trim() === '' ? null : location.trim(),
        species: species.trim() === '' ? null : species.trim(),
        latinName: latinName.trim() === '' ? null : latinName.trim(),
        acquiredOn: acquiredOn === '' ? null : acquiredOn,
        notes,
        checkIns,
      });

      onSaved(saved, null);
      return;
    }

    const created = await createPlant({
      kind,
      name: name.trim(),
      location: location.trim() === '' ? null : location.trim(),
      latinName: latinName.trim() === '' ? null : latinName.trim(),
      description: description.trim() === '' ? null : description.trim(),
      imageBase64: photo?.base64 ?? null,
      mediaType: photo?.mediaType ?? null,
      acquiredOn: acquiredOn === '' ? null : acquiredOn,
      notes: notes.trim() === '' ? null : notes,
    });

    onSaved(created.plant, created.job);
  }

  const seed = kind === PlantKinds.SeedPacket;
  const wanted = kind === PlantKinds.Wanted;

  // Care that is on the board is for a plant that is there.
  const tended = plant !== null && plant.recurrences.length + plant.tasks.length > 0;

  return (
    <FormSheet
      title={plant ? `Edit ${plant.name}` : 'New plant'}
      onSubmit={submit}
      onClose={onCancel}
    >
      {/* Editing offers this too: it is how a packet becomes a plant once it
          has come up, or a wanted one a plant, keeping its photos and its tasks. */}
      <div className="segments">
        {KINDS.filter((option) => option.id !== PlantKinds.Wanted || !tended).map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === kind}
            onClick={() => setKind(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="row">
        <label>
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={200}
            placeholder={seed ? 'Tomatoes from the market' : wanted ? 'Prayer plant' : 'The big one in the hall'}
          />
        </label>

        <label>
          {wanted ? 'Where it would live' : 'Where it lives'}
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={200}
            placeholder={seed ? 'Seed box, greenhouse…' : 'North window, bathroom shelf…'}
          />
        </label>
      </div>

      {plant ? (
        <div className="row">
          <label>
            Species
            <input value={species} onChange={(e) => setSpecies(e.target.value)} maxLength={200} />
          </label>

          <label>
            Latin name
            <input value={latinName} onChange={(e) => setLatinName(e.target.value)} maxLength={200} />
          </label>
        </div>
      ) : (
        <>
          {/* Only a label knows it up front. Otherwise the lookup finds out. */}
          {label && (
            <label>
              Latin name
              <input value={latinName} onChange={(e) => setLatinName(e.target.value)} maxLength={200} />
            </label>
          )}

          <label>
            Photo
            {/* capture opens the camera straight away on the tablet rather than
                a file browser it has nothing useful in. */}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <small>
              {seed
                ? "Point it at the front of the packet. The variety name is what's needed — the small print gets looked up."
                : wanted
                  ? 'One from the shop or of its label will do.'
                  : 'A clear shot of the leaves identifies it better than a description does.'}
            </small>
          </label>

          {photoError && <p className="error">{photoError}</p>}
          {photo && <img className="photo preview" src={photo.previewUrl} alt="" />}

          <label>
            Describe it
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={
                seed
                  ? "Cherry tomatoes, says 'Sungold F1' on the front."
                  : wanted
                    ? 'Maranta leuconeura, the one with the red veins.'
                    : 'Big glossy split leaves, climbs, came from the market in a plastic pot.'
              }
            />
            <small>
              Optional if there is a photo. With neither, it gets added unidentified and can be looked up later.
            </small>
          </label>
        </>
      )}

      {!wanted && (
        <div className="row">
          <label>
            Got it on
            <input type="date" value={acquiredOn} onChange={(e) => setAcquiredOn(e.target.value)} />
          </label>

          {/* A new plant always starts with them on. */}
          {plant && !seed && (
            <label className="checkbox">
              <input type="checkbox" checked={checkIns} onChange={(e) => setCheckIns(e.target.checked)} />
              Daily check-in
            </label>
          )}
        </div>
      )}

      <label>
        Your notes
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </label>
    </FormSheet>
  );
}
