import type { FooterLink, UserProfilePage } from '../types';
import { cleanText, parseFooterLinks, parseInteger, resolveHref } from './helpers';
import { parseNav } from './nav';

export function parseUserProfile(doc: Document, baseUrl: URL): UserProfilePage {
  const nav = parseNav(doc, baseUrl);
  const table = doc.querySelector<HTMLTableElement>('#bigbox table');

  let username = baseUrl.searchParams.get('id') || '';
  let createdText: string | null = null;
  let createdUrl: string | null = null;
  let karma: number | null = null;
  let aboutHtml: string | null = null;
  const links: FooterLink[] = [];

  if (table) {
    for (const row of table.querySelectorAll<HTMLTableRowElement>('tr')) {
      const cells = row.querySelectorAll<HTMLTableCellElement>('td');
      if (cells.length < 2) continue;
      const label = cleanText(cells[0]?.textContent).toLowerCase();
      const valueCell = cells[1]!;

      if (label === 'user:') {
        username = cleanText(valueCell.textContent) || username;
      } else if (label === 'created:') {
        const a = valueCell.querySelector<HTMLAnchorElement>('a[href]');
        createdText = cleanText(a?.textContent ?? valueCell.textContent) || null;
        createdUrl = resolveHref(a?.getAttribute('href'), baseUrl);
      } else if (label === 'karma:') {
        karma = parseInteger(valueCell.textContent);
      } else if (label === 'about:') {
        aboutHtml = valueCell.innerHTML.trim() || null;
      } else if (!label) {
        for (const a of valueCell.querySelectorAll<HTMLAnchorElement>('a[href]')) {
          const linkLabel = cleanText(a.textContent);
          const href = resolveHref(a.getAttribute('href'), baseUrl);
          if (linkLabel && href) {
            links.push({ label: linkLabel, href });
          }
        }
      }
    }
  }

  return {
    kind: 'user',
    nav,
    pageTitle: cleanText(doc.title) || `Profile: ${username} | Hacker News`,
    username,
    createdText,
    createdUrl,
    karma,
    aboutHtml,
    links,
    footerLinks: parseFooterLinks(doc, baseUrl),
  };
}
