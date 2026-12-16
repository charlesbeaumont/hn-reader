import type { CSSProperties } from 'preact';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ActionClient } from '@/lib/actions';
import { resolveThemePreset, themeToCssVars, type ThemePreset } from '@/lib/themes';
import type {
  LayoutPreset,
  ParsedPage,
  StoryItem,
  ThemeMode,
  VisitedMap,
} from '@/lib/types';
import { CommentStream } from './components/CommentStream';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ItemView } from './components/ItemView';
import { StoryList } from './components/StoryList';
import type { FocusTarget } from './components/StoryRow';
import { UserView } from './components/UserView';

export interface AppProps {
  page: ParsedPage;
  theme: ThemeMode;
  layout: LayoutPreset;
  onChangeTheme: (next: ThemeMode) => void;
  onChangeLayout: (next: LayoutPreset) => void;
  visitedMap: VisitedMap;
  onMarkVisited: (story: StoryItem, kind: 'article' | 'comments') => void;
  onMarkUnread: (storyId: string, scope?: 'article' | 'comments' | 'all') => void;
  actionClient: ActionClient;
  /** Optional inline CSS custom property overrides (used by Workbench Token Tuner) */
  tokenOverrides?: Record<string, string>;
  /** Optional hook for workbench to route links between fixtures / live proxy */
  onNavigate?: (url: string, opts?: { newTab?: boolean; story?: StoryItem }) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function App({
  page,
  theme,
  layout,
  onChangeTheme,
  onChangeLayout,
  visitedMap,
  onMarkVisited,
  onMarkUnread,
  actionClient,
  tokenOverrides,
  onNavigate,
}: AppProps) {
  const [resolvedPreset, setResolvedPreset] = useState<ThemePreset>(() => resolveThemePreset(theme));
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [focusTarget, setFocusTarget] = useState<FocusTarget>('article');
  const [notice, setNotice] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setResolvedPreset(resolveThemePreset(theme));
    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setResolvedPreset(resolveThemePreset('system'));
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [theme]);

  const themeVars = useMemo(
    () => themeToCssVars(resolvedPreset, layout),
    [resolvedPreset, layout]
  );

  const mergedStyle = useMemo(
    () => ({ ...themeVars, ...(tokenOverrides ?? {}) }) as CSSProperties,
    [themeVars, tokenOverrides]
  );

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.backgroundColor =
        themeVars['--hn-bg-canvas'] ?? resolvedPreset.bg;
    }
  }, [themeVars, resolvedPreset.bg]);

  useEffect(() => {
    setFocusedIndex(-1);
    setFocusTarget('article');
  }, [page]);

  // Automatically record comments as visited (NOT the external article) when opening an item page
  useEffect(() => {
    if (page.kind === 'item' && page.story && !page.isCommentItem) {
      onMarkVisited(page.story, 'comments');
    }
  }, [page, onMarkVisited]);

  const notify = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const navigate = useCallback(
    (url: string, opts?: { newTab?: boolean; story?: StoryItem }) => {
      if (onNavigate) {
        onNavigate(url, opts);
      } else if (opts?.newTab) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = url;
      }
    },
    [onNavigate]
  );

  // Keyboard navigation:
  //   Story list: ↑/↓ or j/k move rows, ← selects Article, → selects Comments, Enter opens (article in new tab, comments in current tab), o opens article, c opens comments
  //   Item view:  ↑/↓ or j/k move top-level threads, ←/→/x/Enter toggles collapse on focused comment
  useLayoutEffect(() => {
    const itemCount =
      page.kind === 'stories'
        ? page.stories.length
        : page.kind === 'item'
          ? page.comments.length
          : 0;

    function scrollFocusedIntoView(index: number) {
      const root = rootRef.current;
      if (!root) return;
      const selector =
        page.kind === 'stories'
          ? `[data-story-id="${page.stories[index]?.id}"]`
          : page.kind === 'item'
            ? `[data-comment-id="${page.comments[index]?.id}"]`
            : null;
      if (!selector) return;
      const el = root.querySelector(selector);
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const composedTarget = e.composedPath()[0] ?? e.target;
      if (isEditableElement(composedTarget)) {
        if (e.key === 'Escape' && composedTarget instanceof HTMLElement) {
          composedTarget.blur();
        }
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        setFocusedIndex(-1);
        return;
      }

      if (itemCount === 0) return;

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.min(itemCount - 1, prev + 1);
          scrollFocusedIntoView(next);
          return next;
        });
        return;
      }

      if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.max(0, prev <= 0 ? 0 : prev - 1);
          scrollFocusedIntoView(next);
          return next;
        });
        return;
      }

      if (page.kind === 'stories' && focusedIndex >= 0) {
        const story = page.stories[focusedIndex];
        if (!story) return;

        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setFocusTarget('article');
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setFocusTarget('comments');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (focusTarget === 'comments') {
            onMarkVisited(story, 'comments');
            navigate(story.itemUrl, { newTab: false, story });
          } else {
            const isExternal = story.url !== story.itemUrl;
            onMarkVisited(story, isExternal ? 'article' : 'comments');
            navigate(story.url, { newTab: isExternal, story });
          }
        } else if (e.key === 'o') {
          e.preventDefault();
          const isExternal = story.url !== story.itemUrl;
          onMarkVisited(story, isExternal ? 'article' : 'comments');
          navigate(story.url, { newTab: isExternal, story });
        } else if (e.key === 'c') {
          e.preventDefault();
          onMarkVisited(story, 'comments');
          navigate(story.itemUrl, { newTab: false, story });
        }
        return;
      }

      if (page.kind === 'item' && focusedIndex >= 0) {
        const comment = page.comments[focusedIndex];
        if (!comment) return;
        if (e.key === 'x' || e.key === 'Enter' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const btn = rootRef.current?.querySelector<HTMLButtonElement>(
            `[data-testid="toggle-${comment.id}"]`
          );
          btn?.click();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [page, focusedIndex, focusTarget, navigate, onMarkVisited]);

  return (
    <div
      ref={rootRef}
      class="hnr-root hnr-shell"
      data-theme={resolvedPreset.id}
      data-appearance={resolvedPreset.appearance}
      data-layout={layout}
      data-testid="hnr-root"
      style={mergedStyle}
    >
      <div class="hnr-sheet">
        <Header
          nav={page.nav}
          theme={theme}
          resolvedTheme={resolvedPreset}
          layout={layout}
          onChangeTheme={onChangeTheme}
          onChangeLayout={onChangeLayout}
          onNavigate={onNavigate}
        />

        {notice && (
          <div
            role="status"
            data-testid="hnr-notice"
            class="flex items-center justify-between border-b px-3 py-1.5 text-[11.5px]"
            style={{
              backgroundColor: 'var(--hn-bg-code)',
              borderColor: 'var(--hn-border)',
              color: 'var(--hn-danger)',
            }}
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              class="cursor-pointer border-0 bg-transparent text-[11px] underline"
              style={{ color: 'var(--hn-text-muted)' }}
            >
              dismiss
            </button>
          </div>
        )}

        {page.kind === 'stories' && (
          <StoryList
            page={page}
            layout={layout}
            focusedIndex={focusedIndex}
            focusTarget={focusTarget}
            visitedMap={visitedMap}
            actionClient={actionClient}
            onNotify={notify}
            onMarkVisited={onMarkVisited}
            onMarkUnread={onMarkUnread}
            onNavigate={onNavigate}
          />
        )}

        {page.kind === 'item' && (
          <ItemView
            page={page}
            layout={layout}
            focusedIndex={focusedIndex}
            actionClient={actionClient}
            onNotify={notify}
            onMarkVisited={onMarkVisited}
            onNavigate={onNavigate}
          />
        )}

        {page.kind === 'comments' && (
          <CommentStream page={page} onNavigate={onNavigate} />
        )}

        {page.kind === 'user' && <UserView page={page} />}

        <Footer
          links={page.footerLinks}
          bannerHtml={page.kind === 'stories' ? page.bannerHtml : null}
          searchInputRef={searchInputRef}
        />
      </div>

      {/* Subtle keyboard navigation legend while a row/thread is focused */}
      {focusedIndex >= 0 && (
        <div
          data-testid="kbd-hint"
          class="fixed right-3 bottom-3 z-40 hidden border px-2.5 py-1 text-[11px] shadow-sm sm:block"
          style={{
            backgroundColor: 'var(--hn-bg-sheet)',
            borderColor: 'var(--hn-border)',
            color: 'var(--hn-text-muted)',
            borderRadius: 'var(--hn-radius)',
          }}
        >
          {page.kind === 'stories' ? (
            <span>
              <strong style={{ color: 'var(--hn-text)' }}>↑↓</strong> select ·{' '}
              <strong style={{ color: focusTarget === 'article' ? 'var(--hn-accent)' : 'var(--hn-text)' }}>
                ← article
              </strong>{' '}
              /{' '}
              <strong style={{ color: focusTarget === 'comments' ? 'var(--hn-accent)' : 'var(--hn-text)' }}>
                → comments
              </strong>{' '}
              · <strong style={{ color: 'var(--hn-text)' }}>↵</strong> open ·{' '}
              <strong style={{ color: 'var(--hn-text)' }}>esc</strong> clear
            </span>
          ) : (
            <span>
              <strong style={{ color: 'var(--hn-text)' }}>↑↓</strong> threads ·{' '}
              <strong style={{ color: 'var(--hn-text)' }}>←/→/↵</strong> collapse ·{' '}
              <strong style={{ color: 'var(--hn-text)' }}>esc</strong> clear
            </span>
          )}
        </div>
      )}
    </div>
  );
}
