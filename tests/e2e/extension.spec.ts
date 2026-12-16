import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, expect, test, type BrowserContext } from '@playwright/test';

const EXTENSION_PATH = path.resolve(import.meta.dirname, '../../.output/chrome-mv3');
const FIXTURES_DIR = path.resolve(import.meta.dirname, '../../fixtures');

function readFixture(name: string): string {
  return fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
}

async function launchExtensionContext(): Promise<{
  context: BrowserContext;
  userDataDir: string;
}> {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hn-reader-e2e-'));
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
    ],
  });

  return { context, userDataDir };
}

test.describe('HN Reader MV3 extension', () => {
  let context: BrowserContext;
  let userDataDir: string;

  test.beforeEach(async () => {
    const launched = await launchExtensionContext();
    context = launched.context;
    userDataDir = launched.userDataDir;

    await context.route('https://news.ycombinator.com/**', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/' || url.pathname === '/news') {
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: readFixture('frontpage.html') });
      } else if (url.pathname === '/item') {
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: readFixture('item-logged-in.html') });
      } else if (url.pathname === '/newcomments') {
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: readFixture('comments.html') });
      } else if (url.pathname === '/user') {
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: readFixture('user.html') });
      } else if (url.pathname === '/login') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: '<html><body><table id="hnmain"><tr><td><b>Login</b><form action="login"><input name="acct"></form></td></tr></table></body></html>',
        });
      } else if (url.pathname === '/vote' || url.pathname === '/hide' || url.pathname === '/fave' || url.pathname === '/comment') {
        await route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' });
      } else {
        await route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      }
    });
  });

  test.afterEach(async () => {
    if (context) await context.close();
    if (userDataDir) fs.rmSync(userDataDir, { recursive: true, force: true });
  });

  test('renders frontpage in Shadow DOM with zero FOUC and hides #hnmain', async () => {
    const page = await context.newPage();
    await page.goto('https://news.ycombinator.com/', { waitUntil: 'domcontentloaded' });

    const root = page.locator('hn-reader-root');
    await expect(root).toBeVisible();

    const activeAttr = await page.evaluate(() => document.documentElement.getAttribute('data-hnr-active'));
    expect(activeAttr).toBe('1');

    const hnmainDisplay = await page.evaluate(() => {
      const el = document.getElementById('hnmain');
      return el ? getComputedStyle(el).display : null;
    });
    expect(hnmainDisplay).toBe('none');

    // Playwright pierces open Shadow DOM automatically
    const stories = page.locator('[data-story-id]');
    await expect(stories).toHaveCount(30);
    await expect(page.getByTestId('more-link')).toBeVisible();

    // Verify Tailwind CSS + theme tokens applied inside Shadow DOM
    const headerBg = await page.locator('header').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(headerBg).toBe('rgb(255, 102, 0)');
  });

  test('passes through unsupported routes like /login natively', async () => {
    const page = await context.newPage();
    await page.goto('https://news.ycombinator.com/login', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#hnmain')).toBeVisible();
    await expect(page.locator('hn-reader-root')).toHaveCount(0);
    const activeAttr = await page.evaluate(() => document.documentElement.getAttribute('data-hnr-active'));
    expect(activeAttr).toBeNull();
  });

  test('renders read-only item view without upvote, Add comment, or reply buttons and supports left collapse + depth bands', async () => {
    const page = await context.newPage();
    await page.goto('https://news.ycombinator.com/item?id=50872798', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('item-view')).toBeVisible();

    // Distraction-free reading: no upvote, Add comment, reply, hide, past, or favorite links
    await expect(page.locator('[data-testid^="upvote-"]')).toHaveCount(0);
    await expect(page.getByTestId('top-comment-form')).toHaveCount(0);
    await expect(page.getByTestId('open-comment-composer')).toHaveCount(0);
    await expect(page.locator('[data-testid^="reply-btn-"]')).toHaveCount(0);
    await expect(page.locator('[data-testid^="hide-"]')).toHaveCount(0);
    await expect(page.locator('[data-testid^="fave-"]')).toHaveCount(0);
    await expect(page.locator('main a', { hasText: /^past$/i })).toHaveCount(0);

    // Back button is next to the title and navigates back to the story list
    await expect(page.getByTestId('item-back-btn')).toBeVisible();

    // Collapse first comment via left toggle button
    const firstCommentToggle = page.locator('[data-testid^="toggle-"]').first();
    await expect(firstCommentToggle).toHaveText('−');
    await firstCommentToggle.click();
    await expect(firstCommentToggle).toHaveText('+');
    await expect(page.locator('[data-testid^="collapsed-pill-"]').first()).toBeVisible();

    // Depth bands present on comment nodes
    await expect(page.locator('[data-depth-band="0"]').first()).toBeVisible();
  });

  test('supports arrow & vim keyboard navigation (↑/↓ rows, ← article, → comments, Enter opens)', async () => {
    const page = await context.newPage();
    await page.goto('https://news.ycombinator.com/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('story-list')).toBeVisible();
    await page.bringToFront();

    // ArrowDown focuses row 0 with article selected by default
    await page.keyboard.press('ArrowDown');
    const row0 = page.locator('[data-story-id]').nth(0);
    await expect(row0).toHaveAttribute('data-focused', 'true');
    await expect(row0).toHaveAttribute('data-focus-target', 'article');

    // ArrowRight switches target to comments; ArrowLeft switches back to article
    await page.keyboard.press('ArrowRight');
    await expect(row0).toHaveAttribute('data-focus-target', 'comments');
    await page.keyboard.press('ArrowLeft');
    await expect(row0).toHaveAttribute('data-focus-target', 'article');

    // j/ArrowDown moves to row 1; k/ArrowUp moves back to row 0
    await page.keyboard.press('j');
    await expect(page.locator('[data-story-id]').nth(1)).toHaveAttribute('data-focused', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(row0).toHaveAttribute('data-focused', 'true');

    // Select comments on row 0 and press Enter -> navigates to that exact story's /item?id=...
    const firstId = await row0.getAttribute('data-story-id');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/item\\?id=${firstId}`));

    // Clicking back button returns to frontpage
    await expect(page.getByTestId('item-back-btn')).toBeVisible();
    await page.getByTestId('item-back-btn').click();
    await expect(page.getByTestId('story-list')).toBeVisible();
  });

  test('tracks article and comments visited states separately and persists across reload', async () => {
    const page = await context.newPage();
    await page.goto('https://news.ycombinator.com/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('story-list')).toBeVisible();

    const firstRow = page.locator('[data-story-id]').first();
    const firstId = await firstRow.getAttribute('data-story-id');
    expect(firstId).toBeTruthy();

    // Clicking comments link ONLY marks comments visited, NOT the article
    await page.getByTestId(`comments-link-${firstId}`).click({ button: 'middle' });
    await expect(firstRow).toHaveAttribute('data-comments-visited', 'true');
    await expect(firstRow).not.toHaveAttribute('data-article-visited', 'true');

    // Clicking article link marks article visited independently
    await page.getByTestId(`story-link-${firstId}`).click({ button: 'middle' });
    await expect(firstRow).toHaveAttribute('data-article-visited', 'true');
    await expect(page.getByTestId(`visited-article-badge-${firstId}`)).toBeVisible();

    // Reload and verify both persist via chrome.storage.local
    await page.reload({ waitUntil: 'domcontentloaded' });
    const reloadedRow = page.locator(`[data-story-id="${firstId}"]`);
    await expect(reloadedRow).toHaveAttribute('data-article-visited', 'true');
    await expect(reloadedRow).toHaveAttribute('data-comments-visited', 'true');

    // Clearing article visited leaves comments visited intact
    await page.getByTestId(`mark-unread-${firstId}`).click();
    await expect(reloadedRow).not.toHaveAttribute('data-article-visited', 'true');
    await expect(reloadedRow).toHaveAttribute('data-comments-visited', 'true');
  });

  test('popup toggles layout & theme live and disables extension on HN tab', async () => {
    const hnPage = await context.newPage();
    await hnPage.goto('https://news.ycombinator.com/', { waitUntil: 'domcontentloaded' });
    await expect(hnPage.getByTestId('hnr-root')).toHaveAttribute('data-theme', 'light');
    await expect(hnPage.getByTestId('hnr-root')).toHaveAttribute('data-layout', 'classic');

    // Discover extension ID via chrome://extensions
    const extPage = await context.newPage();
    await extPage.goto('chrome://extensions/');
    const extensionId = await extPage.evaluate(() => {
      const mgr = document.querySelector('extensions-manager');
      const itemList = mgr?.shadowRoot?.querySelector('extensions-item-list');
      const item = itemList?.shadowRoot?.querySelector('extensions-item');
      return item?.getAttribute('id') ?? '';
    });
    await extPage.close();
    expect(extensionId).toBeTruthy();

    const popupPage = await context.newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);

    // Switch layout to modern in popup -> updates HN tab reactively
    await popupPage.getByTestId('popup-layout-modern').click();
    await expect(hnPage.getByTestId('hnr-root')).toHaveAttribute('data-layout', 'modern');

    // Switch theme to Catppuccin Mocha via popup -> updates HN tab reactively
    await popupPage.getByTestId('popup-theme-catppuccin-mocha').click();
    await expect(hnPage.getByTestId('hnr-root')).toHaveAttribute('data-theme', 'catppuccin-mocha');

    // Switch theme to Tokyo Night via in-page header Theme Picker popover
    await hnPage.getByTestId('theme-toggle').click();
    await hnPage.getByTestId('theme-option-tokyo-night').click();
    await expect(hnPage.getByTestId('hnr-root')).toHaveAttribute('data-theme', 'tokyo-night');

    // Disable extension in popup -> HN tab reloads into native HN
    await popupPage.getByTestId('popup-enable-toggle').click();
    await expect(hnPage.locator('#hnmain')).toBeVisible({ timeout: 5000 });
    await expect(hnPage.locator('hn-reader-root')).toHaveCount(0);
  });
});
