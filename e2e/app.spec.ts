import { expect, test } from '@playwright/test';
import { deflateSync } from 'node:zlib';

/** Build a small valid PNG (solid colour) without needing fixture files */
function makePng(width: number, height: number, noisy = false): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  // Noisy pixels compress poorly, which makes quality/size trade-offs observable
  const makeRow = () => {
    const pixels = Buffer.alloc(width * 3, 0x60);
    if (noisy) for (let i = 0; i < pixels.length; i++) pixels[i] = (Math.random() * 256) | 0;
    return Buffer.concat([Buffer.from([0]), pixels]);
  };
  const raw = Buffer.concat(Array.from({ length: height }, makeRow));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

test.describe('ZipPix Application', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display the home page with upload zone', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Smaller images.');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Nothing uploaded.');
    await expect(page.getByText('Drop your image here')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Select Image' })).toBeVisible();
  });

  test('should have working navbar', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'ZipPix home' })).toBeVisible();
    await page.getByRole('link', { name: 'Batch' }).click();
    await expect(page).toHaveURL('/batch');
    await expect(page.getByRole('heading', { name: 'Many images. One ZIP.' })).toBeVisible();
  });

  test('should have working footer links', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Privacy Policy' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Terms of Service' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();
  });

  test('should navigate to privacy policy', async ({ page }) => {
    await page.getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL('/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible();
  });

  test('should navigate to terms of service', async ({ page }) => {
    await page.getByRole('link', { name: 'Terms of Service' }).click();
    await expect(page).toHaveURL('/terms');
    await expect(page.getByRole('heading', { name: 'Terms of Service' })).toBeVisible();
  });
});

test.describe('Single image flow', () => {
  test('compresses an uploaded image and offers a download', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(320, 200),
    });

    await expect(page.getByRole('heading', { name: 'sample.png' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Compressed result' })).toBeVisible();
    await expect(page.getByText('WebP · 320×200')).toBeVisible();

    // Halving the size updates the output dimensions
    await page.getByRole('radio', { name: '50%' }).click();
    await expect(page.getByText('WebP · 160×100')).toBeVisible();

    // Switching to JPEG changes the extension
    await page.getByRole('radio', { name: 'JPEG' }).click();
    await expect(page.getByText('JPEG · 160×100')).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download' }).click();
    expect((await download).suggestedFilename()).toBe('sample_compressed.jpg');
  });

  test('comparison slider is keyboard accessible', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(64, 64),
    });
    const slider = page.getByRole('slider', { name: 'Compare original and compressed' });
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveAttribute('aria-valuenow', '100');
  });

  test('comparison can zoom in, pan and return to fit', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(1600, 1200, true),
    });
    await expect(page.getByRole('img', { name: 'Compressed result' })).toBeVisible();
    const layer = page.getByRole('img', { name: 'Compressed result' }).locator('xpath=..');
    const transform = () => layer.evaluate((el) => (el as HTMLElement).style.transform);

    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
    await expect(page.getByTitle('Fit to view')).toHaveText(/^\d+%$/);
    const zoomedIn = await transform();
    expect(zoomedIn).toContain('scale(1.5)');

    // Dragging away from the divider pans instead of moving it
    const slider = page.getByRole('slider', { name: 'Compare original and compressed' });
    const box = (await slider.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    expect(await transform()).not.toBe(zoomedIn);
    await expect(slider).toHaveAttribute('aria-valuenow', '50');

    // Keyboard zoom, then back to fit
    await slider.focus();
    await page.keyboard.press('+');
    expect(await transform()).toContain('scale(2.25)');
    await page.getByTitle('Fit to view').click();
    expect(await transform()).toBe('');
    await expect(page.getByTitle('Actual size')).toHaveText('Fit');
  });

  test('editor applies a rotation', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(300, 100),
    });
    await expect(page.getByText('WebP · 300×100')).toBeVisible();
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('button', { name: 'Rotate right' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('Rotated 90°')).toBeVisible();
    await expect(page.getByText('WebP · 100×300')).toBeVisible();
  });

  test('leaving the editor asks before discarding edits', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    const editor = page.getByRole('dialog');
    const open = async () => {
      await page.getByRole('button', { name: 'Edit' }).click();
      await expect(editor).toBeVisible();
    };
    let asked = 0;
    let answer = false;
    page.on('dialog', (dialog) => {
      asked++;
      return answer ? dialog.accept() : dialog.dismiss();
    });

    // Nothing to lose: no question
    await open();
    await page.keyboard.press('Escape');
    await expect(editor).toBeHidden();
    expect(asked).toBe(0);

    await open();
    await page.getByRole('radio', { name: 'Watermark' }).click();
    await page.getByLabel('Watermark text').fill('For Bank ABC only');
    // Repeated on purpose: browsers may force a dialog shut on the second Escape
    for (let i = 1; i <= 3; i++) {
      await page.keyboard.press('Escape');
      await expect.poll(() => asked).toBe(i);
      await expect(page.getByLabel('Watermark text')).toHaveValue('For Bank ABC only');
      expect(await editor.evaluate((el) => el.matches(':modal'))).toBe(true);
    }

    answer = true;
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(editor).toBeHidden();
    await expect(page.getByText('No edits')).toBeVisible();
  });

  test('edits can be undone, redone and compared with the original', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(400, 300),
    });
    await page.getByRole('button', { name: 'Edit' }).click();
    const undo = page.getByRole('button', { name: 'Undo' });
    const reading = (name: string) => page.getByRole('button', { name: `Reset ${name}` });
    await expect(undo).toBeDisabled();

    // A burst on one slider is one step; another slider starts a new one
    const brightness = page.getByRole('slider', { name: 'Brightness' });
    for (let i = 0; i < 5; i++) await brightness.press('ArrowRight');
    await page.getByRole('slider', { name: 'Contrast' }).press('ArrowLeft');
    await undo.click();
    await expect(reading('contrast')).toHaveText('0');
    await expect(reading('brightness')).toHaveText('+5');
    await page.keyboard.press('Control+z');
    await expect(reading('brightness')).toHaveText('0');
    await expect(undo).toBeDisabled();
    await page.keyboard.press('Control+Shift+z');
    await expect(reading('brightness')).toHaveText('+5');

    const compare = page.getByRole('button', { name: 'Hold for original' });
    const original = page.getByRole('dialog').getByRole('img', { name: 'Original' });
    await compare.hover();
    await page.mouse.down();
    await expect(original).toBeVisible();
    await page.mouse.up();
    await expect(original).toBeHidden();
  });

  test('the AI model is only fetched once background removal is switched on', async ({ page }) => {
    let requests = 0;
    await page.route('**staticimgly.com/**', (route) => {
      requests++;
      return route.abort();
    });
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await page.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByRole('switch', { name: 'Remove background' })).toBeVisible();
    // Long enough for the runtime to load, had it been asked to
    await page.waitForTimeout(2000);
    expect(requests).toBe(0);
    await page.getByRole('switch', { name: 'Remove background' }).click();
    await expect.poll(() => requests).toBeGreaterThan(0);
  });

  test('a filter sets the colour sliders and shows up in the export', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await page.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByRole('button', { name: 'Original', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Mono' }).click();
    await expect(page.getByRole('button', { name: 'Reset saturation' })).toHaveText('-100');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('Adjusted')).toBeVisible();
    const colourful = () =>
      page.getByRole('img', { name: 'Compressed result' }).evaluate(async (img) => {
        // Between two results the image is briefly not loaded; polling tries again
        if (!(img as HTMLImageElement).naturalWidth) return null;
        const bitmap = await createImageBitmap(img as HTMLImageElement);
        const ctx = new OffscreenCanvas(192, 192).getContext('2d')!;
        ctx.drawImage(bitmap, 0, 0);
        const { data } = ctx.getImageData(0, 0, 192, 192);
        // Lossy chroma leaves small differences between the channels
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] > 250 && Math.abs(data[i] - data[i + 2]) > 24) return true;
        }
        return false;
      });
    await expect.poll(colourful).toBe(false);
  });

  test('a tall image fits the crop tool, handles included', async ({ page }) => {
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await page.locator('input[type="file"]').setInputFiles({
        name: 'tall.png',
        mimeType: 'image/png',
        buffer: makePng(900, 1600),
      });
      await page.getByRole('button', { name: 'Edit' }).click();
      await page.getByRole('radio', { name: 'Crop' }).click();
      const image = (await page.getByRole('img', { name: 'Crop area' }).boundingBox())!;
      const panel = (await page.getByRole('heading', { name: 'Aspect ratio' }).boundingBox())!;
      expect(image.height).toBeGreaterThan(200);
      // On phones the panel sits below the image
      const limit = viewport.width < 768 ? panel.y : viewport.height;
      expect(image.y + image.height).toBeLessThan(limit);
    }
  });

  test('visiting the crop tool only crops once the selection changes', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(400, 300),
    });
    const visitCrop = async (change?: () => Promise<void>) => {
      await page.getByRole('button', { name: 'Edit' }).click();
      await page.getByRole('radio', { name: 'Crop' }).click();
      await expect(page.getByRole('img', { name: 'Crop area' })).toBeVisible();
      await change?.();
      await page.getByRole('radio', { name: 'Adjust' }).click();
      await page.getByRole('button', { name: 'Done' }).click();
    };
    await visitCrop();
    await expect(page.getByText('No edits')).toBeVisible();

    await visitCrop(() => page.getByRole('button', { name: 'Square' }).click());
    const chip = page.getByText(/^Cropped \d+×\d+$/);
    const size = await chip.textContent();
    // Coming back shows the same crop and leaves it alone
    await visitCrop();
    await expect(chip).toHaveText(size!);
  });

  test('accepts an image pasted from the clipboard', async ({ page }) => {
    await page.goto('/');
    // The page is lazy-loaded: its paste listener exists once the dropzone renders
    await expect(page.getByText('Drop your image here')).toBeVisible();
    const png = makePng(120, 80).toString('base64');
    await page.evaluate((b64) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const data = new DataTransfer();
      data.items.add(new File([bytes], 'image.png', { type: 'image/png' }));
      document.body.dispatchEvent(
        new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
      );
    }, png);
    await expect(page.getByRole('heading', { name: /^pasted-.*\.png$/ })).toBeVisible();
    await expect(page.getByText('WebP · 120×80')).toBeVisible();
  });

  test('says why files were not used', async ({ page }) => {
    const broken = { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nope') };
    const image = { name: 'ok.png', mimeType: 'image/png', buffer: makePng(8, 8) };
    const input = page.locator('input[type="file"]').first();
    const mismatch = page.getByText("This file's contents don't match an image format.");

    await page.goto('/');
    await input.setInputFiles([broken, broken]);
    await expect(page.getByRole('alert')).toHaveText('Added 0. Skipped 2 unsupported or invalid.');

    // "New Image" keeps the current one and explains; the next good file clears the message
    await input.setInputFiles(image);
    await expect(page.getByRole('heading', { name: 'ok.png' })).toBeVisible();
    await input.setInputFiles(broken);
    await expect(mismatch).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ok.png' })).toBeVisible();
    await input.setInputFiles({ ...image, name: 'next.png' });
    await expect(page.getByRole('heading', { name: 'next.png' })).toBeVisible();
    await expect(mismatch).toBeHidden();
  });

  test('warns that an animation becomes a still image', async ({ page }) => {
    const gif = {
      name: 'wave.gif',
      mimeType: 'image/gif',
      buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
    };
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles(gif);
    await expect(page.getByText(/only its first frame is kept/)).toBeVisible();
    await page.goto('/batch');
    await page.locator('input[type="file"]').setInputFiles(gif);
    await expect(page.getByText(/first frame only/)).toBeVisible();
  });

  test('says how many images did not fit in the batch', async ({ page }) => {
    await page.goto('/');
    const image = { name: 'a.png', mimeType: 'image/png', buffer: makePng(8, 8) };
    await page.locator('input[type="file"]').setInputFiles(Array(23).fill(image));
    await expect(page).toHaveURL('/batch');
    await expect(page.getByText('Added 20. Skipped 3 over the 20-image limit.')).toBeVisible();
  });

  test('sends several picked images to batch mode', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles(
      [1, 2].map((i) => ({
        name: `multi${i}.png`,
        mimeType: 'image/png',
        buffer: makePng(64, 64),
      })),
    );
    await expect(page).toHaveURL('/batch');
    await expect(page.getByText('Queue · 2')).toBeVisible();
  });

  test('target size mode keeps the file under the limit', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'noisy.png',
      mimeType: 'image/png',
      buffer: makePng(400, 300, true),
    });
    await expect(page.getByText('WebP · 400×300')).toBeVisible();

    await page.getByRole('radio', { name: 'Target size' }).click();
    await page.getByLabel('Maximum file size in kilobytes').fill('40');
    // Wait for the 40 KB result, not the one left over from the default 200 KB target
    await expect(page.getByText(/^Quality [1-8]?\d is the highest that fits\.$/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download' }).click();
    const file = await (await download).path();
    const { size } = await import('node:fs').then((fs) => fs.promises.stat(file));
    expect(size).toBeLessThanOrEqual(40 * 1024);
  });

  test('reducing PNG colours shrinks the file', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'noisy.png',
      mimeType: 'image/png',
      buffer: makePng(200, 150, true),
    });
    await page.getByRole('radio', { name: 'PNG' }).click();
    await expect(page.getByText('PNG · 200×150').nth(1)).toBeVisible();
    const sizeText = page
      .getByText('Compressed', { exact: true })
      .locator('xpath=..')
      .locator('p')
      .nth(1);
    const lossless = await sizeText.textContent();

    await page.getByRole('switch', { name: 'Reduce colours' }).click();
    await expect(page.getByRole('slider', { name: 'Colours' })).toBeVisible();
    await expect(sizeText).not.toHaveText(lossless!);
    await expect(page.getByText(/Photos may show banding/)).toBeVisible();
    // Random noise has ~30k colours; 256 of them fit in a third of the bytes
    const toBytes = (t: string) => {
      const [n, unit] = t.split(' ');
      return Number(n) * ({ Bytes: 1, KB: 1024, MB: 1024 ** 2 }[unit] ?? 1);
    };
    expect(toBytes((await sizeText.textContent())!)).toBeLessThan(toBytes(lossless!) / 2);
  });

  test('keeps the original when re-encoding would not make it smaller', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(320, 200),
    });
    await page.getByRole('radio', { name: 'PNG' }).click();
    await expect(page.getByText('PNG · 320×200').nth(1)).toBeVisible();

    // An OxiPNG result is already optimal: feeding it back in can't shrink it further
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download' }).click();
    // Downloads are saved under a random name, so hand it back as a proper .png
    const optimised = await import('node:fs').then(async (fs) =>
      fs.promises.readFile(await (await download).path()),
    );

    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'New Image' }).click();
    await (
      await chooser
    ).setFiles({
      name: 'optimised.png',
      mimeType: 'image/png',
      buffer: optimised,
    });
    await expect(page.getByRole('heading', { name: 'optimised.png' })).toBeVisible();
    await expect(page.getByText(/your original file is kept/)).toBeVisible();
  });
});

test.describe('Advanced options', () => {
  const compressedSize = (page: import('@playwright/test').Page) =>
    page.getByText('Compressed', { exact: true }).locator('xpath=..').locator('p').nth(1);

  test('lossless WebP replaces the quality controls', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: makePng(200, 150, true),
    });
    await expect(page.getByText('WebP · 200×150')).toBeVisible();
    await page.getByRole('switch', { name: 'Lossless' }).click();
    await expect(page.getByRole('slider', { name: 'Quality' })).toBeHidden();
    await expect(page.getByText('Exact pixels, usually much smaller than PNG.')).toBeVisible();
    // No preset matches lossless WebP
    await expect(page.getByRole('button', { pressed: true })).toHaveCount(0);
    await expect(page.getByText('WebP · 200×150')).toBeVisible();
  });

  test('full colour detail and AVIF effort are offered for JPEG and AVIF', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'noisy.png',
      mimeType: 'image/png',
      buffer: makePng(300, 200, true),
    });
    await page.getByRole('radio', { name: 'JPEG' }).click();
    await expect(page.getByText('JPEG · 300×200')).toBeVisible();
    await expect(page.getByRole('radiogroup', { name: 'Encoding effort' })).toBeHidden();
    const subsampled = await compressedSize(page).textContent();

    // 4:4:4 keeps twice the colour samples, so noisy colour costs more bytes
    await page.getByRole('switch', { name: 'Full colour detail' }).click();
    await expect(compressedSize(page)).not.toHaveText(subsampled!);
    await expect(page.getByText(/Sharp coloured text and edges/)).toBeVisible();

    await page.getByRole('radio', { name: 'AVIF' }).click();
    await page.getByRole('radio', { name: 'High' }).click();
    await expect(page.getByText(/High effort: ~3x slower/)).toBeVisible();
    await expect(page.getByText('AVIF · 300×200')).toBeVisible({ timeout: 20_000 });
  });
});

test.describe('Watermark', () => {
  test('is previewed in the editor and stamped onto the export', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'plain.png',
      mimeType: 'image/png',
      buffer: makePng(400, 300),
    });
    await page.getByRole('radio', { name: 'PNG' }).click();
    await expect(page.getByText('PNG · 400×300').nth(1)).toBeVisible();

    /** Which corners of the (otherwise flat grey) result contain other colours */
    const exported = () =>
      page.getByRole('img', { name: 'Compressed result' }).evaluate(async (img) => {
        // Between two results the image is briefly not loaded; polling tries again
        if (!(img as HTMLImageElement).naturalWidth) return null;
        const bitmap = await createImageBitmap(img as HTMLImageElement);
        const ctx = new OffscreenCanvas(400, 300).getContext('2d')!;
        ctx.drawImage(bitmap, 0, 0);
        const busy = (x: number, y: number) =>
          ctx.getImageData(x, y, 200, 150).data.some((v, i) => i % 4 !== 3 && v !== 0x60);
        return { topLeft: busy(0, 0), bottomRight: busy(200, 150) };
      });
    /** Same question for the transparent preview layer */
    const previewed = () =>
      page.locator('canvas').evaluate((el) => {
        const ctx = (el as HTMLCanvasElement).getContext('2d')!;
        const busy = (x: number, y: number) =>
          ctx.getImageData(x, y, 200, 150).data.some((v) => v !== 0);
        return { topLeft: busy(0, 0), bottomRight: busy(200, 150) };
      });
    const openTab = async () => {
      await page.getByRole('button', { name: 'Edit' }).click();
      await page.getByRole('radio', { name: 'Watermark' }).click();
    };

    await openTab();
    await page.getByLabel('Watermark text').fill('ZipPix');
    await page.getByRole('radio', { name: 'Bottom right' }).click();
    await expect.poll(previewed).toEqual({ topLeft: false, bottomRight: true });

    // The layer covers the image exactly, or the preview would lie about the position
    const image = await page.getByRole('img', { name: 'Edited preview' }).boundingBox();
    const layer = await page.locator('canvas').boundingBox();
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(image![key] - layer![key])).toBeLessThan(1);
    }

    // Dragging moves the text and leaves every named spot unselected
    await page.mouse.move(layer!.x + layer!.width * 0.8, layer!.y + layer!.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(layer!.x + layer!.width * 0.2, layer!.y + layer!.height * 0.2, {
      steps: 4,
    });
    await page.mouse.up();
    await expect.poll(previewed).toEqual({ topLeft: true, bottomRight: false });
    await expect(page.getByRole('radio', { name: 'Bottom right' })).not.toBeChecked();
    // The whole drag is one step
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(previewed).toEqual({ topLeft: false, bottomRight: true });

    await page.getByRole('switch', { name: 'Repeat pattern' }).click();
    await expect.poll(previewed).toEqual({ topLeft: true, bottomRight: true });
    await page.getByRole('switch', { name: 'Repeat pattern' }).click();

    // On the 3×3 grid, up moves by a row: bottom right → right → top right
    await page.getByRole('radio', { name: 'Bottom right' }).press('ArrowUp');
    await expect(page.getByRole('radio', { name: 'Right', exact: true })).toBeChecked();
    await page.getByRole('radio', { name: 'Bottom right' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('Watermarked')).toBeVisible();
    await expect.poll(exported).toEqual({ topLeft: false, bottomRight: true });

    await openTab();
    await page.getByRole('button', { name: /^Auto-fill/ }).click();
    await expect(page.getByLabel('Watermark text')).toHaveValue(/^Verification, \d\d-\d\d-\d{4}$/);
    await page.getByRole('button', { name: 'Remove watermark' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.poll(exported).toEqual({ topLeft: false, bottomRight: false });
    await expect(page.getByText('No edits')).toBeVisible();
  });
});

test.describe('Batch flow', () => {
  test('processes several images and downloads a ZIP', async ({ page }) => {
    await page.goto('/batch');
    await page.locator('input[type="file"]').setInputFiles(
      [1, 2, 3].map((i) => ({
        name: `img${i}.png`,
        mimeType: 'image/png',
        buffer: makePng(100 * i, 80),
      })),
    );
    await expect(page.getByText('Queue · 3')).toBeVisible();
    await page.getByRole('button', { name: 'Start Processing' }).click();
    await expect(page.getByRole('button', { name: 'Download ZIP' })).toBeEnabled();
    await expect(page.getByText('3/3')).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download ZIP' }).click();
    expect((await download).suggestedFilename()).toMatch(/^zippix_.*\.zip$/);
  });
});

test.describe('Batch target size', () => {
  test('reports the quality each image needed to fit', async ({ page }) => {
    await page.goto('/batch');
    await page.locator('input[type="file"]').setInputFiles(
      [1, 2].map((i) => ({
        name: `noisy${i}.png`,
        mimeType: 'image/png',
        buffer: makePng(300, 200, true),
      })),
    );
    await page.getByRole('radio', { name: 'Target size' }).click();
    await page.getByLabel('Maximum file size in kilobytes').fill('30');
    await page.getByRole('button', { name: 'Start Processing' }).click();
    await expect(page.getByText('2/2')).toBeVisible();
    await expect(page.getByText(/· Q\d+$/)).toHaveCount(2);
  });

  test('warns when an image cannot reach the target', async ({ page }) => {
    await page.goto('/batch');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'big.png',
      mimeType: 'image/png',
      buffer: makePng(800, 600, true),
    });
    await page.getByRole('radio', { name: 'Target size' }).click();
    await page.getByLabel('Maximum file size in kilobytes').fill('1');
    await page.getByRole('button', { name: 'Start Processing' }).click();
    await expect(page.getByText('over target')).toBeVisible();
    await expect(page.getByText(/1 image is still over the target size/)).toBeVisible();
  });
});

test.describe('Remembered settings', () => {
  test('keeps the chosen format and quality after a reload', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: makePng(120, 80),
    });
    await expect(page.getByText('WebP · 120×80')).toBeVisible();
    await page.getByRole('radio', { name: 'JPEG' }).click();
    await expect(page.getByText('JPEG · 120×80')).toBeVisible();

    await page.reload();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: makePng(120, 80),
    });
    await expect(page.getByText('JPEG · 120×80')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'JPEG' })).toBeChecked();
  });
});

test.describe('Missing files', () => {
  const gone = { status: 404, body: 'Not Found' };

  test('a page that cannot load shows a way out and keeps the open image', async ({ page }) => {
    await page.route('**/pages/BatchPage*', (route) => route.fulfill(gone));
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();
    await page.getByRole('link', { name: 'Batch' }).click();
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
    await page.getByRole('link', { name: 'Single' }).click();
    await expect(page.getByRole('heading', { name: 'icon-192.png' })).toBeVisible();
  });

  test('a compressor that cannot load is reported, and recovers', async ({ page }) => {
    await page.route('**/compression.worker*', (route) => route.abort());
    const failed = page.getByText(/The compressor stopped unexpectedly/);

    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await expect(failed).toBeVisible();
    await page.getByRole('radio', { name: 'JPEG' }).click();
    await expect(failed).toBeVisible();
    await expect(page.getByText('Compressing…')).toBeHidden();

    await page.getByRole('link', { name: 'Batch' }).click();
    await expect(page.getByText('Drop up to 20 images')).toBeVisible();
    await page
      .locator('input[type="file"]')
      .setInputFiles(['public/icon-192.png', 'public/icon-512.png']);
    await page.getByRole('button', { name: 'Start Processing' }).click();
    await expect(page.getByText('2 failed — start again to retry.')).toBeVisible();

    await page.unroute('**/compression.worker*');
    await page.getByRole('button', { name: 'Start Processing' }).click();
    await expect(page.getByText('2/2')).toBeVisible();
  });

  test('a page that cannot load reloads by itself when nothing is open', async ({ page }) => {
    let failures = 0;
    await page.route('**/pages/BatchPage*', (route) =>
      failures++ ? route.continue() : route.fulfill(gone),
    );
    await page.goto('/');
    await page.getByRole('link', { name: 'Batch' }).click();
    await expect(page.getByText('Drop up to 20 images')).toBeVisible();
    expect(failures).toBeGreaterThan(1);
  });

  test('a missing helper never costs the user their first image', async ({ page }) => {
    let blocked = 0;
    await page.route(/exifr/, (route) => {
      blocked++;
      return route.fulfill(gone);
    });
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await expect(page.getByRole('heading', { name: 'icon-192.png' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();
    expect(blocked).toBeGreaterThan(0);
  });

  test('an editor that cannot load does not take the image with it', async ({ page }) => {
    await page.route('**/components/ImageEditor*', (route) => route.fulfill(gone));
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('button', { name: 'Back to my image' }).click();
    await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();
  });
});
