import { hasPrivateMetadata } from '@/lib/sourceReuse';
import type { ParsedMetadata } from '@/types';

/**
 * Read the personal metadata in an image file. Null means the file was checked
 * and holds none; 'unknown' means it may, but we can't list it (exifr can't read
 * WebP, for example), so the UI must not call the file clean.
 */
export async function parseMetadata(file: File): Promise<ParsedMetadata | 'unknown' | null> {
  const buffer = await file.arrayBuffer();
  const details = await readDetails(buffer);
  if (details && hasDetails(details)) return details;
  return hasPrivateMetadata(new Uint8Array(buffer), file.type) ? 'unknown' : null;
}

async function readDetails(buffer: ArrayBuffer): Promise<ParsedMetadata | null> {
  try {
    // Loaded on demand so the parser stays out of the initial bundle
    const { default: exifr } = await import('exifr');
    const data = await exifr.parse(buffer, {
      // Include all metadata segments
      tiff: true,
      exif: true,
      gps: true,
      ifd1: true,
      iptc: true,
      xmp: true,
      icc: false, // Skip color profiles for performance
    });

    if (!data) return null;

    const metadata: ParsedMetadata = {
      camera: {
        make: data.Make,
        model: data.Model,
        lens: data.LensModel || data.Lens,
        iso: data.ISO,
        aperture: data.FNumber ? `f/${data.FNumber}` : undefined,
        shutterSpeed: data.ExposureTime ? formatShutter(data.ExposureTime) : undefined,
      },
      location:
        data.latitude !== undefined && data.longitude !== undefined
          ? {
              latitude: data.latitude,
              longitude: data.longitude,
              altitude: data.GPSAltitude,
            }
          : undefined,
      dateTime: data.DateTimeOriginal?.toISOString?.() || data.CreateDate?.toISOString?.(),
      software: {
        software: data.Software,
        copyright: data.Copyright,
        artist: data.Artist,
      },
    };

    // Clean up empty objects
    if (!metadata.camera?.make && !metadata.camera?.model) {
      metadata.camera = undefined;
    }
    if (!Object.values(metadata.software ?? {}).some(Boolean)) {
      metadata.software = undefined;
    }

    return metadata;
  } catch (error) {
    console.warn('Failed to parse metadata:', error);
    return null;
  }
}

/** 0.004 → "1/250s", 2.5 → "2.5s" */
export function formatShutter(seconds: number): string {
  return seconds < 1 ? `1/${Math.round(1 / seconds)}s` : `${Number(seconds.toFixed(1))}s`;
}

/** True when there is something worth listing to the user */
function hasDetails({ camera, location, dateTime, software }: ParsedMetadata): boolean {
  return !!(camera || location || dateTime || software);
}
