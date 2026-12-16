import { getThemeBgColor, isThemeMode, resolveThemePreset } from './themes';
import type { LayoutPreset, ReaderSettings, ThemeMode } from './types';

export const LS_ENABLED_KEY = 'hnr:enabled';
export const LS_THEME_KEY = 'hnr:theme';
export const LS_LAYOUT_KEY = 'hnr:layout';
export const STORAGE_KEY = 'hnr_settings';

export const DEFAULT_SETTINGS: ReaderSettings = {
  enabled: true,
  theme: 'light',
  layout: 'classic',
};

export { isThemeMode, getThemeBgColor, resolveThemePreset };

export function isLayoutPreset(value: unknown): value is LayoutPreset {
  return value === 'classic' || value === 'modern';
}

export function readSyncSettings(): ReaderSettings {
  try {
    const rawEnabled = window.localStorage.getItem(LS_ENABLED_KEY);
    const rawTheme = window.localStorage.getItem(LS_THEME_KEY);
    const rawLayout = window.localStorage.getItem(LS_LAYOUT_KEY);
    return {
      enabled: rawEnabled === null ? DEFAULT_SETTINGS.enabled : rawEnabled !== '0',
      theme: isThemeMode(rawTheme) ? rawTheme : DEFAULT_SETTINGS.theme,
      layout: isLayoutPreset(rawLayout) ? rawLayout : DEFAULT_SETTINGS.layout,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSyncSettings(settings: Partial<ReaderSettings>): void {
  try {
    if (typeof settings.enabled === 'boolean') {
      window.localStorage.setItem(LS_ENABLED_KEY, settings.enabled ? '1' : '0');
    }
    if (settings.theme && isThemeMode(settings.theme)) {
      window.localStorage.setItem(LS_THEME_KEY, settings.theme);
    }
    if (settings.layout && isLayoutPreset(settings.layout)) {
      window.localStorage.setItem(LS_LAYOUT_KEY, settings.layout);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function getChromeStorage(): typeof chrome.storage.local | null {
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    return chrome.storage.local;
  }
  return null;
}

export async function loadSettings(): Promise<ReaderSettings> {
  const storage = getChromeStorage();
  if (!storage) {
    return readSyncSettings();
  }
  try {
    const result = await storage.get(STORAGE_KEY);
    const saved = result[STORAGE_KEY] as Partial<ReaderSettings> | undefined;
    const merged: ReaderSettings = {
      enabled: typeof saved?.enabled === 'boolean' ? saved.enabled : DEFAULT_SETTINGS.enabled,
      theme: isThemeMode(saved?.theme) ? saved.theme : DEFAULT_SETTINGS.theme,
      layout: isLayoutPreset(saved?.layout) ? saved.layout : DEFAULT_SETTINGS.layout,
    };
    writeSyncSettings(merged);
    return merged;
  } catch {
    return readSyncSettings();
  }
}

export async function saveSettings(partial: Partial<ReaderSettings>): Promise<ReaderSettings> {
  const current = await loadSettings();
  const next: ReaderSettings = {
    enabled: typeof partial.enabled === 'boolean' ? partial.enabled : current.enabled,
    theme: partial.theme && isThemeMode(partial.theme) ? partial.theme : current.theme,
    layout: partial.layout && isLayoutPreset(partial.layout) ? partial.layout : current.layout,
  };
  writeSyncSettings(next);
  const storage = getChromeStorage();
  if (storage) {
    try {
      await storage.set({ [STORAGE_KEY]: next });
    } catch {
      // Ignore
    }
  }
  return next;
}
