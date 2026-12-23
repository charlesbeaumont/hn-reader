<div align="center">
  <img src="./docs/icon.png" alt="HN Reader" width="120" height="120" />
  <h1>HN Reader</h1>
  <p>
    A fast, clean, keyboard-friendly Manifest V3 reader extension for Hacker News.<br />
    Works in <strong>Chrome, Dia, Arc, Brave, Edge</strong>, and <strong>Safari (iOS &amp; macOS)</strong>.<br />
    Zero backend, zero tracking, zero FOUC — built with <strong>WXT</strong>, <strong>Preact</strong>, and <strong>Tailwind CSS v4</strong> inside Shadow DOM.
  </p>
  <p>
    <a href="https://github.com/charlesbeaumont/hn-reader/releases">
      <img src="https://img.shields.io/github/v/release/charlesbeaumont/hn-reader?display_name=tag&style=flat-square&color=FF6600" alt="Latest Release" />
    </a>
    <img src="https://img.shields.io/badge/Manifest-V3-FF6600?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Chrome%20%7C%20Dia%20%7C%20Safari%20iOS-2B1D16?style=flat-square" alt="Platforms" />
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-6E5D52?style=flat-square" alt="MIT License" />
    </a>
  </p>
</div>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/screenshot-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/screenshot-light.png">
  <img alt="HN Reader preview" src="./docs/assets/screenshot-light.png">
</picture>

## Highlights

- **Two layouts, one token system:** Flip live between **Classic HN** (faithful plain Hacker News) and **Modern** (clean typography, `68ch` reading measure, sticky header, right-aligned comment pills) — all driven by CSS custom properties in [`src/ui/styles/tokens.css`](./src/ui/styles/tokens.css) and [`src/lib/themes.ts`](./src/lib/themes.ts).
- **19 curated color themes + System Auto:** Includes **Classic HN**, **Claude Warm**, **Ember Light/Dark**, **Things Paper**, **Catppuccin Latte/Mocha**, **Rosé Pine Dawn/Moon**, **Washi Bengara**, **Kyoto Matcha**, **Kanagawa Lotus/Wave**, **Sepia Paper**, **Charcoal Dark**, **Linear Dark**, **Tokyo Night**, **Nord Soft**, and **Gruvbox Dark**.
- **Separate Article vs. Comments visited tracking:** Clicking an article dims the story title independently; clicking a comments pill tracks comments read state (`✓`) and highlights **`+N new`** comment deltas on return visits. Persisted locally in extension storage — never sent anywhere.
- **Effortless threaded comment reading:** Large left-side `−` / `+` collapse toggles aligned above full-height clickable vertical rails, 6 gentle theme-matched depth colors, and a `←` back button right next to the story title. Distraction-free reading with upvote arrows, Add Comment, reply boxes, and logged-in clutter removed.
- **Zero-FOUC & native passthrough:** Synchronous `document_start` styling eliminates the flash of unstyled HN, while unsupported routes (`/login`, `/submit`, `/changepw`, `/dmca`, etc.) pass through natively.
- **Keyboard navigation:** `↑` / `↓` (or `j` / `k`) move through stories, `←` selects the article, `→` selects comments, `Enter` opens the selected target (external articles open in a new tab, comments open in the current tab). On comment pages, `↑` / `↓` step through top-level threads, `←` / `→` / `Enter` collapses or expands them, and `Backspace` goes back to the list. `/` focuses search, `Esc` clears focus.
- **iOS & macOS Safari ready:** Includes a native Xcode Safari Web Extension wrapper (`safari/HN Reader/`) with safe-area insets, responsive popups, and touch-sized collapse targets.

## Install

### Chrome, Dia, Arc, Brave, Edge (prebuilt zip)

1. Download **`hn-reader-v*-chrome-mv3.zip`** from [GitHub Releases](https://github.com/charlesbeaumont/hn-reader/releases) and unzip it.
2. Open `chrome://extensions` (or `dia://extensions`).
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the unzipped folder.

### Build Chrome / Dia from source

Requires Node 22+ and `pnpm`:

```bash
git clone https://github.com/charlesbeaumont/hn-reader.git
cd hn-reader
pnpm install
pnpm build
```

Load `dist/chrome-mv3` unpacked in `chrome://extensions` or `dia://extensions`.

### Safari (iOS & macOS)

Requires macOS + Xcode:

```bash
pnpm install
pnpm build:safari
open "safari/HN Reader/HN Reader.xcodeproj"
```

1. In Xcode, select the **HN Reader (iOS)** (or **HN Reader (macOS)**) scheme.
2. Under **Signing & Capabilities** for both the App and Extension targets, select your Apple ID Team.
3. Connect your iPhone (or choose a simulator / My Mac) and press **⌘R**.
4. **On iPhone:** open **Settings → Apps → Safari → Extensions → HN Reader**, toggle it **On**, set `news.ycombinator.com` permission to **Allow**, and open https://news.ycombinator.com in Safari.
5. **On macOS Safari:** open **Safari → Settings → Extensions**, enable **HN Reader**, and allow `news.ycombinator.com`.

## Project Layout

```text
entrypoints/
  anti-fouc.content.ts        document_start sync route & theme background guard
  reader.content.tsx          document_end DOM parser + Shadow DOM Preact mount
  popup/                      Enable toggle, Classic/Modern layout, 19 themes, visited reset
src/
  lib/
    ext.ts                    Cross-browser WebExtension API helper (Safari browser.* / Chrome)
    router.ts                 Pure URL router (stories, item, comments, user, passthrough)
    themes.ts                 19 declarative color presets + CSS variable derivation
    history.ts                Separate article/comments visited tracking & +N new deltas
    storage.ts                Extension storage + sync localStorage anti-FOUC mirror
    parsers/                  Pure (Document, URL) -> TypedModel scrapers
  ui/
    styles/tokens.css         Single source of truth for typography, layout & spacing tokens
    styles/reader.css         Shadow DOM Tailwind v4 stylesheet + mobile touch polish
    App.tsx                   Main shell + arrow/vim keyboard navigation
    components/               Header (Theme Picker), StoryList, StoryRow, ItemView, CommentNode, ...
safari/HN Reader/             Native iOS + macOS Safari Web Extension Xcode project
dev/                          Tier 1 Fixture Workbench (HMR, live HN item proxy & Token Tuner)
fixtures/                     Real captured HN HTML snapshots for offline testing
scripts/
  icon-hn-reader.swift        CoreGraphics woodblock/washi icon generator (Chrome + iOS + macOS)
  build-safari.mjs            Builds Safari MV3 and syncs into the Xcode Extension Resources
  capture-fixtures.mjs        Polite HN HTML fixture snapshot updater
  eval-screenshots.mjs        Automated visual gallery generator
tests/
  unit/                       Vitest + happy-dom unit tests (parsers, router, history, themes, actions)
  e2e/                        Playwright real-extension MV3 offline E2E suite
```

## Development & Testing

| Tier | Command | Purpose |
| --- | --- | --- |
| **1. Workbench** | `pnpm workbench` | Standalone Vite dev server (`http://localhost:4173/workbench.html`) with ~50ms HMR, fixture/layout/theme switchers, live **Tokens** tuner with CSS export, and live HN item proxy |
| **2. Unit tests** | `pnpm test` | Vitest + `happy-dom` tests across real HN fixtures and edge cases |
| **2. Extension E2E** | `pnpm test:e2e` | Builds MV3 extension and runs Playwright with `--load-extension` against offline fixtures |
| **2. Visual gallery** | `pnpm eval:screenshots` | Generates side-by-side screenshots + `eval-output/gallery.html` |
| **3. Safari sync** | `pnpm build:safari` | Builds Safari MV3 and syncs assets into `safari/HN Reader/Shared (Extension)/Resources` |
| **3. Icons** | `pnpm icon:generate` | Regenerates `docs/icon.png`, `public/icon/*`, and iOS/macOS AppIcons via CoreGraphics |

## Packaging & Publishing

### Cut a GitHub Release

Bump `version` in `package.json` and `wxt.config.ts`, run `pnpm build:safari`, commit, then tag and push. [`release.yml`](./.github/workflows/release.yml) automatically runs tests, packages Chrome MV3 & Safari MV3 zips + `SHA256SUMS.txt`, and publishes a GitHub Release:

```bash
git tag -a v0.2.0 -m "v0.2.0"
git push origin v0.2.0
```

### Publish to the Chrome Web Store

```bash
pnpm zip
```

Upload `dist/hn-reader-<version>-chrome.zip` in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (use `docs/icon.png` as the store icon and `docs/assets/screenshot-*.png` for screenshots).

## Privacy

HN Reader runs 100% locally in your browser on `news.ycombinator.com`. It makes zero third-party requests, collects no analytics, and stores only your preferences and local visited-story IDs in browser extension storage.

## License

[MIT](./LICENSE) © Charles Beaumont
