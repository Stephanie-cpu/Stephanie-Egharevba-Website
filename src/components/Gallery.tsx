import React, {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ArrowLeft, ArrowRight, Play, Pause } from 'lucide-react';

export interface BarrelArrangementOptions {
  /** Maximum Y-axis tilt in degrees for off-center barrel frames (default: 22) */
  angle?: number;
  /** Depth recession in px along the cylindrical barrel arc (default: 95) */
  depth?: number;
  /** Horizontal gap between frames in px (default: 20) */
  gap?: number;
}

export interface GalleryArrangement {
  type: 'barrel' | 'row';
  angle: number;
  depth: number;
  gap: number;
}

export function barrel(options: BarrelArrangementOptions = {}): GalleryArrangement {
  return {
    type: 'barrel',
    angle: options.angle ?? 22,
    depth: options.depth ?? 95,
    gap: options.gap ?? 20,
  };
}

export interface GalleryImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  caption?: string;
  onClick?: () => void;
}

export interface GalleryVideoProps {
  src: string;
  poster?: string;
  alt: string;
  width?: number;
  height?: number;
  caption?: string;
  onClick?: () => void;
}

function GalleryImage(_props: GalleryImageProps): React.ReactElement | null {
  return null;
}

function GalleryVideo(_props: GalleryVideoProps): React.ReactElement | null {
  return null;
}

interface NormalizedMediaItem {
  kind: 'image' | 'video';
  src: string;
  poster?: string;
  alt: string;
  width?: number;
  height?: number;
  caption?: string;
  onClick?: () => void;
  key: string;
}

interface GalleryProps {
  arrange?: GalleryArrangement;
  /** Continuous auto-glide speed factor (e.g. 0.3 for a calm, smooth drift; 0 disables auto-motion) */
  speed?: number;
  /** Externally pause auto-motion (e.g. while a lightbox modal is open) */
  paused?: boolean;
  'aria-label'?: string;
  reduceMotion?: boolean;
  children: React.ReactNode;
}

function GalleryVideoCard({
  item,
  reduceMotion,
  isFocusedCard,
}: {
  item: NormalizedMediaItem;
  reduceMotion: boolean;
  isFocusedCard: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (!isFocusedCard && !el.paused) {
      el.pause();
      setIsPlaying(false);
    }
  }, [isFocusedCard]);

  return (
    <div className="relative w-full h-full">
      <video
        ref={videoRef}
        src={item.src}
        poster={item.poster}
        aria-label={item.alt}
        muted
        loop
        playsInline
        preload="metadata"
        autoPlay={!reduceMotion && isFocusedCard}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="w-full h-full object-cover object-top"
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? `Pause video: ${item.alt}` : `Play video: ${item.alt}`}
        className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-black/75 hover:bg-black text-white border border-white/25 flex items-center justify-center transition-colors cursor-pointer"
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

function GalleryRoot({
  arrange = barrel(),
  speed = 0,
  paused = false,
  'aria-label': ariaLabel = 'Collection',
  reduceMotion = false,
  children,
}: GalleryProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollPosRef = useRef(0);
  const singleSetWidthRef = useRef(0);
  const isAutoTickingRef = useRef(false);
  const manualScrollUntilRef = useRef(0);
  const closestRenderedIdxRef = useRef(0);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const items = useMemo(() => {
    const collected: NormalizedMediaItem[] = [];
    Children.forEach(children, (child, index) => {
      if (!isValidElement(child)) return;
      if (child.type === GalleryImage) {
        const p = child.props as GalleryImageProps;
        collected.push({
          kind: 'image',
          src: p.src,
          alt: p.alt,
          width: p.width,
          height: p.height,
          caption: p.caption,
          onClick: p.onClick,
          key: String(child.key ?? `img-${index}`),
        });
      } else if (child.type === GalleryVideo) {
        const p = child.props as GalleryVideoProps;
        collected.push({
          kind: 'video',
          src: p.src,
          poster: p.poster,
          alt: p.alt,
          width: p.width,
          height: p.height,
          caption: p.caption,
          onClick: p.onClick,
          key: String(child.key ?? `vid-${index}`),
        });
      }
    });
    return collected;
  }, [children]);

  const isInfinite = speed > 0 && !reduceMotion && items.length > 1;

  const renderedItems = useMemo(() => {
    if (!isInfinite) {
      return items.map((item, idx) => ({
        item,
        renderKey: item.key,
        originalIndex: idx,
        isClone: false,
      }));
    }
    return [0, 1, 2].flatMap((copyIdx) =>
      items.map((item, idx) => ({
        item,
        renderKey: `${item.key}-copy-${copyIdx}`,
        originalIndex: idx,
        isClone: copyIdx !== 1,
      }))
    );
  }, [items, isInfinite]);

  const [activeRenderedIdx, setActiveRenderedIdx] = useState(() =>
    isInfinite ? items.length : 0
  );
  const [isUserPaused, setIsUserPaused] = useState(false);

  const measureSingleSetWidth = useCallback(() => {
    if (!isInfinite || items.length === 0) {
      singleSetWidthRef.current = 0;
      return 0;
    }
    const first = itemRefs.current[0];
    const secondCopyFirst = itemRefs.current[items.length];
    if (first && secondCopyFirst) {
      const width = secondCopyFirst.offsetLeft - first.offsetLeft;
      singleSetWidthRef.current = width;
      return width;
    }
    return 0;
  }, [isInfinite, items.length]);

  const updateBarrelGeometry = useCallback(() => {
    const container = scrollerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    if (containerRect.width === 0) return;

    const viewportCenter = containerRect.left + containerRect.width / 2;
    const cardSpan = Math.max(260, Math.min(420, containerRect.width * 0.42));
    const isBarrel = arrange.type === 'barrel' && !reduceMotion;

    let closestIdx = 0;
    let closestDist = Infinity;

    for (let idx = 0; idx < renderedItems.length; idx++) {
      const el = itemRefs.current[idx];
      if (!el) continue;

      const rect = el.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const dist = cardCenter - viewportCenter;
      const absDist = Math.abs(dist);

      if (absDist < closestDist) {
        closestDist = absDist;
        closestIdx = idx;
      }

      if (isBarrel) {
        const offset = Math.max(-2.2, Math.min(2.2, dist / cardSpan));
        const absOffset = Math.abs(offset);
        const rotateY = -offset * arrange.angle;
        const translateZ = -absOffset * arrange.depth;
        const scale = Math.max(0.8, 1 - absOffset * 0.1);
        const opacity = Math.max(0.45, 1 - absOffset * 0.22);

        el.style.transform = `perspective(1350px) translateZ(${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
      } else {
        el.style.transform = 'none';
        el.style.opacity = '1';
      }
    }

    if (closestIdx !== closestRenderedIdxRef.current) {
      closestRenderedIdxRef.current = closestIdx;
      setActiveRenderedIdx(closestIdx);
    }
  }, [arrange.angle, arrange.depth, arrange.type, reduceMotion, renderedItems.length]);

  // Initialize center position in the middle copy for seamless infinite scrolling
  useEffect(() => {
    const container = scrollerRef.current;
    if (!container) return;

    const initLayout = () => {
      const setWidth = measureSingleSetWidth();
      if (isInfinite && setWidth > 0) {
        const middleStartCard = itemRefs.current[items.length];
        if (middleStartCard) {
          const initialLeft =
            middleStartCard.offsetLeft -
            container.clientWidth / 2 +
            middleStartCard.clientWidth / 2;
          isAutoTickingRef.current = true;
          container.scrollLeft = initialLeft;
          scrollPosRef.current = initialLeft;
          isAutoTickingRef.current = false;
        }
      }
      updateBarrelGeometry();
    };

    const rafId = window.requestAnimationFrame(initLayout);
    const onResize = () => {
      measureSingleSetWidth();
      updateBarrelGeometry();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [isInfinite, items.length, measureSingleSetWidth, updateBarrelGeometry]);

  // Continuous smooth auto-glide loop driven by speed (e.g. 0.3 -> ~27 px/sec)
  useEffect(() => {
    if (!isInfinite || paused || isUserPaused) return;

    let rafId = 0;
    let lastTime = performance.now();
    const pxPerSec = speed * 90;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const container = scrollerRef.current;
      if (
        container &&
        !dragState.current.active &&
        now > manualScrollUntilRef.current
      ) {
        const setWidth = singleSetWidthRef.current || measureSingleSetWidth();
        scrollPosRef.current += pxPerSec * dt;

        if (setWidth > 0) {
          if (scrollPosRef.current >= setWidth * 2) {
            scrollPosRef.current -= setWidth;
          } else if (scrollPosRef.current < setWidth * 0.5) {
            scrollPosRef.current += setWidth;
          }
        }

        isAutoTickingRef.current = true;
        container.scrollLeft = scrollPosRef.current;
        isAutoTickingRef.current = false;
        updateBarrelGeometry();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isInfinite, paused, isUserPaused, speed, measureSingleSetWidth, updateBarrelGeometry]);

  const scrollToRenderedIndex = useCallback(
    (index: number) => {
      const container = scrollerRef.current;
      const clampedIdx = Math.max(0, Math.min(renderedItems.length - 1, index));
      const target = itemRefs.current[clampedIdx];
      if (!container || !target) return;

      manualScrollUntilRef.current = performance.now() + 700;
      const left =
        target.offsetLeft - container.clientWidth / 2 + target.clientWidth / 2;
      container.scrollTo({
        left,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    },
    [reduceMotion, renderedItems.length]
  );

  const handleStep = useCallback(
    (delta: -1 | 1) => {
      if (isInfinite) {
        const container = scrollerRef.current;
        const setWidth = singleSetWidthRef.current || measureSingleSetWidth();
        let baseIdx = closestRenderedIdxRef.current;

        if (container && setWidth > 0) {
          if (baseIdx + delta >= items.length * 2) {
            isAutoTickingRef.current = true;
            container.scrollLeft -= setWidth;
            scrollPosRef.current = container.scrollLeft;
            isAutoTickingRef.current = false;
            baseIdx -= items.length;
            closestRenderedIdxRef.current = baseIdx;
          } else if (baseIdx + delta < items.length) {
            isAutoTickingRef.current = true;
            container.scrollLeft += setWidth;
            scrollPosRef.current = container.scrollLeft;
            isAutoTickingRef.current = false;
            baseIdx += items.length;
            closestRenderedIdxRef.current = baseIdx;
          }
        }

        scrollToRenderedIndex(baseIdx + delta);
      } else {
        scrollToRenderedIndex(activeRenderedIdx + delta);
      }
    },
    [isInfinite, items.length, measureSingleSetWidth, activeRenderedIdx, scrollToRenderedIndex]
  );

  const handleScroll = useCallback(() => {
    const container = scrollerRef.current;
    if (!container) return;

    if (!isAutoTickingRef.current) {
      let currentLeft = container.scrollLeft;
      const setWidth = singleSetWidthRef.current;

      if (isInfinite && setWidth > 0 && !dragState.current.active && performance.now() > manualScrollUntilRef.current) {
        if (currentLeft >= setWidth * 2) {
          currentLeft -= setWidth;
          isAutoTickingRef.current = true;
          container.scrollLeft = currentLeft;
          isAutoTickingRef.current = false;
        } else if (currentLeft < setWidth * 0.5) {
          currentLeft += setWidth;
          isAutoTickingRef.current = true;
          container.scrollLeft = currentLeft;
          isAutoTickingRef.current = false;
        }
      }

      scrollPosRef.current = currentLeft;
    }

    updateBarrelGeometry();
  }, [isInfinite, updateBarrelGeometry]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = scrollerRef.current;
    if (!container) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: container.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = scrollerRef.current;
    if (!dragState.current.active || !container) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 6) dragState.current.moved = true;
    const nextLeft = dragState.current.scrollLeft - dx;
    container.scrollLeft = nextLeft;
    scrollPosRef.current = nextLeft;
  };

  const handlePointerUp = () => {
    if (dragState.current.active) {
      dragState.current.active = false;
      if (scrollerRef.current) {
        scrollPosRef.current = scrollerRef.current.scrollLeft;
      }
    }
  };

  const handleManualWheelOrTouch = () => {
    manualScrollUntilRef.current = performance.now() + 900;
  };

  return (
    <section
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      className="space-y-5"
    >
      {/* 3D Barrel Perspective Stage */}
      <div
        className="relative"
        style={{
          perspective: reduceMotion || arrange.type !== 'barrel' ? undefined : '1350px',
        }}
      >
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          onWheel={handleManualWheelOrTouch}
          onTouchStart={handleManualWheelOrTouch}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              handleStep(1);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              handleStep(-1);
            }
          }}
          className={`flex items-center overflow-x-auto py-6 px-[12vw] sm:px-[24vw] cursor-grab active:cursor-grabbing no-scrollbar focus-visible:outline-2 ${
            isInfinite ? '' : 'snap-x snap-mandatory scroll-smooth'
          }`}
          style={{
            gap: `${arrange.gap}px`,
            scrollbarWidth: 'none',
            transformStyle: 'preserve-3d',
          }}
        >
          {renderedItems.map(({ item, renderKey, isClone }, index) => {
            const isFocusedCard = index === activeRenderedIdx;

            return (
              <div
                key={renderKey}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                onClick={() => {
                  if (dragState.current.moved) return;
                  if (isInfinite || isFocusedCard) {
                    item.onClick?.();
                  } else {
                    scrollToRenderedIndex(index);
                  }
                }}
                role="button"
                tabIndex={isClone ? -1 : 0}
                aria-hidden={isClone ? 'true' : undefined}
                aria-label={isClone ? undefined : item.alt}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    item.onClick?.();
                  }
                }}
                className={`${isInfinite ? '' : 'snap-center '}shrink-0 w-[260px] sm:w-[340px] lg:w-[390px] h-[340px] sm:h-[420px] rounded-2xl overflow-hidden bg-[#FAF9F6] border transition-colors duration-200 cursor-pointer select-none ${
                  isFocusedCard
                    ? 'border-[#141413] dark:border-white/40 shadow-xl'
                    : 'border-[#E6E4DD] dark:border-white/[0.08]'
                }`}
                style={{
                  willChange: 'transform, opacity',
                }}
              >
                {item.kind === 'video' ? (
                  <GalleryVideoCard
                    item={item}
                    reduceMotion={reduceMotion}
                    isFocusedCard={isFocusedCard}
                  />
                ) : (
                  <img
                    src={item.src}
                    alt={isClone ? '' : item.alt}
                    width={item.width}
                    height={item.height}
                    decoding="async"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Navigation Controls */}
      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          disabled={!isInfinite && activeRenderedIdx === 0}
          aria-label="Previous gallery item"
          className="w-10 h-10 rounded-full border border-[#E6E4DD] hover:border-[#141413] disabled:opacity-35 bg-white text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {isInfinite && (
          <button
            type="button"
            onClick={() => setIsUserPaused((prev) => !prev)}
            aria-label={isUserPaused ? 'Play gallery motion' : 'Pause gallery motion'}
            className="w-10 h-10 rounded-full border border-[#E6E4DD] hover:border-[#141413] bg-white text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
          >
            {isUserPaused ? (
              <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => handleStep(1)}
          disabled={!isInfinite && activeRenderedIdx === items.length - 1}
          aria-label="Next gallery item"
          className="w-10 h-10 rounded-full border border-[#E6E4DD] hover:border-[#141413] disabled:opacity-35 bg-white text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

export const Gallery = Object.assign(GalleryRoot, {
  Image: GalleryImage,
  Video: GalleryVideo,
});

export default Gallery;
