import type {
  ContrastPreset,
  DyslexiReadSettings,
  ExtensionMessage,
  ExtensionResponse,
  FontFamilyOption,
  PageTint,
  TextColorOption,
} from '../shared/messages';
import {
  loadSettings,
  sanitizeSettings,
  STORAGE_KEY,
} from '../shared/settings';
import {
  pauseContentObserver,
  resumeContentObserver,
  startContentObserver,
  stopContentObserver,
} from './observer';
import { destroyReadingGuide, syncReadingGuide } from './readingGuide';
import { getTtsState, handleTtsControl, stopSpeech } from './tts';

const INIT_FLAG = '__dyslexiReadContentInitialized';
const STYLE_ELEMENT_ID = 'dyslexiread-style';
const TRACKED_ATTR = 'data-dyslexiread';
const ACTIVE_ATTR = 'data-dyslexiread-active';

const TINT_COLORS: Record<Exclude<PageTint, 'default'>, string> = {
  cream: '#fff4dc',
  blue: '#eaf3ff',
  mint: '#eaf7ed',
};

const TEXT_COLORS: Record<Exclude<TextColorOption, 'default'>, string> = {
  charcoal: '#1f2937',
  navy: '#0f4c81',
  sepia: '#6b3f1d',
  light: '#f1f5f9',
};

const CONTRAST_PRESETS: Record<
  Exclude<ContrastPreset, 'default'>,
  {
    bg: string;
    surface: string;
    border: string;
    controlBg: string;
    text: string;
    link: string;
  }
> = {
  soft: {
    bg: '#f7f6f2',
    surface: '#efede6',
    border: '#d6d3cb',
    controlBg: '#ffffff',
    text: '#262b33',
    link: '#1d4ed8',
  },
  'high-light': {
    bg: '#ffffff',
    surface: '#f8fafc',
    border: '#94a3b8',
    controlBg: '#ffffff',
    text: '#000000',
    link: '#0044cc',
  },
  'high-dark': {
    bg: '#121212',
    surface: '#1e1e1e',
    border: '#3f3f46',
    controlBg: '#262626',
    text: '#f3f4f6',
    link: '#93c5fd',
  },
};

const FONT_STACKS: Record<Exclude<FontFamilyOption, 'default'>, string> = {
  opendyslexic: '"DyslexiRead OpenDyslexic", "OpenDyslexic", Arial, sans-serif',
  arial: 'Arial, Helvetica, sans-serif',
  verdana: 'Verdana, Geneva, sans-serif',
  calibri: 'Calibri, Candara, "Segoe UI", sans-serif',
};

function buildOpenDyslexicFontFaces(): string {
  return `
@font-face {
  font-family: "DyslexiRead OpenDyslexic";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("${chrome.runtime.getURL('fonts/opendyslexic-latin-400-normal.woff2')}") format("woff2");
}
@font-face {
  font-family: "DyslexiRead OpenDyslexic";
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url("${chrome.runtime.getURL('fonts/opendyslexic-latin-700-normal.woff2')}") format("woff2");
}
@font-face {
  font-family: "DyslexiRead OpenDyslexic";
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url("${chrome.runtime.getURL('fonts/opendyslexic-latin-400-italic.woff2')}") format("woff2");
}
@font-face {
  font-family: "DyslexiRead OpenDyslexic";
  font-style: italic;
  font-weight: 700;
  font-display: swap;
  src: url("${chrome.runtime.getURL('fonts/opendyslexic-latin-700-italic.woff2')}") format("woff2");
}`.trim();
}

const ARTICLE_CONTAINERS =
  'main, article, [role="main"], .mw-parser-output, .post-content, .entry-content, .article-content, .markdown-body';
const TINT_CONTAINERS =
  'main, article, [role="main"], .mw-page-container, #content, .mw-parser-output, .post-content, .entry-content, .article-content, .markdown-body';
const READABLE_TEXT =
  'p, li, blockquote, figcaption, dd, dt, h1, h2, h3, h4, h5, h6';
const READABLE_BODY_TEXT = 'p, li, blockquote, figcaption, dd, dt';
const EXCLUDED_ANCESTORS =
  'nav, header, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"], [role="menu"], [role="menubar"], [role="toolbar"], button, input, select, textarea, label, code, pre, svg, [class*="icon"]';
const EXCLUDED_SELF =
  'button, input, select, textarea, label, option, [role="button"], [role="tab"], [role="menuitem"], code, pre, kbd, samp, svg, [class*="icon"]';

let currentSettings: DyslexiReadSettings = sanitizeSettings(null);
let hasAppliedInitialSettings = false;
let lastAppliedSignature = '';

function buildSpacingCss(settings: DyslexiReadSettings): string {
  const rootSelector = `:root[${ACTIVE_ATTR}="true"]`;
  const articleTarget = `${rootSelector} :is(${ARTICLE_CONTAINERS}) :is(${READABLE_TEXT}):not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;
  const bodyFallbackTarget = `${rootSelector} body :is(p, blockquote, figcaption):not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;

  const articleBodyTarget = `${rootSelector} :is(${ARTICLE_CONTAINERS}) :is(${READABLE_BODY_TEXT}):not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;
  const bodySizeFallbackTarget = `${rootSelector} body :is(p, blockquote, figcaption):not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;

  const fontStack =
    settings.fontFamily !== 'default' && settings.fontFamily in FONT_STACKS
      ? FONT_STACKS[settings.fontFamily]
      : null;

  const fontFaces =
    settings.fontFamily === 'opendyslexic'
      ? `${buildOpenDyslexicFontFaces()}\n\n`
      : '';

  return `${fontFaces}${rootSelector} {
  --dyslexiread-line-height: ${settings.lineSpacing};
  --dyslexiread-letter-spacing: ${settings.letterSpacing}px;
  --dyslexiread-word-spacing: ${settings.wordSpacing}px;
  --dyslexiread-font-size: ${settings.fontSize}px;${fontStack ? `\n  --dyslexiread-font-family: ${fontStack};` : ''}
}

${articleTarget},
${bodyFallbackTarget} {
  line-height: var(--dyslexiread-line-height) !important;
  letter-spacing: var(--dyslexiread-letter-spacing) !important;
  word-spacing: var(--dyslexiread-word-spacing) !important;${fontStack ? '\n  font-family: var(--dyslexiread-font-family) !important;' : ''}
}

${articleBodyTarget},
${bodySizeFallbackTarget} {
  font-size: var(--dyslexiread-font-size) !important;
}
`.trim();
}

function buildColorAndContrastCss(settings: DyslexiReadSettings): string {
  const rootSelector = `:root[${ACTIVE_ATTR}="true"]`;
  const hasContrast =
    settings.contrastPreset !== 'default' &&
    settings.contrastPreset in CONTRAST_PRESETS;
  const hasTint =
    settings.pageTint !== 'default' && settings.pageTint in TINT_COLORS;
  const hasTextColor =
    settings.textColor !== 'default' && settings.textColor in TEXT_COLORS;

  const bgColor = hasContrast
    ? CONTRAST_PRESETS[
        settings.contrastPreset as Exclude<ContrastPreset, 'default'>
      ].bg
    : hasTint
      ? TINT_COLORS[settings.pageTint as Exclude<PageTint, 'default'>]
      : null;

  const fgColor = hasTextColor
    ? TEXT_COLORS[settings.textColor as Exclude<TextColorOption, 'default'>]
    : hasContrast
      ? CONTRAST_PRESETS[
          settings.contrastPreset as Exclude<ContrastPreset, 'default'>
        ].text
      : null;

  const rules: string[] = [];

  if (hasContrast) {
    const preset =
      CONTRAST_PRESETS[
        settings.contrastPreset as Exclude<ContrastPreset, 'default'>
      ];
    const notOwn = `:not([${TRACKED_ATTR}="true"]):not([${TRACKED_ATTR}="true"] *)`;

    rules.push(`
${rootSelector} {
  --dyslexiread-page-tint: ${preset.bg};
  --dyslexiread-surface: ${preset.surface};
  --dyslexiread-border: ${preset.border};
  --dyslexiread-control-bg: ${preset.controlBg};
}

${rootSelector},
${rootSelector} body,
${rootSelector} body :is(main, article, section, aside, header, footer, nav, div, ul, ol, dl, figure, figcaption)${notOwn} {
  background-color: var(--dyslexiread-page-tint) !important;
  background-image: none !important;
  border-color: var(--dyslexiread-border) !important;
}

${rootSelector} body :is(table, thead, tbody, tfoot, tr, th, td, blockquote, pre, code, .infobox, .wikitable, .navbox, .sidebar, .toc, .mp-box, .mp-h2)${notOwn} {
  background-color: var(--dyslexiread-surface) !important;
  border-color: var(--dyslexiread-border) !important;
}

${rootSelector} body :is(button, input, select, textarea)${notOwn} {
  background-color: var(--dyslexiread-control-bg) !important;
  color: ${fgColor ?? preset.text} !important;
  border-color: var(--dyslexiread-border) !important;
}`.trim());
  } else if (bgColor) {
    rules.push(`
${rootSelector} {
  --dyslexiread-page-tint: ${bgColor};
}

${rootSelector},
${rootSelector} body,
${rootSelector} :is(${TINT_CONTAINERS}) {
  background-color: var(--dyslexiread-page-tint) !important;
}`.trim());
  }

  if (fgColor) {
    const notOwn = `:not([${TRACKED_ATTR}="true"]):not([${TRACKED_ATTR}="true"] *)`;
    const isDarkSurface =
      settings.contrastPreset === 'high-dark' || settings.textColor === 'light';
    const linkColor = isDarkSurface
      ? '#93c5fd'
      : hasContrast
        ? CONTRAST_PRESETS[
            settings.contrastPreset as Exclude<ContrastPreset, 'default'>
          ].link
        : '#1d4ed8';

    if (hasContrast) {
      rules.push(`
${rootSelector} {
  --dyslexiread-text-color: ${fgColor};
  --dyslexiread-link-color: ${linkColor};
}

${rootSelector} body,
${rootSelector} body :is(p, li, span, div, td, th, dd, dt, h1, h2, h3, h4, h5, h6, blockquote, figcaption, caption, label, strong, em, b, i, small, code, pre)${notOwn}:not(a):not(a *):not(svg):not(svg *) {
  color: var(--dyslexiread-text-color) !important;
}

${rootSelector} body a${notOwn},
${rootSelector} body a${notOwn} * {
  color: var(--dyslexiread-link-color) !important;
}

${rootSelector} :is(${ARTICLE_CONTAINERS}) :is(${READABLE_TEXT}) a${notOwn},
${rootSelector} body :is(p, blockquote, figcaption) a${notOwn} {
  text-decoration: underline !important;
}`.trim());
    } else {
      const articleTextTarget = `${rootSelector} :is(${ARTICLE_CONTAINERS}) :is(${READABLE_TEXT}, td, th, span, strong, em, b, i, small)${notOwn}:not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF}):not(a):not(a *):not(svg):not(svg *)`;
      const bodyTextTarget = `${rootSelector} body :is(p, blockquote, figcaption, p :is(span, strong, em, b, i, small))${notOwn}:not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF}):not(a):not(a *):not(svg):not(svg *)`;
      const articleLinkTarget = `${rootSelector} :is(${ARTICLE_CONTAINERS}) :is(${READABLE_TEXT}, td, th) a${notOwn}:not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;
      const bodyLinkTarget = `${rootSelector} body :is(p, blockquote, figcaption) a${notOwn}:not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;

      rules.push(`
${rootSelector} {
  --dyslexiread-text-color: ${fgColor};
  --dyslexiread-link-color: ${linkColor};
}

${articleTextTarget},
${bodyTextTarget} {
  color: var(--dyslexiread-text-color) !important;
}

${articleLinkTarget},
${bodyLinkTarget},
${articleLinkTarget} *,
${bodyLinkTarget} * {
  color: var(--dyslexiread-link-color) !important;
  text-decoration: underline !important;
}`.trim());
    }
  }

  return rules.join('\n\n');
}

function buildDyslexiReadCss(settings: DyslexiReadSettings): string {
  return [buildSpacingCss(settings), buildColorAndContrastCss(settings)]
    .filter(Boolean)
    .join('\n\n');
}

function ensureActiveDom(settings: DyslexiReadSettings): void {
  pauseContentObserver();
  try {
    document.documentElement.setAttribute(ACTIVE_ATTR, 'true');

    let styleEl = document.getElementById(
      STYLE_ELEMENT_ID
    ) as HTMLStyleElement | null;

    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ELEMENT_ID;
      styleEl.setAttribute(TRACKED_ATTR, 'true');
      (document.head ?? document.documentElement).appendChild(styleEl);
    }

    const nextCss = buildDyslexiReadCss(settings);
    if (styleEl.textContent !== nextCss) {
      styleEl.textContent = nextCss;
    }

    syncReadingGuide({
      active: settings.readingGuide,
      followMouse: settings.readingGuideFollowMouse,
      height: settings.readingGuideHeight,
      color: settings.readingGuideColor,
      opacity: settings.readingGuideOpacity,
    });
  } finally {
    resumeContentObserver();
  }
}

function handleDynamicContent(): void {
  if (!currentSettings.enabled) return;
  ensureActiveDom(currentSettings);
}

function removeDyslexiReadModifications(): void {
  stopContentObserver();
  stopSpeech();
  destroyReadingGuide();
  document.documentElement.removeAttribute(ACTIVE_ATTR);

  const trackedElements = document.querySelectorAll(`[${TRACKED_ATTR}="true"]`);
  trackedElements.forEach((element) => {
    element.remove();
  });
}

function applyDyslexiReadModifications(rawSettings: unknown): void {
  const settings = sanitizeSettings(rawSettings);
  const signature = JSON.stringify(settings);

  if (hasAppliedInitialSettings && signature === lastAppliedSignature) {
    return;
  }

  hasAppliedInitialSettings = true;
  lastAppliedSignature = signature;
  currentSettings = settings;

  if (!settings.enabled) {
    removeDyslexiReadModifications();
    return;
  }

  ensureActiveDom(settings);
  startContentObserver(handleDynamicContent);
}

function initAutoApply(): void {
  const applyInitial = () => {
    void loadSettings().then((saved) => {
      if (hasAppliedInitialSettings) return;
      applyDyslexiReadModifications(saved);
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyInitial, { once: true });
  } else {
    applyInitial();
  }
}

const globalState = window as unknown as Record<string, boolean | undefined>;

if (!globalState[INIT_FLAG]) {
  globalState[INIT_FLAG] = true;

  // Apply persisted state when the content script starts on a supported webpage.
  initAutoApply();

  window.addEventListener('pagehide', () => {
    stopContentObserver();
  });

  // Keep open tabs in sync if storage changes from the popup or another tab.
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
    applyDyslexiReadModifications(changes[STORAGE_KEY].newValue);
  });

  chrome.runtime.onMessage.addListener(
    (
      message: ExtensionMessage,
      _sender,
      sendResponse: (response: ExtensionResponse) => void
    ) => {
      if (message.type === 'PING') {
        const isActive =
          document.documentElement.getAttribute(ACTIVE_ATTR) === 'true';
        sendResponse({
          ok: true,
          message: isActive
            ? 'DyslexiRead ON — active on page'
            : 'DyslexiRead OFF — page unchanged',
          ttsState: getTtsState(),
        });
        return false;
      }

      if (message.type === 'APPLY_SETTINGS') {
        const clean = sanitizeSettings(message.payload);
        applyDyslexiReadModifications(clean);
        sendResponse({
          ok: true,
          message: clean.enabled
            ? 'DyslexiRead ON — active on page'
            : 'DyslexiRead OFF — page restored',
          receivedSettings: clean,
          ttsState: getTtsState(),
        });
        return false;
      }

      if (message.type === 'TTS_CONTROL') {
        sendResponse(
          handleTtsControl(
            message.action,
            message.rate,
            message.source,
            message.voiceUri
          )
        );
        return false;
      }

      return false;
    }
  );
}
