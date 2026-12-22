import { expect, type Page, test } from '@playwright/test';

const siteDataFixture = {
  openToWork: true,
  contentful: {
    total: 0,
    items: [],
    includes: { entries: [], assets: [] },
  },
  lastUpdated: '2026-01-01T00:00:00.000Z',
};

const projectCards = ['Landing page creativa', 'Dashboard personale', 'App per le abitudini'];
const federationNote = /micro frontend indipendente, caricato a runtime con Module Federation/;
const remoteStandaloneUrl = 'http://localhost:4201/';
const remoteEntry = '**/remoteEntry.js';

const visualPages = [
  { name: 'home', url: '/#/', ready: expectHomeWithSiteData },
  { name: 'projects', url: '/#/projects', ready: expectProjects },
  { name: 'remote-standalone', url: remoteStandaloneUrl, ready: expectStandaloneRemote },
];

const visualViewports = [
  { name: 'desktop', viewport: { width: 1440, height: 1000 } },
  { name: 'mobile', viewport: { width: 390, height: 844 } },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/site-data.json', (route) => route.fulfill({ json: siteDataFixture }));
});

function gallery(page: Page) {
  return page.locator('app-projects').locator('app-root');
}

function aboutTop(page: Page): Promise<number> {
  return page.locator('#about').evaluate((element) => element.getBoundingClientRect().top);
}

// The anchor scroll can run before site data renders the availability badge above About, which
// then pushes the section down by about one line.
async function expectAboutAtTop(page: Page) {
  await expect.poll(() => aboutTop(page)).toBeGreaterThanOrEqual(-1);
  await expect.poll(() => aboutTop(page)).toBeLessThan(40);
}

async function expectSharedLayout(page: Page) {
  await expect(page.getByRole('navigation', { name: 'Navigazione principale' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
}

async function expectHome(page: Page) {
  await expect(page.getByRole('heading', { level: 1, name: /Claudio De Francesco/ })).toBeVisible();
  await expect(page.locator('#about')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Progetti selezionati/ })).toBeVisible();
  for (const card of projectCards) {
    await expect(page.getByRole('heading', { name: card })).toHaveCount(0);
  }
  await expect(page.getByText(federationNote)).toHaveCount(0);
  await expect(gallery(page)).toHaveCount(0);
}

async function expectHomeWithSiteData(page: Page) {
  await expect(page.getByText('Disponibile da subito')).toBeVisible();
  await expectHome(page);
}

async function expectStandaloneRemote(page: Page) {
  for (const card of projectCards) {
    await expect(page.locator('app-root').getByRole('heading', { name: card })).toBeVisible();
  }
}

function firstCardStyles(page: Page, root: string) {
  return page
    .locator(root)
    .getByRole('heading', { name: projectCards[0] })
    .evaluate((heading) => {
      const card = heading.closest('article')!;
      const properties = ['font-family', 'font-size', 'color', 'line-height'];
      return [heading, card].map((element) => {
        const style = getComputedStyle(element);
        return properties.map((property) => style.getPropertyValue(property));
      });
    });
}

async function expectProjects(page: Page) {
  await expect(
    page.getByRole('heading', { level: 1, name: 'Progetti', exact: true }),
  ).toBeVisible();
  for (const card of projectCards) {
    await expect(gallery(page).getByRole('heading', { name: card })).toBeVisible();
  }
}

test('renders Home at the root with a link to the gallery and without the remote', async ({
  page,
}) => {
  await page.goto('/');

  await expectSharedLayout(page);
  await expectHome(page);
  await expect(page.getByRole('link', { name: 'Tutti i progetti' })).toHaveAttribute(
    'href',
    '#/projects',
  );
});

test('renders the lazily loaded gallery at /projects with a host heading and note', async ({
  page,
}) => {
  await page.goto('/#/');
  await expectHome(page);

  await page.getByRole('link', { name: 'Tutti i progetti' }).click();

  await expect(page).toHaveURL(/\/#\/projects$/);
  await expectSharedLayout(page);
  await expectProjects(page);
  await expect(page.getByText(federationNote)).toBeVisible();
  await expect(gallery(page).getByText(federationNote)).toHaveCount(0);
  await expect(gallery(page).getByRole('heading', { name: 'Progetti', exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByRole('heading', { name: /Claudio De Francesco/ })).toHaveCount(0);
  await expect(page.locator('#about')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Progetti selezionati/ })).toHaveCount(0);
});

test('redirects an unknown route to Home without loading the remote', async ({ page }) => {
  await page.goto('/#/does-not-exist');

  await expect(page).toHaveURL(/\/#\/$/);
  await expectSharedLayout(page);
  await expectHome(page);
});

test('opens About from /projects on Home and scrolls to it', async ({ page }) => {
  await page.goto('/#/projects');
  await expectProjects(page);

  await page.getByRole('link', { name: 'Chi sono' }).click();

  await expect(page).toHaveURL(/\/#\/#about$/);
  await expectHome(page);
  await expectAboutAtTop(page);
});

test('scrolls back to About when it is clicked again at /#/#about', async ({ page }) => {
  await page.goto('/#/#about');
  await expectHome(page);
  await expectAboutAtTop(page);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => aboutTop(page)).toBeGreaterThan(100);
  await page.getByRole('link', { name: 'Chi sono' }).click();

  await expect(page).toHaveURL(/\/#\/#about$/);
  await expectAboutAtTop(page);
});

test('opens Home and the gallery from direct hash URLs', async ({ page }) => {
  await page.goto('/#/projects');
  await expectProjects(page);

  await page.goto('about:blank');
  await page.goto('/#/');
  await expectHome(page);
});

test('restores the route and scroll position on browser Back and Forward', async ({ page }) => {
  await page.goto('/#/');
  await expectHome(page);
  const projectsLink = page.getByRole('link', { name: 'Tutti i progetti' });
  await projectsLink.scrollIntoViewIfNeeded();
  const homeScrollY = await page.evaluate(() => window.scrollY);
  expect(homeScrollY).toBeGreaterThan(0);

  await projectsLink.click();
  await expect(page).toHaveURL(/\/#\/projects$/);
  await expectProjects(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/#\/$/);
  await expectHome(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(homeScrollY);

  await page.goForward();
  await expect(page).toHaveURL(/\/#\/projects$/);
  await expectProjects(page);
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
  await expect
    .poll(() =>
      designLabel.evaluate(
        (element) => getComputedStyle(element.closest('.orbiting-label')!).zIndex,
      ),
    )
    .toBe('10');

  await page.mouse.move(0, 0);
  await designLabel.focus();
  await expect(designCard).toBeVisible();
});

test('keeps both routes within a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const url of ['/#/', '/#/projects']) {
    await page.goto(url);
    await expect(page.getByRole('contentinfo')).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('keeps Home working when the remote is unreachable', async ({ page }) => {
  await page.route(remoteEntry, (route) => route.abort());

  await page.goto('/#/');

  await expectSharedLayout(page);
  await expectHomeWithSiteData(page);
});

test('shows a retry when the remote fails and recovers it with a page reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route(remoteEntry, (route) => route.abort());

  await page.goto('/#/projects');

  await expect(page.getByRole('alert')).toHaveText('Non è stato possibile caricare i progetti.');
  const retry = page.getByRole('button', { name: 'Riprova' });
  await expect(retry).toBeVisible();
  await expect(gallery(page)).toHaveCount(0);
  await expectSharedLayout(page);
  expect(errors).toContainEqual(expect.stringContaining('Unable to load the projects remote'));

  await page.unroute(remoteEntry);
  // A window property does not survive a reload, so its absence afterwards proves Riprova
  // reloaded the page instead of retrying the import in place.
  await page.evaluate(() => ((window as { beforeRetry?: boolean }).beforeRetry = true));
  await retry.click();

  await expectProjects(page);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await page.evaluate(() => (window as { beforeRetry?: boolean }).beforeRetry)).toBe(
    undefined,
  );
});

test('renders the remote standalone with the same card styles as inside the host', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/#/projects');
  await expectProjects(page);
  const embedded = await firstCardStyles(page, 'app-projects app-root');

  await page.goto(remoteStandaloneUrl);
  await expectStandaloneRemote(page);
  await expect(page.locator('app-shell')).toHaveCount(0);

  expect(await firstCardStyles(page, 'app-root')).toEqual(embedded);
});

test('captures deterministic desktop and mobile visual baselines @visual', async ({
  page,
}, testInfo) => {
  const generateBaselines = process.env.GENERATE_VISUAL_BASELINES === '1';

  for (const visualPage of visualPages) {
    await page.setViewportSize(visualViewports[0].viewport);
    await page.goto(visualPage.url);
    await visualPage.ready(page);

    for (const { name, viewport } of visualViewports) {
      const fileName = `${visualPage.name}-${name}.png`;
      await page.setViewportSize(viewport);

      if (generateBaselines) {
        await page.screenshot({
          path: testInfo.outputPath('baseline-candidates', fileName),
          fullPage: true,
          animations: 'disabled',
        });
      } else {
        await expect(page).toHaveScreenshot(fileName, {
          fullPage: true,
          animations: 'disabled',
        });
      }
    }
  }
});
