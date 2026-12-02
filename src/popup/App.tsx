import { useEffect, useState } from 'react';
import type {
  DyslexiReadSettings,
  PageTint,
  TtsAction,
  TtsPlaybackState,
} from '../shared/messages';
import {
  DEFAULT_SETTINGS,
  LETTER_SPACING_MAX,
  LETTER_SPACING_MIN,
  LINE_SPACING_MAX,
  LINE_SPACING_MIN,
  loadSettings,
  resetSettings,
  saveSettings,
  SPEECH_RATE_MAX,
  SPEECH_RATE_MIN,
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

const TINT_OPTIONS: TintOption[] = [
  { id: 'default', label: 'Original', color: '#ffffff' },
  { id: 'cream', label: 'Cream', color: '#fff4dc' },
  { id: 'blue', label: 'Light Blue', color: '#eaf3ff' },
  { id: 'mint', label: 'Light Green', color: '#eaf7ed' },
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

    return () => {
      active = false;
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

  const updateSettings = (next: DyslexiReadSettings) => {
    setSettings(next);
    void saveSettings(next).then((saved) => {
      syncToPage(saved);
    });
  };

  const handleReset = () => {
    void resetSettings().then((defaults) => {
      setSettings(defaults);
      syncToPage(defaults);
    });
  };

  const handleTtsAction = (action: TtsAction) => {
    void sendMessageToActiveTab({
      type: 'TTS_CONTROL',
      action,
      rate: settings.speechRate,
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

  const {
    enabled,
    lineSpacing,
    letterSpacing,
    pageTint,
    readingGuide,
    readingGuideFollowMouse,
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
          onClick={() => updateSettings({ ...settings, enabled: !enabled })}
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

      <div
        className={`controls-stack ${enabled ? '' : 'is-paused'}`}
        aria-disabled={!enabled}
      >
        <section className="card" aria-labelledby="spacing-heading">
          <h2 id="spacing-heading" className="section-title">
            Text Spacing
          </h2>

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
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  lineSpacing: Number(e.target.value),
                })
              }
            />
          </div>

          <div className="slider-group">
            <div className="control-row">
              <label htmlFor="letter-spacing" className="control-label">
                Letter Spacing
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
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  letterSpacing: Number(e.target.value),
                })
              }
            />
          </div>
        </section>

        <section className="card" aria-labelledby="tint-heading">
          <div className="control-row">
            <h2 id="tint-heading" className="section-title">
              Page Tint
            </h2>
            <span className="control-value">
              {TINT_OPTIONS.find((t) => t.id === pageTint)?.label}
            </span>
          </div>

          <div
            className="tint-group"
            role="radiogroup"
            aria-labelledby="tint-heading"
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
                  disabled={!enabled}
                  className={`tint-swatch ${selected ? 'is-selected' : ''}`}
                  style={{ backgroundColor: option.color }}
                  onClick={() =>
                    updateSettings({ ...settings, pageTint: option.id })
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

          <label className="sub-check">
            <input
              type="checkbox"
              checked={readingGuideFollowMouse}
              disabled={!enabled || !readingGuide}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  readingGuideFollowMouse: e.target.checked,
                })
              }
            />
            <span>Follow mouse vertically (or drag handle)</span>
          </label>

          <div className="tts-section">
            <div className="control-row">
              <span className="control-label">Text-to-Speech</span>
              <span className={`tts-badge is-${ttsState}`}>
                {TTS_LABELS[ttsState]}
              </span>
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
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    speechRate: Number(e.target.value),
                  })
                }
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
