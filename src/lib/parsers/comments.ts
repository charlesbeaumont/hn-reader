import type { CommentStreamItem, CommentStreamPage } from '../types';
import {
  cleanText,
  extractUserFromAnchor,
  parseFooterLinks,
  parseMoreUrl,
  resolveHref,
} from './helpers';
import { parseNav } from './nav';

export function parseCommentStream(doc: Document, baseUrl: URL): CommentStreamPage {
  const nav = parseNav(doc, baseUrl);
  const items: CommentStreamItem[] = [];

  const rows = doc.querySelectorAll<HTMLTableRowElement>('#bigbox tr.athing');
  for (const row of rows) {
    const id = row.getAttribute('id')?.trim() || '';
    const comhead = row.querySelector<HTMLElement>('.comhead');
    if (!comhead) continue;

    const userAnchor = comhead.querySelector<HTMLAnchorElement>('a.hnuser, a[href^="user?id="]');
    const { author, authorUrl, isNewUser } = extractUserFromAnchor(userAnchor, baseUrl);

    const ageSpan = comhead.querySelector<HTMLElement>('.age');
    const ageAnchor = ageSpan?.querySelector<HTMLAnchorElement>('a[href]') ?? null;
    const ageText = cleanText(ageAnchor?.textContent ?? ageSpan?.textContent) || null;
    const ageIso = ageSpan?.getAttribute('title')?.split(' ')[0] || null;
    const itemUrl =
      resolveHref(ageAnchor?.getAttribute('href'), baseUrl) ??
      new URL(`/item?id=${id}`, baseUrl).toString();

    let parentUrl: string | null = null;
    let contextUrl: string | null = null;
    let unvoteUrl: string | null = null;

    for (const a of comhead.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (a === userAnchor || a === ageAnchor) continue;
      const text = cleanText(a.textContent).toLowerCase();
      const resolved = resolveHref(a.getAttribute('href'), baseUrl);
      if (!resolved) continue;
      if (text === 'parent') parentUrl = resolved;
      else if (text === 'context') contextUrl = resolved;
      else if (a.id.startsWith('un_') || text === 'unvote') unvoteUrl = resolved;
    }

    const onStoryAnchor = comhead.querySelector<HTMLAnchorElement>('.onstory a[href]');
    const onStoryTitle = onStoryAnchor
      ? cleanText(onStoryAnchor.getAttribute('title') || onStoryAnchor.textContent) || null
      : null;
    const onStoryUrl = resolveHref(onStoryAnchor?.getAttribute('href'), baseUrl);

    const upAnchor = row.querySelector<HTMLAnchorElement>('a[id^="up_"]');
    const upvoteUrl = resolveHref(upAnchor?.getAttribute('href'), baseUrl);
    const isUpvoted = Boolean(upAnchor?.classList.contains('nosee') || unvoteUrl);

    const commtext = row.querySelector<HTMLElement>('.commtext');
    let colorClass = 'c00';
    if (commtext) {
      for (const cls of commtext.classList) {
        if (/^c[0-9a-f]{2}$/i.test(cls)) {
          colorClass = cls.toLowerCase();
          break;
        }
      }
    }

    const headText = cleanText(comhead.textContent).toLowerCase();
    const isDead = headText.includes('[dead]') || cleanText(commtext?.textContent) === '[dead]';

    items.push({
      id,
      author,
      authorUrl,
      isNewUser,
      ageText,
      ageIso,
      itemUrl,
      parentUrl,
      contextUrl,
      onStoryTitle,
      onStoryUrl,
      textHtml: commtext?.innerHTML.trim() || (isDead ? '[dead]' : ''),
      colorClass,
      isDead,
      upvoteUrl,
      unvoteUrl,
      isUpvoted,
    });
  }

  return {
    kind: 'comments',
    nav,
    pageTitle: cleanText(doc.title) || 'Comments | Hacker News',
    items,
    moreUrl: parseMoreUrl(doc, baseUrl),
    footerLinks: parseFooterLinks(doc, baseUrl),
  };
}
