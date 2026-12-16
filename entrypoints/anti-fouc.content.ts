import { defineContentScript } from 'wxt/utils/define-content-script';
import { routePage } from '@/lib/router';
import { getThemeBgColor, readSyncSettings } from '@/lib/storage';

const STYLE_ID = 'hnr-anti-fouc';

export default defineContentScript({
  matches: ['*://news.ycombinator.com/*'],
  runAt: 'document_start',
  main() {
    const route = routePage(window.location);
    if (route === 'passthrough') return;

    const settings = readSyncSettings();
    if (!settings.enabled) return;

    const bg = getThemeBgColor(settings.theme);

    const root = document.documentElement;
    root.setAttribute('data-hnr-active', '1');
    root.style.backgroundColor = bg;

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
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
      root.appendChild(style);
    }
  },
});
