import type {
  ExtensionResponse,
  TtsAction,
  TtsPlaybackState,
  TtsSource,
} from '../shared/messages';
import {
  DEFAULT_SETTINGS,
  SPEECH_RATE_MAX,
  SPEECH_RATE_MIN,
} from '../shared/settings';

const ARTICLE_CANDIDATE_SELECTOR =
  'article, main, [role="main"], .mw-parser-output, .post-content, .entry-content, .article-content, .markdown-body';
const ARTICLE_STRIP_SELECTOR =
  'script, style, noscript, nav, header, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"], [role="menu"], [role="menubar"], [role="toolbar"], button, input, select, textarea, label, svg, [aria-hidden="true"], [data-dyslexiread="true"], .mw-editsection, sup.reference, .navbox, .toc';
const PAGE_STRIP_SELECTOR =
  'script, style, noscript, svg, [aria-hidden="true"], [data-dyslexiread="true"]';
const MIN_ARTICLE_CHARS = 40;
const MAX_CHUNK_CHARS = 220;
const CHARS_PER_SECOND_AT_1X = 15;

let playbackState: Exclude<TtsPlaybackState, 'unavailable'> = 'idle';
let chunks: string[] = [];
let currentChunkIndex = 0;
let currentChunkOffset = 0;
let chunkBaseOffset = 0;
let chunkStartedAt = 0;
let pausedElapsedMs = 0;
let receivedBoundary = false;
let currentRate = DEFAULT_SETTINGS.speechRate;
let currentVoiceUri = DEFAULT_SETTINGS.speechVoiceUri;
let rateChangedWhilePaused = false;
let suppressNextEnd = false;
let activeUtterance: SpeechSynthesisUtterance | null = null;

export function isSpeechSupported(): boolean {
  return (
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getTtsState(): TtsPlaybackState {
  if (!isSpeechSupported()) return 'unavailable';
  return playbackState;
}

function resetPlaybackState(): void {
  playbackState = 'idle';
  chunks = [];
  currentChunkIndex = 0;
  currentChunkOffset = 0;
  chunkBaseOffset = 0;
  chunkStartedAt = 0;
  pausedElapsedMs = 0;
  receivedBoundary = false;
  rateChangedWhilePaused = false;
  activeUtterance = null;
}

function getEffectiveChunkOffset(): number {
  if (receivedBoundary) {
    return currentChunkOffset;
  }

  const fullChunk = chunks[currentChunkIndex];
  if (!fullChunk || chunkStartedAt <= 0) {
    return currentChunkOffset;
  }

  const elapsedMs =
    playbackState === 'paused'
      ? pausedElapsedMs
      : Math.max(0, Date.now() - chunkStartedAt);
  const estimatedDelta = Math.floor(
    (elapsedMs / 1000) * CHARS_PER_SECOND_AT_1X * currentRate
  );
  const rawOffset = Math.min(
    fullChunk.length - 1,
    Math.max(currentChunkOffset, chunkBaseOffset + estimatedDelta)
  );

  if (rawOffset <= chunkBaseOffset) {
    return currentChunkOffset;
  }

  // Snap to the start of the current word so we don't slice mid-word.
  const prevSpace = fullChunk.lastIndexOf(' ', rawOffset);
  if (prevSpace >= chunkBaseOffset) {
    return prevSpace + 1;
  }
  return rawOffset;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  suppressNextEnd = true;
  resetPlaybackState();
  window.speechSynthesis.cancel();
}

function clampSpeechRate(rate?: number): number {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) {
    return DEFAULT_SETTINGS.speechRate;
  }
  const clamped = Math.min(SPEECH_RATE_MAX, Math.max(SPEECH_RATE_MIN, rate));
  return Math.round(clamped * 10) / 10;
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function splitIntoChunks(text: string): string[] {
  const sentences = text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [text];
  const result: string[] = [];

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if (sentence.length <= MAX_CHUNK_CHARS) {
      result.push(sentence);
      continue;
    }

    // Split long sentences on word boundaries so Chrome TTS never stalls.
    let remaining = sentence;
    while (remaining.length > MAX_CHUNK_CHARS) {
      let splitAt = remaining.lastIndexOf(' ', MAX_CHUNK_CHARS);
      if (splitAt <= 0) splitAt = MAX_CHUNK_CHARS;
      result.push(remaining.slice(0, splitAt).trim());
      remaining = remaining.slice(splitAt).trim();
    }
    if (remaining.length > 0) {
      result.push(remaining);
    }
  }

  return result;
}

function extractCleanText(root: Element, stripSelector: string): string {
  const clone = root.cloneNode(true) as Element;
  clone.querySelectorAll(stripSelector).forEach((el) => el.remove());
  return normalizeWhitespace(clone.textContent ?? '');
}

function extractMainArticleText(): string | null {
  const candidates = document.querySelectorAll(ARTICLE_CANDIDATE_SELECTOR);
  let bestText = '';

  candidates.forEach((candidate) => {
    const text = extractCleanText(candidate, ARTICLE_STRIP_SELECTOR);
    if (text.length > bestText.length) {
      bestText = text;
    }
  });

  if (bestText.length < MIN_ARTICLE_CHARS) {
    return null;
  }

  return bestText;
}

function extractWholePageText(): string | null {
  if (!document.body) return null;
  const text = extractCleanText(document.body, PAGE_STRIP_SELECTOR);
  return text.length > 0 ? text : null;
}

function resolveTextForSource(source: TtsSource): {
  text: string | null;
  errorMessage?: string;
} {
  if (source === 'article') {
    const articleText = extractMainArticleText();
    if (!articleText) {
      return {
        text: null,
        errorMessage:
          'Could not identify a main article on this page. Try "Whole page" or select text.',
      };
    }
    return { text: articleText };
  }

  if (source === 'page') {
    const pageText = extractWholePageText();
    if (!pageText) {
      return {
        text: null,
        errorMessage: 'No readable text found on this page.',
      };
    }
    return { text: pageText };
  }

  const selectedText = normalizeWhitespace(
    window.getSelection()?.toString() ?? ''
  );
  if (!selectedText) {
    return {
      text: null,
      errorMessage: 'Select text on the page to read aloud.',
    };
  }
  return { text: selectedText };
}

function speakChunkAt(index: number, offsetInChunk = 0): void {
  if (!isSpeechSupported() || index >= chunks.length) {
    resetPlaybackState();
    return;
  }

  const fullChunk = chunks[index];
  const sliceText =
    offsetInChunk > 0 && offsetInChunk < fullChunk.length
      ? fullChunk.slice(offsetInChunk).trimStart()
      : fullChunk;

  if (!sliceText) {
    currentChunkIndex = index + 1;
    currentChunkOffset = 0;
    speakChunkAt(currentChunkIndex, 0);
    return;
  }

  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(sliceText);
  utterance.rate = currentRate;

  if (currentVoiceUri) {
    const matchedVoice = synth
      .getVoices()
      .find((voice) => voice.voiceURI === currentVoiceUri);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
  }

  const baseOffset = fullChunk.length - sliceText.length;
  chunkBaseOffset = baseOffset;
  currentChunkOffset = baseOffset;
  chunkStartedAt = 0;
  pausedElapsedMs = 0;
  receivedBoundary = false;

  utterance.onstart = () => {
    if (activeUtterance !== utterance) return;
    chunkStartedAt = Date.now();
  };

  utterance.onboundary = (event) => {
    if (activeUtterance !== utterance) return;
    if (typeof event.charIndex === 'number' && event.charIndex >= 0) {
      receivedBoundary = true;
      currentChunkOffset = baseOffset + event.charIndex;
    }
  };

  utterance.onend = () => {
    if (activeUtterance !== utterance) return;
    if (suppressNextEnd) {
      suppressNextEnd = false;
      return;
    }
    if (playbackState !== 'playing') return;

    currentChunkIndex = index + 1;
    currentChunkOffset = 0;
    speakChunkAt(currentChunkIndex, 0);
  };

  utterance.onerror = () => {
    if (activeUtterance !== utterance) return;
    if (suppressNextEnd) {
      suppressNextEnd = false;
      return;
    }
    resetPlaybackState();
  };

  suppressNextEnd = false;
  activeUtterance = utterance;
  synth.speak(utterance);
}

export function handleTtsControl(
  action: TtsAction,
  rate?: number,
  source: TtsSource = DEFAULT_SETTINGS.ttsSource,
  voiceUri: string = DEFAULT_SETTINGS.speechVoiceUri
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
      ttsState: playbackState,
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

  if (action === 'SET_RATE') {
    const resumeOffset =
      playbackState === 'playing' || playbackState === 'paused'
        ? getEffectiveChunkOffset()
        : 0;
    currentRate = clampSpeechRate(rate);

    if (playbackState === 'playing') {
      // Restart only from the current position in the active chunk at the new speed.
      currentChunkOffset = resumeOffset;
      suppressNextEnd = true;
      synth.cancel();
      speakChunkAt(currentChunkIndex, resumeOffset);
      return {
        ok: true,
        message: `Speed set to ${currentRate.toFixed(1)}×`,
        ttsState: 'playing',
      };
    }

    if (playbackState === 'paused') {
      currentChunkOffset = resumeOffset;
      rateChangedWhilePaused = true;
      return {
        ok: true,
        message: `Speed set to ${currentRate.toFixed(1)}×`,
        ttsState: 'paused',
      };
    }

    return {
      ok: true,
      message: `Speed set to ${currentRate.toFixed(1)}×`,
      ttsState: 'idle',
    };
  }

  if (action === 'PAUSE') {
    if (playbackState === 'playing') {
      pausedElapsedMs =
        chunkStartedAt > 0 ? Math.max(0, Date.now() - chunkStartedAt) : 0;
      currentChunkOffset = getEffectiveChunkOffset();
      playbackState = 'paused';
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
      ttsState: playbackState,
    };
  }

  if (action === 'RESUME') {
    if (playbackState === 'paused') {
      playbackState = 'playing';
      if (rateChangedWhilePaused) {
        rateChangedWhilePaused = false;
        suppressNextEnd = true;
        synth.cancel();
        speakChunkAt(currentChunkIndex, currentChunkOffset);
      } else {
        chunkStartedAt = Date.now() - pausedElapsedMs;
        synth.resume();
      }
      return {
        ok: true,
        message: 'Speech resumed',
        ttsState: 'playing',
      };
    }
    return {
      ok: true,
      message: 'No paused speech to resume.',
      ttsState: playbackState,
    };
  }

  // action === 'PLAY'
  const { text, errorMessage } = resolveTextForSource(source);
  if (!text) {
    return {
      ok: false,
      message: errorMessage ?? 'No text available to read.',
      ttsState: playbackState,
    };
  }

  suppressNextEnd = true;
  synth.cancel();

  chunks = splitIntoChunks(text);
  currentChunkIndex = 0;
  currentChunkOffset = 0;
  currentRate = clampSpeechRate(rate);
  currentVoiceUri = voiceUri;
  rateChangedWhilePaused = false;
  playbackState = 'playing';

  speakChunkAt(0, 0);

  const label =
    source === 'article'
      ? 'Reading main article...'
      : source === 'page'
        ? 'Reading whole page...'
        : 'Reading selected text...';

  return {
    ok: true,
    message: label,
    ttsState: 'playing',
  };
}
