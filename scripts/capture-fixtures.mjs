#!/usr/bin/env node
/**
 * Captures real Hacker News HTML snapshots into fixtures/ for deterministic
 * unit tests, Fixture Workbench development, and offline Playwright E2E tests.
 *
 * Polite rate-limiting: 1200ms pause between requests to avoid HN throttling.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.resolve(__dirname, '../fixtures');
const BASE_URL = 'https://news.ycombinator.com';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchHtml(urlPath) {
  const url = `${BASE_URL}${urlPath}`;
  console.log(`Fetching ${url}...`);
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'hn-reader-fixture-capture/0.1 (+https://github.com/local/hn-reader)',
      Accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  const html = await res.text();
  if (!html.includes('id="hnmain"')) {
    throw new Error(`Unexpected response from ${url} (missing #hnmain — possibly rate-limited)`);
  }
  return html;
}

function findStoryWithMostComments(html) {
  // Match item links like <a href="item?id=12345">234&nbsp;comments</a>
  const regex = /<a href="item\?id=(\d+)">(\d+)(?:&nbsp;|\s+)comments?<\/a>/g;
  let bestId = null;
  let bestCount = -1;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const id = match[1];
    const count = Number.parseInt(match[2], 10);
    if (count > bestCount) {
      bestCount = count;
      bestId = id;
    }
  }
  return { id: bestId, count: bestCount };
}

function findFirstStoryId(html) {
  const match = html.match(/<tr class="athing submission" id="(\d+)">/);
  return match ? match[1] : null;
}

function createLoggedInFixture(itemHtml) {
  // Synthesize a realistic logged-in version of an item page using fake auth/hmac tokens
  // matching HN's exact DOM structure (zero real secrets).
  let out = itemHtml;

  // 1. Replace login link in header with #me, karma, and #logout
  out = out.replace(
    /<a href="login\?goto=[^"]*">login<\/a>/,
    `<a id="me" href="user?id=testreader">testreader</a>&nbsp;(1337)&nbsp;|&nbsp;<a id="logout" rel="nofollow" href="logout?auth=fakeauth00000000000000000000000000000001&amp;goto=news">logout</a>`
  );

  // 2. Replace unauthenticated vote?id=...&how=up&goto=... with signed auth links (HN uses single or double quotes)
  out = out.replace(
    /href=(['"])vote\?id=(\d+)&amp;how=up&amp;goto=[^'"]*\1/g,
    'href=$1vote?id=$2&amp;how=up&amp;auth=fakeauth00000000000000000000000000000001&amp;goto=item%3Fid%3D$2$1'
  );

  // 3. Extract the story ID from the first submission row
  const storyIdMatch = out.match(/<tr class="athing submission" id="(\d+)">/);
  const storyId = storyIdMatch ? storyIdMatch[1] : '99999999';

  // 4. Replace unauthenticated fave?id=... with signed auth link and add hide link
  out = out.replace(
    /href=(['"])fave\?id=(\d+)\1/g,
    'href=$1fave?id=$2&amp;auth=fakeauth00000000000000000000000000000001$1'
  );
  if (!out.includes(`hide?id=${storyId}`)) {
    out = out.replace(
      /(<a href="fave\?id=\d+[^"]*">favorite<\/a>)/,
      `<a href="hide?id=${storyId}&amp;auth=fakeauth00000000000000000000000000000001&amp;goto=item%3Fid%3D${storyId}">hide</a> | $1`
    );
  }

  // 5. Ensure top-level comment form has realistic signed hmac
  if (out.includes('action="comment"')) {
    out = out.replace(
      /<input type="hidden" name="hmac" value="[^"]*">/,
      '<input type="hidden" name="hmac" value="fakehmac00000000000000000000000000000001">'
    );
  } else {
    // Inject a standard HN comment form right before </table> of .fatitem
    const formHtml = `<tr style="height:10px"></tr><tr><td colspan="2"></td><td><form action="comment" method="post"><input type="hidden" name="parent" value="${storyId}"><input type="hidden" name="goto" value="item?id=${storyId}"><input type="hidden" name="hmac" value="fakehmac00000000000000000000000000000001"><textarea name="text" rows="8" cols="80" wrap="virtual"></textarea><br><br><input type="submit" value="add comment"></form></td></tr>`;
    out = out.replace(/(<table class="fatitem"[\s\S]*?)(<\/table>)/, `$1${formHtml}$2`);
  }

  return out;
}

async function main() {
  await fs.mkdir(FIXTURES_DIR, { recursive: true });

  const frontpage = await fetchHtml('/');
  await fs.writeFile(path.join(FIXTURES_DIR, 'frontpage.html'), frontpage, 'utf8');

  const topDiscussion = findStoryWithMostComments(frontpage);
  const deepId = topDiscussion.id || findFirstStoryId(frontpage);
  if (!deepId) throw new Error('Could not find a story ID on frontpage');
  console.log(`Selected deep thread item?id=${deepId} (${topDiscussion.count} comments)`);

  await sleep(1200);
  const deepThread = await fetchHtml(`/item?id=${deepId}`);
  await fs.writeFile(path.join(FIXTURES_DIR, 'item-deep-thread.html'), deepThread, 'utf8');

  await sleep(1200);
  const askList = await fetchHtml('/ask');
  const askDiscussion = findStoryWithMostComments(askList);
  const askId = askDiscussion.id || findFirstStoryId(askList);
  if (!askId) throw new Error('Could not find an Ask HN story ID');
  console.log(`Selected Ask HN item?id=${askId} (${askDiscussion.count} comments)`);

  await sleep(1200);
  const itemAsk = await fetchHtml(`/item?id=${askId}`);
  await fs.writeFile(path.join(FIXTURES_DIR, 'item-ask.html'), itemAsk, 'utf8');

  const loggedIn = createLoggedInFixture(itemAsk);
  await fs.writeFile(path.join(FIXTURES_DIR, 'item-logged-in.html'), loggedIn, 'utf8');

  await sleep(1200);
  const comments = await fetchHtml('/newcomments');
  await fs.writeFile(path.join(FIXTURES_DIR, 'comments.html'), comments, 'utf8');

  await sleep(1200);
  const user = await fetchHtml('/user?id=dang');
  await fs.writeFile(path.join(FIXTURES_DIR, 'user.html'), user, 'utf8');

  console.log('Done! Saved fixtures in', FIXTURES_DIR);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
