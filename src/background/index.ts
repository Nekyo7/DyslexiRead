import { sendMessageToActiveTab } from '../shared/messaging';
import { loadSettings, saveSettings } from '../shared/settings';

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.info('DyslexiRead extension installed.');
  }
});

async function handleToggleExtension(): Promise<void> {
  const current = await loadSettings();
  const next = await saveSettings({ ...current, enabled: !current.enabled });
  await sendMessageToActiveTab({ type: 'APPLY_SETTINGS', payload: next });
}

async function handleToggleReadingGuide(): Promise<void> {
  const current = await loadSettings();
  const nextReadingGuide = !current.readingGuide;
  const next = await saveSettings({
    ...current,
    enabled: nextReadingGuide ? true : current.enabled,
    readingGuide: nextReadingGuide,
  });
  await sendMessageToActiveTab({ type: 'APPLY_SETTINGS', payload: next });
}

async function handleToggleTts(): Promise<void> {
  const stateResponse = await sendMessageToActiveTab({
    type: 'TTS_CONTROL',
    action: 'GET_STATE',
  });

  if (!stateResponse.ok) return;

  if (
    stateResponse.ttsState === 'playing' ||
    stateResponse.ttsState === 'paused'
  ) {
    await sendMessageToActiveTab({ type: 'TTS_CONTROL', action: 'STOP' });
    return;
  }

  const settings = await loadSettings();
  await sendMessageToActiveTab({
    type: 'TTS_CONTROL',
    action: 'PLAY',
    rate: settings.speechRate,
    source: settings.ttsSource,
    voiceUri: settings.speechVoiceUri,
  });
}

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-extension') {
    void handleToggleExtension();
    return;
  }

  if (command === 'toggle-reading-guide') {
    void handleToggleReadingGuide();
    return;
  }

  if (command === 'toggle-tts') {
    void handleToggleTts();
  }
});
