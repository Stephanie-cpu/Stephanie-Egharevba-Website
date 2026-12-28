import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Download } from 'lucide-react';
import type { PageId } from '../data/portfolioData';

interface WorkTogetherSectionProps {
  onNavigate: (page: PageId) => void;
  onDownloadMediaKit: () => void;
  reduceMotion?: boolean;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface CollaborationCard {
  id: string;
  title: string;
  description: string;
  targetPage: PageId;
  actionLabel: string;
  variant: 'paper' | 'stone';
  fanDirection: 'left' | 'center' | 'right';
}

const COLLABORATION_CARDS: CollaborationCard[] = [
  {
    id: 'wcag-audits',
    title: 'WCAG & Accessibility Audits',
    description:
      'I partner with product and engineering teams to audit web and mobile platforms against WCAG 2.2 AA, eliminating keyboard traps and screen-reader barriers before launch.',
    targetPage: 'work',
    actionLabel: 'View Audits',
    variant: 'paper',
    fanDirection: 'left',
  },
  {
    id: 'program-advisory',
    title: 'Inclusive Program Advisory',
    description:
      'I work with foundations, NGOs, and hiring partners to build accessible grantmaking portals, disability inclusion frameworks, and equitable workforce pipelines.',
    targetPage: 'work',
    actionLabel: 'Explore Strategy',
    variant: 'stone',
    fanDirection: 'center',
  },
  {
    id: 'keynotes-toolkits',
    title: 'Keynotes & Toolkits',
    description:
      'I deliver high-authority keynotes on AI accessibility and inclusive systems, alongside practical engineering checklists and playbooks built for product builders.',
    targetPage: 'speaking',
    actionLabel: 'See Speaking',
    variant: 'paper',
    fanDirection: 'right',
  },
];

function CardGeometricMark({ cardId }: { cardId: string }) {
  if (cardId === 'wcag-audits') {
    return (
      <svg
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
        className="w-16 h-16 mx-auto text-[#141413]"
      >
        <rect
          x="10"
          y="14"
          width="60"
          height="52"
          rx="10"
          className="fill-[#F2EFE9] dark:fill-[#1C2230]"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <line x1="10" y1="28" x2="70" y2="28" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="19" cy="21" r="2" fill="currentColor" />
        <circle cx="26" cy="21" r="2" fill="currentColor" />
        <path
          d="M27 46L36 55L54 37"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (cardId === 'program-advisory') {
    return (
      <svg
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
        className="w-16 h-16 mx-auto text-[#141413]"
      >
        <circle
          cx="32"
          cy="40"
          r="19"
          className="fill-white dark:fill-[#131722]"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <circle
          cx="48"
          cy="40"
          r="19"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="3 3"
        />
        <circle cx="40" cy="40" r="4" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="w-16 h-16 mx-auto text-[#141413]"
    >
      <rect
        x="18"
        y="12"
        width="44"
        height="56"
        rx="8"
        className="fill-[#F2EFE9] dark:fill-[#1C2230]"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <line
        x1="28"
        y1="28"
        x2="52"
        y2="28"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="28"
        y1="38"
        x2="52"
        y2="38"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="28"
        y1="48"
        x2="44"
        y2="48"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WorkTogetherSection({
  onNavigate,
  onDownloadMediaKit,
  reduceMotion = false,
}: WorkTogetherSectionProps) {
  const [downloadedKit, setDownloadedKit] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const handleDownload = () => {
    onDownloadMediaKit();
    setDownloadedKit(true);
    setTimeout(() => setDownloadedKit(false), 3000);
  };

  return (
    <section
      aria-labelledby="work-together-heading"
      className="border-t border-[#E6E4DD] bg-[#FAF9F6] py-14 sm:py-20 lg:py-24 overflow-hidden"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-10 sm:space-y-14">
        {/* Centered Header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <h2
            id="work-together-heading"
            className="font-display font-bold tracking-[-0.03em] leading-[1.1] text-[#141413] text-balance"
            style={{ fontSize: 'clamp(1.85rem, 4vw, 2.85rem)' }}
          >
            Here&apos;s how we can work together.
          </h2>
          <p className="text-sm sm:text-base text-[#575652] leading-relaxed max-w-[52ch] mx-auto">
            I partner with product teams, foundations, and global stages on WCAG accessibility
            audits, inclusive system design, and keynote speaking.
          </p>
        </motion.div>

        {/* 3-Column Parting Card Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {COLLABORATION_CARDS.map((card, idx) => {
            const initialOffset = reduceMotion
              ? false
              : !isDesktop
              ? { opacity: 0, y: 16 }
              : card.fanDirection === 'left'
              ? { opacity: 0, x: 88, y: 12, rotate: -3 }
              : card.fanDirection === 'right'
              ? { opacity: 0, x: -88, y: 12, rotate: 3 }
              : { opacity: 0, y: 20, scale: 0.96 };

            const surfaceClass =
              card.variant === 'stone'
                ? 'bg-[#F2EFE9] border-[#D4D2CC] hover:border-[#141413]'
                : 'bg-white border-[#E6E4DD] hover:border-[#141413]';

            return (
              <motion.button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.targetPage)}
                initial={initialOffset}
                whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.65, delay: idx * 0.08, ease: EASE_EDITORIAL }
                }
                className={`group text-center rounded-3xl border ${surfaceClass} p-7 sm:p-8 lg:p-9 flex flex-col justify-between gap-7 transition-colors duration-200 cursor-pointer`}
              >
                <div className="space-y-6">
                  <h3 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413] leading-snug text-balance">
                    {card.title}
                  </h3>

                  <div className="py-2 transition-transform duration-300 group-hover:scale-105">
                    <CardGeometricMark cardId={card.id} />
                  </div>

                  <p className="text-xs sm:text-sm text-[#3F3E3A] leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-center gap-1.5 text-xs font-semibold text-[#141413]">
                  <span>{card.actionLabel}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Centered Dual Action Pills */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.12, ease: EASE_EDITORIAL }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2"
        >
          <a
            href="/enquiries"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('contact');
            }}
            className="impact-active-pill w-full sm:w-auto min-h-[44px] px-7 py-3.5 rounded-full bg-[#141413] hover:bg-[#3F3E3A] dark:bg-white dark:text-[#141413] dark:hover:bg-neutral-200 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Work With Me</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleDownload}
            className="w-full sm:w-auto min-h-[44px] px-7 py-3.5 rounded-full bg-white border border-[#D4D2CC] hover:border-[#141413] text-[#141413] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {downloadedKit ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Media Kit Downloaded</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Media Kit</span>
              </>
            )}
          </button>
        </motion.div>
      </div>
    </section>
  );
}

export default WorkTogetherSection;
