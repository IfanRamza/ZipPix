/**
 * Re-encoding an already well-compressed file can make it *larger*. When the
 * output would not be smaller, handing back the user's own file is better,
 * but only if that keeps our promise to strip metadata. These checks read the
 * container structure directly, so they work in the worker without a parser.
 */

const ascii = (bytes: Uint8Array, at: number, length: number) =>
  String.fromCharCode(...bytes.subarray(at, at + length));

// Each format lists what is known to be harmless. Anything else (EXIF, XMP, IPTC,
// comments, C2PA provenance, whatever comes next) counts as private.

/** Frame headers, tables, JFIF (APP0) and the Adobe colour transform (APP14) */
const JPEG_SAFE_MARKERS = new Set([
  ...[0xc0, 0xc1, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xce, 0xcf],
  ...[0xdb, 0xdd, 0xe0, 0xee],
]);

function jpegHasMetadata(bytes: Uint8Array): boolean {
  let i = 2; // after SOI
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return true; // malformed: assume the worst
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i++; // fill byte
      continue;
    }
    // Start of scan: no header segments follow, but data may be appended after the image
    if (marker === 0xda) return bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9;
    // Restart markers and TEM have no length field
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2;
      continue;
    }
    // APP2 holds the colour profile, but also other things such as embedded previews
    const isColorProfile = marker === 0xe2 && ascii(bytes, i + 4, 11) === 'ICC_PROFILE';
    if (!JPEG_SAFE_MARKERS.has(marker) && !isColorProfile) return true;
    i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
  }
  return true;
}

/** Pixels, palette, transparency, colour space, physical size and animation */
const PNG_SAFE_CHUNKS = new Set(
  'IHDR PLTE IDAT tRNS cHRM gAMA iCCP sBIT sRGB cICP mDCV cLLI bKGD hIST pHYs sPLT acTL fcTL fdAT'.split(
    ' ',
  ),
);

function pngHasMetadata(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 8; // after signature
  while (i + 8 <= bytes.length) {
    const type = ascii(bytes, i + 4, 4);
    const next = i + 12 + view.getUint32(i); // length + type + data + CRC
    if (type === 'IEND') return next !== bytes.length; // nothing may be appended
    if (!PNG_SAFE_CHUNKS.has(type)) return true;
    i = next;
  }
  return true;
}

const WEBP_SAFE_CHUNKS = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);

function webpHasMetadata(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 12; // after "RIFF" size "WEBP"
  while (i + 8 <= bytes.length) {
    const type = ascii(bytes, i, 4);
    if (!WEBP_SAFE_CHUNKS.has(type)) return true;
    const size = view.getUint32(i + 4, true);
    i += 8 + size + (size & 1); // chunks are padded to an even length
  }
  return i !== bytes.length; // truncated or malformed
}

/**
 * True when the file carries metadata that stripping would remove.
 * Formats we can't inspect (AVIF, GIF, …) are assumed to have some.
 */
export function hasPrivateMetadata(bytes: Uint8Array, mime: string): boolean {
  if (mime === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return jpegHasMetadata(bytes);
  }
  if (mime === 'image/png' && ascii(bytes, 1, 3) === 'PNG') return pngHasMetadata(bytes);
  if (mime === 'image/webp' && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    return webpHasMetadata(bytes);
  }
  return true;
}

/**
 * Should the untouched source be returned instead of the encoder's output?
 * Only when the pixels weren't changed, the format matches, re-encoding didn't
 * save anything, and the source has nothing left to strip.
 */
export async function shouldReuseSource(
  source: Blob,
  output: Blob,
  pixelsUnchanged: boolean,
): Promise<boolean> {
  if (!pixelsUnchanged || !source.type || source.type !== output.type) return false;
  if (output.size < source.size) return false;
  const bytes = new Uint8Array(await source.arrayBuffer());
  return !hasPrivateMetadata(bytes, source.type);
}
