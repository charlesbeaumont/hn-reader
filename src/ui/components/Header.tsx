import { useEffect, useRef, useState } from 'preact/hooks';
import { DARK_THEMES, LIGHT_THEMES, type ThemePreset } from '@/lib/themes';
import type { LayoutPreset, NavModel, ThemeMode } from '@/lib/types';

interface HeaderProps {
  nav: NavModel;
  theme: ThemeMode;
  resolvedTheme: ThemePreset;
  layout: LayoutPreset;
  onChangeTheme: (next: ThemeMode) => void;
  onChangeLayout: (next: LayoutPreset) => void;
  onNavigate?: (url: string) => void;
}

function ThemeSwatches({ preset }: { preset: ThemePreset }) {
  return (
    <span class="inline-flex shrink-0 items-center gap-0.5">
      <span
        class="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
        style={{ backgroundColor: preset.bg }}
      />
      <span
        class="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
        style={{ backgroundColor: preset.surface }}
      />
      <span
        class="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
        style={{ backgroundColor: preset.accent }}
      />
    </span>
  );
}

export function Header({
  nav,
  theme,
  resolvedTheme,
  layout,
  onChangeTheme,
  onChangeLayout,
  onNavigate,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const nextLayout: LayoutPreset = layout === 'classic' ? 'modern' : 'classic';
  const isModern = layout === 'modern';

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: MouseEvent) {
      const path = e.composedPath();
      if (pickerRef.current && !path.includes(pickerRef.current)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  function handleNavClick(e: MouseEvent, href: string) {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      onNavigate(href);
    }
  }

  function pickTheme(next: ThemeMode) {
    onChangeTheme(next);
    setMenuOpen(false);
  }

  return (
    <header class="hnr-header flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 leading-[1.2]">
      <div class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <a
          href={nav.homeHref}
          onClick={(e) => handleNavClick(e, nav.homeHref)}
          class="mr-0.5 inline-flex shrink-0 items-center justify-center font-bold leading-none no-underline"
          style={{
            width: isModern ? '22px' : '18px',
            height: isModern ? '22px' : '18px',
            fontSize: isModern ? '13px' : '12px',
            backgroundColor: 'var(--hn-logo-bg)',
            color: 'var(--hn-logo-fg)',
            border: '1px solid var(--hn-logo-border)',
            borderRadius: isModern ? 'var(--hn-radius)' : '0px',
          }}
          aria-label="Hacker News Home"
        >
          Y
        </a>
        <a
          href={nav.homeHref}
          onClick={(e) => handleNavClick(e, nav.homeHref)}
          class="mr-1.5 font-bold no-underline hover:underline"
          style={{
            color: 'var(--hn-header-fg)',
            fontSize: isModern ? '15px' : '13.333px',
            letterSpacing: isModern ? '-0.01em' : undefined,
          }}
        >
          {nav.title}
        </a>
        <nav aria-label="Primary" class="flex flex-wrap items-center" style={{ gap: isModern ? '2px' : '0px' }}>
          {nav.links.map((link, idx) => (
            <span key={link.href + link.label} class="inline-flex items-center">
              {!isModern && idx > 0 && <span class="mx-1 select-none">|</span>}
              <a
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                class="no-underline hover:underline"
                style={{
                  color: link.active ? 'var(--hn-header-active)' : 'var(--hn-header-muted)',
                  fontWeight: link.active ? 600 : 400,
                  fontSize: isModern ? '13px' : '13.333px',
                  padding: isModern ? '3px 7px' : '0',
                  borderRadius: isModern ? 'var(--hn-radius)' : '0',
                  backgroundColor: isModern && link.active ? 'var(--hn-accent-soft)' : 'transparent',
                }}
              >
                {link.label}
              </a>
            </span>
          ))}
        </nav>
      </div>

      <div class="flex items-center gap-1.5 pr-0.5 text-[12px]">
        <button
          type="button"
          onClick={() => onChangeLayout(nextLayout)}
          title={`Layout: ${layout} (click for ${nextLayout})`}
          class="cursor-pointer border px-1.5 py-0.5 text-[11px] leading-none"
          style={{
            color: 'var(--hn-header-fg)',
            backgroundColor: isModern ? 'var(--hn-bg-surface)' : 'rgba(0,0,0,0.1)',
            borderColor: isModern ? 'var(--hn-border)' : 'rgba(0,0,0,0.22)',
            borderRadius: 'var(--hn-radius)',
          }}
          data-testid="layout-toggle"
        >
          {layout}
        </button>

        {/* Theme Picker Popover */}
        <div ref={pickerRef} class="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="listbox"
            title="Choose color theme"
            class="inline-flex cursor-pointer items-center gap-1.5 border px-1.5 py-0.5 text-[11px] leading-none"
            style={{
              color: 'var(--hn-header-fg)',
              backgroundColor: isModern ? 'var(--hn-bg-surface)' : 'rgba(0,0,0,0.1)',
              borderColor: isModern ? 'var(--hn-border)' : 'rgba(0,0,0,0.22)',
              borderRadius: 'var(--hn-radius)',
            }}
            data-testid="theme-toggle"
          >
            <span
              class="inline-block h-2 w-2 rounded-full border border-black/25"
              style={{ backgroundColor: resolvedTheme.accent }}
            />
            <span>{theme === 'system' ? 'Auto' : resolvedTheme.name}</span>
          </button>

          {menuOpen && (
            <div
              role="listbox"
              aria-label="Color themes"
              data-testid="theme-menu"
              class="absolute right-0 z-50 mt-1.5 max-h-[70vh] w-[230px] overflow-y-auto border p-1.5 shadow-lg"
              style={{
                backgroundColor: 'var(--hn-bg-sheet)',
                borderColor: 'var(--hn-border)',
                color: 'var(--hn-text)',
                borderRadius: 'var(--hn-radius)',
              }}
            >
              <button
                type="button"
                role="option"
                aria-selected={theme === 'system'}
                onClick={() => pickTheme('system')}
                data-testid="theme-option-system"
                class="flex w-full cursor-pointer items-center justify-between border-0 px-2 py-1.5 text-left text-[12px]"
                style={{
                  backgroundColor: theme === 'system' ? 'var(--hn-accent-soft)' : 'transparent',
                  color: theme === 'system' ? 'var(--hn-accent)' : 'var(--hn-text)',
                  borderRadius: 'var(--hn-radius)',
                  fontWeight: theme === 'system' ? 600 : 400,
                }}
              >
                <span>System (Auto)</span>
              </button>

              <div
                class="mt-1.5 mb-1 px-2 text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--hn-text-muted)' }}
              >
                Light
              </div>
              {LIGHT_THEMES.map((preset) => {
                const active = theme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => pickTheme(preset.id)}
                    data-testid={`theme-option-${preset.id}`}
                    class="flex w-full cursor-pointer items-center justify-between gap-2 border-0 px-2 py-1.5 text-left text-[12px]"
                    style={{
                      backgroundColor: active ? 'var(--hn-accent-soft)' : 'transparent',
                      color: active ? 'var(--hn-accent)' : 'var(--hn-text)',
                      borderRadius: 'var(--hn-radius)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <span class="truncate">{preset.name}</span>
                    <ThemeSwatches preset={preset} />
                  </button>
                );
              })}

              <div
                class="mt-2 mb-1 px-2 text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--hn-text-muted)' }}
              >
                Dark
              </div>
              {DARK_THEMES.map((preset) => {
                const active = theme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => pickTheme(preset.id)}
                    data-testid={`theme-option-${preset.id}`}
                    class="flex w-full cursor-pointer items-center justify-between gap-2 border-0 px-2 py-1.5 text-left text-[12px]"
                    style={{
                      backgroundColor: active ? 'var(--hn-accent-soft)' : 'transparent',
                      color: active ? 'var(--hn-accent)' : 'var(--hn-text)',
                      borderRadius: 'var(--hn-radius)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <span class="truncate">{preset.name}</span>
                    <ThemeSwatches preset={preset} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {nav.username ? (
          <span class="inline-flex items-center gap-1">
            <a
              href={`https://news.ycombinator.com/user?id=${encodeURIComponent(nav.username)}`}
              onClick={(e) =>
                handleNavClick(
                  e,
                  `https://news.ycombinator.com/user?id=${encodeURIComponent(nav.username!)}`
                )
              }
              class="no-underline hover:underline"
              style={{ color: 'var(--hn-header-fg)' }}
            >
              {nav.username}
            </a>
            {nav.karma !== null && (
              <span style={{ color: 'var(--hn-header-muted)' }}>({nav.karma})</span>
            )}
            {nav.logoutUrl && (
              <>
                <span class="select-none" style={{ color: 'var(--hn-header-muted)' }}>|</span>
                <a
                  href={nav.logoutUrl}
                  rel="nofollow"
                  class="no-underline hover:underline"
                  style={{ color: 'var(--hn-header-muted)' }}
                >
                  logout
                </a>
              </>
            )}
          </span>
        ) : (
          nav.loginUrl && (
            <a
              href={nav.loginUrl}
              class="no-underline hover:underline"
              style={{ color: 'var(--hn-header-fg)' }}
            >
              login
            </a>
          )
        )}
      </div>
    </header>
  );
}
