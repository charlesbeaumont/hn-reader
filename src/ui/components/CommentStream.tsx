import type { CommentStreamItem, CommentStreamPage } from '@/lib/types';

interface CommentStreamProps {
  page: CommentStreamPage;
  onNavigate?: (url: string) => void;
}

function StreamRow({
  item,
  onNavigate,
}: {
  item: CommentStreamItem;
  onNavigate?: (url: string) => void;
}) {
  function handleNav(e: MouseEvent, url: string) {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(url);
    }
  }

  const authorHref = item.author
    ? (item.authorUrl ?? `https://news.ycombinator.com/user?id=${encodeURIComponent(item.author)}`)
    : null;

  return (
    <article
      class="flex items-start gap-2"
      style={{
        padding: 'var(--hn-row-py) var(--hn-row-px)',
        borderBottom: '1px solid var(--hn-row-divider)',
      }}
    >
      <div class="min-w-0 flex-1">
        <div class="hnr-meta flex flex-wrap items-center gap-x-1 leading-[1.3]">
          {item.author && authorHref && (
            <a
              href={authorHref}
              onClick={(e) => handleNav(e, authorHref)}
              class="hnr-muted-link font-medium"
              style={item.isNewUser ? { color: 'var(--hn-new-user)' } : undefined}
            >
              {item.author}
            </a>
          )}
          {item.ageText && (
            <a
              href={item.itemUrl}
              onClick={(e) => handleNav(e, item.itemUrl)}
              title={item.ageIso ?? undefined}
              class="hnr-muted-link"
            >
              {item.ageText}
            </a>
          )}
          {item.parentUrl && (
            <>
              <span>|</span>
              <a
                href={item.parentUrl}
                onClick={(e) => handleNav(e, item.parentUrl!)}
                class="hnr-muted-link"
              >
                parent
              </a>
            </>
          )}
          {item.contextUrl && (
            <>
              <span>|</span>
              <a
                href={item.contextUrl}
                onClick={(e) => handleNav(e, item.contextUrl!)}
                class="hnr-muted-link"
              >
                context
              </a>
            </>
          )}
          {item.onStoryTitle && item.onStoryUrl && (
            <>
              <span>|</span>
              <span>
                on:{' '}
                <a
                  href={item.onStoryUrl}
                  onClick={(e) => handleNav(e, item.onStoryUrl!)}
                  class="hnr-muted-link"
                >
                  {item.onStoryTitle}
                </a>
              </span>
            </>
          )}
        </div>

        <div
          class={`hnr-prose mt-1 ${item.colorClass !== 'c00' ? `hnr-${item.colorClass}` : ''}`}
          dangerouslySetInnerHTML={{ __html: item.textHtml }}
        />
      </div>
    </article>
  );
}

export function CommentStream({ page, onNavigate }: CommentStreamProps) {
  return (
    <main class="pt-1 pb-2" data-testid="comment-stream">
      {page.items.map((item) => (
        <StreamRow key={item.id} item={item} onNavigate={onNavigate} />
      ))}

      {page.moreUrl && (
        <div class="mt-3 pl-4">
          <a href={page.moreUrl} rel="next" class="hnr-story-link">
            More
          </a>
        </div>
      )}
    </main>
  );
}
