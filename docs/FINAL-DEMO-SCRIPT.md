# DyslexiRead v1.0 Final Demo Script (4–6 Minutes)

**Target Duration:** ~5 minutes &nbsp;|&nbsp; **Format:** Live Chrome demo + brief slides/talking points  
**Pre-Demo Setup:**
1. Run `npm run build` and load `dist/` unpacked in `chrome://extensions`.
2. Open a text-heavy Wikipedia article (e.g., `https://en.wikipedia.org/wiki/Photosynthesis`) in a clean Chrome window.
3. Confirm system audio is unmuted and click **Reset Settings** in DyslexiRead so the demo starts from defaults (`OFF`).

---

## 1. Introduction *(0:00 – 0:45)*

- **Problem:** College students with dyslexia often struggle to read long, dense online academic pages because fixed layouts, tight spacing, and bright backgrounds make text harder to track, slowing down studying.
- **Intended Users:** College students aged 16 and above who read text-heavy webpages such as articles, blogs, Wikipedia, and course pages.
- **Core Product Promise:** DyslexiRead is a lightweight Chrome Extension (Manifest V3) built with React and TypeScript that lets students customize webpage typography, colours, a movable reading guide, and built-in Text-to-Speech—with instant toggle **ON/OFF** and saved preferences.

---

## 2. Live Demonstration *(0:45 – 3:45)*

1. **Open a supported webpage & launch DyslexiRead:**
   - Show the Wikipedia article in its original appearance.
   - Click the **DyslexiRead** icon in the Chrome toolbar and toggle the header switch **ON**.
   - Point out the live status banner (`DyslexiRead ON — active on page`).
2. **Line Spacing:**
   - Drag **Line Spacing** from `1.6×` up to `2.1×`.
   - Point out that paragraphs and headings expand immediately while navigation menus and buttons stay intact.
3. **Letter Spacing:**
   - Drag **Letter** spacing from `0.0 px` to `0.8 px`.
   - Show that it adjusts independently without resetting Line Spacing.
4. **Page Tint:**
   - Click **Cream**, then **Light Blue**, then **Light Green**, and back to **Cream**.
   - Highlight that images, videos, and links remain clear and readable.
5. **Text-to-Speech (Web Speech API):**
   - Highlight a short paragraph on the page, open the popup, and click **Play**.
   - Demonstrate **Pause**, **Resume**, and **Stop** (and briefly point out the **Read** source selector, **Voice** dropdown, and **Speech speed** slider).
6. **Movable Reading Guide:**
   - Toggle **Reading Guide** **ON**.
   - Move the mouse vertically to show the highlight band and dimmed areas following the cursor; note that scrolling and clicking links still work normally.
   - Grab the `⋮⋮` drag handle on the right edge to position the band manually, and briefly show **Guide height**, **Guide opacity**, and **Guide colour**.
7. **Saved Preferences:**
   - Close the popup and reopen it (or reload the page) to show that all settings persist in `chrome.storage.local` and auto-apply on load.
8. **Reset Settings:**
   - Click **Reset Settings** and show all controls returning to defaults and the webpage restoring its original look.
9. **Turn Extension OFF:**
   - Briefly toggle DyslexiRead **ON** (or select a profile like **Comfortable**) and then toggle **OFF** to show that DyslexiRead cleanly removes its own `<style>` and overlay elements without altering the website's own CSS.

---

## 3. Validation Summary *(3:45 – 4:30)*

- **Technical Verification (Completed):**
  - TypeScript type-checking and Vite production build (`npm run build`) pass with 0 errors.
  - Automated unit/regression tests (`npm test`: `3/3` passing) verify settings sanitization, non-destructive reading profiles, and restricted-URL filtering.
- **Usability Pilot Results:**
  > *(Before presenting, fill in only verified numbers from [docs/pilot-results.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/pilot-results.md). Do **not** invent participant counts, ratings, or quotes.)*
  - **Participants:** `[Insert N from docs/pilot-results.md]`
  - **Task completion:** `[Insert real completion rates from docs/pilot-results.md]`
  - **Key observations & ratings:** `[Insert real findings and 1–5 ease-of-use average from docs/pilot-results.md]`

---

## 4. Limitations *(4:30 – 5:00)*

- **Compatibility limitations:**
  - Cannot modify restricted browser pages (`chrome://`, `edge://`, Chrome Web Store) or Chrome's built-in PDF viewer.
  - Cross-origin iframes (some embedded LMS readers) and websites using unsemantic `<div>`-only text blocks may not receive styling.
  - Very long single-utterance articles can stall in Chrome's native `speechSynthesis` engine.
- **Scope & ethical disclaimer:**
  - DyslexiRead is a **general reading customization aid, not a diagnostic or medical tool**.
  - This project does **not** claim to improve reading speed or comprehension.

---

## 5. Closing *(5:00 – 5:30)*

- **MVP Summary:** DyslexiRead v1.0 delivers reversible typography/spacing controls, page tint & contrast presets, a movable Reading Guide, local Web Speech API Text-to-Speech, reading profiles, keyboard shortcuts (`Alt+Shift+D/G/S`), and local preference persistence.
- **Possible Future Improvements (Post-v1):**
  - PDF and local-file reading support
  - Offline/bundled open-source fonts (e.g., OpenDyslexic / Lexend)
  - Sentence-chunked TTS for very long articles
  - Cross-browser support (Firefox / Edge)

---

## Backup Demo Plan (If Something Goes Wrong Live)

| Failure Scenario | Immediate Backup Action |
| :--- | :--- |
| **Chrome blocks the extension on a webpage** (e.g., `chrome://` or Web Store tab) | Point out the red status banner as an intentional safety feature, then switch to the pre-opened Wikipedia `https://` tab. |
| **TTS voices are unavailable or audio fails** | Show the **Unavailable** / status message handling in the popup, explain the browser `window.speechSynthesis` dependency, and continue demonstrating the Reading Guide and spacing controls. |
| **Internet connection fails** | Use a pre-opened cached Wikipedia tab, **or** start a local server (`npm run dev` / local HTML article on `http://localhost`)—`http://` pages are supported by `manifest.json`. |
| **Live demo becomes unstable** | Click **Reset Settings**, reload DyslexiRead in `chrome://extensions`, or switch to pre-recorded backup screenshots/video of the working `dist/` build. |
