import { useState } from 'react';
import { Camera, Check, ListChecks, PackageSearch, Pencil, QrCode, Search, Stethoscope, Trash2 } from 'lucide-react';
import {
  addPlantPhoto,
  askPlantNeeds,
  completeTask,
  createPlantSchedule,
  createSowingPlan,
  deletePlant,
  deletePlantPhoto,
  deleteRecurrence,
  jobResult,
  readPlantPhoto,
  researchPlant,
  updatePlant,
} from '../api';
import { shortDate, todayIso } from '../format';
import { useBusy, useRunningJob } from '../hooks';
import { prepare } from '../photo';
import { href } from '../routes';
import { careTitleOf } from '../tasks';
import { confirmFirst } from '../ui/confirm';
import { FormSheet } from '../ui/Sheet';
import NeedsList from './NeedsList';
import PlantAvailability from './PlantAvailability';
import PlantCheckIn, { CheckInHistory, dueNow, needsCheckIn } from './PlantCheckIn';
import PlantHealth, { HealthBadge, healthOf, type HealthEntry } from './PlantHealth';
import PlantPhotoImg from './PlantPhotoImg';
import PlantTraits from './PlantTraits';
import ScanButton from './ScanButton';
import TaskRow from './TaskRow';
import { PlantKinds } from '../types';
import type { GearItem, Need, Plant, PlantProfile, TaskItemStatus, TaskListItem } from '../types';

const CARE_FIELDS: { label: string; key: keyof PlantProfile }[] = [
  { label: 'Water', key: 'water' },
  { label: 'Light', key: 'light' },
  { label: 'Humidity', key: 'humidity' },
  { label: 'Temperature', key: 'temperature' },
  { label: 'Soil', key: 'soil' },
  { label: 'Feeding', key: 'feeding' },
  { label: 'Repotting', key: 'repotting' },
];

export default function PlantCard({
  plant,
  left,
  gear,
  onChanged,
  onNeedChanged,
  onReload,
  onGearAdded,
  onDeleted,
  onEdit,
  fail,
}: {
  plant: Plant;
  /** How many plants still want checking in today. */
  left: number;
  gear: GearItem[];
  /** The write returned the whole plant, so the card can swap itself out. */
  onChanged: (plant: Plant) => void;
  onNeedChanged: (need: Need) => void;
  /** For writes whose blast radius is wider than this card. */
  onReload: () => Promise<void>;
  onGearAdded: () => Promise<void>;
  onDeleted: () => Promise<void>;
  onEdit: () => void;
  fail: (e: unknown) => void;
}) {
  const { busy, run } = useBusy(fail);
  // Apart, because the plant can be watered while the AI is still thinking.
  const { busy: listing, run: runList } = useBusy(fail);
  const [asking, setAsking] = useState(false);
  const [checking, setChecking] = useState<HealthEntry | null>(null);
  const [description, setDescription] = useState(plant.description);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [sowOn, setSowOn] = useState(todayIso());
  const [sowSelected, setSowSelected] = useState<string[] | null>(null);

  useRunningJob<{ plant: Plant }>(
    { 'plant-lookup': 'look', 'plant-photo': 'photo', 'plant-diagnosis': 'diagnose' },
    (id) =>
      id === plant.id ||
      plant.photos.some((photo) => photo.id === id) ||
      plant.healthChecks.some((check) => check.id === id),
    run,
    ({ plant: saved }) => onChanged(saved),
  );

  useRunningJob<{ plant: Plant }>({ 'plant-needs': 'needs' }, (id) => id === plant.id, runList, ({ plant: saved }) =>
    onChanged(saved),
  );

  const profile = plant.profile;
  const seed = plant.kind === PlantKinds.SeedPacket;
  const wanted = plant.kind === PlantKinds.Wanted;
  const sowing = seed ? (profile?.sowing ?? null) : null;

  // With check-ins on, what is due sits with the button that waits for it.
  const checkIns = plant.checkinsFrom !== null;
  const due = dueNow(plant);
  const toDo = checkIns ? plant.tasks.filter((task) => !due.includes(task)) : plant.tasks;

  // A care line is spoken for by a schedule; a sowing step by a dated task.
  // Both are keyed the same way, so both come out of the same two sets.
  const scheduled = new Set(plant.recurrences.map((r) => careTitleOf(r.data)).filter((t): t is string => t !== null));
  const onTheBoard = new Set(plant.tasks.map((t) => careTitleOf(t.data)).filter((t): t is string => t !== null));

  const suggested = (profile?.careTasks ?? []).filter((care) => !scheduled.has(care.title));
  const chosen = selected ?? suggested.map((care) => care.title);

  const sowSteps = (sowing?.steps ?? []).filter((step) => !onTheBoard.has(step.title));
  const sowChosen = sowSelected ?? sowSteps.map((step) => step.title);

  // The sheet closes before the answer is in. A lookup searches the web and
  // takes a while, and the rest of the app should not wait behind it.
  async function lookUp() {
    setAsking(false);
    run('look', async () =>
      onChanged(await researchPlant(plant.id, description.trim() === '' ? null : description.trim(), true)),
    );
  }

  // Everything else about it stays, so there is nothing to fill in.
  const gotIt = () =>
    run('got', async () =>
      onChanged(
        await updatePlant(plant.id, { kind: PlantKinds.Plant, acquiredOn: plant.acquiredOn ?? todayIso() }),
      ),
    );

  const addPhoto = (file: File | undefined) => {
    if (file === undefined) {
      return;
    }

    // Straight up on selection: one tap, camera, done. Asking for a stage first
    // would be a second decision to make holding a phone over a seed tray —
    // and the whole point is that the photo is read for you.
    run('photo', async () => {
      const captured = await prepare(file);

      const { plant: saved, job } = await addPlantPhoto(plant.id, {
        imageBase64: captured.base64,
        mediaType: captured.mediaType,
        takenOn: todayIso(),
        stage: null,
        note: null,
      });

      // Stored, so on show, whatever the reading of it comes to.
      onChanged(saved);
      onChanged((await jobResult<{ plant: Plant }>(job)).plant);
    });
  };

  const readPhoto = (photoId: string) => run('photo', async () => onChanged(await readPlantPhoto(photoId)));

  const removePhoto = async (photoId: string, stage: string) => {
    if (!(await confirmFirst(`Delete this photo${stage === '' ? '' : ` ("${stage}")`}?`))) {
      return;
    }

    run('photo', async () => {
      await deletePlantPhoto(photoId);
      await onReload();
    });
  };

  const addSchedule = () =>
    run('schedule', async () => {
      const tasks = suggested.filter((care) => chosen.includes(care.title));

      if (tasks.length === 0) {
        return;
      }

      const { plant: saved } = await createPlantSchedule(plant.id, tasks);

      setSelected(null);
      onChanged(saved);
    });

  const planSowing = () =>
    run('sowing', async () => {
      const steps = sowSteps.filter((step) => sowChosen.includes(step.title));

      if (steps.length === 0) {
        return;
      }

      const { plant: saved } = await createSowingPlan(plant.id, sowOn, steps);

      setSowSelected(null);
      onChanged(saved);
    });

  const complete = (task: TaskListItem, status: TaskItemStatus) =>
    // Completing chains the next occurrence of a care schedule, so the card is
    // re-read rather than patched — the same reason the dashboard reloads.
    run('task', async () => {
      await completeTask(task.id, status);
      await onReload();
    });

  const removeSchedule = async (id: string, title: string) => {
    if (!(await confirmFirst(`Stop "${title}"? Its pending tasks go with it.`, 'Stop it'))) {
      return;
    }

    run('schedule', async () => {
      await deleteRecurrence(id);
      await onReload();
    });
  };

  const remove = async () => {
    if (!(await confirmFirst(`Delete "${plant.name}"? Its photos, health log, care schedules and pending tasks go too.`))) {
      return;
    }

    run('delete', async () => {
      await deletePlant(plant.id);
      await onDeleted();
    });
  };

  const toggle = (title: string) =>
    setSelected(chosen.includes(title) ? chosen.filter((t) => t !== title) : [...chosen, title]);

  const toggleStep = (title: string) =>
    setSowSelected(sowChosen.includes(title) ? sowChosen.filter((t) => t !== title) : [...sowChosen, title]);

  const sowingFacts: [string, string | null][] = sowing
    ? [
        ['Sow', sowing.sowWindow === '' ? null : `${sowing.sowWindow}${sowing.startIndoors ? ', start indoors' : ''}`],
        ['Depth', sowing.sowDepthMm === null ? null : `${sowing.sowDepthMm} mm`],
        ['Spacing', sowing.spacingCm === null ? null : `${sowing.spacingCm} cm`],
        ['Germinates in', sowing.germinationDays === null ? null : `${sowing.germinationDays} days`],
        ['Harvest after', sowing.daysToHarvest === null ? null : `${sowing.daysToHarvest} days`],
      ]
    : [];

  const needs = (
    <>
      <section className="block">
        <header>
          <h3>What it takes</h3>
          <button
            type="button"
            className="ghost"
            disabled={listing !== null || busy === 'look'}
            onClick={() => runList('needs', async () => onChanged(await askPlantNeeds(plant.id)))}
          >
            <PackageSearch />
            {listing ? 'Working out what it takes…' : plant.needsAskedAt === null ? 'What am I missing?' : 'Ask again'}
          </button>
        </header>

        {plant.needsAskedAt === null ? (
          <p className="empty">
            {busy === 'look'
              ? 'Ask once it is looked up.'
              : 'Not asked yet. You get a list of what it takes to keep it, checked against your gear.'}
          </p>
        ) : (
          <p>{plant.needsSummary}</p>
        )}
      </section>

      {plant.needsAskedAt !== null && (
        <NeedsList
          needs={plant.needs}
          askedAt={plant.needsAskedAt}
          model={plant.needsModel}
          usedFor={plant.name}
          gear={gear}
          onNeedChanged={onNeedChanged}
          onGearAdded={onGearAdded}
          fail={fail}
        />
      )}
    </>
  );

  return (
    <article className="detail">
      <header className="detail-head">
        <h2>
          {plant.name}
          {seed && <span className="badge">Seed packet</span>}
          {wanted && <span className="badge">Wanted</span>}
          <HealthBadge status={healthOf(plant)} />
        </h2>

        <p className="muted">
          {plant.species}
          {plant.latinName && <em> {plant.latinName}</em>}
          {plant.location && <span className="place">{plant.location}</span>}
        </p>

        <div className="actions">
          {wanted ? (
            <button type="button" disabled={busy !== null} onClick={gotIt}>
              <Check /> {busy === 'got' ? 'Saving…' : 'I have it now'}
            </button>
          ) : (
            <button type="button" disabled={busy !== null} onClick={() => setChecking('diagnose')}>
              <Stethoscope /> {busy === 'diagnose' ? 'Working out what is wrong…' : 'Health check'}
            </button>
          )}
          <button type="button" className="ghost" disabled={busy !== null} onClick={() => setAsking(true)}>
            <Search /> {busy === 'look' ? 'Looking it up…' : profile ? 'Look it up again' : 'Look it up'}
          </button>
          <button type="button" className="ghost" onClick={onEdit}>
            <Pencil /> Edit
          </button>
          {!wanted && (
            <a className="button ghost" href={href('plants', 'labels', plant.id)}>
              <QrCode /> Label
            </a>
          )}
          <button type="button" className="danger" disabled={busy !== null} onClick={remove}>
            <Trash2 /> Delete
          </button>
        </div>
      </header>

      {/* An identification the model was unsure of says so out loud. Guessing
          confidently is how a plant gets watered to death. */}
      {profile && profile.confidence !== '' && profile.confidence !== 'high' && (
        <p className="callout">
          <strong>Best guess, {profile.confidence} confidence.</strong>
          {profile.reasoning && ` ${profile.reasoning}`}
        </p>
      )}

      <PlantTraits plant={plant} />

      <PlantAvailability plant={plant} />

      {wanted && needs}

      {/* What to do about it comes before what to know about it: this gets
          opened with a watering can in hand. */}
      {checkIns && (
        <section className="block">
          <h3>Today's check-in</h3>
          <PlantCheckIn plant={plant} busy={busy} run={run} onChanged={onChanged} onReload={onReload} />

          {/* The round goes on from here, without going back to a list. */}
          {!needsCheckIn(plant) &&
            (left > 0 ? (
              <div className="actions">
                <ScanButton primary fail={fail}>
                  Scan next
                </ScanButton>
                <a className="button ghost" href={href('plants', 'checkin')}>
                  <ListChecks /> Show the {left} left
                </a>
              </div>
            ) : (
              <p className="muted">That was the last one for today.</p>
            ))}

          <CheckInHistory plant={plant} />
        </section>
      )}

      {!wanted && (
        <>
          <section className="block">
            <h3>{checkIns ? 'Coming up' : 'To do'}</h3>

            {toDo.length === 0 ? (
              <p className="empty">Nothing on the board.</p>
            ) : (
              <ul className="tasks">
                {toDo.map((task) => (
                  <TaskRow key={task.id} task={task} today={todayIso()} busy={busy !== null} dated onComplete={complete} />
                ))}
              </ul>
            )}
          </section>

          <PlantHealth
            plant={plant}
            adding={checking}
            onAdding={setChecking}
            busy={busy}
            run={run}
            onChanged={onChanged}
            onReload={onReload}
          />
        </>
      )}

      <section className="block">
        <header>
          <h3>Photos</h3>

          {/* A label rather than a button, because only a file input opens the
              camera — it is styled to look like the button it stands in for. */}
          <label className="file-button">
            <Camera /> {busy === 'photo' ? 'Reading the photo…' : 'Add photo'}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              disabled={busy !== null}
              onChange={(e) => {
                addPhoto(e.target.files?.[0]);
                // Cleared so photographing the same thing twice still fires.
                e.target.value = '';
              }}
            />
          </label>
        </header>

        {plant.photos.length === 0 ? (
          <p className="empty">No photos yet. Each one is a stage: it gets read and labelled.</p>
        ) : (
          <div className="stages">
            {plant.photos.map((photo) => (
              <figure key={photo.id}>
                <PlantPhotoImg photoId={photo.id} alt={photo.stage} />
                <button
                  type="button"
                  className="ghost icon"
                  aria-label={`Delete photo ${photo.stage}`}
                  title="Delete photo"
                  disabled={busy !== null}
                  onClick={() => removePhoto(photo.id, photo.stage)}
                >
                  <Trash2 />
                </button>
                <figcaption>
                  {photo.stage === '' ? 'Unlabelled' : photo.stage}
                  <small>{shortDate(photo.takenOn)}</small>
                  {photo.note && <small>{photo.note}</small>}
                  {/* With a note it was read, and the picture did not say. */}
                  {photo.stage === '' && !photo.note && (
                    <button
                      type="button"
                      className="ghost"
                      disabled={busy !== null}
                      onClick={() => readPhoto(photo.id)}
                    >
                      {busy === 'photo' ? 'Reading…' : 'Read it'}
                    </button>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      <section className="block">
        <h3>Care</h3>

        {profile ? (
          <>
            {profile.summary && <p>{profile.summary}</p>}

            <dl className="facts">
              {CARE_FIELDS.filter((field) => (profile[field.key] as string) !== '').map((field) => (
                <div key={field.key}>
                  <dt>{field.label}</dt>
                  <dd>{profile[field.key] as string}</dd>
                </div>
              ))}
            </dl>

            {profile.commonProblems.length > 0 && (
              <details>
                <summary>Watch for</summary>
                <ul className="bullets">
                  {profile.commonProblems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              </details>
            )}
          </>
        ) : (
          <p className="empty">Not looked up yet.</p>
        )}

        {plant.notes.trim() !== '' && <p className="own-note">{plant.notes}</p>}

        {plant.researchedAt && (
          <p className="muted">
            Looked up {shortDate(plant.researchedAt)}
            {plant.researchModel && ` by ${plant.researchModel}`}
          </p>
        )}
      </section>

      {sowing && (
        <section className="block">
          <h3>Sowing</h3>

          <dl className="facts">
            {sowingFacts
              .filter(([, value]) => value !== null)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>

          {sowing.method && <p>{sowing.method}</p>}
          {sowing.notes && <p className="muted">{sowing.notes}</p>}

          {sowSteps.length > 0 && (
            <div className="offer">
              <p>The plan, counted from the day you sow. Nothing is dated until you pick that day.</p>

              <ul className="rows">
                {sowSteps.map((step) => (
                  <li key={step.title}>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={sowChosen.includes(step.title)}
                        onChange={() => toggleStep(step.title)}
                      />
                      <span className="grow">
                        {step.title}
                        {step.notes && <small>{step.notes}</small>}
                      </span>
                    </label>
                    <span className="muted">{step.dayOffset === 0 ? 'Sowing day' : `Day ${step.dayOffset}`}</span>
                  </li>
                ))}
              </ul>

              <div className="actions">
                <label className="inline">
                  Sowing on
                  <input type="date" value={sowOn} onChange={(e) => setSowOn(e.target.value)} />
                </label>

                <button type="button" disabled={busy !== null || sowChosen.length === 0} onClick={planSowing}>
                  {busy === 'sowing' ? 'Dating it…' : 'Put the plan on the board'}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {!wanted && (
        <>
          <section className="block">
            <h3>Schedule</h3>

            {plant.recurrences.length === 0 ? (
              <p className="empty">Nothing scheduled.</p>
            ) : (
              <ul className="rows">
                {plant.recurrences.map((recurrence) => (
                  <li key={recurrence.id} className={recurrence.isActive ? undefined : 'paused'}>
                    <span className="grow">
                      {recurrence.title}
                      {/* This only ever makes interval schedules, but Recurring can
                          turn one into a day-of-week rule after the fact. */}
                      <small>
                        {!recurrence.isActive && 'Paused. '}
                        {recurrence.intervalDays === null ? 'Custom schedule' : `Every ${recurrence.intervalDays} days`}
                      </small>
                    </span>
                    <button
                      type="button"
                      className="ghost"
                      disabled={busy !== null}
                      onClick={() => removeSchedule(recurrence.id, recurrence.title)}
                    >
                      Stop
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {suggested.length > 0 && (
              <div className="offer">
                <p>Suggested. Nothing is scheduled until you say so.</p>

                <ul className="rows">
                  {suggested.map((care) => (
                    <li key={care.title}>
                      <label className="checkbox">
                        <input type="checkbox" checked={chosen.includes(care.title)} onChange={() => toggle(care.title)} />
                        <span className="grow">
                          {care.title}
                          {care.notes && <small>{care.notes}</small>}
                        </span>
                      </label>
                      <span className="muted">Every {care.intervalDays} days</span>
                    </li>
                  ))}
                </ul>

                <div className="actions">
                  <button type="button" disabled={busy !== null || chosen.length === 0} onClick={addSchedule}>
                    {busy === 'schedule' ? 'Adding…' : 'Add to schedule'}
                  </button>
                  <span className="muted">The next one counts from when you actually do it.</span>
                </div>
              </div>
            )}
          </section>

          {needs}
        </>
      )}

      {asking && (
        <FormSheet
          title={`Look up ${plant.name}`}
          submitLabel={profile ? 'Ask again' : 'Look it up'}
          onSubmit={lookUp}
          onClose={() => setAsking(false)}
        >
          <label>
            What do you know about it now?
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder="It flowered — small white flowers, and the leaves have holes in them."
            />
            <small>
              {plant.photos.length > 0
                ? 'Your newest photo goes with the question.'
                : 'Add a photo first and it will be looked at too.'}
            </small>
          </label>
        </FormSheet>
      )}
    </article>
  );
}
