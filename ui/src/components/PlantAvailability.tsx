import { PlantKinds } from '../types';
import type { Plant } from '../types';

/** How hard it is to get one, and the rule for one that spreads. That last line
 *  stays once it is here, because then it has to be contained. */
export default function PlantAvailability({ plant }: { plant: Plant }) {
  const availability =
    plant.kind === PlantKinds.Wanted || plant.kind === PlantKinds.Candidate ? plant.profile?.availability : null;
  const restriction = plant.profile?.restriction;

  if (!availability && !restriction) {
    return null;
  }

  return (
    <div className="traits">
      {availability && (
        <p>
          <span className="badge">Availability: {availability.level}</span> {availability.reason}
        </p>
      )}
      {restriction && (
        <p>
          <span className="badge watch">Restricted or invasive</span> {restriction}
        </p>
      )}
    </div>
  );
}
