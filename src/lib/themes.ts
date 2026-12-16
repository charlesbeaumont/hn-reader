import type { LayoutPreset } from './types';

export type ThemeAppearance = 'light' | 'dark';

export interface ThemePreset {
  id: string;
  name: string;
  appearance: ThemeAppearance;
  bg: string;
  surface: string;
  surfaceHover: string;
  surfaceActive: string;
  border: string;
  borderStrong: string;
  fg: string;
  fgSecondary: string;
  fgDim: string;
  accent: string;
  /** 6 gentle colors for nested comment depth rails & faint layer tints */
  depths: readonly [string, string, string, string, string, string];
  /** Optional override for the header bar in Classic HN layout */
  classicHeaderBg?: string;
}

export const THEME_PRESETS = [
  // ─── Light Themes ───
  {
    id: 'light',
    name: 'Classic HN',
    appearance: 'light',
    bg: '#FFFFFF',
    surface: '#F6F6EF',
    surfaceHover: '#EFEFE5',
    surfaceActive: '#E8E8DC',
    border: '#E5E5DC',
    borderStrong: '#CBCBC0',
    fg: '#111110',
    fgSecondary: '#4A4A45',
    fgDim: '#76766E',
    accent: '#FF6600',
    classicHeaderBg: '#FF6600',
    depths: ['#E0915C', '#6F98C4', '#6BA882', '#9A82BF', '#C97F92', '#62A5AD'],
  },
  {
    id: 'claude-warm',
    name: 'Claude Warm',
    appearance: 'light',
    bg: '#F8F5F0',
    surface: '#FFFEFC',
    surfaceHover: '#EFEAE1',
    surfaceActive: '#E6DFD3',
    border: '#E5DDD1',
    borderStrong: '#D3C7B7',
    fg: '#2D2722',
    fgSecondary: '#6B6056',
    fgDim: '#9A8E82',
    accent: '#C96442',
    depths: ['#C96442', '#6D5BD0', '#5A8F6B', '#8B5A9E', '#C85579', '#4D8B96'],
  },
  {
    id: 'ember-light',
    name: 'Ember Light',
    appearance: 'light',
    bg: '#FDF8F4',
    surface: '#FFFFFF',
    surfaceHover: '#F5EDE6',
    surfaceActive: '#EFE3D8',
    border: '#EAE0D7',
    borderStrong: '#D9CABD',
    fg: '#2B1D16',
    fgSecondary: '#6E5D52',
    fgDim: '#9C8A7D',
    accent: '#E2620A',
    depths: ['#E2620A', '#6B4EE6', '#4D9468', '#9C36B5', '#E64980', '#3B8EA5'],
  },
  {
    id: 'things-paper',
    name: 'Things Paper',
    appearance: 'light',
    bg: '#F8F9FB',
    surface: '#FFFFFF',
    surfaceHover: '#EEF1F6',
    surfaceActive: '#E3E8F0',
    border: '#E4E8EF',
    borderStrong: '#CFD6E2',
    fg: '#1F242D',
    fgSecondary: '#5B6472',
    fgDim: '#8E97A6',
    accent: '#2F7CF6',
    depths: ['#2F7CF6', '#5E5CE6', '#34A853', '#8E44AD', '#D94B7B', '#E67E22'],
  },
  {
    id: 'catppuccin-latte',
    name: 'Catppuccin Latte',
    appearance: 'light',
    bg: '#EFF1F5',
    surface: '#FFFFFF',
    surfaceHover: '#E6E9EF',
    surfaceActive: '#DCE0E8',
    border: '#D5DAE5',
    borderStrong: '#BCC0CC',
    fg: '#4C4F69',
    fgSecondary: '#6C6F85',
    fgDim: '#8C8FA1',
    accent: '#1E66F5',
    depths: ['#FE640B', '#1E66F5', '#40A02B', '#8839EF', '#EA76CB', '#179299'],
  },
  {
    id: 'rose-pine-dawn',
    name: 'Rosé Pine Dawn',
    appearance: 'light',
    bg: '#FAF4ED',
    surface: '#FFFDF9',
    surfaceHover: '#F2E9E1',
    surfaceActive: '#EAE0D6',
    border: '#E6DCD2',
    borderStrong: '#D2C5B8',
    fg: '#575279',
    fgSecondary: '#797593',
    fgDim: '#9893A5',
    accent: '#D7827E',
    depths: ['#EA9D34', '#286983', '#56949F', '#907AA9', '#B4637A', '#D7827E'],
  },
  {
    id: 'washi-bengara',
    name: 'Washi Bengara',
    appearance: 'light',
    bg: '#FCFAF2',
    surface: '#FFFFFF',
    surfaceHover: '#F3EEE0',
    surfaceActive: '#EAE3D0',
    border: '#E6DFCE',
    borderStrong: '#D2C8B2',
    fg: '#2B2623',
    fgSecondary: '#6A6158',
    fgDim: '#9A9084',
    accent: '#9A5034',
    depths: ['#C86D3B', '#3B5B8A', '#5E7A52', '#7E648F', '#C46B7A', '#4D7F85'],
  },
  {
    id: 'kyoto-matcha',
    name: 'Kyoto Matcha',
    appearance: 'light',
    bg: '#F7F5EE',
    surface: '#FFFFFF',
    surfaceHover: '#ECEAE0',
    surfaceActive: '#E2DFD2',
    border: '#E3DFD3',
    borderStrong: '#CCC7B8',
    fg: '#252A26',
    fgSecondary: '#5D665F',
    fgDim: '#8D958E',
    accent: '#4D734F',
    depths: ['#4D734F', '#4B678A', '#B86443', '#7A6894', '#B56576', '#4A8280'],
  },
  {
    id: 'kanagawa-lotus',
    name: 'Kanagawa Lotus',
    appearance: 'light',
    bg: '#F2ECBC',
    surface: '#FBF7DC',
    surfaceHover: '#E7DFB0',
    surfaceActive: '#DDD4A0',
    border: '#DED5A4',
    borderStrong: '#C5BC8A',
    fg: '#43436C',
    fgSecondary: '#6F6F8C',
    fgDim: '#8A8980',
    accent: '#C84053',
    depths: ['#CC6D00', '#4D699B', '#6F894E', '#624C83', '#B35B79', '#597B75'],
  },
  {
    id: 'sepia',
    name: 'Sepia Paper',
    appearance: 'light',
    bg: '#ECE3CE',
    surface: '#F7F1E1',
    surfaceHover: '#EFE7D4',
    surfaceActive: '#E7DEC9',
    border: '#DED4BD',
    borderStrong: '#C6BA9F',
    fg: '#2A2117',
    fgSecondary: '#544738',
    fgDim: '#756855',
    accent: '#D95400',
    depths: ['#CF804A', '#658BB3', '#649975', '#8D76B0', '#BA7386', '#5A969E'],
  },

  // ─── Dark Themes ───
  {
    id: 'dark',
    name: 'Charcoal Dark',
    appearance: 'dark',
    bg: '#121211',
    surface: '#1A1A18',
    surfaceHover: '#242420',
    surfaceActive: '#2C2C27',
    border: '#2E2E2A',
    borderStrong: '#44443E',
    fg: '#EAE8E1',
    fgSecondary: '#B8B5AC',
    fgDim: '#8C8980',
    accent: '#FF7A1F',
    classicHeaderBg: '#C94F00',
    depths: ['#C97B45', '#5E89B8', '#5B9972', '#8D74B5', '#BD6E83', '#5498A1'],
  },
  {
    id: 'ember-dark',
    name: 'Ember Dark',
    appearance: 'dark',
    bg: '#120C10',
    surface: '#1B1318',
    surfaceHover: '#241A20',
    surfaceActive: '#2E2028',
    border: '#2B2027',
    borderStrong: '#3D2E37',
    fg: '#FBF3EC',
    fgSecondary: '#A89B91',
    fgDim: '#73655B',
    accent: '#F97316',
    depths: ['#F76707', '#7F68EE', '#58A878', '#B855D4', '#E64980', '#4FA8B8'],
  },
  {
    id: 'linear-dark',
    name: 'Linear Dark',
    appearance: 'dark',
    bg: '#101114',
    surface: '#17181D',
    surfaceHover: '#202229',
    surfaceActive: '#282B34',
    border: '#252730',
    borderStrong: '#383B48',
    fg: '#EDEEF0',
    fgSecondary: '#9CA0AC',
    fgDim: '#6B7080',
    accent: '#5E6AD2',
    depths: ['#6E7BF2', '#E5954A', '#4CB782', '#9B7BF2', '#E06C9F', '#4EA7FC'],
  },
  {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    appearance: 'dark',
    bg: '#1E1E2E',
    surface: '#252538',
    surfaceHover: '#313244',
    surfaceActive: '#3B3D52',
    border: '#313244',
    borderStrong: '#45475A',
    fg: '#CDD6F4',
    fgSecondary: '#A6ADC8',
    fgDim: '#7F849C',
    accent: '#89B4FA',
    depths: ['#FAB387', '#89B4FA', '#A6E3A1', '#CBA6F7', '#F5C2E7', '#94E2D5'],
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    appearance: 'dark',
    bg: '#1A1B26',
    surface: '#24283B',
    surfaceHover: '#2D324A',
    surfaceActive: '#363C58',
    border: '#2F3549',
    borderStrong: '#414868',
    fg: '#C0CAF5',
    fgSecondary: '#9AA5CE',
    fgDim: '#6B749E',
    accent: '#7AA2F7',
    depths: ['#E0AF68', '#7AA2F7', '#9ECE6A', '#BB9AF7', '#F7768E', '#7DCFFF'],
  },
  {
    id: 'rose-pine-moon',
    name: 'Rosé Pine Moon',
    appearance: 'dark',
    bg: '#232136',
    surface: '#2A273F',
    surfaceHover: '#34304D',
    surfaceActive: '#3E395C',
    border: '#393552',
    borderStrong: '#4D476E',
    fg: '#E0DEF4',
    fgSecondary: '#908CAA',
    fgDim: '#767191',
    accent: '#EA9A97',
    depths: ['#F6C177', '#9CCFD8', '#3E8FB0', '#C4A7E7', '#EB6F92', '#EA9A97'],
  },
  {
    id: 'kanagawa-wave',
    name: 'Kanagawa Wave',
    appearance: 'dark',
    bg: '#1F1F28',
    surface: '#2A2A37',
    surfaceHover: '#363646',
    surfaceActive: '#3E3E52',
    border: '#363646',
    borderStrong: '#54546D',
    fg: '#DCD7BA',
    fgSecondary: '#A6A69C',
    fgDim: '#7E7D75',
    accent: '#E46876',
    depths: ['#FFA066', '#7E9CD8', '#98BB6C', '#957FB8', '#D27E99', '#7AA89F'],
  },
  {
    id: 'nord-soft',
    name: 'Nord Soft',
    appearance: 'dark',
    bg: '#242933',
    surface: '#2E3440',
    surfaceHover: '#373E4D',
    surfaceActive: '#434C5E',
    border: '#3B4252',
    borderStrong: '#4C566A',
    fg: '#ECEFF4',
    fgSecondary: '#A8B3C5',
    fgDim: '#7B889E',
    accent: '#88C0D0',
    depths: ['#D08770', '#81A1C1', '#A3BE8C', '#B48EAD', '#BF616A', '#88C0D0'],
  },
  {
    id: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    appearance: 'dark',
    bg: '#1D2021',
    surface: '#282828',
    surfaceHover: '#32302F',
    surfaceActive: '#3C3836',
    border: '#3C3836',
    borderStrong: '#504945',
    fg: '#EBDBB2',
    fgSecondary: '#BDAE93',
    fgDim: '#928374',
    accent: '#FE8019',
    depths: ['#FE8019', '#83A598', '#B8BB26', '#D3869B', '#FB4934', '#8EC07C'],
  },
] as const satisfies readonly ThemePreset[];

export type ThemePresetId = (typeof THEME_PRESETS)[number]['id'];
export type ThemeMode = ThemePresetId | 'system';

const PRESET_MAP = new Map<string, ThemePreset>(
  THEME_PRESETS.map((preset) => [preset.id, preset])
);

export const LIGHT_THEMES = THEME_PRESETS.filter((t) => t.appearance === 'light');
export const DARK_THEMES = THEME_PRESETS.filter((t) => t.appearance === 'dark');

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || (typeof value === 'string' && PRESET_MAP.has(value));
}

export function getThemePreset(id: ThemePresetId): ThemePreset {
  return PRESET_MAP.get(id) ?? THEME_PRESETS[0]!;
}

export function resolveThemePreset(mode: ThemeMode): ThemePreset {
  if (mode === 'system') {
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return getThemePreset(prefersDark ? 'dark' : 'light');
  }
  return getThemePreset(mode);
}

export function getThemeBgColor(mode: ThemeMode): string {
  return resolveThemePreset(mode).bg;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = (r: number, g: number, b: number): string => {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    ((1 << 24) | (clamp(r) << 16) | (clamp(g) << 8) | clamp(b))
      .toString(16)
      .slice(1)
      .toUpperCase()
  );
};

export function mixHex(from: string, toward: string, fraction: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(toward);
  return rgbToHex(
    r1 + (r2 - r1) * fraction,
    g1 + (g2 - g1) * fraction,
    b1 + (b2 - b1) * fraction
  );
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Derives every --hn-* color token from a compact ThemePreset + active LayoutPreset.
 */
export function themeToCssVars(
  preset: ThemePreset,
  layout: LayoutPreset
): Record<string, string> {
  const isDark = preset.appearance === 'dark';
  const isModern = layout === 'modern';

  // In Modern Light on Classic HN, use crisp white sheet over subtle off-white canvas
  const bgCanvas = isModern && preset.id === 'light' ? '#FAFAFA' : preset.bg;
  const bgSheet = isModern && preset.id === 'light' ? '#FFFFFF' : preset.surface;
  const bgSurface = mixHex(bgSheet, preset.fg, isDark ? 0.06 : 0.04);
  const bgCode = mixHex(bgSheet, preset.fg, isDark ? 0.07 : 0.05);
  const bgInput = isDark ? mixHex(preset.bg, '#000000', 0.15) : '#FFFFFF';
  const borderSubtle = mixHex(preset.border, bgSheet, 0.45);

  const accentSoft = mixHex(preset.accent, bgSheet, isDark ? 0.8 : 0.88);
  const newBadgeFg = isDark
    ? mixHex(preset.accent, '#FFFFFF', 0.25)
    : mixHex(preset.accent, '#000000', 0.18);

  const headerBg = isModern ? bgSheet : (preset.classicHeaderBg ?? preset.accent);
  // Pick legible dark or light header ink for Classic colored bar
  const [hr, hg, hb] = hexToRgb(headerBg);
  const headerLuminance = (0.299 * hr + 0.587 * hg + 0.114 * hb) / 255;
  const classicHeaderFg = headerLuminance > 0.52 ? '#111110' : '#FFFFFF';
  const classicHeaderMuted =
    headerLuminance > 0.52 ? 'rgba(17, 17, 16, 0.78)' : 'rgba(255, 255, 255, 0.82)';

  const depthTintAlpha = isDark ? 0.065 : 0.045;

  return {
    '--hn-bg-canvas': bgCanvas,
    '--hn-bg-sheet': bgSheet,
    '--hn-bg-surface': bgSurface,
    '--hn-bg-hover': preset.surfaceHover,
    '--hn-bg-focus': preset.surfaceActive,
    '--hn-bg-code': bgCode,
    '--hn-bg-input': bgInput,

    '--hn-header-bg': headerBg,
    '--hn-header-fg': isModern ? preset.fg : classicHeaderFg,
    '--hn-header-muted': isModern ? preset.fgSecondary : classicHeaderMuted,
    '--hn-header-active': isModern ? preset.accent : '#FFFFFF',
    '--hn-header-border': isModern ? preset.border : 'transparent',
    '--hn-logo-bg': preset.accent,
    '--hn-logo-fg': '#FFFFFF',
    '--hn-logo-border': isModern ? 'transparent' : 'rgba(255, 255, 255, 0.85)',

    '--hn-text': preset.fg,
    '--hn-text-secondary': preset.fgSecondary,
    '--hn-text-muted': preset.fgDim,
    '--hn-link-visited': preset.fgDim,
    '--hn-accent': preset.accent,
    '--hn-accent-soft': accentSoft,

    '--hn-border': preset.border,
    '--hn-border-subtle': borderSubtle,
    '--hn-input-border': preset.borderStrong,
    '--hn-new-user': isDark ? '#68C472' : '#2E7D32',
    '--hn-danger': isDark ? '#F07567' : '#C63B2D',
    '--hn-guide': preset.borderStrong,
    '--hn-guide-hover': preset.accent,

    '--hn-visited-badge-bg': bgSurface,
    '--hn-visited-badge-fg': preset.fgDim,
    '--hn-comments-visited-bg': mixHex(bgSheet, preset.bg, 0.45),
    '--hn-comments-visited-fg': preset.fgDim,
    '--hn-comments-visited-border': borderSubtle,
    '--hn-new-badge-bg': accentSoft,
    '--hn-new-badge-fg': newBadgeFg,

    '--hn-depth-0-rail': preset.depths[0],
    '--hn-depth-0-tint': hexToRgba(preset.depths[0], depthTintAlpha),
    '--hn-depth-1-rail': preset.depths[1],
    '--hn-depth-1-tint': hexToRgba(preset.depths[1], depthTintAlpha),
    '--hn-depth-2-rail': preset.depths[2],
    '--hn-depth-2-tint': hexToRgba(preset.depths[2], depthTintAlpha),
    '--hn-depth-3-rail': preset.depths[3],
    '--hn-depth-3-tint': hexToRgba(preset.depths[3], depthTintAlpha),
    '--hn-depth-4-rail': preset.depths[4],
    '--hn-depth-4-tint': hexToRgba(preset.depths[4], depthTintAlpha),
    '--hn-depth-5-rail': preset.depths[5],
    '--hn-depth-5-tint': hexToRgba(preset.depths[5], depthTintAlpha),
  };
}
