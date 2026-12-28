export interface WipeOptions {
  direction?: 'left' | 'right';
  angle?: number;
  duration?: number;
}

export interface WipeEffect {
  type: 'wipe';
  direction: 'left' | 'right';
  angle: number;
  duration: number;
}

export interface CurtainsOptions {
  effect?: WipeEffect;
}

let activeCancel: (() => void) | null = null;

function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  if (document.documentElement.getAttribute('data-reduce-motion') === 'true') return true;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function wipe(options: WipeOptions = {}): WipeEffect {
  return {
    type: 'wipe',
    direction: options.direction ?? 'left',
    angle: options.angle ?? 12,
    duration: options.duration ?? 560,
  };
}

/**
 * Transitions a DOM/state update behind an angled full-viewport curtain wipe.
 * Respects reduced-motion accessibility preferences and immediately runs `update` when motion is reduced.
 */
export async function curtains(
  update: () => void | Promise<void>,
  options: CurtainsOptions = {}
): Promise<void> {
  if (typeof document === 'undefined' || isReducedMotion()) {
    await update();
    return;
  }

  if (activeCancel) {
    activeCancel();
    activeCancel = null;
  }

  const effect = options.effect ?? wipe({ direction: 'left', angle: 12 });
  const isLeft = effect.direction === 'left';
  const skewDeg = isLeft ? -effect.angle : effect.angle;
  const enterFrom = isLeft ? '115%' : '-115%';
  const exitTo = isLeft ? '-115%' : '115%';
  const halfDuration = Math.max(160, Math.round(effect.duration / 2));

  const isContrast = document.documentElement.getAttribute('data-theme') === 'contrast';

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.inset = '0';
  host.style.zIndex = '120';
  host.style.pointerEvents = 'none';
  host.style.overflow = 'hidden';

  const sheet = document.createElement('div');
  sheet.style.position = 'absolute';
  sheet.style.top = '-4vh';
  sheet.style.bottom = '-4vh';
  sheet.style.left = '-18vw';
  sheet.style.right = '-18vw';
  sheet.style.backgroundColor = isContrast ? '#000000' : '#0B0B0B';
  sheet.style.borderLeft = isContrast
    ? '2px solid #FACC15'
    : '1px solid rgba(255, 255, 255, 0.14)';
  sheet.style.borderRight = isContrast
    ? '2px solid #FACC15'
    : '1px solid rgba(255, 255, 255, 0.14)';
  sheet.style.willChange = 'transform';
  sheet.style.transform = `translate3d(${enterFrom}, 0, 0) skewX(${skewDeg}deg)`;

  host.appendChild(sheet);
  document.body.appendChild(host);

  let cancelled = false;
  let currentAnim: Animation | null = null;

  activeCancel = () => {
    cancelled = true;
    currentAnim?.cancel();
    host.remove();
  };

  try {
    currentAnim = sheet.animate(
      [
        { transform: `translate3d(${enterFrom}, 0, 0) skewX(${skewDeg}deg)` },
        { transform: `translate3d(0%, 0, 0) skewX(${skewDeg}deg)` },
      ],
      {
        duration: halfDuration,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      }
    );

    await currentAnim.finished.catch(() => {});
    if (cancelled) return;

    await update();

    // Let the newly rendered view commit before opening the curtain
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    if (cancelled) return;

    currentAnim = sheet.animate(
      [
        { transform: `translate3d(0%, 0, 0) skewX(${skewDeg}deg)` },
        { transform: `translate3d(${exitTo}, 0, 0) skewX(${skewDeg}deg)` },
      ],
      {
        duration: Math.round(halfDuration * 1.15),
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards',
      }
    );

    await currentAnim.finished.catch(() => {});
  } finally {
    if (!cancelled) {
      host.remove();
      activeCancel = null;
    }
  }
}
