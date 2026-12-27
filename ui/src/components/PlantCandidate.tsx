import { ArrowRight, Plus, Search } from 'lucide-react';
import { checkPlantCandidate, startPlantLookup, updatePlant } from '../api';
import { useBusy, useRunningJob } from '../hooks';
import { needsProgress } from '../projects';
import { href } from '../routes';
import NeedsList from './NeedsList';
import PlantAvailability from './PlantAvailability';
import PlantTraits from './PlantTraits';
import { PlantKinds } from '../types';
import type { GearItem, Need, Plant } from '../types';

/**
 * One plant the finder came up with. What it takes and how hard it is to get are
 * only asked for on a press, because that costs two answers from the AI.
 */
export default function PlantCandidate({
  plant,
  gear,
  onChanged,
  onNeedChanged,
  onGearAdded,
  onReload,
  fail,
}: {
  plant: Plant;
  gear: GearItem[];
  onChanged: (plant: Plant) => void;
  onNeedChanged: (need: Need) => void;
  onGearAdded: () => Promise<void>;
  onReload: () => Promise<void>;
  fail: (e: unknown) => void;
}) {
  // Apart, because it can be added while the AI is still thinking.
  const { busy: checking, run: runCheck } = useBusy(fail);
  const { busy, run } = useBusy(fail);

  useRunningJob<{ plant: Plant }>({ 'plant-lookup': 'check' }, (id) => id === plant.id, runCheck, (result) =>
    onChanged(result.plant),
  );

  const candidate = plant.kind === PlantKinds.Candidate;
  const suggestion = plant.suggestion!;
  const { oldName, nameUnknown, found } = suggestion.facts;

  const check = () =>
    runCheck('check', async () => {
      try {
        onChanged(await checkPlantCandidate(plant.id));
      } catch (e) {
        // It is two answers, and the first may have been saved.
        await onReload();
        throw e;
      }
    });

  const want = () =>
    run('want', async () => {
      const saved = await updatePlant(plant.id, { kind: PlantKinds.Wanted });

      onChanged(saved);

      // Like any plant that gets added. When it is being looked at already, this
      // joins that.
      if (saved.profile === null) {
        await startPlantLookup(plant.id);
      }
    });

  return (
    <li className="candidate">
      <div>
        <h3>
          {plant.name}
          {plant.kind === PlantKinds.Wanted && <span className="badge">Wanted</span>}
          {plant.kind === PlantKinds.Plant && <span className="badge">You have it</span>}
        </h3>
        <p className="muted">
          <em>{plant.latinName}</em>
          {oldName !== '' && (
            <>
              , also sold as <em>{oldName}</em>
            </>
          )}
        </p>
      </div>

      <p>{suggestion.why}</p>

      {nameUnknown && (
        <p className="callout">The plant register GBIF does not know this name. Look closer before you go after it.</p>
      )}

      <PlantTraits plant={plant} />
      <PlantAvailability plant={plant} />

      {found.map((line) => (
        <p key={line} className="muted">
          {line}
        </p>
      ))}

      <div className="actions">
        {candidate ? (
          <button type="button" disabled={busy !== null} onClick={want}>
            <Plus /> {busy === 'want' ? 'Adding…' : 'Add to wanted'}
          </button>
        ) : (
          <a className="button" href={href('plants', 'all', plant.id)}>
            <ArrowRight /> Open the plant
          </a>
        )}
        {candidate && plant.needsAskedAt === null && (
          <button type="button" className="ghost" disabled={checking !== null} onClick={check}>
            <Search /> {checking ? 'Looking closer…' : 'Look closer'}
          </button>
        )}
      </div>

      {plant.needsAskedAt !== null && (
        <details>
          <summary>
            What it takes <span className="count">{needsProgress(plant.needs, plant.needsAskedAt)}</span>
          </summary>

          <div className="detail">
            <p>{plant.needsSummary}</p>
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
          </div>
        </details>
      )}
    </li>
  );
}
