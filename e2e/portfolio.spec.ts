import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';

const siteDataFixture = {
  openToWork: true,
  contentful: {
    total: 0,
    items: [],
    includes: { entries: [], assets: [] },
  },
  lastUpdated: '2026-01-01T00:00:00.000Z',
};

const visualBaselines = [
  { name: 'portfolio-desktop.png', viewport: { width: 1440, height: 1000 } },
  { name: 'portfolio-mobile.png', viewport: { width: 390, height: 844 } },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/site-data.json', (route) => route.fulfill({ json: siteDataFixture }));
});

test('preserves the current root redirect and renders the host and remote gallery', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveURL(/#\/projects$/);
  await expect(page.getByRole('navigation', { name: 'Navigazione principale' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Claudio De Francesco/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Progetti selezionati/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Landing page creativa' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dashboard personale' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'App per le abitudini' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
});

test('records the current About anchor URL', async ({ page }) => {
  await page.goto('/#/projects');
  await page.getByRole('link', { name: 'Chi sono' }).click();

  await expect(page).toHaveURL(/#\/projects#about$/);
  await expect(page.locator('#about')).toBeVisible();
});

test('shows and pauses the orbit card on pointer hover and keyboard focus', async ({ page }) => {
  await page.goto('/');
  const designLabel = page.getByLabel('Design: esperienze digitali chiare, accessibili e curate.');
  const designCard = page.locator('.orbit-card').first();

  await designLabel.hover({ force: true });
  await expect(designCard).toBeVisible();
  await expect
    .poll(() =>
      designLabel.evaluate(
        (element) => getComputedStyle(element.closest('.orbiting-label')!).animationPlayState,
      ),
    )
    .toBe('paused');

  await page.mouse.move(0, 0);
  await designLabel.focus();
  await expect(designCard).toBeVisible();
});

test('keeps the host layout within a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});

test('captures deterministic desktop and mobile visual baselines @visual', async ({
  page,
}, testInfo) => {
  const generateBaselines = process.env.GENERATE_VISUAL_BASELINES === '1';
  const snapshotsExist = visualBaselines.every(({ name }) =>
    existsSync(testInfo.snapshotPath(name)),
  );

  test.skip(
    !generateBaselines && !snapshotsExist,
    'No committed visual baselines yet; generate them with the manual visual-baselines workflow.',
  );

  await page.goto('/#/projects');
  await expect(page.getByRole('heading', { name: /Progetti selezionati/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Landing page creativa' })).toBeVisible();

  for (const baseline of visualBaselines) {
    await page.setViewportSize(baseline.viewport);

    if (generateBaselines) {
      await page.screenshot({
        path: testInfo.outputPath('baseline-candidates', baseline.name),
        fullPage: true,
        animations: 'disabled',
      });
    } else {
      await expect(page).toHaveScreenshot(baseline.name, {
        fullPage: true,
        animations: 'disabled',
      });
    }
  }
});
