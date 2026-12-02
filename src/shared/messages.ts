export type PageTint = 'default' | 'cream' | 'blue' | 'mint';

export type TtsPlaybackState = 'idle' | 'playing' | 'paused' | 'unavailable';

export type TtsAction = 'PLAY' | 'PAUSE' | 'RESUME' | 'STOP' | 'GET_STATE';

export interface DyslexiReadSettings {
  enabled: boolean;
  lineSpacing: number;
  letterSpacing: number;
  pageTint: PageTint;
  readingGuide: boolean;
  readingGuideFollowMouse: boolean;
  textToSpeech: boolean;
  speechRate: number;
}

export type ExtensionMessage =
  | { type: 'PING' }
  | { type: 'APPLY_SETTINGS'; payload: DyslexiReadSettings }
  | { type: 'TTS_CONTROL'; action: TtsAction; rate?: number };

export interface ExtensionResponse {
  ok: boolean;
  message: string;
  receivedSettings?: DyslexiReadSettings;
  ttsState?: TtsPlaybackState;
}
