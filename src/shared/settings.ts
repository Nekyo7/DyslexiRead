import type {
  ContrastPreset,
  DyslexiReadSettings,
  FontFamilyOption,
  GuideColor,
  PageTint,
  ReadingProfile,
  TextColorOption,
  TtsSource,
} from './messages';

export const STORAGE_KEY = 'dyslexiread_settings';

export const FONT_SIZE_MIN = 14;
export const FONT_SIZE_MAX = 26;
export const LINE_SPACING_MIN = 1.0;
export const LINE_SPACING_MAX = 2.5;
export const LETTER_SPACING_MIN = 0;
export const LETTER_SPACING_MAX = 3;
export const WORD_SPACING_MIN = 0;
export const WORD_SPACING_MAX = 10;
export const GUIDE_HEIGHT_MIN = 28;
export const GUIDE_HEIGHT_MAX = 96;
export const GUIDE_OPACITY_MIN = 0.08;
export const GUIDE_OPACITY_MAX = 0.35;
export const SPEECH_RATE_MIN = 0.5;
export const SPEECH_RATE_MAX = 2.0;

const VALID_FONTS: ReadonlySet<FontFamilyOption> = new Set([
  'default',
  'opendyslexic',
  'arial',
  'verdana',
  'calibri',
]);

const VALID_TINTS: ReadonlySet<PageTint> = new Set([
  'default',
  'cream',
  'blue',
  'mint',
]);

const VALID_TEXT_COLORS: ReadonlySet<TextColorOption> = new Set([
  'default',
  'charcoal',
  'navy',
  'sepia',
  'light',
]);

const VALID_CONTRAST_PRESETS: ReadonlySet<ContrastPreset> = new Set([
  'default',
  'soft',
  'high-light',
  'high-dark',
]);

const VALID_PROFILES: ReadonlySet<ReadingProfile> = new Set([
  'custom',
  'comfortable',
  'high-contrast',
  'focus',
]);

export type PresetProfileId = Exclude<ReadingProfile, 'custom'>;

export const READING_PROFILES: Record<
  PresetProfileId,
  Partial<DyslexiReadSettings>
> = {
  comfortable: {
    enabled: true,
    fontFamily: 'verdana',
    fontSize: 18,
    lineSpacing: 1.8,
    letterSpacing: 0.6,
    wordSpacing: 2.0,
    pageTint: 'cream',
    textColor: 'charcoal',
    contrastPreset: 'default',
    readingGuide: false,
  },
  'high-contrast': {
    enabled: true,
    fontFamily: 'arial',
    fontSize: 18,
    lineSpacing: 1.7,
    letterSpacing: 0.5,
    wordSpacing: 1.5,
    pageTint: 'default',
    textColor: 'default',
    contrastPreset: 'high-dark',
    readingGuide: false,
  },
  focus: {
    enabled: true,
    fontFamily: 'calibri',
    fontSize: 17,
    lineSpacing: 1.8,
    letterSpacing: 0.4,
    wordSpacing: 1.5,
    pageTint: 'blue',
    textColor: 'navy',
    contrastPreset: 'default',
    readingGuide: true,
    readingGuideColor: 'blue',
    readingGuideHeight: 48,
    readingGuideOpacity: 0.16,
  },
};

const VALID_GUIDE_COLORS: ReadonlySet<GuideColor> = new Set([
  'amber',
  'blue',
  'mint',
  'rose',
]);

const VALID_TTS_SOURCES: ReadonlySet<TtsSource> = new Set([
  'selection',
  'article',
  'page',
]);

/**
 * Central default settings for DyslexiRead.
 *
 * - `enabled: false`: Leaves webpages untouched on fresh install and ensures
 *   "Reset Settings" restores the original page appearance.
 * - `fontFamily: 'default'`: Keeps the webpage's original font until changed.
 * - `fontSize: 16`: Standard 16 px readable body font size (14–26 px range).
 * - `lineSpacing: 1.6`: Comfortable baseline line height when toggled ON.
 * - `letterSpacing: 0`: Neutral letter spacing (0.0 px) by default.
 * - `wordSpacing: 0`: Neutral word spacing (0.0 px, 0–10 px range) by default.
 * - `pageTint: 'default'`: Original webpage background (no tint overlay).
 * - `textColor: 'default'`: Preserves the webpage's original text colour.
 * - `contrastPreset: 'default'`: Preserves the webpage's original contrast.
 * - `readingGuide: false` / `textToSpeech: false`: Optional tools off by default.
 * - `readingGuideFollowMouse: true`: Reading guide tracks the cursor vertically by default.
 * - `readingGuideHeight: 48`: Comfortable 48 px highlight band height (28–96 px).
 * - `readingGuideColor: 'amber'`: Soft warm amber highlight keeping text readable.
 * - `readingGuideOpacity: 0.16`: Subtle band tint (8%–35%) so text stays crisp.
 * - `ttsSource: 'selection'`: Reads selected text by default.
 * - `speechVoiceUri: ''`: Uses the browser's default speech voice.
 * - `speechRate: 1.0`: Normal Web Speech API playback speed (0.5x to 2.0x).
 */
export const DEFAULT_SETTINGS: Readonly<DyslexiReadSettings> = Object.freeze({
  enabled: false,
  activeProfile: 'custom',
  fontFamily: 'default',
  fontSize: 16,
  lineSpacing: 1.6,
  letterSpacing: 0,
  wordSpacing: 0,
  pageTint: 'default',
  textColor: 'default',
  contrastPreset: 'default',
  readingGuide: false,
  readingGuideFollowMouse: true,
  readingGuideHeight: 48,
  readingGuideColor: 'amber',
  readingGuideOpacity: 0.16,
  textToSpeech: false,
  ttsSource: 'selection',
  speechVoiceUri: '',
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

function sanitizeFont(value: unknown): FontFamilyOption {
  if (typeof value === 'string' && VALID_FONTS.has(value as FontFamilyOption)) {
    return value as FontFamilyOption;
  }
  return DEFAULT_SETTINGS.fontFamily;
}

function sanitizeTint(value: unknown): PageTint {
  if (typeof value === 'string' && VALID_TINTS.has(value as PageTint)) {
    return value as PageTint;
  }
  return DEFAULT_SETTINGS.pageTint;
}

function sanitizeTextColor(value: unknown): TextColorOption {
  if (typeof value === 'string' && VALID_TEXT_COLORS.has(value as TextColorOption)) {
    return value as TextColorOption;
  }
  return DEFAULT_SETTINGS.textColor;
}

function sanitizeContrastPreset(value: unknown): ContrastPreset {
  if (
    typeof value === 'string' &&
    VALID_CONTRAST_PRESETS.has(value as ContrastPreset)
  ) {
    return value as ContrastPreset;
  }
  return DEFAULT_SETTINGS.contrastPreset;
}

function sanitizeProfile(value: unknown): ReadingProfile {
  if (typeof value === 'string' && VALID_PROFILES.has(value as ReadingProfile)) {
    return value as ReadingProfile;
  }
  return DEFAULT_SETTINGS.activeProfile;
}

function sanitizeGuideColor(value: unknown): GuideColor {
  if (typeof value === 'string' && VALID_GUIDE_COLORS.has(value as GuideColor)) {
    return value as GuideColor;
  }
  return DEFAULT_SETTINGS.readingGuideColor;
}

function sanitizeOpacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SETTINGS.readingGuideOpacity;
  }
  const clamped = Math.min(GUIDE_OPACITY_MAX, Math.max(GUIDE_OPACITY_MIN, value));
  return Math.round(clamped * 100) / 100;
}

function sanitizeTtsSource(value: unknown): TtsSource {
  if (typeof value === 'string' && VALID_TTS_SOURCES.has(value as TtsSource)) {
    return value as TtsSource;
  }
  return DEFAULT_SETTINGS.ttsSource;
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
    activeProfile: sanitizeProfile(record.activeProfile),
    fontFamily: sanitizeFont(record.fontFamily),
    fontSize: Math.round(
      sanitizeNumber(
        record.fontSize,
        FONT_SIZE_MIN,
        FONT_SIZE_MAX,
        DEFAULT_SETTINGS.fontSize
      )
    ),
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
    wordSpacing: sanitizeNumber(
      record.wordSpacing,
      WORD_SPACING_MIN,
      WORD_SPACING_MAX,
      DEFAULT_SETTINGS.wordSpacing
    ),
    pageTint: sanitizeTint(record.pageTint),
    textColor: sanitizeTextColor(record.textColor),
    contrastPreset: sanitizeContrastPreset(record.contrastPreset),
    readingGuide:
      typeof record.readingGuide === 'boolean'
        ? record.readingGuide
        : DEFAULT_SETTINGS.readingGuide,
    readingGuideFollowMouse:
      typeof record.readingGuideFollowMouse === 'boolean'
        ? record.readingGuideFollowMouse
        : DEFAULT_SETTINGS.readingGuideFollowMouse,
    readingGuideHeight: Math.round(
      sanitizeNumber(
        record.readingGuideHeight,
        GUIDE_HEIGHT_MIN,
        GUIDE_HEIGHT_MAX,
        DEFAULT_SETTINGS.readingGuideHeight
      )
    ),
    readingGuideColor: sanitizeGuideColor(record.readingGuideColor),
    readingGuideOpacity: sanitizeOpacity(record.readingGuideOpacity),
    textToSpeech:
      typeof record.textToSpeech === 'boolean'
        ? record.textToSpeech
        : DEFAULT_SETTINGS.textToSpeech,
    ttsSource: sanitizeTtsSource(record.ttsSource),
    speechVoiceUri:
      typeof record.speechVoiceUri === 'string'
        ? record.speechVoiceUri
        : DEFAULT_SETTINGS.speechVoiceUri,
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

export function applyReadingProfile(
  current: DyslexiReadSettings,
  profileId: PresetProfileId
): DyslexiReadSettings {
  return sanitizeSettings({
    ...current,
    ...READING_PROFILES[profileId],
    activeProfile: profileId,
  });
}
