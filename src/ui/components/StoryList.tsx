import type { ActionClient } from '@/lib/actions';
import type { LayoutPreset, StoryItem, StoryListPage, VisitedMap } from '@/lib/types';
import { StoryRow } from './StoryRow';

interface StoryListProps {
  page: StoryListPage;
  layout: LayoutPreset;
  focusedIndex: number;
  visitedMap: VisitedMap;
  actionClient: ActionClient;
  onNotify: (msg: string) => void;
  onMarkVisited: (story: StoryItem, kind: 'article' | 'comments') => void;
  onMarkUnread: (storyId: string, scope?: 'article' | 'comments' | 'all') => void;
  onNavigate?: (url: string) => void;
}

export function StoryList({
  page,
  layout,
  focusedIndex,
  visitedMap,
  actionClient,
  onNotify,
  onMarkVisited,
  onMarkUnread,
  onNavigate,
}: StoryListProps) {
  return (
    <main class="pt-2 pb-2" data-testid="story-list">
      {page.noticeHtml && (
        <div
          class="hnr-meta mx-3 mb-2 px-2 py-1"
          dangerouslySetInnerHTML={{ __html: page.noticeHtml }}
        />
      )}

      <div class="flex flex-col" style={{ gap: 'var(--hn-row-gap)' }}>
        {page.stories.map((story, idx) => (
          <StoryRow
            key={story.id}
            story={story}
            layout={layout}
            focused={idx === focusedIndex}
            visitedEntry={visitedMap[story.id]}
            actionClient={actionClient}
            onNotify={onNotify}
            onMarkVisited={onMarkVisited}
            onMarkUnread={onMarkUnread}
            onNavigate={onNavigate}
          />
        ))}
      </div>

      {page.moreUrl && (
        <div class="mt-3 pl-10">
          <a
            href={page.moreUrl}
            rel="next"
            class="hnr-story-link"
            data-testid="more-link"
          >
            More
          </a>
        </div>
      )}
    </main>
  );
}
