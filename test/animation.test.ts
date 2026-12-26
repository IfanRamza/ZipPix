import { mayBeAnimated } from '@/lib/animation';
import { expect, test } from 'bun:test';

const file = (...parts: (string | number[])[]) =>
  new File(
    [new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...Buffer.from(p)] : p)))],
    'x',
  );
const PNG = [0x89, ...Buffer.from('PNG'), 13, 10, 26, 10];
const chunk = (type: string, size = 0) => [
  ...[0, 0, size >> 8, size & 255],
  ...Buffer.from(type),
  ...new Array<number>(size + 4).fill(0),
];
const vp8x = (flags: number) =>
  file('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0, flags, 0, 0, 0]);

test.each([
  ['GIF', file('GIF89a'), true],
  ['animated WebP', vp8x(0b0000_0010), true],
  ['WebP with EXIF only', vp8x(0b0000_1000), false],
  ['plain WebP', file('RIFF', [0, 0, 0, 0], 'WEBPVP8 '), false],
  ['animated PNG', file(PNG, chunk('IHDR', 13), chunk('iCCP', 300), chunk('acTL', 8)), true],
  ['PNG', file(PNG, chunk('IHDR', 13), chunk('IDAT', 9), chunk('acTL', 8)), false],
  ['animated AVIF', file([0, 0, 0, 32], 'ftypavis'), true],
  ['AVIF', file([0, 0, 0, 32], 'ftypavif'), false],
  ['JPEG', file([0xff, 0xd8, 0xff, 0xe0]), false],
  ['empty file', file(), false],
])('%s', async (_, input, expected) => {
  expect(await mayBeAnimated(input)).toBe(expected);
});
