import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  Linkedin,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  X,
} from 'lucide-react';
import { RECOMMENDATIONS_DATA, RecommendationItem, PageId } from '../data/portfolioData';
import { useScrambleTitle } from '../lib/scrambleText';

interface ImpactViewProps {
  onNavigate: (page: PageId) => void;
  reduceMotion?: boolean;
}

const CATEGORIES = [
  'All',
  'Keynote Speaking',
  'WCAG & Accessibility',
  'D&I Strategy',
  'Youth Leadership',
] as const;

type ImpactCategory = (typeof CATEGORIES)[number];

const MARQUEE_ROW_COUNT = 2;
const MARQUEE_SPEED = 0.3;

function getInitialCategory(): ImpactCategory {
  if (typeof window === 'undefined') return 'All';
  const param = new URLSearchParams(window.location.search).get('category');
  if (param && (CATEGORIES as readonly string[]).includes(param)) {
    return param as ImpactCategory;
  }
  return 'All';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function buildSeamlessHalfTrack(
  items: RecommendationItem[],
  rowIndex: number
): RecommendationItem[] {
  if (items.length === 0) return [];

  const shift = Math.floor((items.length / MARQUEE_ROW_COUNT) * rowIndex) + rowIndex;
  const offset = shift % items.length;
  const rotated = [...items.slice(offset), ...items.slice(0, offset)];

  const halfTrack: RecommendationItem[] = [];
  const minItems = Math.max(6, items.length);

  while (halfTrack.length < minItems) {
    halfTrack.push(...rotated);
  }

  return halfTrack;
}

interface EndorsementCardProps {
  rec: RecommendationItem;
  onSelect: (id: string) => void;
  isDuplicate?: boolean;
  className?: string;
}

function EndorsementCard({
  rec,
  onSelect,
  isDuplicate = false,
  className = '',
}: EndorsementCardProps) {
  return (
    <button
      type="button"
      tabIndex={isDuplicate ? -1 : undefined}
      aria-hidden={isDuplicate || undefined}
      onClick={() => onSelect(rec.id)}
      className={`impact-wall-card group text-left rounded-xl bg-white border border-[#E6E4DD] hover:border-[#141413]/30 dark:border-white/[0.08] dark:hover:border-white/25 transition-colors p-5 flex flex-col justify-between gap-3.5 shadow-[0_1px_2px_rgba(20,20,19,0.04)] cursor-pointer ${className}`}
    >
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="w-8 h-8 rounded-full bg-[#F2EFE9] border border-[#E6E4DD] dark:border-white/10 text-[#141413] text-[11px] font-semibold flex items-center justify-center shrink-0"
          >
            {getInitials(rec.name)}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[13px] text-[#141413] leading-tight truncate">
              {rec.name}
            </div>
            <div className="text-[11px] text-[#575652] leading-snug truncate mt-0.5">
              {rec.shortRole}
            </div>
          </div>
        </div>

        <Linkedin
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[#737373] group-hover:text-[#141413] dark:group-hover:text-white transition-colors shrink-0 mt-0.5"
        />
      </div>

      <blockquote className="text-[13px] text-[#272725] dark:text-neutral-200 leading-relaxed line-clamp-3">
        “{rec.highlightQuote}”
      </blockquote>
    </button>
  );
}

export function ImpactView({ onNavigate, reduceMotion = false }: ImpactViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ImpactCategory>(getInitialCategory);
  const [selectedRecId, setSelectedRecId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (selectedCategory === 'All') url.searchParams.delete('category');
    else url.searchParams.set('category', selectedCategory);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
  }, [selectedCategory]);

  const filteredRecommendations = useMemo(() => {
    if (selectedCategory === 'All') return RECOMMENDATIONS_DATA;
    return RECOMMENDATIONS_DATA.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const selectedRecIndex = useMemo(
    () =>
      selectedRecId
        ? filteredRecommendations.findIndex((r) => r.id === selectedRecId)
        : -1,
    [selectedRecId, filteredRecommendations]
  );

  const activeRec =
    selectedRecIndex >= 0 ? filteredRecommendations[selectedRecIndex] : null;

  const handleCloseModal = useCallback(() => {
    setSelectedRecId(null);
  }, []);

  const handlePrevModal = useCallback(() => {
    if (filteredRecommendations.length === 0 || selectedRecIndex < 0) return;
    const prevIndex =
      (selectedRecIndex - 1 + filteredRecommendations.length) %
      filteredRecommendations.length;
    setSelectedRecId(filteredRecommendations[prevIndex].id);
  }, [filteredRecommendations, selectedRecIndex]);

  const handleNextModal = useCallback(() => {
    if (filteredRecommendations.length === 0 || selectedRecIndex < 0) return;
    const nextIndex = (selectedRecIndex + 1) % filteredRecommendations.length;
    setSelectedRecId(filteredRecommendations[nextIndex].id);
  }, [filteredRecommendations, selectedRecIndex]);

  useEffect(() => {
    if (!activeRec) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseModal();
      else if (e.key === 'ArrowLeft') handlePrevModal();
      else if (e.key === 'ArrowRight') handleNextModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRec, handleCloseModal, handlePrevModal, handleNextModal]);

  const useStaticGrid = reduceMotion || filteredRecommendations.length < 2;

  const tracks = useMemo(() => {
    if (useStaticGrid) return [];
    return Array.from({ length: MARQUEE_ROW_COUNT }, (_, idx) =>
      buildSeamlessHalfTrack(filteredRecommendations, idx)
    );
  }, [useStaticGrid, filteredRecommendations]);

  useScrambleTitle('#impact-title', !reduceMotion, 0.75);

  return (
    <motion.div
      key="page-impact"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="impact-wall-stage bg-[#FAF9F6] text-[#141413] min-h-screen"
    >
      {/* Centered Minimal Headline + Quiet Category Tabs */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-4 text-center space-y-4">
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-display font-bold tracking-tight leading-tight">
          <span className="text-[#737373] dark:text-neutral-500">Trusted by </span>
          <span id="impact-title" className="text-[#141413]">
            Leaders
          </span>
        </h1>

        <div
          role="tablist"
          aria-label="Filter endorsements by category"
          className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'impact-active-pill bg-[#141413] text-white dark:bg-neutral-100 dark:text-neutral-950 font-semibold'
                    : 'text-[#575652] hover:text-[#141413] dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Row Horizontal Marquee Showcase */}
      <section aria-label="Endorsements showcase wall" className="relative">
        {useStaticGrid ? (
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {filteredRecommendations.map((rec) => (
                <EndorsementCard
                  key={rec.id}
                  rec={rec}
                  onSelect={setSelectedRecId}
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className="w-full overflow-hidden py-6 sm:py-10"
            style={{
              maskImage:
                'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
            }}
          >
            <div className="space-y-4">
              {tracks.map((halfTrack, rowIdx) => {
                const baseDuration = 32 + rowIdx * 5;
                const duration = `${(baseDuration / MARQUEE_SPEED).toFixed(1)}s`;
                const trackClass =
                  rowIdx % 2 === 0 ? 'impact-marquee-x' : 'impact-marquee-x-reverse';

                return (
                  <div key={`h-row-${rowIdx}`} className="overflow-hidden">
                    <div
                      className={trackClass}
                      style={{ '--marquee-duration': duration } as React.CSSProperties}
                    >
                      <div className="flex gap-4 pr-4 shrink-0">
                        {halfTrack.map((rec, itemIdx) => (
                          <EndorsementCard
                            key={`h-${rowIdx}-a-${rec.id}-${itemIdx}`}
                            rec={rec}
                            onSelect={setSelectedRecId}
                            className="w-[290px] sm:w-[340px] shrink-0"
                          />
                        ))}
                      </div>
                      <div className="flex gap-4 pr-4 shrink-0" aria-hidden="true">
                        {halfTrack.map((rec, itemIdx) => (
                          <EndorsementCard
                            key={`h-${rowIdx}-b-${rec.id}-${itemIdx}`}
                            rec={rec}
                            onSelect={setSelectedRecId}
                            isDuplicate
                            className="w-[290px] sm:w-[340px] shrink-0"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Collaboration Call to Action Banner */}
      <section
        aria-labelledby="impact-cta-heading"
        className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-16"
      >
        <div className="rounded-3xl bg-[#0B0B0B] text-white p-8 sm:p-12 border border-neutral-800">
          <div className="max-w-2xl space-y-4">
            <h2
              id="impact-cta-heading"
              className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-white"
            >
              Bring Stephanie to Your Next Conference or Project
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Book a keynote address, commission a WCAG 2.2 accessibility audit, or partner on
              disability inclusion strategy.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="impact-active-pill bg-neutral-100 hover:bg-neutral-200 active:scale-95 text-neutral-950 font-semibold text-sm px-6 py-3 rounded-full transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Book an Engagement</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href="https://calendar.app.google/HMDVYAq5z6YdywrE9"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 hover:bg-white/20 text-white font-medium text-sm px-6 py-3 rounded-full transition-all inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Book Consultation</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Full Endorsement Reader Modal */}
      <AnimatePresence>
        {activeRec && (
          <motion.div
            key="endorsement-reader-backdrop"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={handleCloseModal}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="endorsement-modal-name"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="impact-wall-card w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#E6E4DD] p-6 sm:p-8 text-[#141413] shadow-2xl space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    aria-hidden="true"
                    className="w-11 h-11 rounded-full bg-[#F2EFE9] border border-[#E6E4DD] text-[#141413] font-semibold text-sm flex items-center justify-center shrink-0"
                  >
                    {getInitials(activeRec.name)}
                  </div>
                  <div>
                    <h2
                      id="endorsement-modal-name"
                      className="text-lg font-bold text-[#141413] leading-tight"
                    >
                      {activeRec.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#575652] mt-0.5 leading-snug">
                      {activeRec.role}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  aria-label="Close endorsement dialog"
                  className="w-10 h-10 rounded-full bg-[#F2EFE9] hover:bg-[#E6E4DD] text-[#575652] hover:text-[#141413] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#575652] border-y border-[#E6E4DD] py-3">
                <span>{activeRec.relationship}</span>
                <time dateTime={activeRec.date} className="font-mono tabular-nums">
                  {activeRec.date}
                </time>
              </div>

              <div className="space-y-4 text-sm sm:text-base text-[#272725] dark:text-neutral-200 leading-relaxed">
                {activeRec.fullQuote
                  .split('\n\n')
                  .filter(Boolean)
                  .map((paragraph, pIdx, arr) => (
                    <p key={pIdx}>
                      {pIdx === 0 ? '\u201C' : ''}
                      {paragraph}
                      {pIdx === arr.length - 1 ? '\u201D' : ''}
                    </p>
                  ))}
              </div>

              <div className="pt-4 border-t border-[#E6E4DD] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevModal}
                    aria-label="Previous endorsement"
                    className="w-10 h-10 rounded-full border border-[#E6E4DD] hover:border-[#141413]/30 text-[#575652] hover:text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextModal}
                    aria-label="Next endorsement"
                    className="w-10 h-10 rounded-full border border-[#E6E4DD] hover:border-[#141413]/30 text-[#575652] hover:text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <a
                  href="https://www.linkedin.com/in/egharevbastephanie"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#141413] hover:opacity-80 transition-opacity px-3.5 py-2 rounded-lg bg-[#F2EFE9] border border-[#E6E4DD]"
                >
                  <Linkedin className="w-4 h-4" aria-hidden="true" />
                  <span>View on LinkedIn</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default ImpactView;
