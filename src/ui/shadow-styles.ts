/**
 * Chromium ignores @property rules inside ShadowRoot stylesheets.
 * Tailwind v4 relies on @property initial values for utilities like ring/shadow/transform.
 * Extracting @property declarations into a single light-DOM <style> ensures full compatibility
 * for both inline <style> (Workbench) and WXT <link rel="stylesheet"> (MV3 extension).
 */
const HOIST_ATTR = 'data-hnr-tw-properties';
const PROPERTY_REGEX = /@property\s+--[a-zA-Z0-9_-]+\s*\{[^}]*\}/g;

function injectProperties(blocks: string[]): void {
  if (blocks.length === 0 || typeof document === 'undefined') return;
  if (document.head?.querySelector(`style[${HOIST_ATTR}]`)) return;
  const hoisted = document.createElement('style');
  hoisted.setAttribute(HOIST_ATTR, '1');
  hoisted.textContent = blocks.join('\n');
  (document.head ?? document.documentElement).appendChild(hoisted);
}

export function hoistAtPropertyRules(shadowRoot: ShadowRoot): void {
  if (typeof document === 'undefined') return;
  if (document.head?.querySelector(`style[${HOIST_ATTR}]`)) return;

  const propertyBlocks: string[] = [];

  for (const styleEl of shadowRoot.querySelectorAll('style')) {
    const matches = (styleEl.textContent ?? '').match(PROPERTY_REGEX);
    if (matches) propertyBlocks.push(...matches);
  }

  if (propertyBlocks.length > 0) {
    injectProperties(propertyBlocks);
    return;
  }

  // WXT injects CSS into Shadow DOM via <link rel="stylesheet" href="chrome-extension://...">
  const linkEl = shadowRoot.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href]');
  if (linkEl?.href) {
    void fetch(linkEl.href)
      .then((res) => (res.ok ? res.text() : ''))
      .then((css) => {
        const matches = css.match(PROPERTY_REGEX);
        if (matches) injectProperties(matches);
      })
      .catch(() => {
        // Ignore if blocked
      });
  }
}
