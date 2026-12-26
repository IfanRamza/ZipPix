import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Accessibility', () => {
  test('home page should not have any automatically detectable accessibility issues', async ({
    page,
  }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('privacy policy should be accessible', async ({ page }) => {
    await page.goto('/privacy');

    // Wait for content to load
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('terms of service should be accessible', async ({ page }) => {
    await page.goto('/terms');

    // Wait for content to load
    await expect(page.getByRole('heading', { name: 'Terms of Service' })).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('batch, workspace and dark mode should be accessible', async ({ page }) => {
    const violations = async () =>
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;
    // Entrance animations would be scanned half-transparent
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByText('Drop your image here')).toBeVisible();
    expect(await violations()).toEqual([]);

    await page.goto('/batch');
    await expect(page.getByText('Drop up to 20 images')).toBeVisible();
    expect(await violations()).toEqual([]);

    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled();
    for (const colorScheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      expect(await violations()).toEqual([]);
    }

    await page.getByRole('button', { name: 'Edit' }).click();
    for (const tool of ['Adjust', 'Crop', 'Watermark']) {
      await page.getByRole('radio', { name: tool, exact: true }).click();
      expect(await violations()).toEqual([]);
    }
  });

  test('scenery animations can be paused and respect reduced motion', async ({ page }) => {
    const running = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity,
            ).length,
      );
    await page.goto('/');
    await expect.poll(running).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Pause animations' }).click();
    await expect.poll(running).toBe(0);
    await page.getByRole('button', { name: 'Play animations' }).click();
    await expect.poll(running).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(running).toBe(0);
  });

  test('the editor keeps keyboard focus and hands it back', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[type="file"]').setInputFiles('public/icon-192.png');
    const edit = page.getByRole('button', { name: 'Edit' });
    await edit.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();

    // The pause button is behind the editor, so nothing in here may loop
    const looping = await page
      .getByRole('dialog')
      .evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getTiming().iterations === Infinity).length,
      );
    expect(looping).toBe(0);

    // Focus may visit the browser's own controls (body), but never the page behind
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(() => {
          const el = document.activeElement;
          return !el || el === document.body || !!el.closest('dialog');
        }),
      ).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(edit).toBeFocused();
  });

  test('verify keyboard navigation', async ({ page }) => {
    await page.goto('/');
    // Pages are lazy-loaded: wait for content before tabbing
    await expect(page.getByRole('button', { name: 'Select Image' })).toBeVisible();

    // Tab through interactive elements
    await page.keyboard.press('Tab'); // Skip to main content or logo
    await expect(page.locator(':focus')).toBeVisible();

    // Ensure upload button is reachable
    const uploadBtn = page.getByRole('button', { name: 'Select Image' });
    await expect(uploadBtn).toBeVisible();
  });
});
