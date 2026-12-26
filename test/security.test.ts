import { describe, expect, test } from 'bun:test';
import {
  sanitizeBaseName,
  strictSanitizeFilename,
  validateFileSignature,
} from '../src/lib/security';

describe('strictSanitizeFilename', () => {
  test('prevents path traversal', () => {
    expect(strictSanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(strictSanitizeFilename('..\\..\\windows\\system32\\cmd.exe')).toBe('cmd.bin');
  });

  test('prevents XSS vectors', () => {
    expect(strictSanitizeFilename('<script>alert(1)</script>.jpg')).toBe('script_.jpg');
    expect(strictSanitizeFilename('img<onerror=alert(1)>.png')).toBe('img.png');
  });

  test('handles null bytes', () => {
    expect(strictSanitizeFilename('file\x00name.jpg')).toBe('filename.jpg');
  });

  test('handles reserved Windows filenames', () => {
    expect(strictSanitizeFilename('CON.jpg')).toBe('_CON.jpg');
    expect(strictSanitizeFilename('prn.png')).toBe('_prn.png');
  });

  test('keeps letters of any language', () => {
    expect(strictSanitizeFilename('写真.png')).toBe('写真.png');
    expect(strictSanitizeFilename('Café (1).jpg')).toBe('Café (1).jpg');
    expect(strictSanitizeFilename('🏖️'.repeat(60) + '.png').isWellFormed()).toBe(true);
  });

  test('replaces what file systems reject and drops direction overrides', () => {
    expect(strictSanitizeFilename('a:b*c?.png')).toBe('a_b_c_.png');
    expect(strictSanitizeFilename('x%2Fy.png')).toBe('x_y.png');
    expect(strictSanitizeFilename('photo\u202egnp.png')).toBe('photognp.png');
  });

  test('handles URL encoded attacks', () => {
    expect(strictSanitizeFilename('%2e%2e/secret.txt')).toBe('secret.bin');
  });

  test('enforces length limit', () => {
    const longName = 'a'.repeat(100) + '.jpg';
    const result = strictSanitizeFilename(longName);
    expect(result.length).toBeLessThanOrEqual(55); // 50 char base limit + .jpg
  });
});

describe('sanitizeBaseName', () => {
  test('keeps dots that are part of the name', () => {
    expect(sanitizeBaseName('Screenshot 2026-12-26 at 10.30.15')).toBe(
      'Screenshot 2026-12-26 at 10.30.15',
    );
  });

  test('drops dots at the end without touching the rest', () => {
    expect(sanitizeBaseName('foto.')).toBe('foto');
    expect(sanitizeBaseName('Dr. Budi Jr.')).toBe('Dr. Budi Jr');
    expect(sanitizeBaseName('wait...')).toBe('wait');
  });

  test('never returns an empty name', () => {
    for (const name of ['', '  ', '.', '...', '<b>', 'folder/']) {
      expect(sanitizeBaseName(name)).toBe('untitled');
    }
  });
});

describe('validateFileSignature', () => {
  const signed = (...parts: (string | number[])[]) => {
    const bytes = parts.flatMap((p) => (typeof p === 'string' ? [...Buffer.from(p)] : p));
    return validateFileSignature(new File([new Uint8Array(bytes)], 'x'));
  };

  test.each([
    ['JPEG', [[0xff, 0xd8, 0xff, 0xe0]]],
    ['PNG', [[0x89], 'PNG', [13, 10, 26, 10]]],
    ['GIF87a', ['GIF87a']],
    ['GIF89a', ['GIF89a']],
    ['WebP', ['RIFF', [1, 2, 3, 4], 'WEBP']],
    ['AVIF', [[0, 0, 0, 32], 'ftypavif']],
  ])('accepts %s', async (_, parts) => {
    expect(await signed(...parts)).toBe(true);
  });

  test.each([
    ['an executable', ['MZ', [0x90, 0, 3, 0, 0, 0]]],
    ['SVG', ['<svg xmlns=']],
    ['a RIFF file that is not WebP', ['RIFF', [1, 2, 3, 4], 'WAVE']],
    ['an MP4', [[0, 0, 0, 32], 'ftypisom']],
    ['a truncated PNG signature', [[0x89], 'PNG']],
    ['an empty file', []],
  ])('rejects %s', async (_, parts) => {
    expect(await signed(...parts)).toBe(false);
  });
});
