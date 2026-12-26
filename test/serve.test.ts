import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHandler } from '../serve';

let root: string;
let get: (url: string) => Promise<Response>;

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'zippix-serve-'));
  await mkdir(path.join(root, 'dist/assets'), { recursive: true });
  await writeFile(path.join(root, 'secret.txt'), 'secret');
  await writeFile(path.join(root, 'dist/index.html'), 'app');
  await writeFile(path.join(root, 'dist/assets/a-1.js'), 'js');
  const handler = createHandler(path.join(root, 'dist'));
  get = (url) => handler(new Request(`http://localhost${url}`));
});

afterAll(() => rm(root, { recursive: true, force: true }));

describe('server', () => {
  test.each(['/..%2fsecret.txt', '/..%5csecret.txt', '/assets/..%2f..%2fsecret.txt'])(
    'never leaves the dist folder: %s',
    async (url) => {
      const res = await get(url);
      expect(await res.text()).not.toContain('secret');
    },
  );

  test('serves the app for routes, but not in place of missing assets', async () => {
    expect(await (await get('/batch')).text()).toBe('app');
    expect((await get('/assets/gone-2.js')).status).toBe(404);
  });

  test('rejects malformed paths', async () => {
    expect((await get('/%')).status).toBe(400);
    expect((await get('/%00')).status).toBe(400);
  });

  test('caches hashed assets forever and nothing else', async () => {
    expect((await get('/assets/a-1.js')).headers.get('cache-control')).toContain('immutable');
    expect((await get('/')).headers.get('cache-control')).toBe('no-cache');
  });

  test('sends the security headers with every kind of answer', async () => {
    for (const url of ['/', '/assets/a-1.js', '/assets/gone-2.js', '/..%2fsecret.txt', '/%']) {
      const { headers } = await get(url);
      expect(headers.get('content-security-policy')).toContain("default-src 'self'");
      expect(headers.get('x-content-type-options')).toBe('nosniff');
    }
  });
});
