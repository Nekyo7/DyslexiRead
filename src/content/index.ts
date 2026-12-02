import type {
  DyslexiReadSettings,
  ExtensionMessage,
  ExtensionResponse,
  PageTint,
  TtsAction,
  TtsPlaybackState,
} from '../shared/messages';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  sanitizeSettings,
  SPEECH_RATE_MAX,
  SPEECH_RATE_MIN,
  STORAGE_KEY,
} from '../shared/settings';
import { destroyReadingGuide, syncReadingGuide } from './readingGuide';

const INIT_FLAG = '__dyslexiReadContentInitialized';
const STYLE_ELEMENT_ID = 'dyslexiread-style';
const TRACKED_ATTR = 'data-dyslexiread';
const ACTIVE_ATTR = 'data-dyslexiread-active';

const TINT_COLORS: Record<Exclude<PageTint, 'default'>, string> = {
  cream: '#fff4dc',
  blue: '#eaf3ff',
  mint: '#eaf7ed',
};

const ARTICLE_CONTAINERS =
  'main, article, [role="main"], .mw-parser-output, .post-content, .entry-content, .article-content, .markdown-body';
const TINT_CONTAINERS =
  'main, article, [role="main"], .mw-page-container, #content, .mw-parser-output, .post-content, .entry-content, .article-content, .markdown-body';
const READABLE_TEXT =
  'p, li, blockquote, figcaption, dd, dt, h1, h2, h3, h4, h5, h6';
const EXCLUDED_ANCESTORS =
  'nav, header, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"], [role="menu"], [role="menubar"], [role="toolbar"], button, input, select, textarea, label, code, pre, svg, [class*="icon"]';
const EXCLUDED_SELF =
  'button, input, select, textarea, label, option, [role="button"], [role="tab"], [role="menuitem"], code, pre, kbd, samp, svg, [class*="icon"]';

let currentUtterance: SpeechSynthesisUtterance | null = null;

function isSpeechSupported(): boolean {
  return (
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function getTtsState(): TtsPlaybackState {
  if (!isSpeechSupported()) return 'unavailable';
  if (window.speechSynthesis.paused) return 'paused';
  if (window.speechSynthesis.speaking) return 'playing';
  return 'idle';
}

function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  currentUtterance = null;
  window.speechSynthesis.cancel();
}

function clampSpeechRate(rate?: number): number {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) {
    return DEFAULT_SETTINGS.speechRate;
  }
  const clamped = Math.min(SPEECH_RATE_MAX, Math.max(SPEECH_RATE_MIN, rate));
  return Math.round(clamped * 10) / 10;
}

function handleTtsControl(
  action: TtsAction,
  rate?: number
): ExtensionResponse {
  if (!isSpeechSupported()) {
    return {
      ok: false,
      message: 'Speech synthesis is unavailable in this browser.',
      ttsState: 'unavailable',
    };
  }

  const synth = window.speechSynthesis;

  if (action === 'GET_STATE') {
    return {
      ok: true,
      message: 'TTS ready',
      ttsState: getTtsState(),
    };
  }

  if (action === 'STOP') {
    stopSpeech();
    return {
      ok: true,
      message: 'Speech stopped',
      ttsState: 'idle',
    };
  }

  if (action === 'PAUSE') {
    if (synth.speaking && !synth.paused) {
      synth.pause();
      return {
        ok: true,
        message: 'Speech paused',
        ttsState: 'paused',
      };
    }
    return {
      ok: true,
      message: 'Nothing is currently playing.',
      ttsState: getTtsState(),
    };
  }

  if (action === 'RESUME') {
    if (synth.paused) {
      synth.resume();
      return {
        ok: true,
        message: 'Speech resumed',
        ttsState: 'playing',
      };
    }
    return {
      ok: true,
      message: 'No paused speech to resume.',
      ttsState: getTtsState(),
    };
  }

  // action === 'PLAY'
  const selectedText = window.getSelection()?.toString().trim() ?? '';
  if (!selectedText) {
    return {
      ok: false,
      message: 'Select text on the page to read aloud.',
      ttsState: getTtsState(),
    };
  }

  // Prevent overlapping utterances before starting a new one.
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(selectedText);
  utterance.rate = clampSpeechRate(rate);
  utterance.onend = () => {
    if (currentUtterance === utterance) {
      currentUtterance = null;
    }
  };
  utterance.onerror = () => {
    if (currentUtterance === utterance) {
      currentUtterance = null;
    }
  };

  currentUtterance = utterance;
  synth.speak(utterance);

  return {
    ok: true,
    message: 'Reading selected text...',
    ttsState: 'playing',
  };
}

function buildSpacingCss(settings: DyslexiReadSettings): string {
  const rootSelector = `:root[${ACTIVE_ATTR}="true"]`;
  const articleTarget = `${rootSelector} :is(${ARTICLE_CONTAINERS}) :is(${READABLE_TEXT}):not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;
  const bodyFallbackTarget = `${rootSelector} body :is(p, blockquote, figcaption):not(:is(${EXCLUDED_ANCESTORS}) *):not(${EXCLUDED_SELF})`;

  return `
${rootSelector} {
  --dyslexiread-line-height: ${settings.lineSpacing};
  --dyslexiread-letter-spacing: ${settings.letterSpacing}px;
}

${articleTarget},
${bodyFallbackTarget} {
  line-height: var(--dyslexiread-line-height) !important;
  letter-spacing: var(--dyslexiread-letter-spacing) !important;
}
`.trim();
}

function buildTintCss(pageTint: PageTint): string {
  if (pageTint === 'default' || !(pageTint in TINT_COLORS)) {
    return '';
  }

  const tintHex = TINT_COLORS[pageTint];
  const rootSelector = `:root[${ACTIVE_ATTR}="true"]`;

  return `
${rootSelector} {
  --dyslexiread-page-tint: ${tintHex};
}

${rootSelector},
${rootSelector} body,
${rootSelector} :is(${TINT_CONTAINERS}) {
  background-color: var(--dyslexiread-page-tint) !important;
}
`.trim();
}

function buildDyslexiReadCss(settings: DyslexiReadSettings): string {
  return [buildSpacingCss(settings), buildTintCss(settings.pageTint)]
    .filter(Boolean)
    .join('\n\n');
}

function removeDyslexiReadModifications(): void {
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

  if (!settings.enabled) {
    removeDyslexiReadModifications();
    return;
  }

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

  styleEl.textContent = buildDyslexiReadCss(settings);
  syncReadingGuide(settings.readingGuide, settings.readingGuideFollowMouse);
}

const globalState = window as unknown as Record<string, boolean | undefined>;

if (!globalState[INIT_FLAG]) {
  globalState[INIT_FLAG] = true;

  // Apply persisted state when the content script loads on a webpage.
  void loadSettings().then((saved) => {
    applyDyslexiReadModifications(saved);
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
        sendResponse(handleTtsControl(message.action, message.rate));
        return false;
      }

      return false;
    }
  );
}
