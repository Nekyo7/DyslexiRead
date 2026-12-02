import type {
  ExtensionMessage,
  ExtensionResponse,
} from '../shared/messages';

const RESTRICTED_PROTOCOLS = [
  'chrome:',
  'chrome-extension:',
  'edge:',
  'about:',
  'devtools:',
  'view-source:',
  'file:',
];

export function isSupportedPageUrl(url?: string): {
  supported: boolean;
  reason?: string;
} {
  if (!url) {
    return {
      supported: false,
      reason: 'Cannot access this tab URL.',
    };
  }

  try {
    const parsed = new URL(url);

    if (RESTRICTED_PROTOCOLS.includes(parsed.protocol)) {
      return {
        supported: false,
        reason: `Unsupported browser page (${parsed.protocol}//).`,
      };
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        supported: false,
        reason: 'Only standard web pages (http/https) are supported.',
      };
    }

    if (
      parsed.hostname === 'chromewebstore.google.com' ||
      (parsed.hostname === 'chrome.google.com' &&
        parsed.pathname.startsWith('/webstore'))
    ) {
      return {
        supported: false,
        reason: 'Chrome Web Store pages cannot be modified.',
      };
    }

    return { supported: true };
  } catch {
    return {
      supported: false,
      reason: 'Invalid or inaccessible page URL.',
    };
  }
}

export async function sendMessageToActiveTab(
  message: ExtensionMessage
): Promise<ExtensionResponse> {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab || tab.id === undefined) {
      return {
        ok: false,
        message: 'No active browser tab found.',
      };
    }

    const urlCheck = isSupportedPageUrl(tab.url);
    if (!urlCheck.supported) {
      return {
        ok: false,
        message: urlCheck.reason ?? 'This page is not supported.',
      };
    }

    try {
      const response = (await chrome.tabs.sendMessage(
        tab.id,
        message
      )) as ExtensionResponse | undefined;

      return (
        response ?? {
          ok: false,
          message: 'No response from content script.',
        }
      );
    } catch {
      // Tab may have been open before extension install/reload; inject on demand.
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });

      const retryResponse = (await chrome.tabs.sendMessage(
        tab.id,
        message
      )) as ExtensionResponse | undefined;

      return (
        retryResponse ?? {
          ok: false,
          message: 'Content script injected, but no response received.',
        }
      );
    }
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : 'Unable to access this page.';
    return {
      ok: false,
      message: detail,
    };
  }
}
