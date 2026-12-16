import type { NavLink, NavModel } from '../types';
import { cleanText, parseInteger, resolveHref } from './helpers';

export function parseNav(doc: Document, baseUrl: URL): NavModel {
  const pagetops = doc.querySelectorAll<HTMLElement>('span.pagetop');
  const left = pagetops[0] ?? null;
  const right = pagetops[1] ?? null;

  const brandAnchor = left?.querySelector<HTMLAnchorElement>('b.hnname a') ?? null;
  const title = cleanText(brandAnchor?.textContent) || 'Hacker News';
  const homeHref = resolveHref(brandAnchor?.getAttribute('href'), baseUrl) ?? new URL('/news', baseUrl).toString();

  const links: NavLink[] = [];
  if (left) {
    for (const a of left.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (a === brandAnchor) continue;
      const label = cleanText(a.textContent);
      const href = resolveHref(a.getAttribute('href'), baseUrl);
      if (!label || !href) continue;
      const active = Boolean(a.closest('.topsel'));
      links.push({ label, href, active });
    }
  }

  let username: string | null = null;
  let karma: number | null = null;
  let logoutUrl: string | null = null;
  let loginUrl: string | null = null;

  const meAnchor = doc.querySelector<HTMLAnchorElement>('#me');
  if (meAnchor) {
    username = cleanText(meAnchor.textContent) || null;
    if (right) {
      // Right pagetop text typically looks like "testreader (1337) | logout"
      const rightText = cleanText(right.textContent);
      const karmaMatch = rightText.match(/\((\d+)\)/);
      if (karmaMatch) {
        karma = parseInteger(karmaMatch[1]);
      }
    }
    const logoutAnchor = doc.querySelector<HTMLAnchorElement>('#logout');
    logoutUrl = resolveHref(logoutAnchor?.getAttribute('href'), baseUrl);
  } else if (right) {
    const loginAnchor = right.querySelector<HTMLAnchorElement>('a[href*="login"]');
    loginUrl = resolveHref(loginAnchor?.getAttribute('href'), baseUrl);
  }

  return {
    title,
    homeHref,
    links,
    username,
    karma,
    logoutUrl,
    loginUrl,
  };
}
