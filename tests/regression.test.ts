import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyReadingProfile,
  DEFAULT_SETTINGS,
  sanitizeSettings,
} from '../src/shared/settings.ts';
import { isSupportedPageUrl } from '../src/shared/messaging.ts';

test('sanitizeSettings falls back safely on invalid or missing values', () => {
  assert.deepEqual(sanitizeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(sanitizeSettings('corrupted'), DEFAULT_SETTINGS);

  const sanitized = sanitizeSettings({
    enabled: 'yes',
    activeProfile: 'unknown-profile',
    fontFamily: 'comic-sans',
    fontSize: 999,
    lineSpacing: 0.2,
    letterSpacing: Number.NaN,
    wordSpacing: -5,
    pageTint: 'purple',
    textColor: 'neon',
    contrastPreset: 'ultra',
    readingGuideHeight: 500,
    readingGuideOpacity: 0.99,
    speechRate: 10,
  });

  assert.equal(sanitized.enabled, DEFAULT_SETTINGS.enabled);
  assert.equal(sanitized.activeProfile, 'custom');
  assert.equal(sanitized.fontFamily, 'default');
  assert.equal(sanitized.fontSize, 26);
  assert.equal(sanitized.lineSpacing, 1.0);
  assert.equal(sanitized.letterSpacing, DEFAULT_SETTINGS.letterSpacing);
  assert.equal(sanitized.wordSpacing, 0);
  assert.equal(sanitized.pageTint, 'default');
  assert.equal(sanitized.textColor, 'default');
  assert.equal(sanitized.contrastPreset, 'default');
  assert.equal(sanitized.readingGuideHeight, 96);
  assert.equal(sanitized.readingGuideOpacity, 0.35);
  assert.equal(sanitized.speechRate, 2.0);

  const openDyslexic = sanitizeSettings({ fontFamily: 'opendyslexic' });
  assert.equal(openDyslexic.fontFamily, 'opendyslexic');
});

test('applyReadingProfile applies preset without overwriting TTS or follow-mouse settings', () => {
  const userCustom = {
    ...DEFAULT_SETTINGS,
    ttsSource: 'article' as const,
    speechVoiceUri: 'Microsoft Aria',
    speechRate: 1.4,
    readingGuideFollowMouse: false,
  };

  const comfortable = applyReadingProfile(userCustom, 'comfortable');
  assert.equal(comfortable.enabled, true);
  assert.equal(comfortable.activeProfile, 'comfortable');
  assert.equal(comfortable.pageTint, 'cream');
  assert.equal(comfortable.ttsSource, 'article');
  assert.equal(comfortable.speechVoiceUri, 'Microsoft Aria');
  assert.equal(comfortable.speechRate, 1.4);
  assert.equal(comfortable.readingGuideFollowMouse, false);
});

test('isSupportedPageUrl blocks restricted Chrome/browser URLs and allows http/https', () => {
  assert.equal(isSupportedPageUrl(undefined).supported, false);
  assert.equal(isSupportedPageUrl('chrome://extensions').supported, false);
  assert.equal(isSupportedPageUrl('edge://settings').supported, false);
  assert.equal(isSupportedPageUrl('about:blank').supported, false);
  assert.equal(isSupportedPageUrl('file:///C:/test.html').supported, false);
  assert.equal(
    isSupportedPageUrl('https://chromewebstore.google.com/detail/xyz')
      .supported,
    false
  );
  assert.equal(
    isSupportedPageUrl('https://en.wikipedia.org/wiki/Dyslexia').supported,
    true
  );
  assert.equal(isSupportedPageUrl('http://localhost:3000/article').supported, true);
});
