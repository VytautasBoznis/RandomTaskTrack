import { useState, type ReactNode } from 'react';
import { ScanQrCode } from 'lucide-react';
import { href, navigate } from '../routes';
import { scanLabel } from '../scan';

/** Photographs a pot label and goes to its plant. */
export default function ScanButton({
  primary = false,
  fail,
  children = 'Scan label',
}: {
  primary?: boolean;
  fail: (e: unknown) => void;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);

  async function scan(file: File | undefined) {
    if (file === undefined) {
      return;
    }

    setBusy(true);

    try {
      navigate(href('plants', 'all', await scanLabel(file)));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className={primary ? 'file-button primary' : 'file-button'}>
      <ScanQrCode /> {busy ? 'Reading the label…' : children}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        disabled={busy}
        onChange={(e) => {
          scan(e.target.files?.[0]);
          // Cleared so photographing the same label twice still fires.
          e.target.value = '';
        }}
      />
    </label>
  );
}
