import { formatFromMime, getFileExtension } from '@/lib/formats';
import { sanitizeBaseName } from '@/lib/security';

export interface ZipEntry {
  name: string; // base name, no extension
  blob: Blob;
}

/** Make names unique: "photo.jpg", "photo.jpg" → "photo.jpg", "photo (2).jpg" */
export function dedupeNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf('.');
    const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    let unique = name;
    // A numbered name may itself be taken by a file that was called that already
    for (let n = 2; used.has(unique.toLowerCase()); n++) unique = `${base} (${n})${ext}`;
    used.add(unique.toLowerCase());
    return unique;
  });
}

/**
 * Build a ZIP of already-compressed images. Entries are stored (level 0):
 * re-deflating JPEG/WebP/AVIF wastes CPU for ~0% gain.
 */
export async function buildZip(entries: ZipEntry[]): Promise<Blob> {
  const { zipSync } = await import('fflate');

  const withExt = entries.map((e) => {
    const format = formatFromMime(e.blob.type);
    const ext = format ? getFileExtension(format) : 'bin';
    return {
      base: sanitizeBaseName(e.name),
      ext,
      blob: e.blob,
    };
  });
  const unique = dedupeNames(withExt.map((e) => `${e.base}.${e.ext}`));

  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  await Promise.all(
    withExt.map(async (e, i) => {
      files[unique[i]] = [new Uint8Array(await e.blob.arrayBuffer()), { level: 0 }];
    }),
  );

  const zipped = zipSync(files);
  return new Blob([zipped as BlobPart], { type: 'application/zip' });
}
