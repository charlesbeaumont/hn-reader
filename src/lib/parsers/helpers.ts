import type { FooterLink } from '../types';

export function resolveHref(rawHref: string | null | undefined, baseUrl: URL): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('javascript:')) return null;
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return trimmed;
  }
}

export function cleanText(value: string | null | undefined): string {
  return (value ?? '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

export function parseInteger(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = text.replace(/,/g, '').match(/-?\d+/);
  return match ? Number.parseInt(match[0], 10) : null;
}

export function extractUserFromAnchor(
  anchor: HTMLAnchorElement | null | undefined,
  baseUrl: URL
): { author: string | null; authorUrl: string | null; isNewUser: boolean } {
  if (!anchor) {
    return { author: null, authorUrl: null, isNewUser: false };
  }
  const author = cleanText(anchor.textContent) || null;
  const authorUrl = resolveHref(anchor.getAttribute('href'), baseUrl);
  const isNewUser = Boolean(anchor.querySelector('font[color="#3c963c"], font[color="3c963c"]'));
  return { author, authorUrl, isNewUser };
}

export function parseFooterLinks(doc: Document, baseUrl: URL): FooterLink[] {
  const container = doc.querySelector('.yclinks');
  if (!container) return [];
  const links: FooterLink[] = [];
  for (const a of container.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    const label = cleanText(a.textContent);
    const href = resolveHref(a.getAttribute('href'), baseUrl);
    if (label && href) {
      links.push({ label, href });
    }
  }
  return links;
}

export function parseMoreUrl(doc: Document, baseUrl: URL): string | null {
  const more = doc.querySelector<HTMLAnchorElement>('a.morelink[href]');
  return resolveHref(more?.getAttribute('href'), baseUrl);
}

export function deriveUnvoteUrl(upvoteUrl: string | null): string | null {
  if (!upvoteUrl) return null;
  try {
    const parsed = new URL(upvoteUrl);
    if (!parsed.searchParams.has('auth')) return null;
    parsed.searchParams.set('how', 'un');
    return parsed.toString();
  } catch {
    return null;
  }
}
