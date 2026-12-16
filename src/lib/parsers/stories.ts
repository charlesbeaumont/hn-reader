import type { StoryItem, StoryListPage } from '../types';
import {
  cleanText,
  extractUserFromAnchor,
  parseFooterLinks,
  parseInteger,
  parseMoreUrl,
  resolveHref,
} from './helpers';
import { parseNav } from './nav';

export function parseStoryRow(
  athingRow: HTMLTableRowElement,
  subtextRow: HTMLTableRowElement | null,
  baseUrl: URL
): StoryItem | null {
  const id = athingRow.getAttribute('id')?.trim() || '';
  const titleAnchor =
    athingRow.querySelector<HTMLAnchorElement>('.titleline > a[href]') ??
    athingRow.querySelector<HTMLAnchorElement>('td.title a.storylink[href]');
  if (!titleAnchor) return null;

  const rawTitle = cleanText(titleAnchor.textContent);
  const title = rawTitle || '(untitled)';
  const url = resolveHref(titleAnchor.getAttribute('href'), baseUrl) ?? baseUrl.toString();

  const rankText = cleanText(athingRow.querySelector('.rank')?.textContent);
  const rank = parseInteger(rankText);

  const siteAnchor = athingRow.querySelector<HTMLAnchorElement>('.sitebit a[href]');
  const domain = cleanText(athingRow.querySelector('.sitestr')?.textContent) || null;
  const domainUrl = resolveHref(siteAnchor?.getAttribute('href'), baseUrl);

  const upAnchor = athingRow.querySelector<HTMLAnchorElement>('a[id^="up_"]');
  const upvoteUrl = resolveHref(upAnchor?.getAttribute('href'), baseUrl);
  const isUpvotedFromArrow = Boolean(upAnchor?.classList.contains('nosee'));

  const subtextCell = subtextRow?.querySelector<HTMLElement>('td.subtext') ?? null;

  const scoreEl = subtextCell?.querySelector('.score');
  const points = parseInteger(scoreEl?.textContent);

  const userAnchor = subtextCell?.querySelector<HTMLAnchorElement>('a.hnuser, a[href^="user?id="]');
  const { author, authorUrl, isNewUser } = extractUserFromAnchor(userAnchor, baseUrl);

  const ageSpan = subtextCell?.querySelector<HTMLElement>('.age');
  const ageAnchor = ageSpan?.querySelector<HTMLAnchorElement>('a[href]') ?? null;
  const ageText = cleanText(ageAnchor?.textContent ?? ageSpan?.textContent) || null;
  const ageIso = ageSpan?.getAttribute('title')?.split(' ')[0] || null;

  const fallbackItemUrl = id
    ? new URL(`/item?id=${id}`, baseUrl).toString()
    : resolveHref(ageAnchor?.getAttribute('href'), baseUrl) ?? url;
  const itemUrl = resolveHref(ageAnchor?.getAttribute('href'), baseUrl) ?? fallbackItemUrl;

  let unvoteUrl: string | null = null;
  let hideUrl: string | null = null;
  let faveUrl: string | null = null;
  let isFavorited = false;
  let flagUrl: string | null = null;
  let pastUrl: string | null = null;
  let commentCount: number | null = null;
  let commentLabel: string | null = null;

  if (subtextCell) {
    for (const a of subtextCell.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (a === userAnchor || a === ageAnchor) continue;
      const hrefAttr = a.getAttribute('href') ?? '';
      const text = cleanText(a.textContent).toLowerCase();
      const resolved = resolveHref(hrefAttr, baseUrl);
      if (!resolved) continue;

      if (a.id.startsWith('un_') || text === 'unvote') {
        unvoteUrl = resolved;
      } else if (hrefAttr.startsWith('hide?') || text === 'hide') {
        hideUrl = resolved;
      } else if (hrefAttr.startsWith('fave?') || text === 'favorite' || text === 'un-favorite') {
        faveUrl = resolved;
        isFavorited = text === 'un-favorite' || hrefAttr.includes('un=t');
      } else if (hrefAttr.startsWith('flag?') || text === 'flag' || text === 'unflag') {
        flagUrl = resolved;
      } else if (a.classList.contains('hnpast') || text === 'past') {
        pastUrl = resolved;
      } else if (hrefAttr.startsWith('item?id=')) {
        if (text === 'discuss') {
          commentCount = 0;
          commentLabel = 'discuss';
        } else if (/\d+\s+comments?/.test(text)) {
          commentCount = parseInteger(text);
          commentLabel = cleanText(a.textContent);
        }
      }
    }
  }

  const isDead = rawTitle.startsWith('[dead]') || rawTitle.startsWith('[flagged]');
  const isUpvoted = isUpvotedFromArrow || Boolean(unvoteUrl);
  const isJob = points === null && author === null && commentCount === null && !upvoteUrl && !isDead;

  return {
    id: id || itemUrl,
    rank,
    title,
    url,
    domain,
    domainUrl,
    points,
    author,
    authorUrl,
    isNewUser,
    ageText,
    ageIso,
    itemUrl,
    commentCount,
    commentLabel,
    upvoteUrl,
    unvoteUrl,
    isUpvoted,
    hideUrl,
    faveUrl,
    isFavorited,
    flagUrl,
    pastUrl,
    isJob,
    isDead,
  };
}

export function parseStoryList(doc: Document, baseUrl: URL): StoryListPage {
  const nav = parseNav(doc, baseUrl);
  const stories: StoryItem[] = [];

  const athingRows = doc.querySelectorAll<HTMLTableRowElement>('tr.athing');
  for (const row of athingRows) {
    // Skip rows that are comments rather than story submissions
    if (row.classList.contains('comtr')) continue;
    const next = row.nextElementSibling;
    const subtextRow =
      next instanceof HTMLTableRowElement && next.querySelector('td.subtext') ? next : null;
    const story = parseStoryRow(row, subtextRow, baseUrl);
    if (story) {
      stories.push(story);
    }
  }

  // Optional notice bar on pages like /front, /show, /jobs, /from
  let noticeHtml: string | null = null;
  const bigbox = doc.querySelector('#bigbox');
  if (bigbox) {
    const firstTable = bigbox.querySelector('table');
    if (firstTable) {
      const firstRow = firstTable.querySelector('tr');
      if (firstRow && !firstRow.classList.contains('athing') && cleanText(firstRow.textContent)) {
        const td = firstRow.querySelector('td:last-child');
        if (td && !td.querySelector('a.morelink')) {
          noticeHtml = td.innerHTML.trim() || null;
        }
      }
    }
  }

  // Optional YC banner above .yclinks
  let bannerHtml: string | null = null;
  const yclinksCenter = doc.querySelector('.yclinks')?.closest('center');
  if (yclinksCenter) {
    let prev = yclinksCenter.previousElementSibling;
    while (prev && prev.tagName === 'BR') {
      prev = prev.previousElementSibling;
    }
    if (prev && prev.tagName === 'CENTER' && cleanText(prev.textContent)) {
      bannerHtml = prev.innerHTML.trim();
    }
  }

  return {
    kind: 'stories',
    nav,
    pageTitle: cleanText(doc.title) || 'Hacker News',
    stories,
    moreUrl: parseMoreUrl(doc, baseUrl),
    noticeHtml,
    bannerHtml,
    footerLinks: parseFooterLinks(doc, baseUrl),
  };
}
