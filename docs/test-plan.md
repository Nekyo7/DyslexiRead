# DyslexiRead v1 Functional Test Plan & Log

**Extension Version:** `0.1.0`  
**Build Target:** `dist/` (`npm run build`)

> [!IMPORTANT]
> Only tests actually executed are marked **Pass** or **Fail**. Browser/webpage tests below are marked **Not Yet Tested** until manually verified in Google Chrome with `dist/` loaded as an unpacked extension.

---

## 1. Automated Build & Typecheck (Executed)

| ID | Test Case | Expected Result | Actual Result | Status | Bug Discovered |
| :--- | :--- | :--- | :--- | :--- | :--- |
| B-01 | Run `npm run build` (`tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.node.json && vite build && vite build --config vite.content.config.ts`) | TypeScript compiles with 0 errors and emits `dist/manifest.json`, `dist/popup.html`, `dist/background.js`, `dist/content.js`, and `dist/assets/*` | Exited with code `0`; all 5 bundle targets generated cleanly | **Pass** | None |

---

## 2. Representative Test Pages (Manual Chrome Testing)

Use these four page categories when executing the manual tests below:
1. **Wikipedia article** (e.g., `https://en.wikipedia.org/wiki/Dyslexia`)
2. **Normal blog post** (e.g., a Medium, Substack, or personal technical blog post)
3. **News article** (e.g., BBC News, NPR, or AP News article)
4. **College / course webpage** (e.g., university course syllabus, Canvas/Moodle/edX/MIT OCW page)

---

## 3. Feature Test Matrix (Manual Chrome Verification)

| ID | Feature | Test Case | Representative Page(s) | Expected Result | Actual Result | Status | Bug Discovered |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-01 | **Extension ON/OFF** | Toggle DyslexiRead **ON**, then **OFF**, then **ON**, then **OFF** multiple times | Wikipedia, Blog, News, Course page | **ON** applies active settings and sets `data-dyslexiread-active="true"`; **OFF** removes `#dyslexiread-style` and `#dyslexiread-reading-guide` and restores original page appearance without altering site CSS | Pending manual test | **Not Yet Tested** | — |
| T-02 | **Line spacing** | With extension **ON**, move **Line Spacing** slider from `1.0` to `2.5` (step `0.1`) | Wikipedia, News | Readable paragraphs/headings update `line-height` immediately without page reload; navigation, buttons, and form controls remain unchanged | Pending manual test | **Not Yet Tested** | — |
| T-03 | **Letter spacing** | Move **Letter Spacing** slider from `0.0 px` to `3.0 px` (step `0.1`) | Blog, Course page | Readable text updates `letter-spacing` immediately without affecting Line Spacing or Word Spacing | Pending manual test | **Not Yet Tested** | — |
| T-04 | **Word spacing** | Move **Word Spacing** slider from `0.0 px` to `10.0 px` (step `0.5`) | Wikipedia, Blog | Readable text updates `word-spacing` immediately without affecting Letter/Line Spacing or nav/buttons/icons | Pending manual test | **Not Yet Tested** | — |
| T-05 | **Background themes** | Select **Cream**, **Light Blue**, **Light Green**, then **Original** | Wikipedia, News, Course page | Page/article background updates immediately without tinting images, videos, or embeds; **Original** restores previous background | Pending manual test | **Not Yet Tested** | — |
| T-06 | **Font & font size** | Switch **Font** (**Original**, **Arial**, **Verdana**, **Calibri**) and drag **Size** (`14–26 px`) | Blog, Course page | Body text updates font and size immediately; italics are not forced; icons, buttons, and form controls remain unchanged | Pending manual test | **Not Yet Tested** | — |
| T-07 | **Saved preferences** | Set custom spacing, font, size, tint, and **ON** state; close and reopen popup | Any supported page | All controls reload their saved values from `chrome.storage.local` | Pending manual test | **Not Yet Tested** | — |
| T-08 | **Reset Settings** | Click **Reset Settings** while custom styles and Reading Guide are active | Wikipedia, News | Popup resets to defaults (`OFF`, `1.6×`, `0.0 px`, **Original**, `16 px`, tools `OFF`) and webpage immediately returns to original appearance | Pending manual test | **Not Yet Tested** | — |
| T-09 | **Text-to-Speech** | Test **Play** (no selection), **Play** (selected text), **Main article**, **Whole page**, **Pause**, **Resume**, **Stop**, **Voice** selector, and **Speech speed** (`0.5×–2.0×`) | Wikipedia, News, sparse page (e.g., `example.com`) | Empty selection shows prompt message; **Main article** skips nav/scripts; **Pause/Resume/Stop** update playback state badge; sparse page shows fallback message | Pending manual test | **Not Yet Tested** | — |
| T-10 | **Reading Guide** | Toggle **Reading Guide** **ON**, move mouse vertically, uncheck **Follow mouse**, drag `⋮⋮` handle manually, adjust height/colour/opacity, then toggle **OFF** | Wikipedia, Blog, Course page | Highlight band + top/bottom dimmers follow mouse or drag handle; links/scrolling/clicks outside handle still work; toggling **OFF** removes overlay and listeners | Pending manual test | **Not Yet Tested** | — |
| T-11 | **Keyboard shortcuts** | With popup closed, press `Alt+Shift+D`, `Alt+Shift+G`, and `Alt+Shift+S`; also type in a page `<input>` | Wikipedia, Course page | `Alt+Shift+D` toggles ON/OFF; `Alt+Shift+G` toggles Reading Guide; `Alt+Shift+S` starts/stops TTS; typing in inputs is unaffected; shortcuts appear in `chrome://extensions/shortcuts` | Pending manual test | **Not Yet Tested** | — |
| T-12 | **Auto-apply on load** | With **ON** and custom settings, open a new article or reload; repeat with extension **OFF** | Wikipedia, News, Course page | When **ON**, saved settings apply automatically on load; when **OFF**, page remains untouched after navigation | Pending manual test | **Not Yet Tested** | — |
| T-13 | **Dynamic content** | Navigate between SPA routes or scroll/expand infinite-scroll / "Read more" content while **ON** | Wikipedia (in-page navigation), Blog/News with "Read more" or infinite scroll | Newly added paragraphs receive active settings without duplicate processing or browser slowdown | Pending manual test | **Not Yet Tested** | — |
| T-14 | **Unsupported pages** | Open popup on `chrome://extensions` or `chrome://settings` | `chrome://extensions` | Popup displays clear error status (`Unsupported browser page (chrome://).`) without crashing | Pending manual test | **Not Yet Tested** | — |
