import { useState } from 'preact/hooks';
import type { CommentNode as CommentNodeModel } from '@/lib/types';

interface CommentNodeProps {
  comment: CommentNodeModel;
  depth?: number;
  focusedId?: string | null;
  onNavigate?: (url: string) => void;
}

function countDescendants(node: CommentNodeModel): number {
  let count = 0;
  for (const child of node.children) {
    count += 1 + countDescendants(child);
  }
  return count;
}

export function CommentNode({
  comment,
  depth = 0,
  focusedId = null,
  onNavigate,
}: CommentNodeProps) {
  const [collapsed, setCollapsed] = useState(comment.isCollapsed);

  const hiddenCount = 1 + countDescendants(comment);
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
      data-focused={isFocused ? 'true' : undefined}
      class={`hnr-comment-node ${depth > 0 ? 'mt-2' : 'mt-3'}`}
    >
      <div
        class="hnr-comment-card"
        style={
          isFocused
            ? {
                backgroundColor: 'var(--hn-bg-focus)',
                boxShadow: 'inset 3px 0 0 var(--hn-accent)',
              }
            : undefined
        }
      >
        {/* Header row with prominent left-side collapse toggle */}
        <div class="hnr-comment-head flex items-center">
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

            {comment.children.length > 0 && (
              <div class="hnr-comment-children mt-1">
                {comment.children.map((child) => (
                  <CommentNode
                    key={child.id}
                    comment={child}
                    depth={depth + 1}
                    focusedId={focusedId}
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
