import { ftypBrand, isHeicBrand } from '@/lib/heic';

const PNG_SIGNATURE = '\x89PNG\r\n\x1a\n';

/**
 * Check the first bytes against the formats we accept, so a renamed file
 * (malware.exe → image.jpg) is turned away whatever it is called.
 */
export async function validateFileSignature(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const head = String.fromCharCode(...bytes);
  if (head.startsWith('\xff\xd8\xff') || head.startsWith(PNG_SIGNATURE)) return true;
  if (/^GIF8[79]a/.test(head) || /^RIFF.{4}WEBP/s.test(head)) return true;

  // AVIF and HEIC share a container; the brand tells them from MP4 and friends
  const brand = ftypBrand(bytes);
  return !!brand && (['avif', 'avis', 'mif1', 'msf1'].includes(brand) || isHeicBrand(brand));
}

/**
 * Sanitize a name that has no extension. Going through a real one keeps dots in
 * the name ("Screenshot at 10.30.15") from being mistaken for an extension.
 */
export function sanitizeBaseName(base: string): string {
  // A dot at the end would join the extension's into "..", which is stripped as traversal
  const name = `${base.replace(/[. ]+$/, '')}.png`;
  return strictSanitizeFilename(name).slice(0, -'.png'.length) || 'untitled';
}

/**
 * Strict filename sanitization to prevent path traversal and XSS
 */
export function strictSanitizeFilename(filename: string): string {
  // 1. Remove any path directory components
  let name = filename.replace(/^.*[\\/]/, '');

  // 2. Decode URI components to catch encoded attacks (e.g. %2e%2e/)
  try {
    name = decodeURIComponent(name);
  } catch (e) {
    // Ignore invalid encoding
    console.error('Invalid encoding', e);
  }

  // 3. Remove null bytes and control characters
  // eslint-disable-next-line no-control-regex
  name = name.replace(/[\x00-\x1f\x7f]/g, '');

  // 4. Remove potentially dangerous scripts/html tags
  name = name.replace(/<[^>]*>/g, '');

  // 5. Remove path traversal patterns
  name = name.replace(/\.\./g, '');

  // 6. Split extension and whitelist it
  const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'zip']);
  const lastDot = name.lastIndexOf('.');
  const rawExt = lastDot > 0 ? name.slice(lastDot + 1).toLowerCase() : '';
  const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : rawExt ? 'bin' : '';
  const base = lastDot > 0 ? name.slice(0, lastDot) : name;

  // 7. Replace what file systems reject; letters of any language are fine
  const safeBase = base
    .replace(/[<>:"/\\|?*]/g, '_')
    // Direction overrides can make a name read as a different file type
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // 8. Limit length and ensure not empty
  // By character, so an emoji is never cut in half
  const finalBase = [...safeBase].slice(0, 50).join('') || 'untitled';

  // 9. Prevent reserved filenames (Windows)
  if (/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(finalBase)) {
    const safeName = `_${finalBase}`;
    return ext ? `${safeName}.${ext}` : safeName;
  }

  return ext ? `${finalBase}.${ext}` : finalBase;
}
