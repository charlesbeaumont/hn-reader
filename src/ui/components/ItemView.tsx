import type { ItemPage, LayoutPreset, StoryItem } from '@/lib/types';
import { CommentNode } from './CommentNode';
import { StoryRow } from './StoryRow';

interface ItemViewProps {
  page: ItemPage;
  layout: LayoutPreset;
  focusedIndex: number;
  onBack: () => void;
  onMarkVisited?: (story: StoryItem, kind: 'article' | 'comments') => void;
  onNavigate?: (url: string, opts?: { newTab?: boolean; story?: StoryItem }) => void;
}

export function ItemView({
  page,
  layout,
  focusedIndex,
  onBack,
  onMarkVisited,
  onNavigate,
}: ItemViewProps) {
  const focusedId = focusedIndex >= 0 ? (page.comments[focusedIndex]?.id ?? null) : null;

  return (
    <main class="px-3 pt-3 pb-4" data-testid="item-view">
      {page.story && (
        <section>
          <div class="hnr-item-head flex items-start gap-2">
            <button
              type="button"
              onClick={onBack}
              title="Back to list"
              aria-label="Back to list"
              data-testid="item-back-btn"
              class="hnr-back-btn mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border text-[16px] leading-none transition-colors"
              style={{
                backgroundColor: 'var(--hn-bg-surface)',
                borderColor: 'var(--hn-border)',
                color: 'var(--hn-text-secondary)',
                borderRadius: 'var(--hn-radius)',
              }}
            >
              ←
            </button>

            <div class="min-w-0 flex-1">
              {page.isCommentItem ? (
                <div class="hnr-meta mt-1 flex min-h-8 items-center">
                  <div class="flex flex-wrap items-center gap-x-1">
                    {page.story.author && (
                      <a
                        href={
                          page.story.authorUrl ??
                          `https://news.ycombinator.com/user?id=${encodeURIComponent(page.story.author)}`
                        }
                        class="hnr-muted-link font-medium"
                      >
                        {page.story.author}
                      </a>
                    )}
                    {page.story.ageText && <span>{page.story.ageText}</span>}
                    {page.parentUrl && (
                      <>
                        <span>|</span>
                        <a href={page.parentUrl} class="hnr-muted-link">
                          parent
                        </a>
                      </>
                    )}
                    {page.contextUrl && (
                      <>
                        <span>|</span>
                        <a href={page.contextUrl} class="hnr-muted-link">
                          context
                        </a>
                      </>
                    )}
                    {page.onStoryTitle && page.onStoryUrl && (
                      <>
                        <span>|</span>
                        <span>
                          on:{' '}
                          <a href={page.onStoryUrl} class="hnr-muted-link">
                            {page.onStoryTitle}
                          </a>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <StoryRow
                  story={page.story}
                  layout={layout}
                  focused={false}
                  onMarkVisited={onMarkVisited}
                  onNavigate={onNavigate}
                  hideCommentPill
                />
              )}
            </div>
          </div>

          {page.textHtml && (
            <div
              class="hnr-prose mt-3 pl-10"
              style={{ color: 'var(--hn-text)' }}
              dangerouslySetInnerHTML={{ __html: page.textHtml }}
            />
          )}
        </section>
      )}

      <section class="mt-3" aria-label="Comments" data-testid="comment-tree">
        {page.comments.length === 0 ? (
          <p class="hnr-meta px-2">No comments yet.</p>
        ) : (
          page.comments.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              depth={0}
              focusedId={focusedId}
              onNavigate={onNavigate}
            />
          ))
        )}

        {page.moreUrl && (
          <div class="mt-4 pl-2">
            <a href={page.moreUrl} rel="next" class="hnr-story-link">
              More
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
