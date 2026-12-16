import type { RouteKind } from './types';

const STORY_LIST_PATHS = new Set([
  '/',
  '/news',
  '/newest',
  '/front',
  '/ask',
  '/show',
  '/shownew',
  '/jobs',
  '/best',
  '/beststories',
  '/active',
  '/noobstories',
  '/from',
  '/submitted',
  '/upvoted',
  '/favorites',
  '/hidden',
  '/flagged',
  '/classic',
  '/invited',
  '/pool',
  '/launches',
]);

const COMMENT_STREAM_PATHS = new Set([
  '/newcomments',
  '/bestcomments',
  '/noobcomments',
  '/threads',
]);

export function routePage(input: URL | Location | string): RouteKind {
  let url: URL;
  if (input instanceof URL) {
    url = input;
  } else if (typeof input === 'string') {
    url = new URL(input, 'https://news.ycombinator.com');
  } else {
    url = new URL(input.href);
  }

  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/item') {
    return 'item';
  }

  if (pathname === '/user') {
    // Only take over /user?id=... profile pages; pass through if no id param
    return url.searchParams.has('id') ? 'user' : 'passthrough';
  }

  if (COMMENT_STREAM_PATHS.has(pathname)) {
    return 'comments';
  }

  if (STORY_LIST_PATHS.has(pathname)) {
    if (
      (pathname === '/favorites' || pathname === '/upvoted') &&
      url.searchParams.get('comments') === 't'
    ) {
      return 'comments';
    }
    return 'stories';
  }

  return 'passthrough';
}
