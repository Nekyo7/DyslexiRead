# DyslexiRead MVP Test Readiness Report

**Extension:** `DyslexiRead` v0.1.0 (Manifest V3)  
**Build Directory:** `dist/`  
**Report Date:** 2026-12-02

---

## Verdict: **NOT READY FOR EXTERNAL USER TESTING (READY FOR INTERNAL CHROME SMOKE TEST)**

**Why:** The codebase compiles cleanly, all 3 automated unit/regression tests pass, and `dist/` contains a complete Manifest V3 bundle with minimal permissions and no obvious crash paths. However, **live Google Chrome browser testing has not yet been executed** from this environment—unpacked loading, popup persistence, **Reset Settings**, **ON/OFF** visual restoration, TTS audio, and Reading Guide dragging must be manually verified in Chrome before handing `dist/` to external testers.

---

## 1. Build & Automated Verification Status

| Check | Command | Result | Notes |
| :--- | :--- | :--- | :--- |
| Regression tests | `npm test` | **Pass (3/3)** | Verified `sanitizeSettings` fallback, `applyReadingProfile` preservation of unrelated settings, and `isSupportedPageUrl` filtering |
| TypeScript & Vite build | `npm run build` | **Pass (exit 0)** | Emitted `dist/manifest.json`, `dist/popup.html`, `dist/background.js`, `dist/content.js` (IIFE, `15.34 kB`), and `dist/assets/*` |
| Unpacked Chrome load | Manual in `chrome://extensions` | **Not Yet Verified** | Bundle files exist on disk in `dist/`; requires manual load in Chrome |

---

## 2. Implemented v1 Features

1. **Extension ON/OFF Toggle:** Header switch (`role="switch"`) persisted in `chrome.storage.local`; removes `#dyslexiread-style`, `#dyslexiread-reading-guide`, and `data-dyslexiread-active` when turned **OFF** without altering website CSS.
2. **Typography & Spacing:** Independent **Line Spacing** (`1.0–2.5×`), **Letter Spacing** (`0.0–3.0 px`), **Word Spacing** (`0.0–10.0 px`), **Font** (**Original**, **Arial**, **Verdana**, **Calibri**), and **Size** (`14–26 px`), scoped to readable text and excluding nav, buttons, icons, and form controls.
3. **Colours & Contrast:** **Page Tint** (**Original**, **Cream**, **Light Blue**, **Light Green**), **Text colour** (**Original**, **Charcoal**, **Deep Navy**, **Warm Brown**, **Off-White**), and **Contrast** (**Original**, **Soft**, **High (Light)**, **High (Dark)**), keeping links underlined and distinct.
4. **Movable Reading Guide:** Non-blocking horizontal highlight band (`28–96 px`), dimmers above/below, vertical mouse-follow, manual `⋮⋮` drag handle, and colour/opacity customization.
5. **Text-to-Speech (Web Speech API):** **Selected text**, **Main article**, and **Whole page** extraction; browser voice selector (`voiceschanged` support); **Play / Pause / Resume / Stop**; **Speech speed** (`0.5×–2.0×`).
6. **Reading Profiles:** **Comfortable**, **High Contrast**, and **Focus** presets that preserve unrelated TTS/guide-follow settings.
7. **Persistence & Reset:** Central `DEFAULT_SETTINGS` + `sanitizeSettings` in `src/shared/settings.ts` using `chrome.storage.local`, plus **Reset Settings**.
8. **Auto-Apply & Dynamic Content:** Loads saved settings at `document_idle` and uses a batched `MutationObserver` (`src/content/observer.ts`) for dynamic/SPA content.
9. **Keyboard Shortcuts (MV3 `commands`):** `Alt+Shift+D` (ON/OFF), `Alt+Shift+G` (Reading Guide), `Alt+Shift+S` (TTS Start/Stop), configurable at `chrome://extensions/shortcuts`.
10. **Restricted Page Handling:** Gracefully blocks `chrome://`, `edge://`, `about:`, `file://`, and Chrome Web Store URLs with a status banner.

---

## 3. Permissions Audit

| Permission / Match | Necessary? | Reason |
| :--- | :--- | :--- |
| `"storage"` | Yes | Persists user preferences in `chrome.storage.local` |
| `"activeTab"` | Yes | Grants temporary access to the active tab when opening the popup or invoking a command, avoiding `<all_urls>` host permissions |
| `"scripting"` | Yes | Injects `content.js` on demand into tabs opened before extension install/reload |
| `content_scripts.matches`: `["http://*/*", "https://*/*"]` | Yes | Scoped strictly to standard web pages (`http`/`https`) |

**Unnecessary permissions found:** None.

---

## 4. Features Still Needing Manual Testing in Chrome

All 14 manual test cases (`T-01` through `T-14`) in [docs/test-plan.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/test-plan.md) still require execution in Google Chrome across a Wikipedia article, blog post, news article, and college/course webpage—specifically:
- Loading `dist/` unpacked in `chrome://extensions`
- Closing/reopening the popup to confirm `chrome.storage.local` persistence
- Clicking **Reset Settings** and toggling **ON/OFF** multiple times to confirm full visual restoration
- Testing **Text-to-Speech** audio, **Reading Guide** mouse-follow/drag, and `Alt+Shift+D/G/S` shortcuts with the popup closed

---

## 5. Known Bugs & Limitations

- **Chrome long-utterance TTS stall:** Chrome's `window.speechSynthesis` can stall on very long single utterances (>15–20 seconds) in **Main article** or **Whole page** mode.
- **Unsemantic `<div>`-only pages:** Sites that wrap article text exclusively in generic `<div>` tags without `<p>`, `<main>`, or `<article>` may not receive spacing/font overrides.
- **Calibri on non-Windows OS:** Falls back to `"Segoe UI"` / `sans-serif` on macOS/Linux if Calibri is not installed.
- **Dark-mode contrast mismatch:** Selecting **Off-White** text without **High (Dark)** contrast on a light webpage lowers contrast until switched back.
- **PDFs & cross-origin iframes:** Built-in Chrome PDF viewers and cross-origin embedded course readers are not modified in v1.

---

## 6. Critical Issues Before User Testing

- **Blocking critical bugs found in code:** None.
- **Blocking prerequisite before external user testing:** Complete the internal manual Chrome smoke test (`T-01`–`T-14` in [docs/test-plan.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/test-plan.md)) to verify unpacked loading, persistence, Reset, and OFF restoration in a live browser.

---

## 7. Installation Instructions for Testers

1. Build the extension (or use the prebuilt `dist/` folder):
   ```powershell
   npm install
   npm run build
   ```
2. Open Google Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select:
   ```text
   <repo-root>\dist
   ```
   *(Do **not** select the root folder; select the `dist` subfolder.)*
5. Pin **DyslexiRead** from the Extensions toolbar menu and follow the checklist in [docs/test-plan.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/test-plan.md).
