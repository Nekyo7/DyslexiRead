export type PageTint = 'default' | 'cream' | 'blue' | 'mint';

export type ReadingProfile =
  | 'custom'
  | 'comfortable'
  | 'high-contrast'
  | 'focus';

export type TextColorOption = 'default' | 'charcoal' | 'navy' | 'sepia' | 'light';

export type ContrastPreset = 'default' | 'soft' | 'high-light' | 'high-dark';

export type GuideColor = 'amber' | 'blue' | 'mint' | 'rose';

export type FontFamilyOption =
  | 'default'
  | 'opendyslexic'
  | 'arial'
  | 'verdana'
  | 'calibri';

export type TtsPlaybackState = 'idle' | 'playing' | 'paused' | 'unavailable';

export type TtsAction =
  | 'PLAY'
  | 'PAUSE'
  | 'RESUME'
  | 'STOP'
  | 'SET_RATE'
  | 'GET_STATE';

export type TtsSource = 'selection' | 'article' | 'page';

export interface DyslexiReadSettings {
  enabled: boolean;
  activeProfile: ReadingProfile;
  fontFamily: FontFamilyOption;
  fontSize: number;
  lineSpacing: number;
  letterSpacing: number;
  wordSpacing: number;
  pageTint: PageTint;
  textColor: TextColorOption;
  contrastPreset: ContrastPreset;
  readingGuide: boolean;
  readingGuideFollowMouse: boolean;
  readingGuideHeight: number;
  readingGuideColor: GuideColor;
  readingGuideOpacity: number;
  textToSpeech: boolean;
  ttsSource: TtsSource;
  speechVoiceUri: string;
  speechRate: number;
}

export type ExtensionMessage =
  | { type: 'PING' }
  | { type: 'APPLY_SETTINGS'; payload: DyslexiReadSettings }
  | {
      type: 'TTS_CONTROL';
      action: TtsAction;
      rate?: number;
      source?: TtsSource;
      voiceUri?: string;
    };

export interface ExtensionResponse {
  ok: boolean;
  message: string;
  receivedSettings?: DyslexiReadSettings;
  ttsState?: TtsPlaybackState;
}
