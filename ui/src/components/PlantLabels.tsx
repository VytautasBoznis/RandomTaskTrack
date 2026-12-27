import { useEffect, useState } from 'react';
import { Download, Printer, Settings, Tags } from 'lucide-react';
import { getPlants, getSettings } from '../api';
import { useApiError } from '../hooks';
import { drawLabel } from '../labels';
import { href, useRoute } from '../routes';
import Page from '../ui/Page';
import { PlantKinds } from '../types';
import type { Plant } from '../types';

/**
 * Labels for the pots: every plant's, or the one in the URL. Printing prints
 * this page, and the stylesheet leaves nothing on it but the ticked labels.
 */
export default function PlantLabels({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, fail } = useApiError(onUnauthorized);
  const { item } = useRoute();
  const [address, setAddress] = useState('');
  const [labels, setLabels] = useState<{ plant: Plant; image: string }[] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([getPlants(), getSettings()])
      .then(async ([plants, settings]) => {
        const used = settings.labelAddress ?? window.location.origin;

        setAddress(used);

        // A plant that is only wanted has no pot to stick one on.
        const potted = plants.filter((plant) => plant.kind !== PlantKinds.Wanted);

        setLabels(await Promise.all(potted.map(async (plant) => ({ plant, image: await drawLabel(plant, used) }))));
      })
      .catch(fail);
  }, [fail]);

  const shown = (labels ?? []).filter(({ plant }) => item === null || plant.id === item);
  const ticked = shown.filter(({ plant }) => !skipped.includes(plant.id));

  const toggle = (id: string) =>
    setSkipped(skipped.includes(id) ? skipped.filter((other) => other !== id) : [...skipped, id]);

  return (
    <Page
      error={error}
      loading={labels === null}
      actions={
        <>
          {item !== null && (
            <a className="button ghost" href={href('plants', 'labels')}>
              <Tags /> All labels
            </a>
          )}
          {shown.length > 1 && (
            <button
              type="button"
              className="ghost"
              onClick={() => setSkipped(ticked.length > 0 ? shown.map(({ plant }) => plant.id) : [])}
            >
              {ticked.length > 0 ? 'Untick all' : 'Tick all'}
            </button>
          )}
          <button type="button" disabled={ticked.length === 0} onClick={() => window.print()}>
            <Printer /> Print {ticked.length === 1 ? '1 label' : `${ticked.length} labels`}
          </button>
        </>
      }
    >
      {shown.length === 0 ? (
        <p className="empty">No plants to label yet.</p>
      ) : (
        <>
          <div className="actions label-address">
            <span>
              The codes open <strong>{address}</strong>. Printed ones keep the address they were printed with.
            </span>
            <a className="button ghost" href={href('settings')}>
              <Settings /> Change address
            </a>
          </div>

          <ul className="labels">
            {shown.map(({ plant, image }) => (
              <li key={plant.id} data-skipped={skipped.includes(plant.id)}>
                <img src={image} alt={`Label for ${plant.name}`} />

                <div className="actions">
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={!skipped.includes(plant.id)}
                      onChange={() => toggle(plant.id)}
                    />
                    Print
                  </label>
                  <a className="button ghost" href={image} download={`${plant.name}.png`}>
                    <Download /> Download
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
