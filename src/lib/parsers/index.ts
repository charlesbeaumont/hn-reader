import { routePage } from '../router';
import type { ParsedPage } from '../types';
import { parseCommentStream } from './comments';
import { parseItemPage } from './item';
import { parseStoryList } from './stories';
import { parseUserProfile } from './user';

export function parsePage(doc: Document, urlInput: URL | Location | string): ParsedPage | null {
  const url =
    urlInput instanceof URL
      ? urlInput
      : new URL(typeof urlInput === 'string' ? urlInput : urlInput.href, 'https://news.ycombinator.com');

  const route = routePage(url);
  switch (route) {
    case 'stories':
      return parseStoryList(doc, url);
    case 'item':
      return parseItemPage(doc, url);
    case 'comments':
      return parseCommentStream(doc, url);
    case 'user':
      return parseUserProfile(doc, url);
    case 'passthrough':
      return null;
  }
}

export { parseNav } from './nav';
export { parseStoryList, parseStoryRow } from './stories';
export { parseItemPage, buildCommentTree } from './item';
export { parseCommentStream } from './comments';
export { parseUserProfile } from './user';
