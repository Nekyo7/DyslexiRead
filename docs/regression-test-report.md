# DyslexiRead v1.0 Final Regression Test Report

**Build Tested:** `dist/` via `npm run build`  
**Extension Version:** `0.1.0` (`manifest.json`)  
**Date:** 2026-12-02

> [!IMPORTANT]
> Automated unit/build checks were executed in this environment. Live Google Chrome browser tests (`RT-01` through `RT-14`) **cannot** be executed from a headless terminal and are marked **NOT TESTED** with step-by-step manual instructions.

---

## 1. Automated Tests & Build Verification (Executed)

| Test ID | Feature / Check | Steps | Expected Result | Actual Result | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AT-01** | TypeScript & Vite build | Run `npm run build` | `tsc` passes with 0 errors and emits `dist/manifest.json`, `dist/popup.html`, `dist/background.js`, `dist/content.js`, `dist/assets/*` | Exited with code `0`; emitted `dist/content.js` (`15.34 kB`), `dist/background.js` (`0.92 kB`), and popup assets | **PASS** | Automated CLI run |
| **AT-02** | Settings sanitization & defaults | Run `npm test` (`sanitizeSettings` test) | Invalid, `null`, `NaN`, and out-of-range stored values fall back safely to `DEFAULT_SETTINGS` or clamped bounds | Passed (`2.87ms`) | **PASS** | [tests/regression.test.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/tests/regression.test.ts) |
| **AT-03** | Reading profile non-destructive merge | Run `npm test` (`applyReadingProfile` test) | Applying `comfortable` preserves `ttsSource`, `speechVoiceUri`, `speechRate`, and `readingGuideFollowMouse` | Passed (`0.49ms`) | **PASS** | [tests/regression.test.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/tests/regression.test.ts) |
| **AT-04** | Restricted URL filtering | Run `npm test` (`isSupportedPageUrl` test) | `chrome://`, `edge://`, `about:`, `file://`, Chrome Web Store, and `undefined` are rejected; `http`/`https` allowed | Passed (`0.46ms`) | **PASS** | [tests/regression.test.ts](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/tests/regression.test.ts) |

---

## 2. Manual Chrome Regression Tests (Required Before v1.0)

| Test ID | Feature | Steps | Expected Result | Actual Result | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **RT-01** | Extension installation & popup launch | Open `chrome://extensions`, enable Developer mode, **Load unpacked** `dist/`, click DyslexiRead icon on a webpage and on `chrome://extensions` | Extension loads with 0 manifest errors; popup opens at `340px` width; `chrome://` shows unsupported-page banner | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-02** | Extension ON/OFF toggle | Toggle **ON**, apply spacing + tint + guide, then toggle **OFF** → **ON** → **OFF** | **OFF** removes `#dyslexiread-style`, `#dyslexiread-reading-guide`, and `data-dyslexiread-active`, restoring original page CSS | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-03** | Line spacing | With **ON**, drag **Line Spacing** from `1.0` to `2.5` (step `0.1`) | Readable text updates `line-height` immediately; nav/buttons/forms unaffected | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-04** | Letter spacing | Drag **Letter** from `0.0 px` to `3.0 px` (step `0.1`) | Readable text updates `letter-spacing` independently | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-05** | Word spacing | Drag **Word** from `0.0 px` to `10.0 px` (step `0.5`) | Readable text updates `word-spacing` independently; nav/buttons/icons unaffected | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-06** | Background tint themes | Select **Cream**, **Light Blue**, **Light Green**, then **Original** | Page/article background updates without tinting images/videos; **Original** restores previous background | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-07** | Font & font-size controls | Switch **Font** (**Original**, **Arial**, **Verdana**, **Calibri**) and **Size** (`14–26 px`) | Body text updates immediately; italics not forced; icons/buttons/forms unaffected | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-08** | Saved preferences | Set custom values, close popup, reopen popup, and restart Chrome | All saved settings reload from `chrome.storage.local` | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-09** | Reset Settings | Click **Reset Settings** while custom styles and Reading Guide are active | All controls return to `DEFAULT_SETTINGS` (`OFF`, `1.6×`, `0.0 px`, **Original**, `16 px`) and page restores | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-10** | Text-to-Speech | Test **Selected text**, **Main article** (Wikipedia), **Whole page**, **Play / Pause / Resume / Stop**, **Voice**, and **Speed** (`0.5×–2.0×`) | Plays cleanly; skips Wikipedia `[edit]` / `[1]`; empty selection handled; Stop cancels speech; badge reflects live state | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-11** | Reading Guide | Toggle **Reading Guide** ON, test mouse-follow, uncheck **Follow mouse**, drag `⋮⋮` handle (including releasing outside window), adjust **Height / Colour / Opacity**, toggle OFF | Highlight band & dimmers follow/drag smoothly; text inside band stays legible; links/scroll still work; OFF cleans up listeners & DOM | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-12** | Keyboard shortcuts | With popup closed, press `Alt+Shift+D`, `Alt+Shift+G`, `Alt+Shift+S`; type in a page `<input>`; inspect `chrome://extensions/shortcuts` | Shortcuts toggle ON/OFF, Reading Guide, and TTS; typing in inputs unaffected; shortcuts configurable | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-13** | Automatic settings application | With **ON** and custom settings, open a new article or reload; repeat while **OFF** | Saved settings auto-apply when **ON**; page stays untouched when **OFF** | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-14** | Dynamic page content handling | Scroll infinite-scroll feed or navigate SPA links while **ON** | Newly added paragraphs receive active settings without lag or infinite loops | Pending Chrome run | **NOT TESTED** | Manual Chrome check required |
| **RT-15** | Pilot P0/P1 & backlog fixes | Verify against approved `docs/v1-improvement-backlog.md` | All approved P0/P1 fixes verified | No pilot data or `docs/v1-improvement-backlog.md` exists in repo yet | **NOT TESTED** | Missing pilot data / backlog |

---

## 3. Verdict: **NOT READY FOR v1.0**

See [docs/v1.0-release-checklist.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/v1.0-release-checklist.md) for the exact blockers.
