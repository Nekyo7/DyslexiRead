# DyslexiRead: A Chrome Extension for Customizable Webpage Reading Support

---

## 1. Title Page

- **Project Title:** DyslexiRead — Customizable Webpage Reading Assistance Chrome Extension
- **Version:** `0.1.0` (Manifest V3 MVP)
- **Authors / Student Team:** `[NEEDS INPUT: Student Name(s) and Roll Number(s)]`
- **Department & Institution:** `[NEEDS INPUT: Department, College/University Name]`
- **Faculty Guide:** `[NEEDS INPUT: Guide Name and Designation]`
- **Academic Year:** `[NEEDS INPUT: e.g., 2026–2027]`
- **Submission Date:** `[NEEDS INPUT: Date]`

---

## 2. Abstract

Online academic materials such as articles, encyclopedias, blogs, and course webpages are frequently presented with fixed typography, dense line spacing, and high-glare backgrounds that can make sustained reading harder for students. **DyslexiRead** is a student-built Google Chrome extension (Manifest V3) developed with React, TypeScript, and Vite to provide client-side, reversible reading customization on standard `http://` and `https://` webpages. Implemented v1 capabilities include an **ON/OFF** toggle, independent **Line Spacing**, **Letter Spacing**, and **Word Spacing** sliders, **Font** and **Size** controls, **Page Tint**, **Text Colour**, and **Contrast** presets, a movable **Reading Guide** overlay, local **Text-to-Speech** via the browser's Web Speech API, three **Reading Profiles** (**Comfortable**, **High Contrast**, **Focus**), `chrome.storage.local` persistence, **Reset Settings**, `MutationObserver` support for dynamic content, and configurable **Chrome** keyboard shortcuts. DyslexiRead is a general reading customization aid—it does not diagnose dyslexia or claim to improve reading speed or comprehension. Automated unit tests (`3/3` passing) and production builds (`npm run build`) succeed; live Chrome regression testing and exploratory usability pilot data collection remain pending (`[NEEDS INPUT]`).

---

## 3. Introduction

College students aged 16 and above rely heavily on web-based study materials, including Wikipedia articles, online documentation, blogs, and learning management system (LMS) course pages. Unlike dedicated e-readers, standard websites rarely expose user-controlled spacing, background tint, or line-tracking tools. DyslexiRead addresses this gap by injecting a lightweight, reversible stylesheet and optional overlay directly into text-heavy webpages without requiring user accounts, cloud servers, or paid APIs.

---

## 4. Problem Statement

As documented in [docs/problem-statement.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/problem-statement.md):

- **Primary user:** College students aged 16 and above with dyslexia.
- **Problem:** College students with dyslexia struggle to read lengthy online academic content because dense text and limited reading customisation make it harder to follow, which can lead to slower studying and reduced confidence.

---

## 5. Objectives

1. Build a reliable Manifest V3 Chrome extension MVP using React, TypeScript, and Vite.
2. Provide reversible typography and spacing controls (**Font**, **Size**, **Line Spacing**, **Letter Spacing**, **Word Spacing**) scoped to readable webpage content while avoiding navigation menus, buttons, icons, and form controls.
3. Provide **Page Tint**, **Text Colour**, and **Contrast** customization while keeping links distinguishable and preserving the ability to restore original webpage styles.
4. Implement a non-blocking, movable **Reading Guide** overlay with mouse-follow, manual drag, height, colour, and opacity controls.
5. Implement local **Text-to-Speech** using `window.speechSynthesis` and `SpeechSynthesisUtterance` for selected text, main article, or whole page.
6. Persist user preferences locally in `chrome.storage.local`, auto-apply them on supported page loads, and provide **Reset Settings** and keyboard shortcuts.

---

## 6. Scope and Limitations

### In Scope (Implemented in v1)
- Desktop Google Chrome (Manifest V3)
- Standard `http://` and `https://` text-heavy webpages (articles, blogs, Wikipedia, course pages)
- Client-side styling, Reading Guide overlay, Web Speech API TTS, local storage, reading profiles, and Chrome `commands` shortcuts

### Out of Scope (Not Implemented in v1)
- AI text simplification or summarization
- Dictionary or translation tools
- PDF or local-file (`file://`) support
- Dyslexia diagnosis or screening
- User accounts, cloud backends, or cloud TTS APIs
- Mobile browsers or non-Chromium browsers
- Bundled custom font files (e.g., OpenDyslexic or Lexend)

---

## 7. Existing Approaches and Proposed Solution

- **Existing approaches:** Built-in browser zoom scales the entire layout indiscriminately, often forcing horizontal scrolling; OS-level high-contrast modes alter every UI element globally; commercial extensions frequently require accounts or cloud APIs.
- **Proposed solution:** DyslexiRead scopes CSS custom properties (`--dyslexiread-*`) strictly to readable text and main/article containers inside a single tracked `<style id="dyslexiread-style" data-dyslexiread="true">` element, paired with a `data-dyslexiread-active="true"` root attribute. Turning DyslexiRead **OFF** or clicking **Reset Settings** removes only DyslexiRead-owned attributes and DOM nodes, restoring the webpage's original styles.

---

## 8. Requirements Analysis

### Functional Requirements
- **FR-1:** Toggle extension **ON/OFF** from the popup or `Alt+Shift+D`, cleanly restoring original page appearance when **OFF**.
- **FR-2:** Adjust **Line Spacing** (`1.0–2.5×`), **Letter Spacing** (`0.0–3.0 px`), **Word Spacing** (`0.0–10.0 px`), **Font** (`Original`, `Arial`, `Verdana`, `Calibri`), and **Size** (`14–26 px`) live without page reload.
- **FR-3:** Apply **Page Tint** (`Original`, `Cream`, `Light Blue`, `Light Green`), **Text colour**, and **Contrast** presets while keeping links underlined and visually distinct.
- **FR-4:** Toggle and customize a movable **Reading Guide** (height `28–96 px`, opacity `8%–35%`, 4 colours, mouse-follow or `⋮⋮` drag).
- **FR-5:** Control local **Text-to-Speech** (**Play**, **Pause**, **Resume**, **Stop**, **Read** source, **Voice**, **Speed** `0.5×–2.0×`).
- **FR-6:** Apply **Comfortable**, **High Contrast**, and **Focus** profiles without overwriting unrelated TTS/guide-follow preferences.
- **FR-7:** Persist preferences in `chrome.storage.local`, auto-apply on page load, handle dynamic DOM updates, and reset all settings via **Reset Settings**.

### Non-Functional Requirements
- **NFR-1 (MV3 Compliance):** Minimal permissions (`storage`, `activeTab`, `scripting`; `http://*/*` and `https://*/*` content-script matching).
- **NFR-2 (Accessibility):** Keyboard-accessible popup controls, roving `tabIndex` ARIA radio groups, `:focus-visible` outlines, `aria-valuetext` on sliders, and `aria-live="polite"` status banner.
- **NFR-3 (Performance):** Debounced (`100ms`) `MutationObserver` with `WeakSet<Element>` deduplication.

---

## 9. System Architecture

DyslexiRead separates UI (`popup`), background shortcut handling (`background`), and webpage DOM manipulation (`content`), communicating via typed MV3 messages and `chrome.storage.local`.

```mermaid
flowchart LR
  Popup["Popup UI (React)\nsrc/popup/App.tsx"] -- "APPLY_SETTINGS / TTS_CONTROL\n(chrome.tabs.sendMessage)" --> Content["Content Script (IIFE)\nsrc/content/index.ts"]
  Popup -- "saveSettings / loadSettings" --> Storage["chrome.storage.local\n(dyslexiread_settings)"]
  Bg["Background Service Worker\nsrc/background/index.ts"] -- "chrome.commands.onCommand" --> Storage
  Bg -- "sendMessageToActiveTab\n(chrome.scripting.executeScript fallback)" --> Content
  Storage -- "chrome.storage.onChanged" --> Content
  Storage -- "chrome.storage.onChanged" --> Popup
```

---

## 10. Technology Stack

| Layer | Technology / Package | Source |
| :--- | :--- | :--- |
| Extension Platform | Google Chrome Manifest V3 (`manifest_version: 3`) | [manifest.json](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/manifest.json) |
| UI Framework | React (`^19.0.0`), React DOM (`^19.0.0`) | [package.json](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/package.json) |
| Language | TypeScript (`^5.7.2`, strict mode) | [tsconfig.json](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/tsconfig.json) |
| Build Tool | Vite (`^6.0.0`), `@vitejs/plugin-react` (`^4.3.4`) | [vite.config.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/vite.config.ts), [vite.content.config.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/vite.content.config.ts) |
| Chrome Types & Storage | `@types/chrome` (`^0.0.299`), `chrome.storage.local` | [src/shared/settings.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/src/shared/settings.ts) |
| Speech Engine | Browser Web Speech API (`window.speechSynthesis`, `SpeechSynthesisUtterance`) | [src/content/tts.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/src/content/tts.ts) |
| Test Runner | Node.js built-in test runner (`node:test`, `node:assert/strict`) | [tests/regression.test.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/tests/regression.test.ts) |

---

## 11. Module Descriptions

- **`src/popup/` (`App.tsx`, `main.tsx`, `popup.css`, `messaging.ts`):** Compact `340px` React popup rendering reading profiles, typography/spacing controls, colour/contrast controls, Reading Guide customization, Text-to-Speech controls, live status banner, and **Reset Settings**.
- **`src/content/index.ts`:** Main content script managing `data-dyslexiread-active="true"`, `<style id="dyslexiread-style">`, initial `loadSettings()` auto-apply, `chrome.storage.onChanged` sync, and `chrome.runtime.onMessage` handling.
- **`src/content/readingGuide.ts`:** Creates and manages `#dyslexiread-reading-guide` (top/bottom dimmers, highlight band, `⋮⋮` drag handle, `mousemove` / `pointerdown` / `blur` / `resize` listeners, and full cleanup).
- **`src/content/tts.ts`:** Extracts text for `selection`, `article` (stripping `script`, `nav`, `header`, `footer`, `aside`, `.mw-editsection`, `sup.reference`, `.navbox`, `.toc`), and `page`; controls `window.speechSynthesis` playback and voice matching.
- **`src/content/observer.ts`:** Batched (`100ms`) `MutationObserver` using `WeakSet<Element>` to detect newly added readable content without self-triggering loops.
- **`src/background/index.ts`:** Minimal MV3 service worker handling `chrome.runtime.onInstalled` and `chrome.commands.onCommand` (`toggle-extension`, `toggle-reading-guide`, `toggle-tts`).
- **`src/shared/` (`messages.ts`, `settings.ts`, `messaging.ts`):** Central TypeScript interfaces, `DEFAULT_SETTINGS`, `READING_PROFILES`, `sanitizeSettings`, storage wrappers, and `isSupportedPageUrl` / `sendMessageToActiveTab`.

---

## 12. User Interface and Screenshots

- `[NEEDS INPUT: Capture and embed real screenshots from Chrome showing: (1) DyslexiRead popup UI, (2) Wikipedia/article with spacing + Cream tint applied, (3) High Contrast profile, and (4) Movable Reading Guide overlay.]`

---

## 13. Implementation Details

1. **Dual Vite Build for MV3 Compatibility:** `vite.config.ts` builds `popup.html` and `background.js` as ES modules and copies `manifest.json` into `dist/`, while `vite.content.config.ts` bundles `src/content/index.ts` as a self-contained IIFE (`dist/content.js`) so shared modules (`src/shared/settings.ts`) never emit `import` statements unsupported by MV3 content scripts.
2. **Reversible Scoped CSS:** Styles are applied via CSS custom properties under `:root[data-dyslexiread-active="true"]` inside `#dyslexiread-style`. Selectors target common article containers (`main, article, [role="main"], .mw-parser-output, .post-content, .entry-content, .article-content, .markdown-body`) and exclude `nav`, `header`, `footer`, `aside`, buttons, form controls, `code`, `pre`, `svg`, and `[class*="icon"]`.
3. **Resilient Storage Sanitization:** `sanitizeSettings` validates every field against type and numeric bounds, falling back per field to `DEFAULT_SETTINGS` on missing or corrupted `chrome.storage.local` data.
4. **Loop-Safe Dynamic Observation:** `ensureActiveDom` pauses the `MutationObserver` before updating `#dyslexiread-style` or `#dyslexiread-reading-guide`, and `observer.ts` ignores all `[data-dyslexiread="true"]` elements.

---

## 14. Testing Methodology and Results

- **Automated Verification (Executed):**
  - `npm test` (`tests/regression.test.ts`): **3/3 PASS** — verified `sanitizeSettings` fallback/clamping, `applyReadingProfile` preservation of TTS/follow-mouse settings, and `isSupportedPageUrl` filtering.
  - `npm run build`: **PASS** (exit code `0`) — TypeScript type-checking (`tsconfig.json`, `tsconfig.node.json`) and Vite production bundles succeeded.
- **Manual Chrome Regression Testing:**
  - Documented in [docs/test-plan.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/test-plan.md) and [docs/regression-test-report.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/regression-test-report.md).
  - `[NEEDS INPUT: Execute RT-01 through RT-15 in Google Chrome and record PASS/FAIL results and evidence here.]`

---

## 15. Pilot User Evaluation and Findings

- Protocol, feedback form, observation sheet, and analysis template are prepared in [docs/user-testing-protocol.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/user-testing-protocol.md), [docs/user-testing-feedback-form.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/user-testing-feedback-form.md), [docs/user-testing-observation-sheet.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/user-testing-observation-sheet.md), and [docs/pilot-results.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/pilot-results.md).
- `[NEEDS INPUT: Insert actual pilot participant count, task completion rates, 1–5 ratings, and observed usability findings once pilot data is collected.]`

---

## 16. Known Limitations

1. **Restricted Pages & PDFs:** Chrome blocks extensions on `chrome://`, `edge://`, `about:`, Chrome Web Store, and its built-in PDF viewer.
2. **Non-Semantic `<div>` Layouts & Inline `!important`:** Pages without semantic `<main>`, `<article>`, or `<p>` elements—or with inline `!important` styles—may not receive spacing or font overrides.
3. **Web Speech API Constraints:** Very long single utterances (>15–20 seconds) can stall in Chrome's native TTS engine; voice/speed changes apply to the next **Play** action.
4. **System Font Availability:** **Calibri** falls back to `"Segoe UI"` / `sans-serif` on systems without Calibri installed.
5. **Cross-Origin Iframes:** Embedded cross-origin course readers are not modified in v1 (`all_frames` is not enabled).

---

## 17. Future Enhancements

*(Planned post-v1 items; not implemented in v1.0)*

- PDF and local-file reading support
- Bundled open-source reading fonts (e.g., OpenDyslexic, Lexend)
- Sentence-chunked TTS playback for long articles
- Cross-browser support (Mozilla Firefox, Microsoft Edge)

---

## 18. Conclusion

DyslexiRead v1.0 delivers a working, modular Manifest V3 Chrome extension architecture built with React, TypeScript, and Vite that enables reversible typography, colour/contrast, Reading Guide, and Web Speech API Text-to-Speech customization on text-heavy webpages. Automated build and unit checks pass; completing the manual Chrome regression suite, pilot data analysis, and release metadata polish (`README.md` and `manifest.json` description) will finalize the project for v1.0 sign-off.

---

## 19. References

1. Google Chrome Developers — *Extensions / Manifest V3 Overview*: https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3
2. Google Chrome Developers — *`chrome.storage`, `chrome.scripting`, `chrome.tabs`, and `chrome.commands` APIs*: https://developer.chrome.com/docs/extensions/reference/api
3. MDN Web Docs — *Web Speech API (`window.speechSynthesis`, `SpeechSynthesisUtterance`)*: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
4. MDN Web Docs — *`MutationObserver`*: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
5. React Documentation: https://react.dev/
6. Vite Documentation: https://vite.dev/
7. TypeScript Documentation: https://www.typescriptlang.org/docs/
8. Internal Project Documents: [docs/problem-statement.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/problem-statement.md), [docs/MVP-TEST-READINESS.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/MVP-TEST-READINESS.md), [docs/regression-test-report.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/regression-test-report.md), [docs/v1.0-release-checklist.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/v1.0-release-checklist.md).
