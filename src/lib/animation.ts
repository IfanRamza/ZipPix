import { ftypBrand } from '@/lib/heic';

/** Enough to get past a colour profile or EXIF block in front of the pixels */
const HEAD_BYTES = 1024 * 1024;

/**
 * Whether the file can hold an animation, of which only the first frame
 * survives. GIFs always count: telling them apart means decoding every frame.
 */
export async function mayBeAnimated(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer());
  const text = (at: number, length: number) =>
    String.fromCharCode(...bytes.subarray(at, at + length));

  if (text(0, 4) === 'GIF8') return true;
  if (text(0, 4) === 'RIFF' && text(8, 8) === 'WEBPVP8X') return (bytes[20] & 0b10) !== 0;
  if (text(1, 3) === 'PNG') {
    const view = new DataView(bytes.buffer);
    // The animation chunk has to come before the pixels
    for (let at = 8; at + 8 <= bytes.length; at += 12 + view.getUint32(at)) {
      const type = text(at + 4, 4);
      if (type === 'acTL') return true;
      if (type === 'IDAT') return false;
    }
  }
  return ftypBrand(bytes) === 'avis';
}
