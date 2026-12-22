import '@/ui/styles/reader.css';
import { render } from 'preact';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { createShadowRootUi } from 'wxt/utils/content-script-ui/shadow-root';
import { defineContentScript } from 'wxt/utils/define-content-script';
import { createLiveActionClient } from '@/lib/actions';
import { getExtApi } from '@/lib/ext';
import {
  applyUnreadUpdate,
  applyVisitedUpdate,
  loadVisited,
  markUnread,
  markVisited,
  VISITED_STORAGE_KEY,
} from '@/lib/history';
import { parsePage } from '@/lib/parsers';
import { routePage } from '@/lib/router';
import {
  getThemeBgColor,
  loadSettings,
  saveSettings,
  STORAGE_KEY,
  writeSyncSettings,
} from '@/lib/storage';
import type {
  LayoutPreset,
  ParsedPage,
  ReaderSettings,
  StoryItem,
  ThemeMode,
  VisitedMap,
} from '@/lib/types';
import { App } from '@/ui/App';
import { hoistAtPropertyRules } from '@/ui/shadow-styles';

const ANTI_FOUC_STYLE_ID = 'hnr-anti-fouc';

function ensureAntiFoucStyle(theme: ThemeMode): void {
  const bg = getThemeBgColor(theme);
  const root = document.documentElement;
  root.setAttribute('data-hnr-active', '1');
  root.style.backgroundColor = bg;

  let style = document.getElementById(ANTI_FOUC_STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = ANTI_FOUC_STYLE_ID;
    root.appendChild(style);
  }
  style.textContent = `
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: ${bg} !important;
    }
    #hnmain, body > center {
      display: none !important;
    }
  `;
}

function clearAntiFoucStyle(): void {
  document.documentElement.removeAttribute('data-hnr-active');
  document.documentElement.style.backgroundColor = '';
  document.getElementById(ANTI_FOUC_STYLE_ID)?.remove();
}

function ReaderRoot({
  page,
  initialSettings,
  initialVisited,
}: {
  page: ParsedPage;
  initialSettings: ReaderSettings;
  initialVisited: VisitedMap;
}) {
  const [theme, setTheme] = useState<ThemeMode>(initialSettings.theme);
  const [layout, setLayout] = useState<LayoutPreset>(initialSettings.layout);
  const [visitedMap, setVisitedMap] = useState<VisitedMap>(initialVisited);
  const [actionClient] = useState(() => createLiveActionClient());

  useEffect(() => {
    const ext = getExtApi();
    if (!ext?.storage?.onChanged) return;
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== 'local') return;
      const updated = changes[STORAGE_KEY]?.newValue as ReaderSettings | undefined;
      if (updated) {
        writeSyncSettings(updated);
        if (!updated.enabled) {
          window.location.reload();
          return;
        }
        setTheme(updated.theme);
        if (updated.layout) setLayout(updated.layout);
      }
      const updatedVisited = changes[VISITED_STORAGE_KEY]?.newValue as VisitedMap | undefined;
      if (updatedVisited) {
        setVisitedMap(updatedVisited);
      }
    };
    ext.storage.onChanged.addListener(listener);
    return () => ext.storage.onChanged.removeListener(listener);
  }, []);

  const handleChangeTheme = useCallback((next: ThemeMode) => {
    setTheme(next);
    void saveSettings({ theme: next });
  }, []);

  const handleChangeLayout = useCallback((next: LayoutPreset) => {
    setLayout(next);
    void saveSettings({ layout: next });
  }, []);

  const handleMarkVisited = useCallback((story: StoryItem, kind: 'article' | 'comments') => {
    setVisitedMap((prev) =>
      applyVisitedUpdate(prev, story.id, { kind, commentCount: story.commentCount })
    );
    void markVisited(story.id, { kind, commentCount: story.commentCount });
  }, []);

  const handleMarkUnread = useCallback(
    (storyId: string, scope: 'article' | 'comments' | 'all' = 'all') => {
      setVisitedMap((prev) => applyUnreadUpdate(prev, storyId, scope));
      void markUnread(storyId, scope);
    },
    []
  );

  return (
    <App
      page={page}
      theme={theme}
      layout={layout}
      onChangeTheme={handleChangeTheme}
      onChangeLayout={handleChangeLayout}
      visitedMap={visitedMap}
      onMarkVisited={handleMarkVisited}
      onMarkUnread={handleMarkUnread}
      actionClient={actionClient}
    />
  );
}

export default defineContentScript({
  matches: ['*://news.ycombinator.com/*'],
  runAt: 'document_end',
  cssInjectionMode: 'ui',
  async main(ctx) {
    const ext = getExtApi();
    if (ext?.runtime?.onMessage) {
      ext.runtime.onMessage.addListener((msg: unknown) => {
        if (
          msg &&
          typeof msg === 'object' &&
          'type' in msg &&
          (msg as { type: string }).type === 'HNR_SYNC_AND_RELOAD'
        ) {
          const settings = (msg as { settings?: Partial<ReaderSettings> }).settings;
          if (settings) writeSyncSettings(settings);
          window.location.reload();
        }
      });
    }

    const route = routePage(window.location);
    if (route === 'passthrough') {
      clearAntiFoucStyle();
      return;
    }

    const [settings, visited] = await Promise.all([loadSettings(), loadVisited()]);
    if (!settings.enabled) {
      clearAntiFoucStyle();
      return;
    }

    const parsed = parsePage(document, window.location);
    if (!parsed) {
      clearAntiFoucStyle();
      return;
    }

    ensureAntiFoucStyle(settings.theme);

    const ui = await createShadowRootUi(ctx, {
      name: 'hn-reader-root',
      position: 'inline',
      anchor: 'body',
      append: 'first',
      onMount(container, shadow) {
        hoistAtPropertyRules(shadow);
        render(
          <ReaderRoot
            page={parsed}
            initialSettings={settings}
            initialVisited={visited}
          />,
          container
        );
        return container;
      },
      onRemove(container) {
        if (container) render(null, container);
      },
    });

    ui.mount();
  },
});
