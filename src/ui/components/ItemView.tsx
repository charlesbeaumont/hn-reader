import { useState } from 'preact/hooks';
import type { ActionClient } from '@/lib/actions';
import type { CommentNode as CommentNodeModel, ItemPage, LayoutPreset, StoryItem } from '@/lib/types';
import { CommentNode } from './CommentNode';
import { StoryRow } from './StoryRow';

interface ItemViewProps {
  page: ItemPage;
  layout: LayoutPreset;
  focusedIndex: number;
  actionClient: ActionClient;
  onNotify: (msg: string) => void;
  onMarkVisited?: (story: StoryItem, kind: 'article' | 'comments') => void;
  onNavigate?: (url: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n\n+/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

export function ItemView({
  page,
  layout,
  focusedIndex,
  actionClient,
  onNotify,
  onMarkVisited,
  onNavigate,
}: ItemViewProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localComments, setLocalComments] = useState<CommentNodeModel[]>([]);

  const allComments =
    localComments.length > 0 ? [...localComments, ...page.comments] : page.comments;
  const focusedId = focusedIndex >= 0 ? (allComments[focusedIndex]?.id ?? null) : null;

  async function handleSubmitTopComment(e: Event) {
    e.preventDefault();
    if (!page.commentForm || submitting || !commentText.trim()) return;
    setSubmitting(true);
    const text = commentText.trim();
    const res = await actionClient.submitComment(page.commentForm, text);
    setSubmitting(false);

    if (res.ok) {
      const newComment: CommentNodeModel = {
        id: `local-${Date.now()}`,
        author: page.nav.username || 'you',
        authorUrl: page.nav.username
          ? `https://news.ycombinator.com/user?id=${encodeURIComponent(page.nav.username)}`
          : null,
        isOp: Boolean(page.nav.username && page.story?.author === page.nav.username),
        isNewUser: false,
        ageText: 'just now',
        ageIso: new Date().toISOString(),
        itemUrl: page.story?.itemUrl ?? '#',
        textHtml: `<p>${escapeHtml(text)}</p>`,
        colorClass: 'c00',
        indent: 0,
        isDead: false,
        isFlagged: false,
        isCollapsed: false,
        upvoteUrl: null,
        unvoteUrl: null,
        downvoteUrl: null,
        isUpvoted: false,
        faveUrl: null,
        isFavorited: false,
        flagUrl: null,
        replyUrl: null,
        children: [],
      };
      setLocalComments((prev) => [newComment, ...prev]);
      setCommentText('');
      setComposerOpen(false);
    } else {
      onNotify(res.error || 'Could not post comment.');
    }
  }

  return (
    <main class="px-3 pt-3 pb-4" data-testid="item-view">
      {page.story && (
        <section>
          {page.isCommentItem ? (
            <div class="hnr-meta pl-1">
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
              actionClient={actionClient}
              onNotify={onNotify}
              onMarkVisited={onMarkVisited}
              onNavigate={onNavigate}
              showExtraActions
            />
          )}

          {page.textHtml && (
            <div
              class="hnr-prose mt-3 px-2"
              style={{ color: 'var(--hn-text)' }}
              dangerouslySetInnerHTML={{ __html: page.textHtml }}
            />
          )}
        </section>
      )}

      {/* Top-level comment composer hidden by default to prioritize reading */}
      {page.commentForm && (
        <div class="mt-3 px-2">
          {!composerOpen ? (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              data-testid="open-comment-composer"
              class="hnr-muted-link cursor-pointer border px-2.5 py-1 text-[11.5px]"
              style={{
                backgroundColor: 'var(--hn-bg-surface)',
                borderColor: 'var(--hn-border)',
                borderRadius: 'var(--hn-radius)',
              }}
            >
              Add comment
            </button>
          ) : (
            <form onSubmit={handleSubmitTopComment} class="max-w-[660px]" data-testid="top-comment-form">
              <textarea
                rows={5}
                value={commentText}
                onInput={(e) => setCommentText((e.target as HTMLTextAreaElement).value)}
                placeholder="Write a comment..."
                data-testid="top-comment-textarea"
                class="w-full border p-2 outline-none focus:ring-1"
                style={{
                  backgroundColor: 'var(--hn-bg-input)',
                  borderColor: 'var(--hn-input-border)',
                  color: 'var(--hn-text)',
                  borderRadius: 'var(--hn-radius)',
                  fontSize: 'var(--hn-size-body)',
                  fontFamily: 'var(--hn-font-sans)',
                }}
              />
              <div class="mt-2 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={submitting || !commentText.trim()}
                  data-testid="top-comment-submit"
                  class="cursor-pointer border px-3 py-1 text-[12px] disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--hn-bg-surface)',
                    borderColor: 'var(--hn-input-border)',
                    color: 'var(--hn-text)',
                    borderRadius: 'var(--hn-radius)',
                  }}
                >
                  {submitting ? 'Posting…' : 'add comment'}
                </button>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  class="hnr-muted-link cursor-pointer border-0 bg-transparent text-[12px]"
                >
                  cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <section class="mt-3" aria-label="Comments" data-testid="comment-tree">
        {allComments.length === 0 ? (
          <p class="hnr-meta px-2">No comments yet.</p>
        ) : (
          allComments.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              depth={0}
              focusedId={focusedId}
              actionClient={actionClient}
              currentUsername={page.nav.username}
              onNotify={onNotify}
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
