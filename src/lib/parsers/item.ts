import type { CommentNode, ItemPage } from '../types';
import { parseCommentFormFromDoc } from '../actions';
import {
  cleanText,
  extractUserFromAnchor,
  parseFooterLinks,
  parseMoreUrl,
  resolveHref,
} from './helpers';
import { parseNav } from './nav';
import { parseStoryRow } from './stories';

function parseIndent(row: HTMLTableRowElement): number {
  const indCell = row.querySelector<HTMLElement>('td.ind');
  if (!indCell) return 0;
  const attr = indCell.getAttribute('indent');
  if (attr !== null && attr !== '') {
    const parsed = Number.parseInt(attr, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
  }
  const spacer = indCell.querySelector<HTMLImageElement>('img[width]');
  if (spacer) {
    const width = Number.parseInt(spacer.getAttribute('width') ?? '0', 10);
    if (!Number.isNaN(width) && width > 0) return Math.round(width / 40);
  }
  return 0;
}

function parseColorClass(commtext: Element | null): string {
  if (!commtext) return 'c00';
  for (const cls of commtext.classList) {
    if (/^c[0-9a-f]{2}$/i.test(cls)) return cls.toLowerCase();
  }
  return 'c00';
}

function parseCommentRow(
  row: HTMLTableRowElement,
  storyAuthor: string | null,
  baseUrl: URL
): CommentNode {
  const id = row.getAttribute('id')?.trim() || '';
  const indent = parseIndent(row);
  const isCollapsed = row.classList.contains('coll');

  const comhead = row.querySelector<HTMLElement>('.comhead');
  const userAnchor = comhead?.querySelector<HTMLAnchorElement>('a.hnuser, a[href^="user?id="]') ?? null;
  const { author, authorUrl, isNewUser } = extractUserFromAnchor(userAnchor, baseUrl);
  const isOp = Boolean(storyAuthor && author && author === storyAuthor);

  const ageSpan = comhead?.querySelector<HTMLElement>('.age') ?? null;
  const ageAnchor = ageSpan?.querySelector<HTMLAnchorElement>('a[href]') ?? null;
  const ageText = cleanText(ageAnchor?.textContent ?? ageSpan?.textContent) || null;
  const ageIso = ageSpan?.getAttribute('title')?.split(' ')[0] || null;
  const itemUrl =
    resolveHref(ageAnchor?.getAttribute('href'), baseUrl) ??
    new URL(`/item?id=${id}`, baseUrl).toString();

  const upAnchor = row.querySelector<HTMLAnchorElement>('a[id^="up_"]');
  const downAnchor = row.querySelector<HTMLAnchorElement>('a[id^="down_"]');
  const upvoteUrl = resolveHref(upAnchor?.getAttribute('href'), baseUrl);
  const downvoteUrl = resolveHref(downAnchor?.getAttribute('href'), baseUrl);
  const isUpvotedFromArrow = Boolean(upAnchor?.classList.contains('nosee'));

  let unvoteUrl: string | null = null;
  let faveUrl: string | null = null;
  let isFavorited = false;
  let flagUrl: string | null = null;

  if (comhead) {
    for (const a of comhead.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (a === userAnchor || a === ageAnchor) continue;
      const hrefAttr = a.getAttribute('href') ?? '';
      const text = cleanText(a.textContent).toLowerCase();
      const resolved = resolveHref(hrefAttr, baseUrl);
      if (!resolved) continue;

      if (a.id.startsWith('un_') || text === 'unvote') {
        unvoteUrl = resolved;
      } else if (hrefAttr.startsWith('fave?') || text === 'favorite' || text === 'un-favorite') {
        faveUrl = resolved;
        isFavorited = text === 'un-favorite' || hrefAttr.includes('un=t');
      } else if (hrefAttr.startsWith('flag?') || text === 'flag' || text === 'unflag') {
        flagUrl = resolved;
      }
    }
  }

  const commtext = row.querySelector<HTMLElement>('.commtext');
  const commentContainer = row.querySelector<HTMLElement>('.comment');
  const replyAnchor = row.querySelector<HTMLAnchorElement>('.reply a[href]');
  const replyUrl = resolveHref(replyAnchor?.getAttribute('href'), baseUrl);

  const headText = cleanText(comhead?.textContent).toLowerCase();
  const bodyPlain = cleanText(commtext?.textContent ?? commentContainer?.textContent);
  const isDead = headText.includes('[dead]') || bodyPlain === '[dead]';
  const isFlagged = headText.includes('[flagged]') || bodyPlain === '[flagged]';

  let textHtml = '';
  if (commtext) {
    textHtml = commtext.innerHTML.trim();
  } else if (isDead) {
    textHtml = '[dead]';
  } else if (isFlagged) {
    textHtml = '[flagged]';
  } else if (bodyPlain) {
    textHtml = bodyPlain;
  }

  return {
    id,
    author,
    authorUrl,
    isOp,
    isNewUser,
    ageText,
    ageIso,
    itemUrl,
    textHtml,
    colorClass: parseColorClass(commtext),
    indent,
    isDead,
    isFlagged,
    isCollapsed,
    upvoteUrl,
    unvoteUrl,
    downvoteUrl,
    isUpvoted: isUpvotedFromArrow || Boolean(unvoteUrl),
    faveUrl,
    isFavorited,
    flagUrl,
    replyUrl,
    children: [],
  };
}

export function buildCommentTree(flatComments: CommentNode[]): CommentNode[] {
  const roots: CommentNode[] = [];
  const stack: Array<{ indent: number; node: CommentNode }> = [];

  for (const node of flatComments) {
    while (stack.length > 0 && stack[stack.length - 1]!.indent >= node.indent) {
      stack.pop();
    }
    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1]!.node.children.push(node);
    }
    stack.push({ indent: node.indent, node });
  }

  return roots;
}

export function parseItemPage(doc: Document, baseUrl: URL): ItemPage {
  const nav = parseNav(doc, baseUrl);
  const fatitem = doc.querySelector<HTMLTableElement>('table.fatitem');

  let story = null;
  let textHtml: string | null = null;
  let isCommentItem = false;
  let parentUrl: string | null = null;
  let contextUrl: string | null = null;
  let onStoryTitle: string | null = null;
  let onStoryUrl: string | null = null;

  if (fatitem) {
    const athing = fatitem.querySelector<HTMLTableRowElement>('tr.athing');
    if (athing) {
      if (athing.querySelector('.titleline, a.storylink')) {
        const next = athing.nextElementSibling;
        const subtextRow =
          next instanceof HTMLTableRowElement && next.querySelector('td.subtext') ? next : null;
        story = parseStoryRow(athing, subtextRow, baseUrl);
        const toptext = fatitem.querySelector<HTMLElement>('.toptext');
        if (toptext) {
          textHtml = toptext.innerHTML.trim() || null;
        }
      } else {
        // Direct permalink to a comment (/item?id=<commentId>)
        isCommentItem = true;
        const comhead = athing.querySelector<HTMLElement>('.comhead');
        const userAnchor = comhead?.querySelector<HTMLAnchorElement>('a.hnuser, a[href^="user?id="]') ?? null;
        const { author, authorUrl, isNewUser } = extractUserFromAnchor(userAnchor, baseUrl);
        const ageSpan = comhead?.querySelector<HTMLElement>('.age') ?? null;
        const ageAnchor = ageSpan?.querySelector<HTMLAnchorElement>('a[href]') ?? null;
        const ageText = cleanText(ageAnchor?.textContent ?? ageSpan?.textContent) || null;
        const ageIso = ageSpan?.getAttribute('title')?.split(' ')[0] || null;
        const id = athing.getAttribute('id')?.trim() || '';
        const upAnchor = athing.querySelector<HTMLAnchorElement>('a[id^="up_"]');

        if (comhead) {
          for (const a of comhead.querySelectorAll<HTMLAnchorElement>('a[href]')) {
            const text = cleanText(a.textContent).toLowerCase();
            const resolved = resolveHref(a.getAttribute('href'), baseUrl);
            if (!resolved) continue;
            if (text === 'parent') parentUrl = resolved;
            else if (text === 'context') contextUrl = resolved;
          }
          const onStoryAnchor = comhead.querySelector<HTMLAnchorElement>('.onstory a[href]');
          if (onStoryAnchor) {
            onStoryTitle =
              cleanText(onStoryAnchor.getAttribute('title') || onStoryAnchor.textContent) || null;
            onStoryUrl = resolveHref(onStoryAnchor.getAttribute('href'), baseUrl);
          }
        }

        const commtext = athing.querySelector<HTMLElement>('.commtext');
        textHtml = commtext?.innerHTML.trim() || null;

        story = {
          id,
          rank: null,
          title: onStoryTitle ? `Comment on: ${onStoryTitle}` : 'Comment',
          url: resolveHref(ageAnchor?.getAttribute('href'), baseUrl) ?? baseUrl.toString(),
          domain: null,
          domainUrl: null,
          points: null,
          author,
          authorUrl,
          isNewUser,
          ageText,
          ageIso,
          itemUrl: resolveHref(ageAnchor?.getAttribute('href'), baseUrl) ?? baseUrl.toString(),
          commentCount: null,
          commentLabel: null,
          upvoteUrl: resolveHref(upAnchor?.getAttribute('href'), baseUrl),
          unvoteUrl: null,
          isUpvoted: Boolean(upAnchor?.classList.contains('nosee')),
          hideUrl: null,
          faveUrl: null,
          isFavorited: false,
          flagUrl: null,
          pastUrl: null,
          isJob: false,
          isDead: false,
        };
      }
    }
  }

  const commentForm = parseCommentFormFromDoc(doc);
  const storyAuthor = story?.author ?? null;

  const commentRows = doc.querySelectorAll<HTMLTableRowElement>('table.comment-tree tr.athing.comtr');
  const flatComments: CommentNode[] = [];
  for (const row of commentRows) {
    flatComments.push(parseCommentRow(row, storyAuthor, baseUrl));
  }

  const comments = buildCommentTree(flatComments);

  return {
    kind: 'item',
    nav,
    pageTitle: cleanText(doc.title) || story?.title || 'Hacker News',
    story,
    textHtml,
    commentForm,
    comments,
    moreUrl: parseMoreUrl(doc, baseUrl),
    isCommentItem,
    parentUrl,
    contextUrl,
    onStoryTitle,
    onStoryUrl,
    footerLinks: parseFooterLinks(doc, baseUrl),
  };
}
