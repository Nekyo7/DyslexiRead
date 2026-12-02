const GUIDE_ROOT_ID = 'dyslexiread-reading-guide';
const TRACKED_ATTR = 'data-dyslexiread';
const BAND_HEIGHT = 48;
const MAX_Z_INDEX = '2147483647';

interface GuideElements {
  root: HTMLDivElement;
  topDim: HTMLDivElement;
  band: HTMLDivElement;
  bottomDim: HTMLDivElement;
  handle: HTMLButtonElement;
}

let elements: GuideElements | null = null;
let bandTop = 0;
let followMouseEnabled = true;
let manualOverride = false;
let isDragging = false;
let dragOffsetY = 0;

function clampBandTop(top: number): number {
  const maxTop = Math.max(0, window.innerHeight - BAND_HEIGHT);
  return Math.min(maxTop, Math.max(0, Math.round(top)));
}

function renderBandPosition(): void {
  if (!elements) return;
  bandTop = clampBandTop(bandTop);
  const bottomStart = bandTop + BAND_HEIGHT;

  elements.topDim.style.height = `${bandTop}px`;
  elements.band.style.top = `${bandTop}px`;
  elements.bottomDim.style.top = `${bottomStart}px`;
}

function handleMouseMove(event: MouseEvent): void {
  if (!followMouseEnabled || manualOverride || isDragging) return;
  bandTop = clampBandTop(event.clientY - BAND_HEIGHT / 2);
  renderBandPosition();
}

function handleResize(): void {
  renderBandPosition();
}

function handlePointerMove(event: PointerEvent): void {
  if (!isDragging) return;
  bandTop = clampBandTop(event.clientY - dragOffsetY);
  renderBandPosition();
}

function stopDragging(): void {
  if (!isDragging) return;
  isDragging = false;
  window.removeEventListener('pointermove', handlePointerMove);
  window.removeEventListener('pointerup', stopDragging);
  window.removeEventListener('pointercancel', stopDragging);
}

function handleDragStart(event: PointerEvent): void {
  event.preventDefault();
  event.stopPropagation();
  isDragging = true;
  manualOverride = true;
  dragOffsetY = event.clientY - bandTop;

  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', stopDragging);
  window.addEventListener('pointercancel', stopDragging);
}

function createOverlay(): GuideElements {
  const root = document.createElement('div');
  root.id = GUIDE_ROOT_ID;
  root.setAttribute(TRACKED_ATTR, 'true');
  root.setAttribute('aria-hidden', 'true');
  root.style.cssText = `
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: ${MAX_Z_INDEX};
  `;

  const topDim = document.createElement('div');
  topDim.style.cssText = `
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    height: 0px;
    background: rgba(15, 23, 42, 0.32);
    pointer-events: none;
  `;

  const band = document.createElement('div');
  band.style.cssText = `
    position: fixed;
    left: 0;
    right: 0;
    top: 0px;
    height: ${BAND_HEIGHT}px;
    background: rgba(255, 235, 130, 0.14);
    border-top: 1.5px solid rgba(245, 158, 11, 0.55);
    border-bottom: 1.5px solid rgba(245, 158, 11, 0.55);
    pointer-events: none;
    box-sizing: border-box;
  `;

  const bottomDim = document.createElement('div');
  bottomDim.style.cssText = `
    position: fixed;
    left: 0;
    right: 0;
    top: ${BAND_HEIGHT}px;
    bottom: 0;
    background: rgba(15, 23, 42, 0.32);
    pointer-events: none;
  `;

  const handle = document.createElement('button');
  handle.type = 'button';
  handle.title = 'Drag reading guide';
  handle.setAttribute('aria-label', 'Drag reading guide');
  handle.textContent = '⋮⋮';
  handle.style.cssText = `
    position: absolute;
    right: 14px;
    top: 50%;
    transform: translateY(-50%);
    width: 26px;
    height: 22px;
    padding: 0;
    border: 1px solid rgba(180, 83, 9, 0.45);
    border-radius: 6px;
    background: rgba(255, 251, 235, 0.92);
    color: #92400e;
    font: 700 11px/1 system-ui, sans-serif;
    letter-spacing: -1px;
    cursor: ns-resize;
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
  `;
  handle.addEventListener('pointerdown', handleDragStart);

  band.appendChild(handle);
  root.appendChild(topDim);
  root.appendChild(band);
  root.appendChild(bottomDim);

  (document.body ?? document.documentElement).appendChild(root);

  return { root, topDim, band, bottomDim, handle };
}

export function destroyReadingGuide(): void {
  stopDragging();
  window.removeEventListener('mousemove', handleMouseMove);
  window.removeEventListener('resize', handleResize);

  if (elements) {
    elements.handle.removeEventListener('pointerdown', handleDragStart);
    elements.root.remove();
    elements = null;
  }

  const stale = document.getElementById(GUIDE_ROOT_ID);
  if (stale) stale.remove();

  manualOverride = false;
}

export function syncReadingGuide(active: boolean, followMouse: boolean): void {
  if (!active) {
    destroyReadingGuide();
    return;
  }

  if (followMouse && !followMouseEnabled) {
    manualOverride = false;
  }
  followMouseEnabled = followMouse;

  if (!elements) {
    bandTop = clampBandTop((window.innerHeight - BAND_HEIGHT) * 0.4);
    elements = createOverlay();
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
  }

  renderBandPosition();
}
