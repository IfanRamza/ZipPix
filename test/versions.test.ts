import { expect, test } from 'bun:test';

test('the image runs the Bun version that CI tests with', async () => {
  const dockerfile = await Bun.file('Dockerfile').text();
  const { packageManager } = await Bun.file('package.json').json();
  expect(packageManager).toBe(`bun@${/^FROM oven\/bun:([\d.]+)-alpine/m.exec(dockerfile)?.[1]}`);
});
