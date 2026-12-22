/**
 * Cross-browser WebExtension API accessor.
 * Prefers standard Promise-based `browser` (Safari iOS/macOS, Firefox)
 * and falls back to `chrome` (Chrome, Dia, Arc, Brave).
 */
export function getExtApi(): typeof chrome | null {
  const g = globalThis as unknown as { browser?: typeof chrome; chrome?: typeof chrome };
  if (g.browser?.storage?.local) return g.browser;
  if (g.chrome?.storage?.local) return g.chrome;
  return null;
}
