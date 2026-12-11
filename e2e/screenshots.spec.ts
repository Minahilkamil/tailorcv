// Regenerates the README screenshots from the real app: `npm run screenshots`.
// Skipped in normal test runs so it never slows CI down.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { SAMPLE_JD } from '../src/data/sampleJd';

test.skip(!process.env.SCREENSHOTS, 'only runs with SCREENSHOTS=1');
test.use({ viewport: { width: 1440, height: 900 } });

const OUT = 'docs/screenshots';
const tab = (page: Page, name: RegExp) => page.locator('.appnav').getByRole('button', { name });

test('README screenshots', async ({ page, browser }) => {
  const stamp = Date.now();

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Try the demo (no account)' })).toBeVisible();
  await page.screenshot({ path: `${OUT}/01-landing.png` });

  await page.getByRole('button', { name: 'I need an account' }).click();
  await page.getByLabel('Email').fill(`shots-${stamp}@example.com`);
  await page.getByLabel(/^Password/).fill('correct-horse-1');
  await page.getByLabel('Confirm password').fill('correct-horse-1');
  await page.getByRole('button', { name: 'Create account' }).click();
  const profileSaved = page.waitForResponse((r) => r.url().includes('/api/documents/profile') && r.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Explore with sample data' }).click();
  await expect(page.getByRole('heading', { name: 'Master profile' })).toBeVisible();
  await profileSaved;
  await page.screenshot({ path: `${OUT}/02-profile.png` });

  await tab(page, /^CV$/).click();
  await page.getByLabel('Job description').fill(SAMPLE_JD);
  await page.getByRole('button', { name: 'Tailor my CV' }).click();
  await expect(page.getByText('Must-have')).toBeVisible();
  await page.screenshot({ path: `${OUT}/03-cv-tailored.png` });

  await page.getByLabel('Company').fill('Acme Digital');
  const saved = page.waitForResponse((r) => r.url().includes('/api/documents/applications') && r.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Save to tracker' }).click();
  await saved;
  await tab(page, /^Tracker/).click();
  await expect(page.getByText('Acme Digital')).toBeVisible();
  await page.screenshot({ path: `${OUT}/04-tracker.png` });

  await tab(page, /^Write$/).click();
  await expect(page.getByLabel('Draft')).toHaveValue(/Dear Hiring Manager/);
  await page.screenshot({ path: `${OUT}/05-letter.png` });

  await tab(page, /^Share$/).click();
  await page.getByLabel('Link name').fill(`alex-morgan-${stamp}`);
  await page.getByLabel(/Published: anyone/).check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved. Your page is live.')).toBeVisible();

  const visitor = await browser.newContext({ baseURL: page.url().split('/').slice(0, 3).join('/'), viewport: { width: 1440, height: 900 } });
  const pub = await visitor.newPage();
  await pub.goto(`/u/alex-morgan-${stamp}`);
  await expect(pub.getByRole('heading', { name: 'Alex Morgan' })).toBeVisible();
  await pub.screenshot({ path: `${OUT}/06-public-page.png` });
  await visitor.close();
});
