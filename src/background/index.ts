// Background service worker (Manifest V3) for DyslexiRead.

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.info('DyslexiRead extension installed.');
  }
});
