import type { DyslexiReadSettings, PageTint } from './messages';

export const STORAGE_KEY = 'dyslexiread_settings';

export const LINE_SPACING_MIN = 1.0;
export const LINE_SPACING_MAX = 2.5;
export const LETTER_SPACING_MIN = 0;
export const LETTER_SPACING_MAX = 3;
export const SPEECH_RATE_MIN = 0.5;
export const SPEECH_RATE_MAX = 2.0;

const VALID_TINTS: ReadonlySet<PageTint> = new Set([
  'default',
  'cream',
  'blue',
  'mint',
]);

/**
 * Central default settings for DyslexiRead.
 *
 * - `enabled: false`: Leaves webpages untouched on fresh install and ensures
 *   "Reset Settings" restores the original page appearance.
 * - `lineSpacing: 1.6`: Comfortable baseline line height when toggled ON.
 * - `letterSpacing: 0`: Neutral letter spacing (0.0 px) by default.
 * - `pageTint: 'default'`: Original webpage background (no tint overlay).
 * - `readingGuide: false` / `textToSpeech: false`: Optional tools off by default.
 * - `readingGuideFollowMouse: true`: Reading guide tracks the cursor vertically by default.
 * - `speechRate: 1.0`: Normal Web Speech API playback speed (0.5x to 2.0x).
 */
export const DEFAULT_SETTINGS: Readonly<DyslexiReadSettings> = Object.freeze({
  enabled: false,
  lineSpacing: 1.6,
  letterSpacing: 0,
  pageTint: 'default',
  readingGuide: false,
  readingGuideFollowMouse: true,
  textToSpeech: false,
  speechRate: 1.0,
});

function sanitizeNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 10) / 10;
}

function sanitizeTint(value: unknown): PageTint {
  if (typeof value === 'string' && VALID_TINTS.has(value as PageTint)) {
    return value as PageTint;
  }
  return DEFAULT_SETTINGS.pageTint;
}

/**
 * Validates and normalizes any stored or incoming settings value,
 * falling back to DEFAULT_SETTINGS for missing or invalid fields.
 */
export function sanitizeSettings(raw: unknown): DyslexiReadSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  const record = raw as Record<string, unknown>;

  return {
    enabled:
      typeof record.enabled === 'boolean'
        ? record.enabled
        : DEFAULT_SETTINGS.enabled,
    lineSpacing: sanitizeNumber(
      record.lineSpacing,
      LINE_SPACING_MIN,
      LINE_SPACING_MAX,
      DEFAULT_SETTINGS.lineSpacing
    ),
    letterSpacing: sanitizeNumber(
      record.letterSpacing,
      LETTER_SPACING_MIN,
      LETTER_SPACING_MAX,
      DEFAULT_SETTINGS.letterSpacing
    ),
    pageTint: sanitizeTint(record.pageTint),
    readingGuide:
      typeof record.readingGuide === 'boolean'
        ? record.readingGuide
        : DEFAULT_SETTINGS.readingGuide,
    readingGuideFollowMouse:
      typeof record.readingGuideFollowMouse === 'boolean'
        ? record.readingGuideFollowMouse
        : DEFAULT_SETTINGS.readingGuideFollowMouse,
    textToSpeech:
      typeof record.textToSpeech === 'boolean'
        ? record.textToSpeech
        : DEFAULT_SETTINGS.textToSpeech,
    speechRate: sanitizeNumber(
      record.speechRate,
      SPEECH_RATE_MIN,
      SPEECH_RATE_MAX,
      DEFAULT_SETTINGS.speechRate
    ),
  };
}

export async function loadSettings(): Promise<DyslexiReadSettings> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return sanitizeSettings(result[STORAGE_KEY]);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(
  settings: DyslexiReadSettings
): Promise<DyslexiReadSettings> {
  const clean = sanitizeSettings(settings);
  await chrome.storage.local.set({ [STORAGE_KEY]: clean });
  return clean;
}

export async function resetSettings(): Promise<DyslexiReadSettings> {
  const defaults = { ...DEFAULT_SETTINGS };
  await chrome.storage.local.set({ [STORAGE_KEY]: defaults });
  return defaults;
}
