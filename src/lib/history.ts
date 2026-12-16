import type { VisitedEntry, VisitedMap } from './types';

export const VISITED_STORAGE_KEY = 'hnr_visited';
export const VISITED_LS_KEY = 'hnr:visited';
export const MAX_VISITED_ENTRIES = 2000;

function getChromeStorage(): typeof chrome.storage.local | null {
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    return chrome.storage.local;
  }
  return null;
}

function readLocalVisited(): VisitedMap {
  try {
    const raw = window.localStorage.getItem(VISITED_LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as VisitedMap) : {};
  } catch {
    return {};
  }
}

function writeLocalVisited(map: VisitedMap): void {
  try {
    window.localStorage.setItem(VISITED_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function pruneVisited(map: VisitedMap, maxEntries = MAX_VISITED_ENTRIES): VisitedMap {
  const entries = Object.entries(map);
  if (entries.length <= maxEntries) return map;
  entries.sort((a, b) => b[1].visitedAt - a[1].visitedAt);
  return Object.fromEntries(entries.slice(0, maxEntries));
}

export async function loadVisited(): Promise<VisitedMap> {
  const storage = getChromeStorage();
  if (!storage) {
    return readLocalVisited();
  }
  try {
    const result = await storage.get(VISITED_STORAGE_KEY);
    const saved = result[VISITED_STORAGE_KEY];
    if (saved && typeof saved === 'object') {
      return saved as VisitedMap;
    }
    return readLocalVisited();
  } catch {
    return readLocalVisited();
  }
}

export async function saveVisited(map: VisitedMap): Promise<VisitedMap> {
  const pruned = pruneVisited(map);
  writeLocalVisited(pruned);
  const storage = getChromeStorage();
  if (storage) {
    try {
      await storage.set({ [VISITED_STORAGE_KEY]: pruned });
    } catch {
      // Ignore
    }
  }
  return pruned;
}

export function applyVisitedUpdate(
  current: VisitedMap,
  storyId: string,
  opts: { kind: 'article' | 'comments'; commentCount?: number | null; now?: number }
): VisitedMap {
  if (!storyId) return current;
  const prev = current[storyId];
  const nextEntry: VisitedEntry = {
    visitedAt: opts.now ?? Date.now(),
    lastCommentCount:
      typeof opts.commentCount === 'number'
        ? opts.commentCount
        : (prev?.lastCommentCount ?? null),
    visitedArticle: prev?.visitedArticle || opts.kind === 'article',
    visitedComments: prev?.visitedComments || opts.kind === 'comments',
  };
  return pruneVisited({ ...current, [storyId]: nextEntry });
}

export async function markVisited(
  storyId: string,
  opts: { kind: 'article' | 'comments'; commentCount?: number | null }
): Promise<VisitedMap> {
  const current = await loadVisited();
  const next = applyVisitedUpdate(current, storyId, opts);
  return saveVisited(next);
}

export function applyUnreadUpdate(
  current: VisitedMap,
  storyId: string,
  scope: 'article' | 'comments' | 'all' = 'all'
): VisitedMap {
  const prev = current[storyId];
  if (!prev) return current;
  const next = { ...current };
  if (scope === 'all') {
    delete next[storyId];
    return next;
  }
  const updated: VisitedEntry = {
    ...prev,
    visitedArticle: scope === 'article' ? false : prev.visitedArticle,
    visitedComments: scope === 'comments' ? false : prev.visitedComments,
  };
  if (!updated.visitedArticle && !updated.visitedComments) {
    delete next[storyId];
  } else {
    next[storyId] = updated;
  }
  return next;
}

export async function markUnread(
  storyId: string,
  scope: 'article' | 'comments' | 'all' = 'all'
): Promise<VisitedMap> {
  const current = await loadVisited();
  const next = applyUnreadUpdate(current, storyId, scope);
  return saveVisited(next);
}

export async function clearVisited(): Promise<VisitedMap> {
  return saveVisited({});
}

export function getNewCommentCount(
  currentCommentCount: number | null,
  entry: VisitedEntry | undefined
): number {
  if (!entry || currentCommentCount === null || entry.lastCommentCount === null) {
    return 0;
  }
  const delta = currentCommentCount - entry.lastCommentCount;
  return delta > 0 ? delta : 0;
}
