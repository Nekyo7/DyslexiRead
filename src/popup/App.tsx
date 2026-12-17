import { useEffect, useRef, useState } from 'react';
import type {
  ContrastPreset,
  DyslexiReadSettings,
  FontFamilyOption,
  GuideColor,
  PageTint,
  TextColorOption,
  TtsAction,
  TtsPlaybackState,
  TtsSource,
} from '../shared/messages';
import {
  applyReadingProfile,
  DEFAULT_SETTINGS,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  GUIDE_HEIGHT_MAX,
  GUIDE_HEIGHT_MIN,
  GUIDE_OPACITY_MAX,
  GUIDE_OPACITY_MIN,
  LETTER_SPACING_MAX,
  LETTER_SPACING_MIN,
  LINE_SPACING_MAX,
  LINE_SPACING_MIN,
  loadSettings,
  type PresetProfileId,
  resetSettings,
  sanitizeSettings,
  saveSettings,
  SPEECH_RATE_MAX,
  SPEECH_RATE_MIN,
  STORAGE_KEY,
  WORD_SPACING_MAX,
  WORD_SPACING_MIN,
} from '../shared/settings';
import { sendMessageToActiveTab } from './messaging';

type TintOption = {
  id: PageTint;
  label: string;
  color: string;
};

type ConnectionStatus = {
  state: 'checking' | 'connected' | 'error';
  text: string;
};

const PROFILE_OPTIONS: { id: PresetProfileId; label: string }[] = [
  { id: 'comfortable', label: 'Comfortable' },
  { id: 'high-contrast', label: 'High Contrast' },
  { id: 'focus', label: 'Focus' },
];

const TINT_OPTIONS: TintOption[] = [
  { id: 'default', label: 'Original', color: '#ffffff' },
  { id: 'cream', label: 'Cream', color: '#fff4dc' },
  { id: 'blue', label: 'Light Blue', color: '#eaf3ff' },
  { id: 'mint', label: 'Light Green', color: '#eaf7ed' },
];

const FONT_OPTIONS: { id: FontFamilyOption; label: string }[] = [
  { id: 'default', label: 'Original' },
  { id: 'opendyslexic', label: 'OpenDyslexic' },
  { id: 'arial', label: 'Arial' },
  { id: 'verdana', label: 'Verdana' },
  { id: 'calibri', label: 'Calibri' },
];

const TEXT_COLOR_OPTIONS: { id: TextColorOption; label: string }[] = [
  { id: 'default', label: 'Original' },
  { id: 'charcoal', label: 'Charcoal' },
  { id: 'navy', label: 'Deep Navy' },
  { id: 'sepia', label: 'Warm Brown' },
  { id: 'light', label: 'Off-White' },
];

const CONTRAST_OPTIONS: { id: ContrastPreset; label: string }[] = [
  { id: 'default', label: 'Original' },
  { id: 'soft', label: 'Soft' },
  { id: 'high-light', label: 'High (Light)' },
  { id: 'high-dark', label: 'High (Dark)' },
];

const GUIDE_COLOR_OPTIONS: { id: GuideColor; label: string; color: string }[] =
  [
    { id: 'amber', label: 'Warm amber', color: '#fef08a' },
    { id: 'blue', label: 'Soft blue', color: '#bfdbfe' },
    { id: 'mint', label: 'Soft mint', color: '#bbf7d0' },
    { id: 'rose', label: 'Soft rose', color: '#fecdd3' },
  ];

const TTS_SOURCE_OPTIONS: { id: TtsSource; label: string }[] = [
  { id: 'selection', label: 'Selected text' },
  { id: 'article', label: 'Main article' },
  { id: 'page', label: 'Whole page' },
];

const TTS_LABELS: Record<TtsPlaybackState, string> = {
  idle: 'Idle',
  playing: 'Playing',
  paused: 'Paused',
  unavailable: 'Unavailable',
};

function App() {
  const [settings, setSettings] = useState<DyslexiReadSettings>(() => ({
    ...DEFAULT_SETTINGS,
  }));
  const [status, setStatus] = useState<ConnectionStatus>({
    state: 'checking',
    text: 'Checking page access...',
  });
  const [ttsState, setTtsState] = useState<TtsPlaybackState>('idle');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const rateDebounceRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rateDebounceRef.current !== null) {
        window.clearTimeout(rateDebounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window.speechSynthesis === 'undefined') return;

    const refreshVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
      }
    };

    refreshVoices();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);

    return () => {
      window.speechSynthesis.removeEventListener(
        'voiceschanged',
        refreshVoices
      );
    };
  }, []);

  const syncToPage = (next: DyslexiReadSettings) => {
    void sendMessageToActiveTab({
      type: 'APPLY_SETTINGS',
      payload: next,
    }).then((res) => {
      setStatus({
        state: res.ok ? 'connected' : 'error',
        text: res.message,
      });
      if (res.ttsState) {
        setTtsState(res.ttsState);
      }
    });
  };

  useEffect(() => {
    let active = true;

    void loadSettings().then((initialSettings) => {
      if (!active) return;
      setSettings(initialSettings);

      void sendMessageToActiveTab({
        type: 'APPLY_SETTINGS',
        payload: initialSettings,
      }).then((res) => {
        if (!active) return;
        setStatus({
          state: res.ok ? 'connected' : 'error',
          text: res.message,
        });
        if (res.ttsState) {
          setTtsState(res.ttsState);
        }
      });
    });

    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string
    ) => {
      if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
      setSettings(sanitizeSettings(changes[STORAGE_KEY].newValue));
    };

    chrome.storage.onChanged.addListener(handleStorageChange);

    return () => {
      active = false;
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  // Poll playback state while speaking/paused so UI updates when speech finishes.
  useEffect(() => {
    if (ttsState !== 'playing' && ttsState !== 'paused') return;

    const timer = window.setInterval(() => {
      void sendMessageToActiveTab({
        type: 'TTS_CONTROL',
        action: 'GET_STATE',
      }).then((res) => {
        if (res.ttsState) {
          setTtsState(res.ttsState);
        }
      });
    }, 500);

    return () => {
      window.clearInterval(timer);
    };
  }, [ttsState]);

  const updateSettings = (
    next: DyslexiReadSettings,
    markCustom = true
  ) => {
    const clean = sanitizeSettings(
      markCustom ? { ...next, activeProfile: 'custom' } : next
    );
    setSettings(clean);
    void saveSettings(clean);
    syncToPage(clean);
  };

  const handleSelectProfile = (profileId: PresetProfileId) => {
    const next = applyReadingProfile(settings, profileId);
    setSettings(next);
    void saveSettings(next);
    syncToPage(next);
  };

  const handleReset = () => {
    void resetSettings().then((defaults) => {
      setSettings(defaults);
      syncToPage(defaults);
    });
  };

  const handleRadioKeyDown = <T extends string>(
    event: React.KeyboardEvent<HTMLButtonElement>,
    options: readonly { id: T }[],
    currentId: T,
    onSelect: (id: T) => void
  ) => {
    const index = options.findIndex((o) => o.id === currentId);
    if (index === -1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    onSelect(options[nextIndex].id);

    const group = event.currentTarget.parentElement;
    const buttons = group?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[nextIndex]?.focus();
  };

  const handleTtsAction = (action: TtsAction) => {
    if (action === 'STOP' && rateDebounceRef.current !== null) {
      window.clearTimeout(rateDebounceRef.current);
      rateDebounceRef.current = null;
    }

    void sendMessageToActiveTab({
      type: 'TTS_CONTROL',
      action,
      rate: settings.speechRate,
      source: settings.ttsSource,
      voiceUri: settings.speechVoiceUri,
    }).then((res) => {
      setStatus({
        state: res.ok ? 'connected' : 'error',
        text: res.message,
      });
      if (res.ttsState) {
        setTtsState(res.ttsState);
      }
    });
  };

  const handleSpeechRateChange = (nextRate: number) => {
    updateSettings({
      ...settings,
      speechRate: nextRate,
    });

    if (rateDebounceRef.current !== null) {
      window.clearTimeout(rateDebounceRef.current);
      rateDebounceRef.current = null;
    }

    if (ttsState !== 'playing' && ttsState !== 'paused') {
      return;
    }

    rateDebounceRef.current = window.setTimeout(() => {
      rateDebounceRef.current = null;
      void sendMessageToActiveTab({
        type: 'TTS_CONTROL',
        action: 'SET_RATE',
        rate: nextRate,
      }).then((res) => {
        if (res.ttsState) {
          setTtsState(res.ttsState);
        }
        if (!res.ok) {
          setStatus({
            state: 'error',
            text: res.message,
          });
        }
      });
    }, 120);
  };

  const {
    enabled,
    activeProfile,
    fontFamily,
    fontSize,
    lineSpacing,
    letterSpacing,
    wordSpacing,
    pageTint,
    textColor,
    contrastPreset,
    readingGuide,
    readingGuideFollowMouse,
    readingGuideHeight,
    readingGuideColor,
    readingGuideOpacity,
    ttsSource,
    speechVoiceUri,
    speechRate,
  } = settings;

  const ttsDisabled = !enabled || ttsState === 'unavailable';

  return (
    <div className="popup">
      <header className="popup-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path
                d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Zm16 0A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2V5.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <h1 className="brand-title">DyslexiRead</h1>
            <p className="brand-subtitle">Calm reading assistant</p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Toggle DyslexiRead extension"
          className={`power-toggle ${enabled ? 'is-on' : 'is-off'}`}
          onClick={() =>
            updateSettings({ ...settings, enabled: !enabled }, false)
          }
        >
          <span className="power-dot" aria-hidden="true" />
          <span>{enabled ? 'ON' : 'OFF'}</span>
        </button>
      </header>

      <div
        role="status"
        aria-live="polite"
        className={`status-banner is-${status.state}`}
      >
        <span className="status-dot" aria-hidden="true" />
        <span>{status.text}</span>
      </div>

      <section className="profile-section" aria-label="Reading profiles">
        <div className="profile-bar" role="group" aria-label="Reading profiles">
          {PROFILE_OPTIONS.map((profile) => {
            const isActive = activeProfile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                aria-pressed={isActive}
                className={`profile-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => handleSelectProfile(profile.id)}
              >
                {profile.label}
              </button>
            );
          })}
        </div>
      </section>

      <div
        className={`controls-stack ${enabled ? '' : 'is-paused'}`}
        aria-disabled={!enabled}
      >
        <section className="card" aria-labelledby="spacing-heading">
          <h2 id="spacing-heading" className="section-title">
            Typography &amp; Spacing
          </h2>

          <div className="two-col">
            <div className="slider-group">
              <label htmlFor="font-family" className="control-label">
                Font
              </label>
              <select
                id="font-family"
                className="font-select"
                value={fontFamily}
                disabled={!enabled}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    fontFamily: e.target.value as FontFamilyOption,
                  })
                }
              >
                {FONT_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="slider-group">
              <div className="control-row">
                <label htmlFor="font-size" className="control-label">
                  Size
                </label>
                <span className="control-value">{fontSize} px</span>
              </div>
              <input
                id="font-size"
                type="range"
                min={FONT_SIZE_MIN}
                max={FONT_SIZE_MAX}
                step={1}
                value={fontSize}
                disabled={!enabled}
                aria-valuetext={`${fontSize} pixels`}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    fontSize: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <div className="slider-group">
            <div className="control-row">
              <label htmlFor="line-spacing" className="control-label">
                Line Spacing
              </label>
              <span className="control-value">{lineSpacing.toFixed(1)}×</span>
            </div>
            <input
              id="line-spacing"
              type="range"
              min={LINE_SPACING_MIN}
              max={LINE_SPACING_MAX}
              step={0.1}
              value={lineSpacing}
              disabled={!enabled}
              aria-valuetext={`${lineSpacing.toFixed(1)} times`}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  lineSpacing: Number(e.target.value),
                })
              }
            />
          </div>

          <div className="two-col">
            <div className="slider-group">
              <div className="control-row">
                <label htmlFor="letter-spacing" className="control-label">
                  Letter
                </label>
                <span className="control-value">
                  {letterSpacing.toFixed(1)} px
                </span>
              </div>
              <input
                id="letter-spacing"
                type="range"
                min={LETTER_SPACING_MIN}
                max={LETTER_SPACING_MAX}
                step={0.1}
                value={letterSpacing}
                disabled={!enabled}
                aria-label="Letter Spacing"
                aria-valuetext={`${letterSpacing.toFixed(1)} pixels`}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    letterSpacing: Number(e.target.value),
                  })
                }
              />
            </div>

            <div className="slider-group">
              <div className="control-row">
                <label htmlFor="word-spacing" className="control-label">
                  Word
                </label>
                <span className="control-value">
                  {wordSpacing.toFixed(1)} px
                </span>
              </div>
              <input
                id="word-spacing"
                type="range"
                min={WORD_SPACING_MIN}
                max={WORD_SPACING_MAX}
                step={0.5}
                value={wordSpacing}
                disabled={!enabled}
                aria-label="Word Spacing"
                aria-valuetext={`${wordSpacing.toFixed(1)} pixels`}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wordSpacing: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>
        </section>

        <section className="card" aria-labelledby="tint-heading">
          <div className="control-row">
            <h2 id="tint-heading" className="section-title">
              Colours &amp; Contrast
            </h2>
            <span className="control-value">
              {TINT_OPTIONS.find((t) => t.id === pageTint)?.label}
            </span>
          </div>

          <div
            className="tint-group"
            role="radiogroup"
            aria-label="Page tint"
          >
            {TINT_OPTIONS.map((option) => {
              const selected = pageTint === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={option.label}
                  tabIndex={selected ? 0 : -1}
                  disabled={!enabled || contrastPreset !== 'default'}
                  className={`tint-swatch ${selected ? 'is-selected' : ''}`}
                  style={{ backgroundColor: option.color }}
                  onClick={() =>
                    updateSettings({ ...settings, pageTint: option.id })
                  }
                  onKeyDown={(e) =>
                    handleRadioKeyDown(e, TINT_OPTIONS, pageTint, (id) =>
                      updateSettings({ ...settings, pageTint: id })
                    )
                  }
                >
                  {selected && (
                    <span className="swatch-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="two-col">
            <div className="slider-group">
              <label htmlFor="text-color" className="control-hint">
                Text colour
              </label>
              <select
                id="text-color"
                className="font-select"
                value={textColor}
                disabled={!enabled}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    textColor: e.target.value as TextColorOption,
                  })
                }
              >
                {TEXT_COLOR_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="slider-group">
              <label htmlFor="contrast-preset" className="control-hint">
                Contrast
              </label>
              <select
                id="contrast-preset"
                className="font-select"
                value={contrastPreset}
                disabled={!enabled}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    contrastPreset: e.target.value as ContrastPreset,
                  })
                }
              >
                {CONTRAST_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="card" aria-labelledby="tools-heading">
          <h2 id="tools-heading" className="section-title">
            Reading Tools
          </h2>

          <div className="switch-row">
            <div className="switch-text">
              <span id="guide-label" className="control-label">
                Reading Guide
              </span>
              <span className="control-hint">Highlight current line</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={readingGuide}
              aria-labelledby="guide-label"
              disabled={!enabled}
              className={`switch ${readingGuide ? 'is-checked' : ''}`}
              onClick={() =>
                updateSettings({ ...settings, readingGuide: !readingGuide })
              }
            >
              <span className="switch-thumb" aria-hidden="true" />
            </button>
          </div>

          {readingGuide && (
            <div className="guide-options">
              <label className="sub-check">
                <input
                  type="checkbox"
                  checked={readingGuideFollowMouse}
                  disabled={!enabled}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      readingGuideFollowMouse: e.target.checked,
                    })
                  }
                />
                <span>Follow mouse vertically (or drag handle)</span>
              </label>

              <div className="two-col">
                <div className="slider-group">
                  <div className="control-row">
                    <label htmlFor="guide-height" className="control-hint">
                      Guide height
                    </label>
                    <span className="control-value">
                      {readingGuideHeight} px
                    </span>
                  </div>
                  <input
                    id="guide-height"
                    type="range"
                    min={GUIDE_HEIGHT_MIN}
                    max={GUIDE_HEIGHT_MAX}
                    step={4}
                    value={readingGuideHeight}
                    disabled={!enabled}
                    aria-valuetext={`${readingGuideHeight} pixels`}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        readingGuideHeight: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="slider-group">
                  <div className="control-row">
                    <label htmlFor="guide-opacity" className="control-hint">
                      Guide opacity
                    </label>
                    <span className="control-value">
                      {Math.round(readingGuideOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    id="guide-opacity"
                    type="range"
                    min={GUIDE_OPACITY_MIN}
                    max={GUIDE_OPACITY_MAX}
                    step={0.02}
                    value={readingGuideOpacity}
                    disabled={!enabled}
                    aria-valuetext={`${Math.round(readingGuideOpacity * 100)} percent`}
                    onChange={(e) =>
                      updateSettings({
                        ...settings,
                        readingGuideOpacity: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="control-row">
                <span id="guide-color-label" className="control-hint">
                  Guide colour
                </span>
                <div
                  className="mini-swatches"
                  role="radiogroup"
                  aria-labelledby="guide-color-label"
                >
                  {GUIDE_COLOR_OPTIONS.map((option) => {
                    const selected = readingGuideColor === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={option.label}
                        tabIndex={selected ? 0 : -1}
                        disabled={!enabled}
                        className={`mini-swatch ${selected ? 'is-selected' : ''}`}
                        style={{ backgroundColor: option.color }}
                        onClick={() =>
                          updateSettings({
                            ...settings,
                            readingGuideColor: option.id,
                          })
                        }
                        onKeyDown={(e) =>
                          handleRadioKeyDown(
                            e,
                            GUIDE_COLOR_OPTIONS,
                            readingGuideColor,
                            (id) =>
                              updateSettings({
                                ...settings,
                                readingGuideColor: id,
                              })
                          )
                        }
                      >
                        {selected && <span aria-hidden="true">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="tts-section">
            <div className="control-row">
              <span className="control-label">Text-to-Speech</span>
              <span
                className={`tts-badge is-${ttsState}`}
                aria-label={`Speech status: ${TTS_LABELS[ttsState]}`}
              >
                {TTS_LABELS[ttsState]}
              </span>
            </div>

            <div className="two-col">
              <div className="slider-group">
                <label htmlFor="tts-source" className="control-hint">
                  Read
                </label>
                <select
                  id="tts-source"
                  className="font-select"
                  value={ttsSource}
                  disabled={ttsDisabled}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      ttsSource: e.target.value as TtsSource,
                    })
                  }
                >
                  {TTS_SOURCE_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="slider-group">
                <label htmlFor="tts-voice" className="control-hint">
                  Voice
                </label>
                <select
                  id="tts-voice"
                  className="font-select"
                  value={speechVoiceUri}
                  disabled={ttsDisabled}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      speechVoiceUri: e.target.value,
                    })
                  }
                >
                  <option value="">Default voice</option>
                  {voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="tts-controls" role="group" aria-label="Speech playback">
              <button
                type="button"
                className="tts-btn is-primary"
                disabled={ttsDisabled}
                onClick={() => handleTtsAction('PLAY')}
              >
                Play
              </button>
              <button
                type="button"
                className="tts-btn"
                disabled={ttsDisabled || ttsState !== 'playing'}
                onClick={() => handleTtsAction('PAUSE')}
              >
                Pause
              </button>
              <button
                type="button"
                className="tts-btn"
                disabled={ttsDisabled || ttsState !== 'paused'}
                onClick={() => handleTtsAction('RESUME')}
              >
                Resume
              </button>
              <button
                type="button"
                className="tts-btn"
                disabled={
                  ttsDisabled || (ttsState !== 'playing' && ttsState !== 'paused')
                }
                onClick={() => handleTtsAction('STOP')}
              >
                Stop
              </button>
            </div>

            <div className="slider-group">
              <div className="control-row">
                <label htmlFor="speech-rate" className="control-hint">
                  Speech speed
                </label>
                <span className="control-value">{speechRate.toFixed(1)}×</span>
              </div>
              <input
                id="speech-rate"
                type="range"
                min={SPEECH_RATE_MIN}
                max={SPEECH_RATE_MAX}
                step={0.1}
                value={speechRate}
                disabled={ttsDisabled}
                aria-valuetext={`${speechRate.toFixed(1)} times`}
                onChange={(e) => handleSpeechRateChange(Number(e.target.value))}
              />
            </div>
          </div>
        </section>
      </div>

      <footer className="popup-footer">
        <button type="button" className="reset-btn" onClick={handleReset}>
          Reset Settings
        </button>
      </footer>
    </div>
  );
}

export default App;
