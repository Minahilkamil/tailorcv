import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const PASSWORD = 'correct-horse-1';
const JD = `Junior Full Stack Developer
Essential:
- React and SQL
- Git
Desirable:
- Docker`;

const tab = (page: Page, name: RegExp) => page.locator('.appnav').getByRole('button', { name });

async function register(page: Page, email: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'I need an account' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
}

test('sign up, tailor a CV, track it, write a letter, and everything survives a reload and a new login', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await register(page, email);

  // Welcome screen -> sample data
  await page.getByRole('button', { name: 'Explore with sample data' }).click();
  await expect(page.getByRole('heading', { name: 'Master profile' })).toBeVisible();
  await expect(page.getByLabel('Full name')).toHaveValue('Alex Morgan');

  // CV tab: paste the job ad and tailor
  await tab(page, /^CV$/).click();
  await page.getByLabel('Job description').fill(JD);
  await page.getByRole('button', { name: 'Tailor my CV' }).click();
  await expect(page.getByText('Must-have')).toBeVisible();
  await expect(page.getByText('Not in your profile:')).toContainText('Docker'); // honest gap list
  const paper = page.locator('article.cv-paper');
  await expect(paper).toContainText('Alex Morgan');
  await expect(paper).toContainText('Study Planner');

  // Removing a bullet by clicking it on the CV
  const bullet = paper.locator('li.clickable').first();
  const bulletText = (await bullet.textContent())!.trim();
  await bullet.click();
  await expect(paper).not.toContainText(bulletText);

  // AI is not configured on this test server, so the button is off and says why
  await expect(page.getByText('AI is not set up on the server')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Improve with AI' })).toBeDisabled();

  // Save to tracker (wait for the server save before reloading)
  await page.getByLabel('Company').fill('Acme Ltd');
  const saved = page.waitForResponse((r) => r.url().includes('/api/documents/applications') && r.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Save to tracker' }).click();
  await saved;
  await expect(page.getByRole('button', { name: 'Saved. Open tracker' })).toBeVisible();

  // Tracker shows it; the exact CV that was sent can be viewed
  await tab(page, /^Tracker/).click();
  await expect(page.getByText('Acme Ltd')).toBeVisible();
  await page.getByRole('button', { name: /Acme Ltd/ }).click();
  await page.getByRole('button', { name: 'View the CV I sent' }).click();
  await expect(page.locator('article.cv-paper')).toContainText('Alex Morgan');
  await page.getByRole('button', { name: 'Back to tracker' }).click();

  // Write tab: draft built from the saved application
  await tab(page, /^Write$/).click();
  await expect(page.getByLabel('Draft')).toHaveValue(/Dear Hiring Manager/);
  await expect(page.getByLabel('Draft')).toHaveValue(/Acme Ltd/);
  await expect(page.getByLabel('Draft')).not.toHaveValue(/Docker/);

  // Reload: still signed in, data comes back from the server
  await page.reload();
  await tab(page, /^Tracker/).click();
  await expect(page.getByText('Acme Ltd')).toBeVisible();

  // Sign out and back in as the same user
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).first().click();
  await tab(page, /^Tracker/).click();
  await expect(page.getByText('Acme Ltd')).toBeVisible();
});

test('wrong password shows a clear message and a new user starts empty', async ({ page }) => {
  const email = `e2e-b-${Date.now()}@example.com`;
  await register(page, email);
  await page.getByRole('button', { name: 'Start from scratch' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).first().click();
  await expect(page.getByRole('alert')).toContainText('Wrong email or password');

  // A different account never sees the first user's data
  await page.getByRole('button', { name: 'I need an account' }).click();
  await page.getByLabel('Email').fill(`e2e-c-${Date.now()}@example.com`);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('button', { name: 'Start from scratch' })).toBeVisible();
});

test('demo mode: try the tool without an account, and nothing touches the server', async ({ page }) => {
  const dataCalls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/documents') || r.url().includes('/api/ai')) dataCalls.push(r.url());
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo (no account)' }).click();
  await expect(page.getByText('Demo mode', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Full name')).toHaveValue('Alex Morgan'); // sample data is preloaded

  await tab(page, /^CV$/).click();
  await page.getByRole('button', { name: 'Use a sample job ad' }).click();
  await page.getByRole('button', { name: 'Tailor my CV' }).click();
  await expect(page.getByText('Must-have')).toBeVisible();
  await expect(page.locator('article.cv-paper')).toContainText('Study Planner');
  await expect(page.getByRole('button', { name: 'Improve with AI' })).toBeDisabled();

  // The Share tab (needs an account) is not offered in the demo
  await expect(tab(page, /^Share$/)).toHaveCount(0);

  // The demo survives a reload in the same tab, then exits cleanly
  await page.reload();
  await expect(page.getByText('Demo mode', { exact: true })).toBeVisible();
  await page.locator('.appnav').getByRole('button', { name: 'Exit demo' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  expect(dataCalls).toEqual([]);
});

test('public page: publish, respect privacy choices, follow profile edits, unpublish', async ({ page, browser }) => {
  const slug = `alex-e2e-${Date.now()}`;
  await register(page, `e2e-pub-${Date.now()}@example.com`);
  // The profile autosaves after a short delay; wait until the server has it before publishing.
  const profileSaved = page.waitForResponse((r) => r.url().includes('/api/documents/profile') && r.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Explore with sample data' }).click();
  await expect(page.getByLabel('Full name')).toHaveValue('Alex Morgan');
  await profileSaved;

  // Publish from the Share tab (email is off by default)
  await tab(page, /^Share$/).click();
  await page.getByLabel('Link name').fill(slug);
  await page.getByLabel(/Published: anyone/).check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved. Your page is live.')).toBeVisible();

  // A visitor with NO account (fresh browser context) can see it
  const visitor = await browser.newContext({ baseURL: page.url().split('/').slice(0, 3).join('/') });
  const pub = await visitor.newPage();
  await pub.goto(`/u/${slug}`);
  await expect(pub.getByRole('heading', { name: 'Alex Morgan' })).toBeVisible();
  await expect(pub.getByText('Study Planner')).toBeVisible();
  await expect(pub.getByText('alex.morgan@example.com')).toHaveCount(0); // private by default
  await expect(pub.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

  // Turn the email on: the page follows
  await page.getByLabel('Email', { exact: true }).check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved. Your page is live.')).toBeVisible();
  await pub.reload();
  await expect(pub.getByText('alex.morgan@example.com')).toBeVisible();

  // A profile edit shows up on the public page without republishing
  await tab(page, /^Profile$/).click();
  const edited = page.waitForResponse((r) => r.url().includes('/api/documents/profile') && r.request().method() === 'PUT');
  await page.getByLabel('Full name').fill('Alex Changed');
  await edited;
  await pub.reload();
  await expect(pub.getByRole('heading', { name: 'Alex Changed' })).toBeVisible();

  // Unpublish: the page disappears
  await tab(page, /^Share$/).click();
  await page.getByLabel(/Published: anyone/).uncheck();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved. Your page is not public.')).toBeVisible();
  await pub.reload();
  await expect(pub.getByText('This page is not available')).toBeVisible();
  await visitor.close();
});

test('account settings: change the password, then sign in with the new one', async ({ page }) => {
  const email = `e2e-pwchange-${Date.now()}@example.com`;
  await register(page, email);
  await page.getByRole('button', { name: 'Start from scratch' }).click();

  await tab(page, /^Account$/).click();
  await page.getByLabel('Current password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('New password', { exact: true }).fill('new-horse-2');
  await page.getByLabel('Confirm new password', { exact: true }).fill('new-horse-2');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByText('Password updated.')).toBeVisible();

  // Sign out, then back in with the new password
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('new-horse-2');
  await page.getByRole('button', { name: 'Sign in' }).first().click();
  await expect(tab(page, /^Account$/)).toBeVisible();
});

test('account settings: a wrong current password shows a clear error and keeps you signed in', async ({ page }) => {
  const email = `e2e-pwwrong-${Date.now()}@example.com`;
  await register(page, email);
  await page.getByRole('button', { name: 'Start from scratch' }).click();

  await tab(page, /^Account$/).click();
  await page.getByLabel('Current password', { exact: true }).fill('not-the-password');
  await page.getByLabel('New password', { exact: true }).fill('new-horse-2');
  await page.getByLabel('Confirm new password', { exact: true }).fill('new-horse-2');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByRole('alert')).toContainText('current password is incorrect');
  await expect(tab(page, /^Account$/)).toBeVisible();
});

test('account settings: delete the account, then signing in fails', async ({ page }) => {
  const email = `e2e-delete-${Date.now()}@example.com`;
  await register(page, email);
  await page.getByRole('button', { name: 'Start from scratch' }).click();

  await tab(page, /^Account$/).click();
  await page.getByLabel('Type your password to delete', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByText('Your account has been deleted.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  // The account is gone: signing in again is rejected
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).first().click();
  await expect(page.getByRole('alert')).toContainText('Wrong email or password');
});

test('multiple CVs: create two, switch between them, both survive a reload, delete one', async ({ page }) => {
  const email = `e2e-cvs-${Date.now()}@example.com`;
  await register(page, email);
  await page.getByRole('button', { name: 'Explore with sample data' }).click();
  await expect(page.getByRole('heading', { name: 'Master profile' })).toBeVisible();

  await tab(page, /^CV$/).click();
  const saved = () => page.waitForResponse((r) => r.url().includes('/api/documents/cvs') && r.request().method() === 'PUT');
  const picker = page.getByLabel('Saved CVs');
  const options = picker.locator('option');
  await expect(picker).toBeVisible();
  await expect(options).toHaveText(['My CV']);

  // Rename the default CV, then tailor it to one job ad
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByLabel('New name').fill('Frontend role at Acme');
  const renamed = saved();
  await page.getByRole('button', { name: 'Save name' }).click();
  await renamed;
  await expect(page.getByText('Renamed to “Frontend role at Acme”.')).toBeVisible();
  await page.getByLabel('Job description').fill(JD);

  // A second, independent CV
  await page.getByRole('button', { name: 'New CV' }).click();
  await page.getByLabel('New CV name').fill('Data role at Globex');
  const created = saved();
  await page.getByRole('button', { name: 'Create CV' }).click();
  await created;
  await expect(page.getByText('Created “Data role at Globex”.')).toBeVisible();
  await expect(options).toHaveText(['Frontend role at Acme', 'Data role at Globex']);
  await expect(page.getByLabel('Job description')).toHaveValue(''); // the new CV starts blank

  // Reload: both CVs come back, and the first one kept its tailoring
  await page.reload();
  await tab(page, /^CV$/).click();
  await expect(options).toHaveText(['Frontend role at Acme', 'Data role at Globex']);
  await expect(page.getByLabel('Job description')).toHaveValue(JD);

  // Switch to the other CV and back
  await picker.selectOption({ label: 'Data role at Globex' });
  await expect(page.getByLabel('Job description')).toHaveValue('');
  await picker.selectOption({ label: 'Frontend role at Acme' });
  await expect(page.getByLabel('Job description')).toHaveValue(JD);

  // Delete the active CV (with confirmation); the other one stays
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  const deleted = saved();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete CV' }).click();
  await deleted;
  await expect(page.getByText('Deleted “Frontend role at Acme”.')).toBeVisible();
  await expect(options).toHaveText(['Data role at Globex']);
});
