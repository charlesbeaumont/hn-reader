import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyVisitedUpdate,
  clearVisited,
  getNewCommentCount,
  loadVisited,
  markUnread,
  markVisited,
  pruneVisited,
} from '@/lib/history';

describe('read history & visited tracking', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('tracks article and comments visits separately and preserves comment counts', () => {
    let map = applyVisitedUpdate({}, '100', { kind: 'article', commentCount: 42, now: 1000 });
    expect(map['100']).toEqual({
      visitedAt: 1000,
      lastCommentCount: 42,
      visitedArticle: true,
      visitedComments: false,
    });

    map = applyVisitedUpdate(map, '100', { kind: 'comments', commentCount: 55, now: 2000 });
    expect(map['100']).toEqual({
      visitedAt: 2000,
      lastCommentCount: 55,
      visitedArticle: true,
      visitedComments: true,
    });
  });

  it('calculates new comment deltas accurately', () => {
    const entry = {
      visitedAt: 1000,
      lastCommentCount: 40,
      visitedArticle: true,
      visitedComments: true,
    };
    expect(getNewCommentCount(52, entry)).toBe(12);
    expect(getNewCommentCount(40, entry)).toBe(0);
    expect(getNewCommentCount(35, entry)).toBe(0);
    expect(getNewCommentCount(null, entry)).toBe(0);
    expect(getNewCommentCount(10, undefined)).toBe(0);
  });

  it('prunes oldest visited entries beyond maxEntries', () => {
    const map = {
      a: { visitedAt: 100, lastCommentCount: 1, visitedArticle: true, visitedComments: false },
      b: { visitedAt: 300, lastCommentCount: 2, visitedArticle: true, visitedComments: false },
      c: { visitedAt: 200, lastCommentCount: 3, visitedArticle: true, visitedComments: false },
    };
    const pruned = pruneVisited(map, 2);
    expect(Object.keys(pruned).sort()).toEqual(['b', 'c']);
  });

  it('persists markVisited, scoped markUnread, and clearVisited via storage', async () => {
    await markVisited('501', { kind: 'article', commentCount: 10 });
    await markVisited('501', { kind: 'comments', commentCount: 10 });
    let loaded = await loadVisited();
    expect(loaded['501']?.visitedArticle).toBe(true);
    expect(loaded['501']?.visitedComments).toBe(true);

    // Clearing only article keeps comments visited
    await markUnread('501', 'article');
    loaded = await loadVisited();
    expect(loaded['501']?.visitedArticle).toBe(false);
    expect(loaded['501']?.visitedComments).toBe(true);

    // Clearing comments removes the entry completely
    await markUnread('501', 'comments');
    loaded = await loadVisited();
    expect(loaded['501']).toBeUndefined();

    await markVisited('502', { kind: 'comments', commentCount: 5 });
    await clearVisited();
    loaded = await loadVisited();
    expect(Object.keys(loaded)).toHaveLength(0);
  });
});
