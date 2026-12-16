import { describe, expect, it } from 'vitest';
import {
  DARK_THEMES,
  getThemeBgColor,
  isThemeMode,
  LIGHT_THEMES,
  THEME_PRESETS,
  themeToCssVars,
} from '@/lib/themes';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

describe('themes', () => {
  it('provides curated light and dark themes with unique IDs and valid hex palettes', () => {
    expect(LIGHT_THEMES.length).toBeGreaterThanOrEqual(8);
    expect(DARK_THEMES.length).toBeGreaterThanOrEqual(8);

    const ids = new Set<string>();
    for (const preset of THEME_PRESETS) {
      expect(ids.has(preset.id)).toBe(false);
      ids.add(preset.id);

      expect(preset.bg).toMatch(HEX_RE);
      expect(preset.surface).toMatch(HEX_RE);
      expect(preset.surfaceHover).toMatch(HEX_RE);
      expect(preset.surfaceActive).toMatch(HEX_RE);
      expect(preset.border).toMatch(HEX_RE);
      expect(preset.borderStrong).toMatch(HEX_RE);
      expect(preset.fg).toMatch(HEX_RE);
      expect(preset.fgSecondary).toMatch(HEX_RE);
      expect(preset.fgDim).toMatch(HEX_RE);
      expect(preset.accent).toMatch(HEX_RE);
      expect(preset.depths).toHaveLength(6);
      for (const d of preset.depths) {
        expect(d).toMatch(HEX_RE);
      }
    }
  });

  it('validates theme modes including system and new presets', () => {
    expect(isThemeMode('light')).toBe(true);
    expect(isThemeMode('dark')).toBe(true);
    expect(isThemeMode('system')).toBe(true);
    expect(isThemeMode('catppuccin-mocha')).toBe(true);
    expect(isThemeMode('tokyo-night')).toBe(true);
    expect(isThemeMode('claude-warm')).toBe(true);
    expect(isThemeMode('nonexistent')).toBe(false);
  });

  it('derives complete CSS variables for both classic and modern layouts', () => {
    for (const preset of THEME_PRESETS) {
      for (const layout of ['classic', 'modern'] as const) {
        const vars = themeToCssVars(preset, layout);
        expect(vars['--hn-bg-canvas']).toBeTruthy();
        expect(vars['--hn-bg-sheet']).toBeTruthy();
        expect(vars['--hn-text']).toBe(preset.fg);
        expect(vars['--hn-accent']).toBe(preset.accent);
        expect(vars['--hn-depth-0-rail']).toBe(preset.depths[0]);
        expect(vars['--hn-depth-5-rail']).toBe(preset.depths[5]);
      }
    }
  });

  it('returns anti-FOUC background color for any theme ID', () => {
    expect(getThemeBgColor('tokyo-night')).toBe('#1A1B26');
    expect(getThemeBgColor('claude-warm')).toBe('#F8F5F0');
    expect(getThemeBgColor('catppuccin-mocha')).toBe('#1E1E2E');
  });
});
