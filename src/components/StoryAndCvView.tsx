import React, { useState, useEffect, useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Copy,
  Download,
  GraduationCap,
} from 'lucide-react';
import {
  CV_PDF_URL,
  EDUCATION_HISTORY,
  HONORS_AND_RECOGNITION,
  PROFESSIONAL_EXPERIENCE,
  STEPHANIE_PORTRAITS,
} from '../data/portfolioData';

interface StoryAndCvViewProps {
  onNavigateToContact: () => void;
  onNavigateToWork: () => void;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

const SIGNATURE_QUOTE =
  "At the heart of what I do is a realisation that people with disabilities are God's people with goals, visions, and futures, and removing exclusion is helping these futures to thrive.";

// Exact skills & tools mapped to each role for Interactive Timeline Hover
const ROLE_SKILLS_MAP: Record<string, string[]> = {
  'exp-jobberman': [
    'Inclusive Workforce Placement',
    'Strategic Partnerships',
    'D&I Strategy',
    'Candidate Journey Auditing',
  ],
  'exp-talent-corp': [
    'Disability Policy',
    'Inclusive Workforce Placement',
    'WCAG Auditing',
    'Corporate Readiness',
  ],
  'exp-adf': [
    'WCAG Auditing',
    'WCAG 2.2 AA / AAA',
    'Screen-Reader Parity',
    'DOM & ARIA Architecture',
  ],
  'exp-hakeela': [
    'Strategic Partnerships',
    'D&I Strategy',
    'Stakeholder Governance',
  ],
  'exp-rushbox': [
    'WCAG Auditing',
    'Keyboard Navigation Trees',
    'Contrast & Sensory Parity',
    'Inclusive UX Playbooks',
  ],
  'exp-mcf-yac': [
    'D&I Strategy',
    'Community Mobilization',
    'Disability Policy',
    'Keynote Speaking',
  ],
  'exp-client-africa': [
    'Disability Policy',
    'D&I Strategy',
    'Gender Equity Governance',
  ],
  'exp-microsoft': [
    'Community Mobilization',
    'Disability Policy',
    'Technical Bootcamps',
  ],
  'exp-yabatech-cm': [
    'Disability Policy',
    'Community Mobilization',
    'Academic Accommodations',
  ],
  'exp-google-gdsc': [
    'Community Mobilization',
    'Keynote Speaking',
    'Data Literacy & Web Engineering',
  ],
};

interface AnimatedStatCounterProps {
  target: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}

const AnimatedStatCounter: React.FC<AnimatedStatCounterProps> = ({
  target,
  prefix = '',
  suffix = '',
  durationMs = 1300,
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });
  const [count, setCount] = useState<number>(0);

  useEffect(() => {
    if (!isInView) return;
    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(elapsed / durationMs, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [isInView, target, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {count.toLocaleString()}
      {suffix}
    </span>
  );
};

export const StoryAndCvView: React.FC<StoryAndCvViewProps> = ({
  onNavigateToContact,
  onNavigateToWork,
}) => {
  const [activeMode, setActiveMode] = useState<'story' | 'cv'>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/cv') {
      return 'cv';
    }
    return 'story';
  });
  const [copiedQuote, setCopiedQuote] = useState<boolean>(false);

  const switchMode = (nextMode: 'story' | 'cv') => {
    setActiveMode(nextMode);
    if (typeof window !== 'undefined') {
      const targetPath = nextMode === 'cv' ? '/cv' : '/story';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({ page: 'cv', mode: nextMode }, '', targetPath);
      }
    }
  };

  useEffect(() => {
    const handleRouteSync = (e: Event) => {
      const customEvt = e as CustomEvent<{ mode?: 'story' | 'cv' }>;
      if (customEvt.detail?.mode) {
        setActiveMode(customEvt.detail.mode);
        return;
      }
      if (window.location.pathname.toLowerCase() === '/cv') {
        setActiveMode('cv');
      } else if (window.location.pathname.toLowerCase() === '/story') {
        setActiveMode('story');
      }
    };
    window.addEventListener('popstate', handleRouteSync);
    window.addEventListener('stephanie-story-cv-mode', handleRouteSync);
    return () => {
      window.removeEventListener('popstate', handleRouteSync);
      window.removeEventListener('stephanie-story-cv-mode', handleRouteSync);
    };
  }, []);

  // Interactive Timeline Hover & Accordion State
  const [hoveredRoleId, setHoveredRoleId] = useState<string | null>(null);
  const [expandedRoleIds, setExpandedRoleIds] = useState<string[]>([
    PROFESSIONAL_EXPERIENCE[0]?.id || 'exp-jobberman',
    PROFESSIONAL_EXPERIENCE[5]?.id || 'exp-mcf-yac',
  ]);

  // 1. Top 2px Browser Reading Progress Line (Window-level, no target ref required)
  const { scrollYProgress: pageScrollProgress } = useScroll();
  const topReadingBarScaleX = useSpring(pageScrollProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  });

  // 2. Hydration-Safe Vertical Timeline Spine Progress
  const timelineContainerRef = useRef<HTMLDivElement | null>(null);
  const [timelineProgress, setTimelineProgress] = useState<number>(0.15);

  useEffect(() => {
    if (activeMode !== 'cv') return;

    const updateTimelineProgress = () => {
      const el = timelineContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;
      const startTrigger = viewportHeight * 0.75;
      const totalDistance = rect.height;
      if (totalDistance <= 0) return;
      const scrolled = startTrigger - rect.top;
      const ratio = Math.max(0.08, Math.min(1, scrolled / totalDistance));
      setTimelineProgress(ratio);
    };

    updateTimelineProgress();
    window.addEventListener('scroll', updateTimelineProgress, { passive: true });
    window.addEventListener('resize', updateTimelineProgress);
    return () => {
      window.removeEventListener('scroll', updateTimelineProgress);
      window.removeEventListener('resize', updateTimelineProgress);
    };
  }, [activeMode, expandedRoleIds]);

  const handleCopySignatureQuote = () => {
    navigator.clipboard?.writeText(`“${SIGNATURE_QUOTE}” - Stephanie Egharevba`);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2400);
  };

  const toggleRoleAccordion = (id: string) => {
    setExpandedRoleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const expandOrCollapseAllRoles = () => {
    if (expandedRoleIds.length === PROFESSIONAL_EXPERIENCE.length) {
      setExpandedRoleIds([]);
    } else {
      setExpandedRoleIds(PROFESSIONAL_EXPERIENCE.map((r) => r.id));
    }
  };

  return (
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-[100px] space-y-10">
      {/* ===================================================================== */}
      {/* 2PX READING PROGRESS LINE AT VERY TOP OF BROWSER WINDOW               */}
      {/* ===================================================================== */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: topReadingBarScaleX, transformOrigin: '0% 50%' }}
        className="fixed top-0 left-0 right-0 h-[2px] bg-[#0F172A] z-50 pointer-events-none"
      />

      {/* ===================================================================== */}
      {/* 1. EXECUTIVE PROFILE & DOSSIER HEADER                                 */}
      {/* ===================================================================== */}
      <section className="border-b border-[#E6E4DD] pb-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05, ease: EASE_EDITORIAL }}
              className="space-y-1.5"
            >
              <h1
                className="font-display font-bold tracking-[-0.03em] text-[#141413] leading-[1.06]"
                style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.4rem)' }}
              >
                Stephanie Osasumwen Egharevba
              </h1>
              <p className="text-sm sm:text-base font-medium text-[#575652]">
                Digital Accessibility Consultant, Disability Inclusion Lead &amp; Keynote Speaker · Lagos, Nigeria
              </p>
            </motion.div>
          </div>

          {/* Clean Top Action Bar: Download CV (PDF), Book Advisory */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15, ease: EASE_EDITORIAL }}
            className="flex flex-wrap items-center gap-2.5 shrink-0"
          >
            <a
              href={CV_PDF_URL}
              download="Stephanie_Egharevba_CV.pdf"
              className="px-5 py-2.5 text-xs font-semibold text-[#141413] bg-white border border-[#E6E4DD] hover:border-[#141413] rounded-full transition-colors inline-flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5 text-[#141413]" />
              <span>Download CV (PDF)</span>
            </a>

            <button
              type="button"
              onClick={onNavigateToContact}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Book Advisory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        </div>

        {/* ================================================================= */}
        {/* 2. TOP MODE SWITCHER: [ My Story ] vs [ Complete CV / Timeline ]     */}
        {/* ================================================================= */}
        <div className="pt-1">
          <div
            role="tablist"
            aria-label="Profile view mode"
            className="inline-flex flex-wrap sm:flex-nowrap p-1 rounded-xl bg-[#F2EFE9] border border-[#E6E4DD] gap-1 w-full sm:w-auto"
          >
            {[
              { id: 'story' as const, label: 'My Story' },
              { id: 'cv' as const, label: 'Complete CV / Timeline' },
            ].map((tab) => {
              const isSelected = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => switchMode(tab.id)}
                  className={`relative flex-1 sm:flex-initial px-5 py-2 rounded-lg text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                    isSelected ? 'text-[#141413]' : 'text-[#575652] hover:text-[#141413]'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="editorial-dossier-mode-pill"
                      transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                      className="absolute inset-0 rounded-lg bg-white border border-[#E6E4DD] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 200MS CROSS-FADE CONTENT AREA                                         */}
      {/* ===================================================================== */}
      <AnimatePresence mode="wait">
        {activeMode === 'story' ? (
          /* ================================================================= */
          /* MODE 1: EDITORIAL STORY (3 PUNCHY VISUAL BEATS)                   */
          /* ================================================================= */
          <motion.div
            key="mode-editorial-story"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
            className="space-y-14"
          >
            {/* BEAT 1 (TOP): "From Campus Policy to Continental Scale." */}
            <motion.article
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-10 lg:p-14"
            >
              {/* Left Column: Concise Headline + Inline Avatars, Oversized Metric, 1-Line Caption & Compact Highlight Box */}
              <div className="lg:col-span-7 flex flex-col items-start space-y-6">
                {/* 2-Line Headline with Inline Overlapping Avatar Cluster */}
                <h2
                  className="font-display font-bold tracking-[-0.03em] text-[#141413] leading-[1.12]"
                  style={{ fontSize: 'clamp(1.65rem, 3.1vw, 2.35rem)' }}
                >
                  <span className="block">From campus policy</span>
                  <span className="inline-flex flex-wrap items-center gap-3">
                    <span>to continental scale</span>
                    <span
                      className="inline-flex items-center -space-x-2 align-middle"
                      aria-hidden="true"
                    >
                      {[
                        STEPHANIE_PORTRAITS[0],
                        STEPHANIE_PORTRAITS[1],
                        STEPHANIE_PORTRAITS[3],
                      ].map((portrait, pIdx) => (
                        <img
                          key={portrait.id}
                          src={portrait.src}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover object-top ring-2 ring-white border border-[#E6E4DD] bg-[#F2EFE9]"
                          style={{ zIndex: 3 - pIdx }}
                        />
                      ))}
                    </span>
                  </span>
                </h2>

                {/* Oversized Primary Scale Metric + Single-Line Subtitle */}
                <div className="space-y-2">
                  <div
                    className="font-display font-bold tracking-[-0.05em] leading-[0.92] text-[#141413]"
                    style={{ fontSize: 'clamp(4rem, 8.2vw, 6.75rem)' }}
                  >
                    <AnimatedStatCounter target={3500} suffix="+" />
                  </div>
                  <p className="font-display font-semibold text-base sm:text-lg text-[#3F3E3A]">
                    Builders, leaders &amp; communities reached across Africa
                  </p>
                </div>

                {/* Subtle Hairline Divider */}
                <div className="w-full max-w-sm border-t border-[#E6E4DD]" aria-hidden="true" />

                {/* Single Compact Bottom Highlight Box */}
                <div className="w-full sm:w-auto max-w-md rounded-2xl bg-[#FAF9F6] border border-[#E6E4DD] px-4 py-3.5 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#141413] text-[#FAF9F6] flex flex-col items-center justify-center shrink-0 leading-none">
                    <span className="font-display font-bold text-xs tracking-tight">Top 3%</span>
                    <span className="text-[9px] text-[#D4D2CC] mt-0.5">Global</span>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display font-bold text-sm sm:text-[15px] text-[#141413] leading-snug tabular-nums">
                      300+ builders · 200+ alumni · 3,000+ reached
                    </p>
                    <p className="text-xs text-[#575652] leading-snug">
                      Keynotes, accessibility audits &amp; inclusive communities
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Minimalist Speech-Bubble Framed Editorial Portrait */}
              <div className="lg:col-span-5 flex items-center justify-center">
                <div className="relative w-full max-w-[360px] pb-6">
                  <div className="relative aspect-[4/4.3] w-full rounded-[28px] border-[1.5px] border-[#141413] bg-[#F2EFE9] p-2.5 sm:p-3 shadow-[0_22px_50px_-24px_rgba(20,20,19,0.2)]">
                    <div className="w-full h-full rounded-[18px] overflow-hidden bg-[#E6E4DD]">
                      <img
                        src={STEPHANIE_PORTRAITS[1].src}
                        alt={STEPHANIE_PORTRAITS[1].caption}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>

                  {/* Seamless Minimalist Speech-Bubble Pointer */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 44 26"
                    className="absolute bottom-0 left-10 w-11 h-[26px] pointer-events-none"
                    fill="none"
                  >
                    <path
                      d="M 2 0 L 2 23 L 38 0 Z"
                      fill="#F2EFE9"
                    />
                    <path
                      d="M 2 2 L 2 23 L 38 2"
                      stroke="#141413"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </motion.article>

            {/* BEAT 2 (MIDDLE): SIGNATURE THESIS MANIFESTO BANNER */}
            <motion.section
              aria-label="Signature Thesis"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
              className="relative overflow-hidden rounded-[28px] sm:rounded-[40px] bg-[#141413] border border-[#141413] dark:border-[#262C3A] text-[#FAF9F6] px-6 sm:px-12 lg:px-16 py-16 sm:py-24 lg:py-28 flex flex-col items-center justify-center text-center"
            >
              {/* Subtle Centered Minimalist Heart Outline Backdrop */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 330"
                fill="none"
                className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[230px] sm:w-[320px] lg:w-[380px] h-auto"
              >
                <path
                  d="M180 308C180 308 32 214 32 108C32 56 72 20 120 20C149 20 171 36 180 56C189 36 211 20 240 20C288 20 328 56 328 108C328 214 180 308 180 308Z"
                  stroke="#FAF9F6"
                  strokeOpacity="0.09"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="relative z-10 max-w-4xl mx-auto space-y-6">
                <blockquote
                  className="font-display font-bold tracking-[-0.03em] leading-[1.18] text-[#FAF9F6] text-balance"
                  style={{ fontSize: 'clamp(1.45rem, 3.2vw, 2.65rem)' }}
                >
                  {SIGNATURE_QUOTE}
                </blockquote>

                <div className="pt-1 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={handleCopySignatureQuote}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#D4D2CC] hover:text-[#FAF9F6] border border-white/15 hover:border-white/35 transition-colors cursor-pointer"
                  >
                    {copiedQuote ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Quote</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.section>

            {/* BEAT 3 (BOTTOM): "Architectures of Exclusion." (Concise Editorial Redesign) */}
            <motion.article
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center bg-white border border-[#E6E4DD] rounded-3xl p-6 sm:p-10 lg:p-14"
            >
              {/* Left Column: Clean Studio Portrait */}
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/4.5] w-full rounded-2xl overflow-hidden bg-[#F2EFE9]">
                  <img
                    src={STEPHANIE_PORTRAITS[0].src}
                    alt={STEPHANIE_PORTRAITS[0].caption}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              {/* Right Column: Concise Editorial Breakdown */}
              <div className="lg:col-span-7 space-y-6">
                <h2
                  className="font-display font-bold tracking-[-0.03em] text-[#141413] leading-[1.08] text-balance"
                  style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)' }}
                >
                  Architectures of Exclusion.
                </h2>

                <p className="text-base sm:text-lg text-[#3F3E3A] leading-[1.65] max-w-[52ch]">
                  Growing up in Lagos with Osteogenesis Imperfecta showed me how spaces lock people
                  out. Studying Computer Science revealed the same staircases built into code.
                </p>

                {/* Minimal 2-Column Structural Contrast */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#E6E4DD]">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#575652]">01 · Physical spaces</p>
                    <p className="text-sm font-medium text-[#141413] leading-relaxed">
                      Lecture halls without ramps and transit built for the few.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#575652]">02 · Digital products</p>
                    <p className="text-sm font-medium text-[#141413] leading-relaxed">
                      Unlabeled buttons, broken keyboard focus, and low contrast.
                    </p>
                  </div>
                </div>

                <p className="font-display font-bold text-base sm:text-lg text-[#141413] pt-1">
                  Disability is not the problem. Unexamined design is.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => switchMode('cv')}
                    className="group px-6 py-3 text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Complete CV / Timeline</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateToWork}
                    className="px-5 py-3 text-xs sm:text-sm font-semibold text-[#141413] bg-[#FAF9F6] border border-[#E6E4DD] hover:border-[#141413] rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Explore Work &amp; Audits</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.article>
          </motion.div>
        ) : (
          /* ================================================================= */
          /* MODE 2: COMPLETE CV / TIMELINE (INTERACTIVE DOSSIER)              */
          /* ================================================================= */
          <motion.div
            key="mode-complete-cv"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
            className="space-y-14"
          >
            {/* Interactive Vertical Timeline Spine + Expandable Roles */}
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
                  Career Experience &amp; Scope
                </h2>

                <button
                  type="button"
                  onClick={expandOrCollapseAllRoles}
                  className="text-xs font-semibold text-[#141413] hover:underline cursor-pointer self-start sm:self-auto"
                >
                  {expandedRoleIds.length === PROFESSIONAL_EXPERIENCE.length
                    ? 'Collapse All Roles'
                    : `Expand All Roles (${PROFESSIONAL_EXPERIENCE.length})`}
                </button>
              </div>

              <div ref={timelineContainerRef} className="relative pl-6 sm:pl-10">
                {/* Background Spine Track */}
                <div
                  aria-hidden="true"
                  className="absolute left-[11px] sm:left-[19px] top-3 bottom-3 w-[2px] bg-[#E6E4DD] rounded-full"
                />
                {/* Scroll-Linked Progress Line */}
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleY: 0.15 }}
                  animate={{ scaleY: timelineProgress }}
                  transition={{ type: 'spring', stiffness: 120, damping: 28 }}
                  style={{ transformOrigin: 'top' }}
                  className="absolute left-[11px] sm:left-[19px] top-3 bottom-3 w-[2px] bg-[#141413] rounded-full"
                />

                <div className="space-y-4">
                  {PROFESSIONAL_EXPERIENCE.map((exp, idx) => {
                    const isExpanded = expandedRoleIds.includes(exp.id);
                    const isHovered = hoveredRoleId === exp.id;
                    const roleSkills = ROLE_SKILLS_MAP[exp.id] || [];

                    return (
                      <motion.div
                        key={exp.id}
                        initial={{ opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: '-40px' }}
                        transition={{
                          duration: 0.35,
                          delay: Math.min(idx * 0.04, 0.25),
                          ease: EASE_EDITORIAL,
                        }}
                        onMouseEnter={() => setHoveredRoleId(exp.id)}
                        onMouseLeave={() => setHoveredRoleId(null)}
                        onFocus={() => setHoveredRoleId(exp.id)}
                        onBlur={() => setHoveredRoleId(null)}
                        className="relative"
                      >
                        {/* Timeline Node Dot */}
                        <div
                          className={`absolute -left-[21px] sm:-left-[29px] top-6 w-3.5 h-3.5 rounded-full border-[3px] border-[#FAF9F6] transition-colors duration-200 ${
                            isExpanded || isHovered ? 'bg-[#141413]' : 'bg-[#8E8C84]'
                          }`}
                        />

                        {/* Role Card */}
                        <div
                          onClick={() => toggleRoleAccordion(exp.id)}
                          role="button"
                          tabIndex={0}
                          aria-expanded={isExpanded}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleRoleAccordion(exp.id);
                            }
                          }}
                          className={`group rounded-2xl bg-white border transition-colors duration-200 p-6 sm:p-7 cursor-pointer ${
                            isExpanded || isHovered
                              ? 'border-[#141413]'
                              : 'border-[#E6E4DD] hover:border-[#141413]'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#141413] tabular-nums">
                                <span>{exp.period}</span>
                                <span className="text-[#8E8C84]">·</span>
                                <span className="font-sans font-semibold text-[#575652]">
                                  {exp.organization} ({exp.location})
                                </span>
                              </div>
                              <h3 className="text-lg sm:text-xl font-display font-bold text-[#141413]">
                                {exp.role}
                              </h3>
                            </div>

                            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                              <span className="text-xs font-medium text-[#575652]">
                                {isExpanded ? 'Hide Scope' : 'View Scope'}
                              </span>
                              <div
                                className={`w-7 h-7 rounded-full border border-[#E6E4DD] flex items-center justify-center transition-transform duration-200 ${
                                  isExpanded
                                    ? 'rotate-180 bg-[#141413] text-white border-[#141413]'
                                    : 'text-[#141413]'
                                }`}
                              >
                                <ChevronDown className="w-4 h-4" />
                              </div>
                            </div>
                          </div>

                          <p className="text-sm text-[#3F3E3A] leading-relaxed mt-2.5">
                            {exp.summary}
                          </p>

                          {/* Expandable Impact Bullets & Role Competencies */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
                                className="overflow-hidden"
                              >
                                <ul className="mt-5 pt-4 border-t border-[#E6E4DD] space-y-2.5">
                                  {exp.highlights.map((bullet, bIdx) => (
                                    <li
                                      key={bIdx}
                                      className="text-xs sm:text-sm text-[#3F3E3A] flex items-start gap-2.5 leading-relaxed"
                                    >
                                      <span className="font-mono text-xs font-semibold text-[#575652] mt-0.5 tabular-nums shrink-0">
                                        {bIdx + 1}.
                                      </span>
                                      <span>{bullet}</span>
                                    </li>
                                  ))}
                                </ul>
                                {roleSkills.length > 0 && (
                                  <p className="mt-4 pt-3 border-t border-[#E6E4DD] text-xs text-[#575652]">
                                    <span className="font-semibold text-[#141413]">Focus areas: </span>
                                    {roleSkills.join(' · ')}
                                  </p>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* =============================================================== */}
            {/* ELEVATED HONORS & EDUCATION LAYOUT                              */}
            {/* =============================================================== */}
            <section className="space-y-12 pt-6 border-t border-[#E6E4DD]">
              {/* Honors & Global Recognition Cards */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
                    Honors &amp; Recognition
                  </h2>
                  <Award className="w-5 h-5 text-[#141413] hidden sm:block" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {HONORS_AND_RECOGNITION.map((honor) => (
                    <div
                      key={honor.id}
                      className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#575652]">
                          <span className="font-semibold text-[#141413]">{honor.issuer}</span>
                          <span className="font-mono tabular-nums">{honor.year}</span>
                        </div>

                        <h3 className="text-lg sm:text-xl font-display font-bold text-[#141413]">
                          {honor.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-[#575652] leading-relaxed">
                          {honor.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Academic Credentials */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
                    Education
                  </h2>
                  <GraduationCap className="w-5 h-5 text-[#141413] hidden sm:block" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {EDUCATION_HISTORY.map((edu) => (
                    <div
                      key={edu.degree}
                      className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#575652]">
                          <span>{edu.institution}</span>
                          <span className="tabular-nums font-semibold">{edu.period}</span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-display font-bold text-[#141413]">
                          {edu.degree}
                        </h3>
                      </div>

                      <p className="text-xs sm:text-sm text-[#575652] leading-relaxed pt-3 border-t border-[#E6E4DD]">
                        {edu.highlight}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
