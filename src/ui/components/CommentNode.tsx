import { useState } from 'preact/hooks';
import type { ActionClient } from '@/lib/actions';
import type { CommentForm, CommentNode as CommentNodeModel } from '@/lib/types';

interface CommentNodeProps {
  comment: CommentNodeModel;
  depth?: number;
  focusedId?: string | null;
  actionClient: ActionClient;
  currentUsername: string | null;
  onNotify: (msg: string) => void;
  onNavigate?: (url: string) => void;
}

function countDescendants(node: CommentNodeModel): number {
  let count = 0;
  for (const child of node.children) {
    count += 1 + countDescendants(child);
  }
  return count;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n\n+/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

export function CommentNode({
  comment,
  depth = 0,
  focusedId = null,
  actionClient,
  currentUsername,
  onNotify,
  onNavigate,
}: CommentNodeProps) {
  const [collapsed, setCollapsed] = useState(comment.isCollapsed);
  const [favorited, setFavorited] = useState(comment.isFavorited);
  const [busy, setBusy] = useState(false);

  const [replyOpen, setReplyOpen] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyForm, setReplyForm] = useState<CommentForm | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [localReplies, setLocalReplies] = useState<CommentNodeModel[]>([]);

  const allChildren =
    localReplies.length > 0 ? [...localReplies, ...comment.children] : comment.children;
  const hiddenCount = 1 + countDescendants(comment) + localReplies.length;
  const depthBand = depth % 6;
  const isFocused = focusedId === comment.id;

  const colorFadeClass =
    comment.colorClass && comment.colorClass !== 'c00' ? `hnr-${comment.colorClass}` : '';

  function handleNav(e: MouseEvent, url: string) {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(url);
    }
  }

  async function handleOpenReply() {
    if (!comment.replyUrl) return;
    if (replyOpen) {
      setReplyOpen(false);
      return;
    }
    setReplyOpen(true);
    if (!replyForm) {
      setReplyLoading(true);
      const form = await actionClient.fetchReplyForm(comment.replyUrl);
      setReplyLoading(false);
      if (form) {
        setReplyForm(form);
      } else {
        setReplyOpen(false);
        onNotify('Sign in on Hacker News to reply inline.');
      }
    }
  }

  async function handleSubmitReply(e: Event) {
    e.preventDefault();
    if (!replyForm || replySubmitting || !replyText.trim()) return;
    setReplySubmitting(true);
    const text = replyText.trim();
    const res = await actionClient.submitComment(replyForm, text);
    setReplySubmitting(false);
    if (res.ok) {
      const optimistic: CommentNodeModel = {
        id: `local-${Date.now()}`,
        author: currentUsername || 'you',
        authorUrl: currentUsername
          ? `https://news.ycombinator.com/user?id=${encodeURIComponent(currentUsername)}`
          : null,
        isOp: false,
        isNewUser: false,
        ageText: 'just now',
        ageIso: new Date().toISOString(),
        itemUrl: comment.itemUrl,
        textHtml: `<p>${escapeHtml(text)}</p>`,
        colorClass: 'c00',
        indent: comment.indent + 1,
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
      setLocalReplies((prev) => [optimistic, ...prev]);
      setReplyText('');
      setReplyOpen(false);
    } else {
      onNotify(res.error || 'Failed to post reply.');
    }
  }

  async function handleFavorite() {
    if (busy || !comment.faveUrl) return;
    setBusy(true);
    const next = !favorited;
    setFavorited(next);
    const res = await actionClient.triggerUrl(comment.faveUrl);
    setBusy(false);
    if (!res.ok) {
      setFavorited(!next);
      onNotify(res.error || 'Could not update favorite.');
    }
  }

  const authorHref = comment.author
    ? (comment.authorUrl ??
      `https://news.ycombinator.com/user?id=${encodeURIComponent(comment.author)}`)
    : null;

  return (
    <div
      id={comment.id}
      data-comment-id={comment.id}
      data-depth={depth}
      data-depth-band={depthBand}
      class={`hnr-comment-node ${depth > 0 ? 'mt-2' : 'mt-3'}`}
    >
      <div
        class="hnr-comment-card"
        style={isFocused ? { backgroundColor: 'var(--hn-bg-focus)' } : undefined}
      >
        {/* Header row with prominent left-side collapse toggle */}
        <div class="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand thread (${hiddenCount} comments)` : 'Collapse thread'}
            title={collapsed ? 'Expand thread' : 'Collapse thread'}
            data-testid={`toggle-${comment.id}`}
            class="hnr-comment-toggle"
          >
            {collapsed ? '+' : '−'}
          </button>

          <div class="hnr-meta flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 leading-[1.3]">
            {comment.author && authorHref ? (
              <a
                href={authorHref}
                onClick={(e) => handleNav(e, authorHref)}
                class="hnr-muted-link font-semibold"
                style={{
                  color: comment.isNewUser ? 'var(--hn-new-user)' : 'var(--hn-text-secondary)',
                }}
              >
                {comment.author}
              </a>
            ) : (
              <span>[deleted]</span>
            )}

            {comment.isOp && (
              <span
                class="px-1.5 py-[1px] text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--hn-accent-soft)',
                  color: 'var(--hn-accent)',
                  borderRadius: 'var(--hn-radius)',
                }}
              >
                OP
              </span>
            )}

            {comment.ageText && (
              <a
                href={comment.itemUrl}
                onClick={(e) => handleNav(e, comment.itemUrl)}
                title={comment.ageIso ?? undefined}
                class="hnr-muted-link"
              >
                {comment.ageText}
              </a>
            )}

            {comment.faveUrl && (
              <>
                <span class="select-none">·</span>
                <button
                  type="button"
                  onClick={handleFavorite}
                  disabled={busy}
                  class="hnr-muted-link cursor-pointer border-0 bg-transparent p-0"
                  style={{ fontSize: 'inherit' }}
                >
                  {favorited ? 'un-favorite' : 'favorite'}
                </button>
              </>
            )}

            {comment.isDead && <span class="italic">[dead]</span>}
            {comment.isFlagged && <span class="italic">[flagged]</span>}

            {collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                data-testid={`collapsed-pill-${comment.id}`}
                class="ml-1 cursor-pointer border px-1.5 py-[1px] text-[10.5px] leading-tight"
                style={{
                  backgroundColor: 'var(--hn-bg-surface)',
                  borderColor: 'var(--hn-border)',
                  color: 'var(--hn-text-secondary)',
                  borderRadius: 'var(--hn-radius)',
                }}
              >
                +{hiddenCount} {hiddenCount === 1 ? 'comment' : 'comments'}
              </button>
            )}
          </div>
        </div>

        {/* Body + children wrapped with clickable depth-colored vertical rail */}
        {!collapsed && (
          <div class="hnr-comment-branch mt-1.5">
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse thread"
              aria-label="Collapse thread"
              class="hnr-collapse-rail"
            >
              <span class="hnr-collapse-rail-line" />
            </button>

            <div
              class={`hnr-prose ${colorFadeClass}`}
              dangerouslySetInnerHTML={{ __html: comment.textHtml }}
            />

            {comment.replyUrl && (
              <div class="mt-1.5">
                <button
                  type="button"
                  onClick={handleOpenReply}
                  data-testid={`reply-btn-${comment.id}`}
                  class="cursor-pointer border-0 bg-transparent p-0 underline"
                  style={{ color: 'var(--hn-text-muted)', fontSize: 'var(--hn-size-meta)' }}
                >
                  {replyOpen ? 'cancel' : 'reply'}
                </button>
              </div>
            )}

            {replyOpen && (
              <form onSubmit={handleSubmitReply} class="mt-2 max-w-[600px]">
                {replyLoading ? (
                  <div class="hnr-meta">Loading reply form…</div>
                ) : (
                  <>
                    <textarea
                      rows={4}
                      value={replyText}
                      onInput={(e) => setReplyText((e.target as HTMLTextAreaElement).value)}
                      placeholder="Write a reply..."
                      data-testid={`reply-textarea-${comment.id}`}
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
                    <div class="mt-1.5 flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={replySubmitting || !replyText.trim()}
                        data-testid={`reply-submit-${comment.id}`}
                        class="cursor-pointer border px-2.5 py-1 text-[11.5px] disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--hn-bg-surface)',
                          borderColor: 'var(--hn-input-border)',
                          color: 'var(--hn-text)',
                          borderRadius: 'var(--hn-radius)',
                        }}
                      >
                        {replySubmitting ? 'Posting…' : 'reply'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyOpen(false)}
                        class="hnr-muted-link cursor-pointer border-0 bg-transparent text-[11.5px]"
                      >
                        cancel
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}

            {allChildren.length > 0 && (
              <div class="mt-1">
                {allChildren.map((child) => (
                  <CommentNode
                    key={child.id}
                    comment={child}
                    depth={depth + 1}
                    focusedId={focusedId}
                    actionClient={actionClient}
                    currentUsername={currentUsername}
                    onNotify={onNotify}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
