import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { RECOMMENDATIONS_DATA } from '../data/portfolioData';

interface MyImpactSectionProps {
  onNavigateToImpact: () => void;
  reduceMotion?: boolean;
}

export default function MyImpactSection({
  onNavigateToImpact,
  reduceMotion = false,
}: MyImpactSectionProps) {
  const orderedTestimonials = [
    ...RECOMMENDATIONS_DATA.filter((item) => item.featuredOnHome),
    ...RECOMMENDATIONS_DATA.filter((item) => !item.featuredOnHome),
  ].slice(0, 4);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollPrev(el.scrollLeft > 8);
    setCanScrollNext(el.scrollLeft < maxScroll - 8);

    const cards = Array.from(el.children) as HTMLElement[];
    if (cards.length > 0) {
      let closestIdx = 0;
      let minDiff = Infinity;
      cards.forEach((card, idx) => {
        const diff = Math.abs(card.offsetLeft - el.scrollLeft);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = idx;
        }
      });
      setActiveIndex(closestIdx);
    }
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [updateScrollState]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 24 : el.clientWidth * 0.8;
    el.scrollBy({
      left: direction * step,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  const scrollToCard = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const target = el.children[idx] as HTMLElement | undefined;
    if (!target) return;
    el.scrollTo({
      left: target.offsetLeft,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      aria-labelledby="my-impact-heading"
      aria-roledescription="carousel"
      aria-label="Client and Speaker Testimonials"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16"
    >
      <div className="flex items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
        <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
          <h2
            id="my-impact-heading"
            className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413] dark:text-white whitespace-nowrap"
          >
            My Impact
          </h2>
          <div
            className="hidden sm:flex flex-1 h-[1px] bg-[#E6E4DD] dark:bg-neutral-800 relative items-center justify-end"
            aria-hidden="true"
          >
            <div className="w-12 sm:w-20 h-[2px] bg-[#141413] dark:bg-white" />
          </div>
        </div>

        {/* Horizontal Slide Navigation Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            disabled={!canScrollPrev}
            aria-label="Previous testimonial"
            className="w-10 h-10 rounded-full border border-[#E6E4DD] dark:border-neutral-700 bg-white dark:bg-[#1A1F2C] text-[#141413] dark:text-white flex items-center justify-center transition-colors hover:border-[#141413] dark:hover:border-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            disabled={!canScrollNext}
            aria-label="Next testimonial"
            className="w-10 h-10 rounded-full border border-[#E6E4DD] dark:border-neutral-700 bg-white dark:bg-[#1A1F2C] text-[#141413] dark:text-white flex items-center justify-center transition-colors hover:border-[#141413] dark:hover:border-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Testimonials Slider Track */}
      <div
        ref={trackRef}
        onScroll={updateScrollState}
        tabIndex={0}
        role="region"
        aria-label="Testimonials horizontal slider"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            scrollByStep(1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            scrollByStep(-1);
          }
        }}
        className="flex gap-5 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] rounded-2xl"
      >
        {orderedTestimonials.map((item) => (
          <article
            key={item.id}
            className="snap-start shrink-0 w-[86%] sm:w-[calc(50%-12px)] lg:w-[calc((100%-48px)/3)] rounded-2xl bg-[#F2EFE9] dark:bg-[#1A1F2C] p-6 sm:p-7 flex flex-col justify-between border border-[#E6E4DD] dark:border-neutral-800"
          >
            <div>
              <blockquote className="text-sm sm:text-[15px] leading-relaxed text-[#1F2937] dark:text-[#E2E8F0]">
                &ldquo;{item.highlightQuote}&rdquo;
              </blockquote>
            </div>

            <div className="mt-6 pt-5 border-t border-[#D6D9DE] dark:border-neutral-800">
              <div className="font-bold text-base text-[#111827] dark:text-white">
                {item.name}
              </div>
              <div className="text-xs sm:text-sm font-medium text-[#575652] dark:text-neutral-400 mt-1 leading-snug">
                {item.shortRole}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Slide Indicator Dots */}
      <div className="mt-5 flex items-center justify-center gap-1.5" aria-label="Slide pagination">
        {orderedTestimonials.map((item, idx) => {
          const isCurrent = activeIndex === idx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToCard(idx)}
              aria-label={`View testimonial ${idx + 1} from ${item.name}`}
              aria-current={isCurrent ? 'true' : undefined}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                isCurrent
                  ? 'w-6 bg-[#141413] dark:bg-white'
                  : 'w-1.5 bg-[#D6D9DE] dark:bg-neutral-700 hover:bg-[#575652]'
              }`}
            />
          );
        })}
      </div>

      {/* Descriptive CTA Link */}
      <div className="mt-8 sm:mt-10 flex justify-center">
        <a
          href="/impact"
          onClick={(e) => {
            e.preventDefault();
            onNavigateToImpact();
          }}
          aria-label="Read all client and conference speaker endorsements for Stephanie Egharevba"
          className="bg-[#111111] hover:bg-[#3F3E3A] active:scale-95 text-white text-sm sm:text-base font-semibold px-6 sm:px-9 py-3 rounded-full whitespace-nowrap transition-all duration-200 shadow-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#141413] focus:ring-offset-2"
        >
          Read All Endorsements
        </a>
      </div>
    </section>
  );
}
