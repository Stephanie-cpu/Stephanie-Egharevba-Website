import React, {
  Children,
  isValidElement,
  useCallback,
  useEffect,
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
  'aria-label': ariaLabel = 'Collection',
  reduceMotion = false,
  children,
}: GalleryProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const items: NormalizedMediaItem[] = [];
  Children.forEach(children, (child, index) => {
    if (!isValidElement(child)) return;
    if (child.type === GalleryImage) {
      const p = child.props as GalleryImageProps;
      items.push({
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
      items.push({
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

  const [activeIndex, setActiveIndex] = useState(0);
  const [offsets, setOffsets] = useState<number[]>([]);

  const updateBarrelGeometry = useCallback(() => {
    const container = scrollerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const viewportCenter = containerRect.left + containerRect.width / 2;
    const cardSpan = Math.max(260, Math.min(420, containerRect.width * 0.42));

    let closestIdx = 0;
    let closestDist = Infinity;

    const nextOffsets = itemRefs.current.slice(0, items.length).map((el, idx) => {
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const dist = cardCenter - viewportCenter;
      if (Math.abs(dist) < closestDist) {
        closestDist = Math.abs(dist);
        closestIdx = idx;
      }
      return Math.max(-2.2, Math.min(2.2, dist / cardSpan));
    });

    setOffsets(nextOffsets);
    setActiveIndex(closestIdx);
  }, [items.length]);

  useEffect(() => {
    updateBarrelGeometry();
    const onResize = () => updateBarrelGeometry();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [updateBarrelGeometry]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const container = scrollerRef.current;
      const target = itemRefs.current[index];
      if (!container || !target) return;
      const left =
        target.offsetLeft - container.clientWidth / 2 + target.clientWidth / 2;
      container.scrollTo({
        left,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    },
    [reduceMotion]
  );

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
    container.scrollLeft = dragState.current.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const activeItem = items[activeIndex];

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
          onScroll={updateBarrelGeometry}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              scrollToIndex(Math.min(items.length - 1, activeIndex + 1));
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              scrollToIndex(Math.max(0, activeIndex - 1));
            }
          }}
          className="flex items-center overflow-x-auto snap-x snap-mandatory py-6 px-[12vw] sm:px-[24vw] cursor-grab active:cursor-grabbing no-scrollbar scroll-smooth focus-visible:outline-2"
          style={{
            gap: `${arrange.gap}px`,
            scrollbarWidth: 'none',
            transformStyle: 'preserve-3d',
          }}
        >
          {items.map((item, index) => {
            const offset = offsets[index] ?? (index - activeIndex);
            const absOffset = Math.abs(offset);
            const isBarrel = arrange.type === 'barrel' && !reduceMotion;
            const rotateY = isBarrel ? -offset * arrange.angle : 0;
            const translateZ = isBarrel ? -absOffset * arrange.depth : 0;
            const scale = isBarrel ? Math.max(0.8, 1 - absOffset * 0.1) : 1;
            const opacity = isBarrel ? Math.max(0.45, 1 - absOffset * 0.22) : 1;
            const isFocusedCard = index === activeIndex;

            return (
              <div
                key={item.key}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                onClick={() => {
                  if (dragState.current.moved) return;
                  if (!isFocusedCard) {
                    scrollToIndex(index);
                  } else {
                    item.onClick?.();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={item.alt}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isFocusedCard) {
                      scrollToIndex(index);
                    } else {
                      item.onClick?.();
                    }
                  }
                }}
                className={`snap-center shrink-0 w-[260px] sm:w-[340px] lg:w-[390px] h-[340px] sm:h-[420px] rounded-2xl overflow-hidden bg-[#FAF9F6] border transition-colors duration-200 cursor-pointer select-none ${
                  isFocusedCard
                    ? 'border-[#141413] dark:border-white/40 shadow-xl'
                    : 'border-[#E6E4DD] dark:border-white/[0.08]'
                }`}
                style={{
                  transform: `perspective(1350px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  transition: dragState.current.active
                    ? 'none'
                    : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease',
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
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    loading="lazy"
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

      {/* Bottom Caption + Controls Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E6E4DD] pt-4">
        <div className="min-w-0">
          {activeItem && (
            <p className="text-xs sm:text-sm font-medium text-[#141413] truncate">
              {activeItem.caption || activeItem.alt}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
            disabled={activeIndex === 0}
            aria-label="Previous gallery item"
            className="w-9 h-9 rounded-full border border-[#E6E4DD] hover:border-[#141413] disabled:opacity-35 bg-white text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <span className="font-mono text-xs text-[#575652] tabular-nums px-2">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(items.length).padStart(2, '0')}
          </span>

          <button
            type="button"
            onClick={() => scrollToIndex(Math.min(items.length - 1, activeIndex + 1))}
            disabled={activeIndex === items.length - 1}
            aria-label="Next gallery item"
            className="w-9 h-9 rounded-full border border-[#E6E4DD] hover:border-[#141413] disabled:opacity-35 bg-white text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

export const Gallery = Object.assign(GalleryRoot, {
  Image: GalleryImage,
  Video: GalleryVideo,
});

export default Gallery;
