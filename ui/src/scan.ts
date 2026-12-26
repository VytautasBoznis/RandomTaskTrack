/// <reference types="vite/client" />
import readerUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { itemOfLink } from './labels';
import { draw } from './photo';

/** More than a plant photo gets: the code may be a small part of the picture. */
const MAX_EDGE = 2400;

/**
 * The route item for the pot label in a photo. A photo rather than a live
 * camera, which browsers keep for HTTPS. The browser's own BarcodeDetector is
 * kept for it too, hence a reader of our own. It is a megabyte, so it is fetched
 * by the first scan, and from here: by default it would come from a CDN.
 */
export async function scanLabel(file: File): Promise<string> {
  const { prepareZXingModule, readBarcodes } = await import('zxing-wasm/reader');

  prepareZXingModule({ overrides: { locateFile: () => readerUrl } });

  const canvas = await draw(file, MAX_EDGE);
  const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  const codes = await readBarcodes(image, { formats: ['QRCode'] });

  if (codes.length === 0) {
    throw new Error('No code found in that photo. Get closer, so the label fills more of it, and try again.');
  }

  const items = new Set(codes.map((code) => itemOfLink(code.text)).filter((item) => item !== null));

  if (items.size === 0) {
    throw new Error('That code is not a plant label.');
  }

  // Guessing would confirm the check-in of the pot next to it.
  if (items.size > 1) {
    throw new Error('There are several labels in that photo. Take one of just the pot you mean.');
  }

  return [...items][0];
}
