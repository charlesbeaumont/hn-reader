<div align="center">
  <img src="./docs/icon.png" alt="HN Reader" width="120" height="120" />
  <h1>HN Reader</h1>
  <p>
    A fast, clean, keyboard-friendly Manifest V3 reader extension for Hacker News.<br />
    Zero backend, zero tracking, zero FOUC — built with <strong>WXT</strong>, <strong>Preact</strong>, and <strong>Tailwind CSS v4</strong> inside Shadow DOM.
  </p>
  <p>
    <a href="https://github.com/charlesbeaumont/hn-reader/releases">
      <img src="https://img.shields.io/github/v/release/charlesbeaumont/hn-reader?display_name=tag&style=flat-square&color=FF6600" alt="Latest Release" />
    </a>
    <img src="https://img.shields.io/badge/Manifest-V3-FF6600?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Preact%20%2B%20Tailwind%20v4-Shadow%20DOM-2B1D16?style=flat-square" alt="Preact + Tailwind v4" />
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
- **Separate Article vs. Comments visited tracking:** Clicking an article dims the story title independently; clicking a comments pill tracks comments read state (`✓`) and highlights **`+N new`** comment deltas on return visits. Persisted locally in `chrome.storage.local` — never sent anywhere.
- **Effortless threaded comment reading:** Large left-side `−` / `+` collapse toggles aligned above full-height clickable vertical rails, with 6 gentle theme-matched depth colors so nesting depth is immediately scannable. Distraction-free reading with upvote arrows, Add Comment, and reply forms removed.
- **Zero-FOUC & native auth:** Synchronous `document_start` styling eliminates the flash of unstyled HN, while unsupported routes (`/login`, `/submit`, `/changepw`, `/dmca`, etc.) pass through natively. All mutations (`hide`, `favorite`, `comment`, lazy inline `reply`) use your existing HN session and real CSRF tokens.
- **Keyboard navigation:** `↑` / `↓` (or `j` / `k`) move through stories, `←` selects the article, `→` selects comments, `Enter` opens the selected target (external articles open in a new tab, comments open in the current tab). On comment pages, `↑` / `↓` step through top-level threads and `←` / `→` / `Enter` collapses or expands them. `/` focuses search, `Esc` clears focus.

## Install

### Download prebuilt extension (Chrome, Dia, Arc, Brave, Edge)

1. Download **`hn-reader-v*-chrome-mv3.zip`** from [GitHub Releases](https://github.com/charlesbeaumont/hn-reader/releases) and unzip it.
2. Open `chrome://extensions` (or `dia://extensions`).
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the unzipped folder.

### Build from source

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
pnpm build:safari
open "safari/HN Reader/HN Reader.xcodeproj"
```

1. In Xcode, select the **HN Reader (iOS)** (or **HN Reader (macOS)**) scheme.
2. Under **Signing & Capabilities** for both the App and Extension targets, pick your Apple ID team.
3. Plug in your iPhone (or choose a simulator) and press **⌘R**.
4. On iPhone: open **Settings → Apps → Safari → Extensions → HN Reader**, toggle it on, allow `news.ycombinator.com`, and open Hacker News in Safari.

## Project Layout

```text
entrypoints/
  anti-fouc.content.ts        document_start sync route & theme background guard
  reader.content.tsx          document_end DOM parser + Shadow DOM Preact mount
  popup/                      Enable toggle, Classic/Modern layout, 19 themes, visited reset
src/
  lib/
    router.ts                 Pure URL router (stories, item, comments, user, passthrough)
    themes.ts                 19 declarative color presets + CSS variable derivation
    history.ts                Separate article/comments visited tracking & +N new deltas
    storage.ts                chrome.storage.local + sync localStorage anti-FOUC mirror
    actions.ts                Native HN mutations (hide, favorite, lazy inline reply, comment)
    parsers/                  Pure (Document, URL) -> TypedModel scrapers
  ui/
    styles/tokens.css         Single source of truth for typography, layout & spacing tokens
    styles/reader.css         Shadow DOM Tailwind v4 stylesheet
    App.tsx                   Main shell + keyboard navigation
    components/               Header (Theme Picker), StoryList, StoryRow, ItemView, CommentNode, ...
dev/                          Tier 1 Fixture Workbench (HMR + live Token Tuner)
fixtures/                     Real captured HN HTML snapshots for offline testing
scripts/
  icon-hn-reader.swift        CoreGraphics woodblock/washi icon generator (16–1024px)
  capture-fixtures.mjs        Polite HN HTML fixture snapshot updater
  eval-screenshots.mjs        Automated visual gallery generator
tests/
  unit/                       Vitest + happy-dom unit tests (parsers, router, history, themes, actions)
  e2e/                        Playwright real-extension MV3 offline E2E suite
```

## Development & Testing

| Tier | Command | Purpose |
| --- | --- | --- |
| **1. Workbench** | `pnpm workbench` | Standalone Vite dev server (`http://localhost:4173/workbench.html`) with ~50ms HMR, fixture/layout/theme switchers, live **Tokens** tuner with CSS export, and action inspector |
| **2. Unit tests** | `pnpm test` | Vitest + `happy-dom` tests across real HN fixtures and edge cases |
| **2. Extension E2E** | `pnpm test:e2e` | Builds MV3 extension and runs Playwright with `--load-extension` against offline fixtures |
| **2. Visual gallery** | `pnpm eval:screenshots` | Generates side-by-side screenshots + `eval-output/gallery.html` |
| **3. Icons** | `pnpm icon:generate` | Regenerates `docs/icon.png` and `public/icon/{16,32,48,128}.png` via CoreGraphics |

## Packaging & Publishing

### Share a release zip (GitHub Releases)

Tagging a version automatically runs CI, packages `hn-reader-vX.Y.Z-chrome-mv3.zip` + `SHA256SUMS.txt`, and publishes a GitHub Release via [`.github/workflows/release.yml`](./.github/workflows/release.yml):

```bash
git tag v0.1.0
git push origin v0.1.0
```

### Publish to the Chrome Web Store

Build a Chrome Web Store-ready archive locally:

```bash
pnpm zip
```

Upload `dist/hn-reader-<version>-chrome.zip` in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (use `docs/icon.png` as the store icon and `docs/assets/screenshot-*.png` for store screenshots).

## Privacy

HN Reader runs 100% locally in your browser on `news.ycombinator.com`. It makes zero third-party requests, collects no analytics, and stores only your preferences and local visited-story IDs in `chrome.storage.local`.

## License

[MIT](./LICENSE) © Charles Beaumont
