const TRACKED_ATTR = 'data-dyslexiread';
const READABLE_SELECTOR =
  'p, li, blockquote, figcaption, dd, dt, h1, h2, h3, h4, h5, h6';
const BATCH_DELAY_MS = 100;

let observer: MutationObserver | null = null;
let isPaused = false;
let batchTimer: number | null = null;
let pendingRoots: Set<Element> = new Set();
let processedElements = new WeakSet<Element>();
let onDetectedCallback: (() => void) | null = null;

function isDyslexiReadNode(node: Node): boolean {
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as Element;
  return (
    el.getAttribute(TRACKED_ATTR) === 'true' ||
    el.closest(`[${TRACKED_ATTR}="true"]`) !== null
  );
}

function containsReadableContent(root: Element): boolean {
  if (root.matches(READABLE_SELECTOR)) return true;
  return root.querySelector(READABLE_SELECTOR) !== null;
}

function flushPendingRoots(): void {
  batchTimer = null;
  if (isPaused || !onDetectedCallback || pendingRoots.size === 0) {
    pendingRoots.clear();
    return;
  }

  let hasNewReadableContent = false;

  for (const root of pendingRoots) {
    if (!root.isConnected || isDyslexiReadNode(root)) continue;
    if (processedElements.has(root)) continue;

    processedElements.add(root);
    if (containsReadableContent(root)) {
      hasNewReadableContent = true;
      break;
    }
  }

  // Mark any remaining queued roots as seen so they are not re-evaluated.
  pendingRoots.forEach((root) => processedElements.add(root));
  pendingRoots.clear();

  if (hasNewReadableContent) {
    onDetectedCallback();
  }
}

function scheduleFlush(): void {
  if (batchTimer !== null) return;
  batchTimer = window.setTimeout(flushPendingRoots, BATCH_DELAY_MS);
}

export function pauseContentObserver(): void {
  isPaused = true;
}

export function resumeContentObserver(): void {
  isPaused = false;
}

export function startContentObserver(onNewReadableContent: () => void): void {
  onDetectedCallback = onNewReadableContent;

  if (observer) return;

  const target = document.body ?? document.documentElement;
  if (!target) return;

  observer = new MutationObserver((mutations) => {
    if (isPaused) return;

    let hasRelevantMutation = false;

    for (const mutation of mutations) {
      if (mutation.type !== 'childList') continue;

      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (isDyslexiReadNode(node)) continue;

        const el = node as Element;
        if (!processedElements.has(el)) {
          pendingRoots.add(el);
          hasRelevantMutation = true;
        }
      }
    }

    if (hasRelevantMutation) {
      scheduleFlush();
    }
  });

  observer.observe(target, {
    childList: true,
    subtree: true,
  });
}

export function stopContentObserver(): void {
  if (batchTimer !== null) {
    window.clearTimeout(batchTimer);
    batchTimer = null;
  }

  pendingRoots.clear();

  if (observer) {
    observer.disconnect();
    observer = null;
  }

  onDetectedCallback = null;
  processedElements = new WeakSet<Element>();
  isPaused = false;
}
