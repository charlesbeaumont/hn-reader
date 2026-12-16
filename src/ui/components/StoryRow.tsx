import { useState } from 'preact/hooks';
import type { ActionClient } from '@/lib/actions';
import { getNewCommentCount } from '@/lib/history';
import type { LayoutPreset, StoryItem, VisitedEntry } from '@/lib/types';

export type FocusTarget = 'article' | 'comments';

interface StoryRowProps {
  story: StoryItem;
  layout: LayoutPreset;
  focused: boolean;
  focusTarget?: FocusTarget;
  visitedEntry?: VisitedEntry;
  actionClient: ActionClient;
  onNotify: (msg: string) => void;
  onMarkVisited?: (story: StoryItem, kind: 'article' | 'comments') => void;
  onMarkUnread?: (storyId: string, scope?: 'article' | 'comments' | 'all') => void;
  onNavigate?: (url: string, opts?: { newTab?: boolean; story?: StoryItem }) => void;
  showExtraActions?: boolean;
}

export function StoryRow({
  story,
  layout,
  focused,
  focusTarget = 'article',
  visitedEntry,
  actionClient,
  onNotify,
  onMarkVisited,
  onMarkUnread,
  onNavigate,
  showExtraActions = false,
}: StoryRowProps) {
  const [hidden, setHidden] = useState(false);
  const [favorited, setFavorited] = useState(story.isFavorited);
  const [busy, setBusy] = useState(false);

  const isModern = layout === 'modern';
  const isArticleVisited = Boolean(visitedEntry?.visitedArticle);
  const isCommentsVisited = Boolean(visitedEntry?.visitedComments);
  const newComments = isCommentsVisited
    ? getNewCommentCount(story.commentCount, visitedEntry)
    : 0;

  const articleSelected = focused && focusTarget === 'article';
  const commentsSelected = focused && focusTarget === 'comments';

  function handleLinkClick(e: MouseEvent, url: string, kind: 'article' | 'comments') {
    onMarkVisited?.(story, kind);
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(url, { newTab: kind === 'article' && url !== story.itemUrl, story });
    }
  }

  function handleAuxClick(e: MouseEvent, kind: 'article' | 'comments') {
    if (e.button === 1) {
      onMarkVisited?.(story, kind);
    }
  }

  function handleSimpleNav(e: MouseEvent, url: string) {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(url);
    }
  }

  async function handleHide() {
    if (busy || !story.hideUrl) return;
    setBusy(true);
    setHidden(true);

    const res = await actionClient.triggerUrl(story.hideUrl);
    setBusy(false);
    if (!res.ok) {
      setHidden(false);
      onNotify(res.error || 'Could not hide story.');
    }
  }

  async function handleFavorite() {
    if (busy || !story.faveUrl) return;
    setBusy(true);
    const next = !favorited;
    setFavorited(next);

    const targetUrl = (() => {
      try {
        const u = new URL(story.faveUrl);
        if (next) u.searchParams.delete('un');
        else u.searchParams.set('un', 't');
        return u.toString();
      } catch {
        return story.faveUrl;
      }
    })();

    const res = await actionClient.triggerUrl(targetUrl);
    setBusy(false);
    if (!res.ok) {
      setFavorited(!next);
      onNotify(res.error || 'Could not update favorite.');
    }
  }

  if (hidden) {
    return (
      <div class="hnr-meta px-3 py-1" data-story-id={story.id}>
        Story hidden.
      </div>
    );
  }

  return (
    <article
      class="hnr-story-row flex items-start gap-2"
      data-story-id={story.id}
      data-focused={focused ? 'true' : undefined}
      data-focus-target={focused ? focusTarget : undefined}
      data-article-visited={isArticleVisited ? 'true' : undefined}
      data-comments-visited={isCommentsVisited ? 'true' : undefined}
    >
      {story.rank !== null && (
        <span
          class="w-7 shrink-0 pt-[2px] text-right tabular-nums select-none"
          style={{
            color: 'var(--hn-text-muted)',
            fontSize: 'var(--hn-size-rank)',
          }}
        >
          {story.rank}.
        </span>
      )}

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-baseline gap-x-1.5">
          <a
            href={story.url}
            onClick={(e) => handleLinkClick(e, story.url, 'article')}
            onAuxClick={(e) => handleAuxClick(e, 'article')}
            data-testid={`story-link-${story.id}`}
            data-article-visited={isArticleVisited ? 'true' : undefined}
            class={`hnr-story-link ${articleSelected ? 'hnr-kbd-selected' : ''}`}
          >
            {story.title}
          </a>

          {story.domain && (
            <span class="hnr-meta">
              (
              {story.domainUrl ? (
                <a
                  href={story.domainUrl}
                  onClick={(e) => handleSimpleNav(e, story.domainUrl!)}
                  class="hnr-muted-link"
                >
                  {story.domain}
                </a>
              ) : (
                story.domain
              )}
              )
            </span>
          )}

          {isArticleVisited && (
            <span
              class="inline-flex items-center gap-1 px-1.5 py-[1px] text-[10px] leading-tight select-none"
              style={{
                backgroundColor: 'var(--hn-visited-badge-bg)',
                color: 'var(--hn-visited-badge-fg)',
                borderRadius: 'var(--hn-radius)',
              }}
              data-testid={`visited-article-badge-${story.id}`}
            >
              visited
              {onMarkUnread && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMarkUnread(story.id, 'article');
                  }}
                  title="Clear article visited"
                  aria-label="Clear article visited"
                  data-testid={`mark-unread-${story.id}`}
                  class="cursor-pointer border-0 bg-transparent p-0 text-[10px] leading-none opacity-70 hover:opacity-100"
                  style={{ color: 'inherit' }}
                >
                  ×
                </button>
              )}
            </span>
          )}
        </div>

        <div class="hnr-meta mt-[2px] flex flex-wrap items-center gap-x-1 leading-[1.35]">
          {story.points !== null && (
            <span data-testid={`score-${story.id}`}>
              {story.points} {story.points === 1 ? 'point' : 'points'}
            </span>
          )}

          {story.author && (
            <span>
              by{' '}
              <a
                href={
                  story.authorUrl ??
                  `https://news.ycombinator.com/user?id=${encodeURIComponent(story.author)}`
                }
                onClick={(e) =>
                  handleSimpleNav(
                    e,
                    story.authorUrl ??
                      `https://news.ycombinator.com/user?id=${encodeURIComponent(story.author!)}`
                  )
                }
                class="hnr-muted-link"
                style={story.isNewUser ? { color: 'var(--hn-new-user)' } : undefined}
              >
                {story.author}
              </a>
            </span>
          )}

          {story.ageText && (
            <a
              href={story.itemUrl}
              onClick={(e) => handleLinkClick(e, story.itemUrl, 'comments')}
              onAuxClick={(e) => handleAuxClick(e, 'comments')}
              title={story.ageIso ?? undefined}
              class="hnr-muted-link"
            >
              {story.ageText}
            </a>
          )}

          {story.hideUrl && (
            <>
              <span class="select-none">|</span>
              <button
                type="button"
                onClick={handleHide}
                disabled={busy}
                data-testid={`hide-${story.id}`}
                class="hnr-muted-link cursor-pointer border-0 bg-transparent p-0"
                style={{ fontSize: 'inherit' }}
              >
                hide
              </button>
            </>
          )}

          {showExtraActions && story.pastUrl && (
            <>
              <span class="select-none">|</span>
              <a href={story.pastUrl} class="hnr-muted-link">
                past
              </a>
            </>
          )}

          {showExtraActions && story.faveUrl && (
            <>
              <span class="select-none">|</span>
              <button
                type="button"
                onClick={handleFavorite}
                disabled={busy}
                data-testid={`fave-${story.id}`}
                class="hnr-muted-link cursor-pointer border-0 bg-transparent p-0"
                style={{ fontSize: 'inherit' }}
              >
                {favorited ? 'un-favorite' : 'favorite'}
              </button>
            </>
          )}

          {!isModern && story.commentLabel && (
            <>
              <span class="select-none">|</span>
              <a
                href={story.itemUrl}
                onClick={(e) => handleLinkClick(e, story.itemUrl, 'comments')}
                onAuxClick={(e) => handleAuxClick(e, 'comments')}
                data-testid={`comments-link-${story.id}`}
                data-comments-visited={isCommentsVisited ? 'true' : undefined}
                class={`hnr-comments-link ${commentsSelected ? 'hnr-kbd-selected' : ''}`}
              >
                {story.commentLabel}
                {isCommentsVisited ? ' ✓' : ''}
              </a>
              {newComments > 0 && (
                <a
                  href={story.itemUrl}
                  onClick={(e) => handleLinkClick(e, story.itemUrl, 'comments')}
                  class="ml-1 inline-flex items-center px-1.5 py-[1px] text-[10px] font-medium leading-tight no-underline"
                  style={{
                    backgroundColor: 'var(--hn-new-badge-bg)',
                    color: 'var(--hn-new-badge-fg)',
                    borderRadius: 'var(--hn-radius)',
                  }}
                  data-testid={`new-comments-${story.id}`}
                >
                  +{newComments} new
                </a>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modern layout: right-aligned comments pill with independent visited & keyboard focus state */}
      {isModern && story.commentLabel && !showExtraActions && (
        <div class="ml-2 flex shrink-0 items-center gap-1.5 self-center">
          {newComments > 0 && (
            <a
              href={story.itemUrl}
              onClick={(e) => handleLinkClick(e, story.itemUrl, 'comments')}
              class="inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium leading-tight no-underline"
              style={{
                backgroundColor: 'var(--hn-new-badge-bg)',
                color: 'var(--hn-new-badge-fg)',
                borderRadius: 'var(--hn-radius)',
              }}
              data-testid={`new-comments-${story.id}`}
            >
              +{newComments}
            </a>
          )}
          <a
            href={story.itemUrl}
            onClick={(e) => handleLinkClick(e, story.itemUrl, 'comments')}
            onAuxClick={(e) => handleAuxClick(e, 'comments')}
            data-testid={`comments-link-${story.id}`}
            data-comments-visited={isCommentsVisited ? 'true' : undefined}
            class={`hnr-comment-pill inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium tabular-nums ${
              commentsSelected ? 'hnr-kbd-selected' : ''
            }`}
            title={
              isCommentsVisited
                ? `${story.commentLabel} (visited)`
                : story.commentLabel
            }
          >
            <span>{story.commentCount !== null ? story.commentCount : 'discuss'}</span>
            {isCommentsVisited && (
              <span class="text-[10px] opacity-80" aria-label="comments visited">
                ✓
              </span>
            )}
          </a>
        </div>
      )}
    </article>
  );
}
