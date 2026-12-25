import { render } from 'preact';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import commentsHtml from '@fixtures/comments.html?raw';
import frontpageHtml from '@fixtures/frontpage.html?raw';
import itemAskHtml from '@fixtures/item-ask.html?raw';
import itemDeepThreadHtml from '@fixtures/item-deep-thread.html?raw';
import itemLoggedInHtml from '@fixtures/item-logged-in.html?raw';
import userHtml from '@fixtures/user.html?raw';
import type { ActionClient } from '@/lib/actions';
import { isSignedActionUrl } from '@/lib/actions';
import { applyUnreadUpdate, applyVisitedUpdate } from '@/lib/history';
import { parsePage } from '@/lib/parsers';
import { DARK_THEMES, LIGHT_THEMES } from '@/lib/themes';
import type { LayoutPreset, ParsedPage, StoryItem, ThemeMode, VisitedMap } from '@/lib/types';
import { App } from '@/ui/App';
import { hoistAtPropertyRules } from '@/ui/shadow-styles';
import readerCss from '@/ui/styles/reader.css?inline';

interface FixtureDef {
  id: string;
  label: string;
  url: string;
  html: string;
}

const FIXTURES: FixtureDef[] = [
  { id: 'frontpage', label: 'Frontpage', url: 'https://news.ycombinator.com/', html: frontpageHtml },
  {
    id: 'item-deep-thread',
    label: 'Item (Deep Thread)',
    url: 'https://news.ycombinator.com/item?id=50906571',
    html: itemDeepThreadHtml,
  },
  {
    id: 'item-logged-in',
    label: 'Item (Logged In)',
    url: 'https://news.ycombinator.com/item?id=50872798',
    html: itemLoggedInHtml,
  },
  {
    id: 'item-ask',
    label: 'Item (Ask HN)',
    url: 'https://news.ycombinator.com/item?id=50872798',
    html: itemAskHtml,
  },
  {
    id: 'comments',
    label: 'Comments Stream',
    url: 'https://news.ycombinator.com/newcomments',
    html: commentsHtml,
  },
  {
    id: 'user',
    label: 'User Profile (dang)',
    url: 'https://news.ycombinator.com/user?id=dang',
    html: userHtml,
  },
];

const VIEWPORTS = [
  { id: 'full', label: 'Full', width: '100%' },
  { id: '1280', label: '1280px', width: '1280px' },
  { id: '768', label: '768px', width: '768px' },
  { id: '390', label: '390px', width: '390px' },
] as const;

const FONT_OPTIONS = [
  { label: 'Preset default', value: '' },
  { label: 'Verdana (Classic HN)', value: 'Verdana, Geneva, sans-serif' },
  { label: 'System Sans', value: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif' },
  { label: 'Georgia (Serif)', value: 'Georgia, Cambria, "Times New Roman", serif' },
  { label: 'Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

interface TokenSliderDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  defaultClassic: number;
  defaultModern: number;
}

const TOKEN_SLIDERS: TokenSliderDef[] = [
  { key: '--hn-size-title', label: 'Title size', min: 12, max: 19, step: 0.5, unit: 'px', defaultClassic: 13.5, defaultModern: 15 },
  { key: '--hn-size-body', label: 'Body size', min: 11, max: 17, step: 0.5, unit: 'px', defaultClassic: 12, defaultModern: 14 },
  { key: '--hn-size-meta', label: 'Meta size', min: 9.5, max: 14, step: 0.5, unit: 'px', defaultClassic: 10.5, defaultModern: 12 },
  { key: '--hn-leading-body', label: 'Body line-height', min: 1.25, max: 1.85, step: 0.05, unit: '', defaultClassic: 1.45, defaultModern: 1.6 },
  { key: '--hn-sheet-max-w', label: 'Sheet max-width', min: 720, max: 1400, step: 20, unit: 'px', defaultClassic: 1200, defaultModern: 940 },
  { key: '--hn-row-py', label: 'Row padding Y', min: 2, max: 18, step: 1, unit: 'px', defaultClassic: 4, defaultModern: 10 },
  { key: '--hn-row-gap', label: 'Row gap', min: 0, max: 12, step: 1, unit: 'px', defaultClassic: 3, defaultModern: 0 },
  { key: '--hn-indent-step', label: 'Comment indent', min: 14, max: 44, step: 2, unit: 'px', defaultClassic: 30, defaultModern: 30 },
  { key: '--hn-radius', label: 'Border radius', min: 0, max: 12, step: 1, unit: 'px', defaultClassic: 2, defaultModern: 6 },
  { key: '--hn-visited-title-opacity', label: 'Visited title opacity', min: 0.35, max: 1, step: 0.05, unit: '', defaultClassic: 0.72, defaultModern: 0.68 },
];

interface ActionLogEntry {
  id: number;
  time: string;
  action: string;
  detail: string;
}

function createInitialDemoVisited(page: ParsedPage | null): VisitedMap {
  if (!page || page.kind !== 'stories' || page.stories.length < 3) return {};
  const second = page.stories[1]!;
  const third = page.stories[2]!;
  return {
    // Story #2: ONLY article visited (comments still unread)
    [second.id]: {
      visitedAt: Date.now() - 1000 * 60 * 30,
      lastCommentCount: null,
      visitedArticle: true,
      visitedComments: false,
    },
    // Story #3: ONLY comments visited (article still unread, +24 new comments)
    [third.id]: {
      visitedAt: Date.now() - 1000 * 60 * 90,
      lastCommentCount: third.commentCount !== null ? Math.max(0, third.commentCount - 24) : null,
      visitedArticle: false,
      visitedComments: true,
    },
  };
}

function ShadowStage({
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
}: {
  page: ParsedPage;
  theme: ThemeMode;
  layout: LayoutPreset;
  onChangeTheme: (t: ThemeMode) => void;
  onChangeLayout: (l: LayoutPreset) => void;
  visitedMap: VisitedMap;
  onMarkVisited: (story: StoryItem, kind: 'article' | 'comments') => void;
  onMarkUnread: (storyId: string, scope?: 'article' | 'comments' | 'all') => void;
  actionClient: ActionClient;
  tokenOverrides: Record<string, string>;
  onNavigate: (url: string, opts?: { newTab?: boolean; story?: StoryItem }) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let shadow = host.shadowRoot;
    if (!shadow) {
      shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = readerCss;
      shadow.appendChild(style);
      const container = document.createElement('div');
      shadow.appendChild(container);
      mountRef.current = container;
      hoistAtPropertyRules(shadow);
    } else {
      const style = shadow.querySelector('style');
      if (style) style.textContent = readerCss;
      mountRef.current = shadow.querySelector('div');
    }

    if (mountRef.current) {
      render(
        <App
          page={page}
          theme={theme}
          layout={layout}
          onChangeTheme={onChangeTheme}
          onChangeLayout={onChangeLayout}
          visitedMap={visitedMap}
          onMarkVisited={onMarkVisited}
          onMarkUnread={onMarkUnread}
          actionClient={actionClient}
          tokenOverrides={tokenOverrides}
          onNavigate={onNavigate}
        />,
        mountRef.current
      );
    }
  }, [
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
  ]);

  return <div ref={hostRef} />;
}

function Workbench() {
  const [fixtureId, setFixtureId] = useState<string>('frontpage');
  const [livePage, setLivePage] = useState<{ url: string; html: string } | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [layout, setLayout] = useState<LayoutPreset>('modern');
  const [viewportId, setViewportId] = useState<string>('full');
  const [drawer, setDrawer] = useState<'none' | 'tokens' | 'inspector'>('none');
  const [simulateError, setSimulateError] = useState(false);
  const [logs, setLogs] = useState<ActionLogEntry[]>([]);
  const [tokenOverrides, setTokenOverrides] = useState<Record<string, string>>({});
  const [copiedNotice, setCopiedNotice] = useState(false);

  const fixture = FIXTURES.find((f) => f.id === fixtureId) ?? FIXTURES[0]!;
  const viewport = VIEWPORTS.find((v) => v.id === viewportId) ?? VIEWPORTS[0]!;

  const parsedPage = useMemo(() => {
    const source = livePage ?? fixture;
    const doc = new DOMParser().parseFromString(source.html, 'text/html');
    return parsePage(doc, source.url);
  }, [fixture, livePage]);

  const [visitedMap, setVisitedMap] = useState<VisitedMap>(() =>
    createInitialDemoVisited(
      parsePage(
        new DOMParser().parseFromString(frontpageHtml, 'text/html'),
        'https://news.ycombinator.com/'
      )
    )
  );

  const appendLog = useCallback((action: string, detail: string) => {
    setLogs((prev) => [
      {
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString(),
        action,
        detail,
      },
      ...prev.slice(0, 24),
    ]);
  }, []);

  const handleMarkVisited = useCallback(
    (story: StoryItem, kind: 'article' | 'comments') => {
      setVisitedMap((prev) =>
        applyVisitedUpdate(prev, story.id, { kind, commentCount: story.commentCount })
      );
      appendLog('VISITED', `#${story.id} (${kind})`);
    },
    [appendLog]
  );

  const handleMarkUnread = useCallback(
    (storyId: string, scope: 'article' | 'comments' | 'all' = 'all') => {
      setVisitedMap((prev) => applyUnreadUpdate(prev, storyId, scope));
      appendLog('UNREAD', `#${storyId} (${scope})`);
    },
    [appendLog]
  );

  const handleNavigate = useCallback(
    (rawUrl: string, opts?: { newTab?: boolean; story?: StoryItem }) => {
      appendLog('NAVIGATE', rawUrl);
      try {
        const parsed = new URL(rawUrl, 'https://news.ycombinator.com');
        if (parsed.hostname === 'news.ycombinator.com' && !opts?.newTab) {
          const p = parsed.pathname.replace(/\/+$/, '') || '/';
          if (p === '/item') {
            const id = parsed.searchParams.get('id');
            if (id === '50872798') {
              setLivePage(null);
              setFixtureId('item-logged-in');
              window.scrollTo({ top: 0 });
              return;
            }
            if (id === '50906571') {
              setLivePage(null);
              setFixtureId('item-deep-thread');
              window.scrollTo({ top: 0 });
              return;
            }
            // Fetch the exact HN item via the local Vite dev proxy so you read the right thread
            setLoadingLive(true);
            void fetch(`/hn-proxy${parsed.pathname}${parsed.search}`)
              .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.text();
              })
              .then((html) => {
                setLivePage({ url: parsed.toString(), html });
                window.scrollTo({ top: 0 });
              })
              .catch((err) => {
                appendLog('FETCH ERROR', String(err));
              })
              .finally(() => setLoadingLive(false));
            return;
          }
          if (p === '/newcomments' || p === '/threads') {
            setLivePage(null);
            setFixtureId('comments');
            window.scrollTo({ top: 0 });
            return;
          }
          if (p === '/user') {
            setLivePage(null);
            setFixtureId('user');
            window.scrollTo({ top: 0 });
            return;
          }
          if (
            p === '/' ||
            p === '/news' ||
            p === '/newest' ||
            p === '/front' ||
            p === '/ask' ||
            p === '/show' ||
            p === '/jobs' ||
            p === '/from'
          ) {
            setLivePage(null);
            setFixtureId('frontpage');
            window.scrollTo({ top: 0 });
            return;
          }
        }
        // External article URL: open in new tab so Workbench stays live
        window.open(parsed.toString(), '_blank', 'noopener,noreferrer');
      } catch {
        // Ignore malformed URLs
      }
    },
    [appendLog]
  );

  const mockActionClient = useMemo<ActionClient>(
    () => ({
      async triggerUrl(url: string) {
        appendLog('GET', url);
        if (!isSignedActionUrl(url)) {
          return {
            ok: false,
            needsLogin: true,
            error: 'Unsigned URL — switch to Item (Logged In) fixture to test signed actions.',
          };
        }
        if (simulateError) {
          return { ok: false, error: 'Simulated network failure (rollback test)' };
        }
        return { ok: true };
      },
      async fetchReplyForm(replyUrl: string) {
        appendLog('FETCH REPLY FORM', replyUrl);
        if (simulateError) return null;
        return {
          action: 'comment',
          parent: new URL(replyUrl, 'https://news.ycombinator.com').searchParams.get('id') || '0',
          goto: fixture.url,
          hmac: 'workbench-mock-hmac',
        };
      },
      async submitComment(form, text) {
        appendLog('POST /comment', `parent=${form.parent} text="${text}"`);
        if (simulateError) {
          return { ok: false, error: 'Simulated comment post failure' };
        }
        return { ok: true };
      },
    }),
    [simulateError, fixture.url, appendLog]
  );

  function setToken(key: string, value: string) {
    setTokenOverrides((prev) => {
      if (!value) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: value };
    });
  }

  function handleCopyCss() {
    const entries = Object.entries(tokenOverrides);
    const css =
      entries.length === 0
        ? '/* No custom token overrides yet — adjust sliders above! */'
        : `.hnr-root[data-layout="${layout}"] {\n${entries
            .map(([k, v]) => `  ${k}: ${v};`)
            .join('\n')}\n}`;
    void navigator.clipboard?.writeText(css);
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 1800);
  }

  const overrideCount = Object.keys(tokenOverrides).length;

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '68px' }}>
      <div
        style={{
          width: viewport.width,
          margin: '0 auto',
          boxShadow: viewport.id === 'full' ? 'none' : '0 0 0 1px rgba(255,255,255,0.15)',
        }}
      >
        {parsedPage ? (
          <ShadowStage
            page={parsedPage}
            theme={theme}
            layout={layout}
            onChangeTheme={setTheme}
            onChangeLayout={setLayout}
            visitedMap={visitedMap}
            onMarkVisited={handleMarkVisited}
            onMarkUnread={handleMarkUnread}
            actionClient={mockActionClient}
            tokenOverrides={tokenOverrides}
            onNavigate={handleNavigate}
          />
        ) : (
          <div style={{ color: '#fff', padding: '24px' }}>Passthrough route (no parsed model).</div>
        )}
      </div>

      {/* Live Token Tuner Drawer */}
      {drawer === 'tokens' && (
        <div
          style={{
            position: 'fixed',
            right: '12px',
            bottom: '58px',
            width: '340px',
            maxWidth: 'calc(100vw - 24px)',
            maxHeight: '70vh',
            overflow: 'auto',
            background: '#141413f5',
            color: '#eceae4',
            border: '1px solid #333',
            borderRadius: '8px',
            padding: '12px 14px',
            fontSize: '12px',
            zIndex: 9999,
            boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <strong style={{ color: '#ff7a1f' }}>Design Tokens ({layout})</strong>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={handleCopyCss}
                style={{ background: '#262624', color: '#fff', border: '1px solid #444', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', cursor: 'pointer' }}
              >
                {copiedNotice ? 'Copied!' : 'Copy CSS'}
              </button>
              <button
                type="button"
                onClick={() => setTokenOverrides({})}
                style={{ background: '#262624', color: '#ccc', border: '1px solid #444', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', cursor: 'pointer' }}
              >
                Reset
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'block', fontSize: '11px', color: '#aaa', marginBottom: '3px' }}>
              Font family (--hn-font-sans)
            </label>
            <select
              value={tokenOverrides['--hn-font-sans'] ?? ''}
              onChange={(e) => setToken('--hn-font-sans', (e.target as HTMLSelectElement).value)}
              style={{ width: '100%', background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px', padding: '4px 6px', fontSize: '11.5px' }}
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.label} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {TOKEN_SLIDERS.map((s) => {
            const raw = tokenOverrides[s.key];
            const numericVal = raw
              ? Number.parseFloat(raw)
              : layout === 'modern'
                ? s.defaultModern
                : s.defaultClassic;
            return (
              <div key={s.key} style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: raw ? '#ff944d' : '#bbb' }}>
                  <span>{s.label}</span>
                  <span style={{ fontFamily: 'ui-monospace, monospace' }}>
                    {numericVal}
                    {s.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={numericVal}
                  onInput={(e) =>
                    setToken(s.key, `${(e.target as HTMLInputElement).value}${s.unit}`)
                  }
                  style={{ width: '100%', accentColor: '#ff6600' }}
                />
              </div>
            );
          })}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #2c2c29' }}>
            <label style={{ fontSize: '11px', color: '#bbb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Visited link</span>
              <input
                type="color"
                value={tokenOverrides['--hn-link-visited'] || '#7a7a72'}
                onInput={(e) => setToken('--hn-link-visited', (e.target as HTMLInputElement).value)}
                style={{ width: '28px', height: '22px', border: 'none', background: 'transparent', cursor: 'pointer' }}
              />
            </label>
            <label style={{ fontSize: '11px', color: '#bbb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Accent</span>
              <input
                type="color"
                value={tokenOverrides['--hn-accent'] || '#ff6600'}
                onInput={(e) => setToken('--hn-accent', (e.target as HTMLInputElement).value)}
                style={{ width: '28px', height: '22px', border: 'none', background: 'transparent', cursor: 'pointer' }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Parsed JSON / Action Log Drawer */}
      {drawer === 'inspector' && (
        <div
          style={{
            position: 'fixed',
            right: '12px',
            bottom: '58px',
            width: '480px',
            maxWidth: 'calc(100vw - 24px)',
            maxHeight: '55vh',
            overflow: 'auto',
            background: '#111110',
            color: '#e6e4de',
            border: '1px solid #333',
            borderRadius: '6px',
            padding: '12px',
            fontSize: '11px',
            fontFamily: 'ui-monospace, monospace',
            zIndex: 9999,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <strong style={{ color: '#ff7a1f' }}>
              Visited ({Object.keys(visitedMap).length}) & Action Log ({logs.length})
            </strong>
            <button
              type="button"
              onClick={() => setVisitedMap({})}
              style={{ background: '#262624', color: '#ccc', border: '1px solid #444', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', cursor: 'pointer' }}
            >
              Clear visited
            </button>
          </div>
          {logs.length === 0 ? (
            <div style={{ color: '#888', marginBottom: '12px' }}>No actions triggered yet.</div>
          ) : (
            <ul style={{ margin: '0 0 12px', paddingLeft: '16px' }}>
              {logs.map((entry) => (
                <li key={entry.id}>
                  <span style={{ color: '#888' }}>[{entry.time}]</span>{' '}
                  <strong>{entry.action}</strong> {entry.detail}
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginBottom: '6px', fontWeight: 700, color: '#ff7a1f' }}>
            Parsed Page JSON
          </div>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {JSON.stringify(parsedPage, null, 2).slice(0, 12000)}
          </pre>
        </div>
      )}

      {/* Floating Dev Bar */}
      <div
        style={{
          position: 'fixed',
          left: '50%',
          bottom: '10px',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
          background: '#111110ee',
          color: '#f5f5f4',
          border: '1px solid #333',
          borderRadius: '8px',
          padding: '6px 10px',
          fontSize: '12px',
          zIndex: 10000,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        <strong style={{ color: '#ff6600' }}>HN Workbench</strong>

        {loadingLive && (
          <span style={{ color: '#ff944d', fontSize: '11px' }}>Loading thread…</span>
        )}

        <select
          value={fixtureId}
          onChange={(e) => {
            setLivePage(null);
            setFixtureId((e.target as HTMLSelectElement).value);
          }}
          style={{ background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px', padding: '2px 6px' }}
        >
          {FIXTURES.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          value={layout}
          onChange={(e) => setLayout((e.target as HTMLSelectElement).value as LayoutPreset)}
          style={{ background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px', padding: '2px 6px' }}
        >
          <option value="classic">Classic</option>
          <option value="modern">Modern</option>
        </select>

        <select
          value={theme}
          onChange={(e) => setTheme((e.target as HTMLSelectElement).value as ThemeMode)}
          style={{ background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px', padding: '2px 6px' }}
        >
          <option value="system">System (Auto)</option>
          <optgroup label="Light Themes">
            {LIGHT_THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Dark Themes">
            {DARK_THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </optgroup>
        </select>

        <select
          value={viewportId}
          onChange={(e) => setViewportId((e.target as HTMLSelectElement).value)}
          style={{ background: '#222', color: '#fff', border: '1px solid #444', borderRadius: '4px', padding: '2px 6px' }}
        >
          {VIEWPORTS.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={simulateError}
            onChange={(e) => setSimulateError((e.target as HTMLInputElement).checked)}
          />
          Fail
        </label>

        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'tokens' ? 'none' : 'tokens'))}
          style={{
            background: drawer === 'tokens' ? '#ff6600' : '#262626',
            color: '#fff',
            border: '1px solid #444',
            borderRadius: '4px',
            padding: '2px 8px',
            cursor: 'pointer',
          }}
        >
          Tokens{overrideCount > 0 ? ` (${overrideCount})` : ''}
        </button>

        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'inspector' ? 'none' : 'inspector'))}
          style={{
            background: drawer === 'inspector' ? '#ff6600' : '#262626',
            color: '#fff',
            border: '1px solid #444',
            borderRadius: '4px',
            padding: '2px 8px',
            cursor: 'pointer',
          }}
        >
          Inspector ({logs.length})
        </button>
      </div>
    </div>
  );
}

render(<Workbench />, document.getElementById('workbench-root')!);
