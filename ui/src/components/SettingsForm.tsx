import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { getSettings, updateSettings } from '../api';
import { useApiError, useBusy } from '../hooks';
import Page from '../ui/Page';

/** Shared by everyone who uses the app, and saved on the server. */
export default function SettingsForm({ onUnauthorized }: { onUnauthorized: () => void }) {
  const { error, setError, fail } = useApiError(onUnauthorized);
  const { busy, run } = useBusy(fail, () => setError(null));
  const [address, setAddress] = useState<string | null>(null);
  const [conditions, setConditions] = useState('');
  const [country, setCountry] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings()
      .then((settings) => {
        setAddress(settings.labelAddress ?? '');
        setConditions(settings.homeConditions);
        setCountry(settings.country);
      })
      .catch(fail);
  }, [fail]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);

    run('save', async () => {
      const settings = await updateSettings({ labelAddress: address ?? '', homeConditions: conditions, country });

      setAddress(settings.labelAddress ?? '');
      setConditions(settings.homeConditions);
      setCountry(settings.country);
      setSaved(true);
    });
  };

  return (
    <Page error={error} loading={address === null}>
      <form className="card settings" onSubmit={submit}>
        <h2>Household</h2>

        <label>
          Address in the plant label codes
          <input
            value={address ?? ''}
            onChange={(e) => {
              setAddress(e.target.value);
              setSaved(false);
            }}
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={200}
            pattern="\s*https?://[^\s\/?#@]+\/?\s*"
            title="An address like http://tasks.lan, with nothing after the name or port."
            placeholder={window.location.origin}
          />
          <small>
            Where the tablet's own camera app goes when it reads a label. Leave it empty to use the address in the
            browser, {window.location.origin}. Scanning from inside the app works whatever this says, so labels that are
            already printed stay good.
          </small>
        </label>

        <label>
          Conditions at home
          <textarea
            value={conditions}
            onChange={(e) => {
              setConditions(e.target.value);
              setSaved(false);
            }}
            rows={3}
            maxLength={1000}
            placeholder="19–22 °C, 35% humidity in winter"
          />
          <small>The AI takes this into account when it works out what a project or a plant needs, and when it finds you plants.</small>
        </label>

        <label>
          Country
          <input
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setSaved(false);
            }}
            required
            maxLength={100}
          />
          <small>Where you buy plants. It decides how hard one is to get, and which are restricted.</small>
        </label>

        <div className="actions">
          <button type="submit" disabled={busy !== null}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          {saved && (
            <span className="checked-in">
              <Check /> Saved
            </span>
          )}
        </div>
      </form>
    </Page>
  );
}
