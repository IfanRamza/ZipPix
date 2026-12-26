import { formatShutter, parseMetadata } from '@/lib/metadataParser';
import { describe, expect, test } from 'bun:test';

const chars = (s: string) => [...s].map((c) => c.charCodeAt(0));
const u32 = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24];

/** Little-endian TIFF block with text tags */
function tiff(tags: [tag: number, value: string][]): number[] {
  let offset = 8 + 2 + tags.length * 12 + 4;
  const entries: number[] = [];
  const data: number[] = [];
  for (const [tag, value] of tags) {
    const bytes = [...chars(value), 0];
    entries.push(tag & 255, tag >> 8, 2, 0, ...u32(bytes.length), ...u32(offset));
    if (bytes.length % 2) bytes.push(0);
    data.push(...bytes);
    offset += bytes.length;
  }
  return [...chars('II'), 42, 0, ...u32(8), tags.length, 0, ...entries, ...u32(0), ...data];
}

const segment = (marker: number, payload: number[]) => {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 255, ...payload];
};
const jpeg = (...segments: number[][]) =>
  new File(
    [new Uint8Array([0xff, 0xd8, ...segments.flat(), 0xff, 0xda, 0, 2, 1, 0xff, 0xd9])],
    'a.jpg',
    { type: 'image/jpeg' },
  );
const exif = (...tags: [number, string][]) => segment(0xe1, [...chars('Exif\0\0'), ...tiff(tags)]);

describe('parseMetadata', () => {
  test('lists the camera', async () => {
    const file = jpeg(exif([0x10f, 'Canon'], [0x110, 'EOS R5']));
    expect(await parseMetadata(file)).toMatchObject({ camera: { make: 'Canon', model: 'EOS R5' } });
  });

  test('an author on its own is personal metadata too', async () => {
    const file = jpeg(exif([0x13b, 'Budi Santoso']));
    expect(await parseMetadata(file)).toMatchObject({ software: { artist: 'Budi Santoso' } });
  });

  test('only a file that was checked is called clean', async () => {
    expect(await parseMetadata(jpeg(segment(0xdb, [0])))).toBeNull();
    expect(await parseMetadata(jpeg(segment(0xeb, [0])))).toBe('unknown');
  });

  test('WebP metadata is noticed even though it cannot be listed', async () => {
    const webp = (...chunks: [string, number[]][]) => {
      const body = chunks.flatMap(([type, d]) => [...chars(type), ...u32(d.length), ...d]);
      const bytes = [...chars('RIFF'), ...u32(body.length + 4), ...chars('WEBP'), ...body];
      return new File([new Uint8Array(bytes)], 'a.webp', { type: 'image/webp' });
    };
    const pixels: [string, number[]] = ['VP8 ', [0, 0]];
    expect(await parseMetadata(webp(pixels))).toBeNull();
    expect(await parseMetadata(webp(pixels, ['EXIF', tiff([[0x10f, 'Canon']])]))).toBe('unknown');
  });
});

test('shutter speeds of a second and longer are not fractions', () => {
  expect([1 / 250, 1, 2.5, 30].map(formatShutter)).toEqual(['1/250s', '1s', '2.5s', '30s']);
});
