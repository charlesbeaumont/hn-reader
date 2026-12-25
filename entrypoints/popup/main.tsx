import './style.css';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { getExtApi } from '@/lib/ext';
import { clearVisited, loadVisited } from '@/lib/history';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/lib/storage';
import { DARK_THEMES, LIGHT_THEMES, type ThemePreset } from '@/lib/themes';
import type { LayoutPreset, ReaderSettings, ThemeMode } from '@/lib/types';

const LAYOUTS: Array<{ value: LayoutPreset; label: string }> = [
  { value: 'classic', label: 'Classic HN' },
  { value: 'modern', label: 'Modern' },
];

async function notifyHnTabs(settings: ReaderSettings, reload: boolean): Promise<void> {
  const ext = getExtApi();
  if (!ext?.tabs?.query) return;
  try {
    const tabs = await ext.tabs.query({ url: '*://news.ycombinator.com/*' });
    for (const tab of tabs) {
      if (!tab.id) continue;
      if (reload) {
        Promise.resolve(
          ext.tabs.sendMessage(tab.id, { type: 'HNR_SYNC_AND_RELOAD', settings })
        ).catch(() => {
          if (tab.id) void ext.tabs.reload(tab.id);
        });
      }
    }
  } catch {
    // Ignore
  }
}

function ThemeButton({
  preset,
  active,
  onSelect,
}: {
  preset: ThemePreset;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`popup-theme-${preset.id}`}
      class={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xs border px-2 py-1 text-left text-[11px] ${
        active
          ? 'border-[#ff6600] bg-[#fff4eb] font-semibold text-[#111]'
          : 'border-[#d6d6cc] bg-white text-[#333] hover:border-[#999]'
      }`}
    >
      <span class="truncate">{preset.name}</span>
      <span class="inline-flex shrink-0 items-center gap-0.5">
        <span
          class="inline-block h-2 w-2 rounded-full border border-black/20"
          style={{ backgroundColor: preset.bg }}
        />
        <span
          class="inline-block h-2 w-2 rounded-full border border-black/20"
          style={{ backgroundColor: preset.accent }}
        />
      </span>
    </button>
  );
}

function Popup() {
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_SETTINGS);
  const [visitedCount, setVisitedCount] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void Promise.all([loadSettings(), loadVisited()]).then(([s, v]) => {
      setSettings(s);
      setVisitedCount(Object.keys(v).length);
      setLoaded(true);
    });
  }, []);

  async function handleToggleEnabled() {
    const next = await saveSettings({ enabled: !settings.enabled });
    setSettings(next);
    await notifyHnTabs(next, true);
  }

  async function handleSelectTheme(theme: ThemeMode) {
    const next = await saveSettings({ theme });
    setSettings(next);
  }

  async function handleSelectLayout(layout: LayoutPreset) {
    const next = await saveSettings({ layout });
    setSettings(next);
  }

  async function handleClearVisited() {
    await clearVisited();
    setVisitedCount(0);
  }

  return (
    <div class="w-full min-w-[270px] max-w-[360px] p-3 pointer-coarse:max-w-none">
      <div class="mb-3 flex items-center gap-2 border-b border-[#e5e5dc] pb-2">
        <img src="/icon/48.png" alt="HN Reader" class="h-5 w-5 rounded-xs" />
        <span class="text-[13px] font-bold">HN Reader</span>
      </div>

      <div class="mb-3 flex items-center justify-between">
        <span class="text-[12px]">Enable on HN</span>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          disabled={!loaded}
          onClick={handleToggleEnabled}
          data-testid="popup-enable-toggle"
          class={`relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full border-0 transition-colors ${
            settings.enabled ? 'bg-[#ff6600]' : 'bg-[#bdbdb2]'
          }`}
        >
          <span
            class={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
              settings.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      <div class="mb-3">
        <div class="mb-1.5 text-[11px] text-[#666660]">Layout</div>
        <div class="grid grid-cols-2 gap-1.5">
          {LAYOUTS.map((l) => {
            const active = settings.layout === l.value;
            return (
              <button
                key={l.value}
                type="button"
                onClick={() => handleSelectLayout(l.value)}
                data-testid={`popup-layout-${l.value}`}
                class={`cursor-pointer rounded-xs border px-2 py-1 text-left text-[11px] ${
                  active
                    ? 'border-[#ff6600] bg-[#fff4eb] font-semibold text-[#111]'
                    : 'border-[#d6d6cc] bg-white text-[#444] hover:border-[#999]'
                }`}
              >
                {l.label}
              </button>
            );
          })}
        </div>
      </div>

      <div class="mb-3">
        <div class="mb-1.5 flex items-center justify-between text-[11px] text-[#666660]">
          <span>Theme</span>
          <button
            type="button"
            onClick={() => handleSelectTheme('system')}
            data-testid="popup-theme-system"
            class={`cursor-pointer rounded-xs border px-1.5 py-0.5 text-[10px] ${
              settings.theme === 'system'
                ? 'border-[#ff6600] bg-[#fff4eb] font-semibold text-[#111]'
                : 'border-[#d6d6cc] bg-white text-[#555]'
            }`}
          >
            System
          </button>
        </div>

        <div class="max-h-[210px] space-y-2 overflow-y-auto pr-0.5">
          <div>
            <div class="mb-1 text-[10px] tracking-wider text-[#82827a] uppercase">Light</div>
            <div class="grid grid-cols-2 gap-1">
              {LIGHT_THEMES.map((preset) => (
                <ThemeButton
                  key={preset.id}
                  preset={preset}
                  active={settings.theme === preset.id}
                  onSelect={() => handleSelectTheme(preset.id)}
                />
              ))}
            </div>
          </div>

          <div>
            <div class="mb-1 text-[10px] tracking-wider text-[#82827a] uppercase">Dark</div>
            <div class="grid grid-cols-2 gap-1">
              {DARK_THEMES.map((preset) => (
                <ThemeButton
                  key={preset.id}
                  preset={preset}
                  active={settings.theme === preset.id}
                  onSelect={() => handleSelectTheme(preset.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between border-t border-[#e5e5dc] pt-2 text-[11px] text-[#666660]">
        <span>Visited stories: {visitedCount}</span>
        {visitedCount > 0 && (
          <button
            type="button"
            onClick={handleClearVisited}
            data-testid="popup-clear-visited"
            class="cursor-pointer border-0 bg-transparent p-0 text-[11px] text-[#c62828] underline"
          >
            clear
          </button>
        )}
      </div>
    </div>
  );
}

const mount = document.getElementById('app');
if (mount) {
  render(<Popup />, mount);
}
