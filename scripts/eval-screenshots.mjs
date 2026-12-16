#!/usr/bin/env node
/**
 * Renders fixtures x themes x viewports using the real built MV3 extension
 * into eval-output/ + a side-by-side eval-output/gallery.html contact sheet.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXTENSION_PATH = path.resolve(__dirname, '../.output/chrome-mv3');
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');
const OUT_DIR = path.resolve(__dirname, '../eval-output');

const SCENES = [
  { id: 'frontpage', label: 'Frontpage', url: 'https://news.ycombinator.com/', fixture: 'frontpage.html' },
  { id: 'item', label: 'Item (Logged In)', url: 'https://news.ycombinator.com/item?id=50872798', fixture: 'item-logged-in.html' },
  { id: 'comments', label: 'Comments Stream', url: 'https://news.ycombinator.com/newcomments', fixture: 'comments.html' },
  { id: 'user', label: 'User Profile', url: 'https://news.ycombinator.com/user?id=dang', fixture: 'user.html' },
];

const THEMES = ['light', 'claude-warm', 'catppuccin-latte', 'catppuccin-mocha', 'tokyo-night', 'ember-dark'];

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop 1280', width: 1280, height: 900 },
  { id: 'mobile', label: 'Mobile 390', width: 390, height: 844 },
];

async function main() {
  if (!fs.existsSync(EXTENSION_PATH)) {
    throw new Error(`Extension not built at ${EXTENSION_PATH}. Run pnpm build first.`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hn-reader-eval-'));

  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
    ],
  });

  try {
    await context.route('https://news.ycombinator.com/**', async (route) => {
      const url = new URL(route.request().url());
      const match = SCENES.find((s) => new URL(s.url).pathname === url.pathname);
      if (match) {
        const html = fs.readFileSync(path.join(FIXTURES_DIR, match.fixture), 'utf8');
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
      } else {
        await route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      }
    });

    const page = await context.newPage();
    const entries = [];

    for (const scene of SCENES) {
      for (const theme of THEMES) {
        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(scene.url, { waitUntil: 'domcontentloaded' });
          await page.locator('hn-reader-root').waitFor({ state: 'visible' });

          // Pick theme via the header Theme Picker menu
          const current = await page.getByTestId('hnr-root').getAttribute('data-theme');
          if (current !== theme) {
            await page.getByTestId('theme-toggle').click();
            await page.getByTestId(`theme-option-${theme}`).click();
          }

          const filename = `${scene.id}-${theme}-${vp.id}.png`;
          await page.screenshot({ path: path.join(OUT_DIR, filename), fullPage: false });
          entries.push({ scene: scene.label, theme, viewport: vp.label, filename });
          console.log('Captured', filename);
        }
      }
    }

    const galleryHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>HN Reader — Visual Evaluation Gallery</title>
  <style>
    body { margin: 0; padding: 24px; background: #111; color: #eee; font-family: -apple-system, sans-serif; }
    h1 { margin: 0 0 16px; font-size: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; }
    .card { background: #1c1c1c; border: 1px solid #333; border-radius: 6px; overflow: hidden; }
    .meta { padding: 8px 12px; font-size: 12px; color: #ccc; border-bottom: 1px solid #2b2b2b; }
    img { display: block; width: 100%; height: auto; }
  </style>
</head>
<body>
  <h1>HN Reader — Visual Evaluation Gallery (${entries.length} captures)</h1>
  <div class="grid">
    ${entries
      .map(
        (e) => `<div class="card"><div class="meta"><strong>${e.scene}</strong> · ${e.theme} · ${e.viewport}</div><a href="./${e.filename}" target="_blank"><img src="./${e.filename}" loading="lazy" /></a></div>`
      )
      .join('\n')}
  </div>
</body>
</html>`;

    fs.writeFileSync(path.join(OUT_DIR, 'gallery.html'), galleryHtml, 'utf8');
    console.log('Gallery written to', path.join(OUT_DIR, 'gallery.html'));
  } finally {
    await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
