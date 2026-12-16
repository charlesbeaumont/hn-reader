# Build Plan & Test Setup

Personal Chrome / Dia Manifest V3 extension for redesigning `news.ycombinator.com`, inspired by **Modern for Hacker News** (inspected at v1.14 in Dia: `~/Library/Application Support/Dia/User Data/Default/Extensions/dabkegjlekdcmefifaolmdhnhdcplklo/1.14_0/`).

## 1. Reference Architecture (Learned from Modern for HN v1.14)

- **Pattern:** Pure MV3 content scripts on `*://news.ycombinator.com/*` using **DOM scrape-and-replace** (no backend, no API client for main feed/comments).
  - Lets real HN HTML load so we get free session auth, exact ranking, and real `auth` / `hmac` CSRF tokens directly from the page.
- **Anti-FOUC (`run_at: "document_start"`):**
  - `chrome.storage.local` is async and too slow to prevent a flash of beige HN.
  - Mirror `enabled` and `theme`/`bg_color` into `localStorage` on `news.ycombinator.com` so `document_start` can read them synchronously.
  - Check `routePage(location)` synchronously at `document_start` so unsupported routes (`/login`, `/submit`, `/changepw`, `/dmca`, etc.) pass through natively without hiding `#hnmain`.
- **Parse -> Hide -> Render (`run_at: "document_end"`):**
  - Scrape `#hnmain` into typed models (`stories`, `item` + nested `comments`, `commentStream`, `profile`), hide `#hnmain, center`, and mount UI inside a **Shadow DOM** root so HN's legacy table CSS never leaks in.
- **Mutations back to HN:**
  - Upvote / unvote / downvote / hide / flag / favorite: `fetch(signedHref, { redirect: "manual" })` using the real signed URLs scraped from HN's DOM (inherits user cookie).
  - Inline replies / top-level comments: `POST /comment` using scraped hidden `hmac`, `parent`, and `goto` inputs.
  - Never pre-fetch item pages or profiles on load (HN rate-limits aggressively). Only fetch Firebase (`https://hacker-news.firebaseio.com/v0/user/<id>.json`) lazily on hover if user hover cards are enabled.

## 2. Build Phases

### Phase 0 — Scaffold, Fixtures & Evaluation Harness
- Set up WXT (or Vite + CRXJS) with TypeScript + chosen UI framework (Preact/React + Tailwind v4 or CSS Modules).
- Add `scripts/capture-fixtures.mjs` to capture real HN HTML snapshots into `fixtures/`:
  - `frontpage.html`, `item-deep-thread.html`, `item-ask.html`, `comments.html`, `user.html`, plus a sanitized `item-logged-in.html`.
- Stand up the 3-tier test/evaluation setup before writing UI components.

### Phase 1 — Pure DOM Parsers
Pure functions `(doc: Document, url: URL) => TypedModel` with zero browser-extension dependencies:
- `routePage(url)` -> `"stories" | "item" | "comments" | "user" | "passthrough"`
- `parseNav(doc)` -> username (`#me`), karma, logout URL, active section
- `parseStoryList(doc)` -> rank, id, title, url, domain, points, author, age, commentCount, vote/unvote/hide URLs, `isJob`, `moreUrl`
- `parseItemPage(doc)` -> story header, self-post HTML, reply form (`parent`, `hmac`, `goto`), nested comment tree (converted from flat `.athing` + `.ind[indent]`, preserving `dead`/`flagged`/`op`/`newUser`/`collapsed` + vote/fave/reply URLs)
- `parseUserProfile(doc)` & `parseCommentStream(doc)`

### Phase 2 — Anti-FOUC Shell & Core Reader UI
- `document_start` script: hides `#hnmain, center` and sets theme background on `<html>` for matched routes when enabled.
- `document_end` script: parses DOM, mounts Shadow DOM UI.
- Story list view, item & collapsible comment tree view, theme switcher (`light` / `dark` / `sepia` / `system`), keyboard nav (`j`/`k`, `o`, `c`, `/`).
- Minimal popup with Enable/Disable toggle (syncs `chrome.storage.local` -> `localStorage` on HN tabs and reloads).

### Phase 3 — Native HN Interactions (Optimistic UI)
- Upvote / unvote / downvote / hide / favorite with optimistic state and rollback on error.
- Inline comment reply and top-level comment composer.

### Phase 4 — Personal Power Features (TBD based on user priorities)
- Read history + "X new comments" tracking.
- Custom domain/keyword/score filters.
- User hover cards (lazy Firebase fetch, cached).
- Bookmarks / highlights / send-to-Matter integration.

## 3. Fast Test & Evaluation Setup (3-Tier Loop)

1. **Tier 1 — Fixture Workbench (`dev/workbench.html`, ~50ms HMR):**
   - Standalone Vite page that parses any `fixtures/*.html` with `DOMParser` and renders the exact production `<App />`.
   - Floating dev bar: switch fixture, switch theme, switch viewport width, inspect parsed JSON, and test mocked HN actions (vote/reply/hide) without reloading an extension or hitting live HN.
2. **Tier 2 — Vitest + Playwright Real-Extension E2E & Visual Gallery (~5-10s):**
   - **Vitest + `happy-dom`:** unit tests for every parser against real fixtures + synthetic edge cases (job posts, `[dead]`/`[flagged]`/`[delayed]`, OP badge, green new-user tag, missing `.morelink`).
   - **Playwright with `--load-extension=./dist`:** intercepts `https://news.ycombinator.com/**` via `page.route(...)` to serve `fixtures/*.html` deterministically offline. Verifies zero FOUC, passthrough routes, popup toggle, Shadow DOM styling, and real `fetch` payloads on actions.
   - **Visual gallery (`eval:screenshots`):** renders fixtures x themes x viewports into `eval-output/` + a single `gallery.html` contact sheet for rapid side-by-side visual review.
3. **Tier 3 — Live Dogfooding in Dia:**
   - Load unpacked output via `dia://extensions` (Developer mode).
   - Toggle Modern for Hacker News off in its popup while testing so both extensions don't contend for `#hnmain`.
