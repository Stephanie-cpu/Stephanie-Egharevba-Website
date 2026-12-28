import { useEffect } from 'react';

export interface ScrambleTextOptions {
  /** Duration in seconds (default: 1) */
  duration?: number;
  /** Optional delay in seconds before starting (default: 0) */
  delay?: number;
  /** Custom scramble character pool */
  chars?: string;
}

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  if (document.documentElement.getAttribute('data-reduce-motion') === 'true') return true;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Progressively decodes an element's text content left-to-right over `duration` seconds.
 * Respects reduced-motion accessibility preferences and preserves the clean string for assistive tech.
 */
export function scrambleText(
  elementOrSelector: string | HTMLElement | null,
  options: ScrambleTextOptions = {}
): () => void {
  if (typeof document === 'undefined') return () => {};

  const el =
    typeof elementOrSelector === 'string'
      ? document.querySelector<HTMLElement>(elementOrSelector)
      : elementOrSelector;

  if (!el) return () => {};

  const originalText = el.dataset.scrambleOriginal ?? el.textContent ?? '';
  if (!originalText) return () => {};

  el.dataset.scrambleOriginal = originalText;
  if (!el.getAttribute('aria-label')) {
    el.setAttribute('aria-label', originalText);
  }

  if (prefersReducedMotion()) {
    el.textContent = originalText;
    return () => {
      delete el.dataset.scrambleOriginal;
    };
  }

  const durationMs = Math.max(120, (options.duration ?? 1) * 1000);
  const delayMs = Math.max(0, (options.delay ?? 0) * 1000);
  const pool = options.chars || DEFAULT_CHARS;
  const length = originalText.length;

  let rafId = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let cancelled = false;
  let lastFrameSwap = 0;

  const startAnimation = () => {
    const startTime = performance.now();

    const tick = (now: number) => {
      if (cancelled) return;

      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      if (progress >= 1) {
        el.textContent = originalText;
        return;
      }

      const eased = 1 - Math.pow(1 - progress, 2);
      const lockedCount = Math.floor(eased * length);

      if (now - lastFrameSwap >= 36) {
        lastFrameSwap = now;
        let output = '';
        for (let i = 0; i < length; i++) {
          const ch = originalText[i];
          if (i < lockedCount || /[\s.,·&—–\-/:']/.test(ch)) {
            output += ch;
          } else if (options.chars) {
            output += pool[Math.floor(Math.random() * pool.length)];
          } else if (/[A-Z]/.test(ch)) {
            output += pool[Math.floor(Math.random() * 26)];
          } else {
            output += pool[26 + Math.floor(Math.random() * 26)];
          }
        }
        el.textContent = output;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  };

  if (delayMs > 0) {
    timeoutId = setTimeout(startAnimation, delayMs);
  } else {
    startAnimation();
  }

  return () => {
    cancelled = true;
    if (timeoutId) clearTimeout(timeoutId);
    if (rafId) cancelAnimationFrame(rafId);
    el.textContent = originalText;
    delete el.dataset.scrambleOriginal;
  };
}

export function useScrambleTitle(
  selector: string,
  enabled: boolean = true,
  duration: number = 0.85
): void {
  useEffect(() => {
    if (!enabled) return;
    return scrambleText(selector, { duration });
  }, [selector, enabled, duration]);
}

export function ScrambleOnMount({
  selector,
  duration = 1,
  enabled = true,
}: {
  selector: string;
  duration?: number;
  enabled?: boolean;
}) {
  useScrambleTitle(selector, enabled, duration);
  return null;
}
