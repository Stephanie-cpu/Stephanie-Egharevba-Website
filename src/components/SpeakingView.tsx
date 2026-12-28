import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Calendar, Mic, Play } from 'lucide-react';
import {
  SPEAKING_AND_WRITING,
  SPEAKING_VIDEOS,
  PUBLICATIONS_AND_FEATURES,
  SpeakingEngagement,
  PageId,
  ServicePillarItem,
} from '../data/portfolioData';
import { FilterTabs } from './FilterTabs';
import { useScrambleTitle } from '../lib/scrambleText';

interface SpeakingViewProps {
  selectedSpeakingFormat: 'All' | SpeakingEngagement['format'];
  onSelectSpeakingFormat: (fmt: 'All' | SpeakingEngagement['format']) => void;
  onSelectSpeakingItem: (item: SpeakingEngagement) => void;
  onNavigate: (page: PageId) => void;
  onInquireWithContext: (
    contextTitle: string,
    enquiryType: ServicePillarItem['enquiryType'] | 'Speaking Fee & Availability Request'
  ) => void;
  reduceMotion?: boolean;
}

export function SpeakingView({
  selectedSpeakingFormat,
  onSelectSpeakingFormat,
  onSelectSpeakingItem,
  onNavigate,
  onInquireWithContext,
  reduceMotion = false,
}: SpeakingViewProps) {
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  useScrambleTitle('#speaking-title', !reduceMotion, 0.8);

  const activeVideo = SPEAKING_VIDEOS[activeVideoIdx] || SPEAKING_VIDEOS[0];

  const filteredSpeaking = useMemo(
    () =>
      selectedSpeakingFormat === 'All'
        ? SPEAKING_AND_WRITING
        : SPEAKING_AND_WRITING.filter((s) => s.format === selectedSpeakingFormat),
    [selectedSpeakingFormat]
  );

  const [leadPress, ...otherPress] = PUBLICATIONS_AND_FEATURES;

  return (
    <motion.div
      key="page-speaking"
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14 sm:space-y-20"
    >
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 border-b border-[#E6E4DD] pb-6">
        <h1
          id="speaking-title"
          className="text-3xl sm:text-4xl md:text-5xl font-display font-bold tracking-tight text-[#141413]"
        >
          Speaking &amp; Press
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onInquireWithContext(
                'Speaking Fee & Keynote Availability',
                'Speaking Fee & Availability Request'
              )
            }
            className="px-4 py-2.5 text-xs font-medium text-[#141413] bg-white border border-[#E6E4DD] hover:border-[#141413]/40 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Request Fee</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="impact-active-pill px-5 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Book Stephanie</span>
          </button>
        </div>
      </header>

      {/* Spotlight Video Theater */}
      <section
        aria-label="Featured Keynote Videos"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <div className="lg:col-span-8 rounded-2xl overflow-hidden bg-[#0B0B0B] border border-[#E6E4DD] dark:border-white/[0.08] aspect-video">
          <iframe
            key={activeVideo.id}
            src={activeVideo.embedUrl}
            title={activeVideo.title}
            loading="lazy"
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>

        <div className="lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            {SPEAKING_VIDEOS.map((video, idx) => {
              const isSelected = idx === activeVideoIdx;
              const num = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setActiveVideoIdx(idx)}
                  aria-pressed={isSelected}
                  className={`w-full text-left p-5 rounded-2xl border transition-colors cursor-pointer flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-[#F2EFE9] border-[#141413]/30 dark:border-white/30'
                      : 'bg-white border-[#E6E4DD] hover:border-[#141413]/30 dark:border-white/[0.08]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      isSelected
                        ? 'impact-active-pill bg-[#141413] text-white dark:bg-neutral-100 dark:text-neutral-950'
                        : 'bg-[#F2EFE9] text-[#575652]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </span>

                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-mono tabular-nums text-[#575652]">
                      Talk {num}
                    </div>
                    <h2 className="text-sm sm:text-base font-display font-bold text-[#141413] leading-snug">
                      {video.title}
                    </h2>
                    <p className="text-xs text-[#575652] line-clamp-2">
                      {video.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onInquireWithContext(activeVideo.title, 'Keynote Speaking')}
            className="w-full px-5 py-3 rounded-xl border border-[#E6E4DD] hover:border-[#141413]/40 text-xs font-semibold text-[#141413] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Book This Keynote</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Selected Stages Grid */}
      <section aria-label="Selected Stages" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E4DD] pb-4">
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
            Selected Stages
          </h2>

          <FilterTabs
            ariaLabel="Filter speaking engagements"
            value={selectedSpeakingFormat}
            onChange={onSelectSpeakingFormat}
            options={(['All', 'Keynote', 'Fireside Chat', 'Panel', 'Broadcast'] as const).map(
              (fmt) => ({
                value: fmt,
                label: fmt,
              })
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredSpeaking.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSpeakingItem(item)}
              className="group text-left rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413]/35 dark:border-white/[0.08] dark:hover:border-white/25 p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 text-xs text-[#575652]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-semibold text-[#141413]">
                      {item.year}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.format}</span>
                  </div>
                  <span className="truncate">{item.location}</span>
                </div>

                <h3 className="text-lg sm:text-xl font-display font-bold tracking-tight text-[#141413] leading-snug text-balance">
                  {item.title}
                </h3>
              </div>

              <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#575652] truncate">
                  {item.event}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] shrink-0 whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                  <span>Notes</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Press & Features */}
      <section aria-label="Press and Features" className="space-y-6">
        <div className="border-b border-[#E6E4DD] pb-4">
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
            Press &amp; Features
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Featured Cover Story */}
          {leadPress && (
            <a
              href={leadPress.url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read "${leadPress.title}" published in ${leadPress.publisher} (opens in new tab)`}
              className="lg:col-span-5 group rounded-2xl bg-[#0B0B0B] text-white border border-neutral-800 hover:border-neutral-600 p-7 sm:p-8 flex flex-col justify-between gap-8 transition-colors"
            >
              <div className="flex items-center justify-between gap-3 text-xs text-neutral-400">
                <span className="font-semibold text-white">{leadPress.publisher}</span>
                <span className="font-mono tabular-nums">
                  {leadPress.category} · {leadPress.year}
                </span>
              </div>

              <h3 className="text-2xl sm:text-[26px] font-display font-bold tracking-tight text-white leading-snug text-balance">
                “{leadPress.title}”
              </h3>

              <div className="inline-flex items-center gap-2 text-xs font-semibold text-white group-hover:translate-x-0.5 transition-transform">
                <span>Read Feature</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </a>
          )}

          {/* Secondary Features Stack */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E6E4DD] dark:border-white/[0.08] divide-y divide-[#E6E4DD] flex flex-col justify-between">
            {otherPress.map((pub) => (
              <a
                key={pub.id}
                href={pub.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Read "${pub.title}" published in ${pub.publisher} (opens in new tab)`}
                className="group p-6 sm:px-7 flex items-center justify-between gap-6 hover:bg-[#F2EFE9]/50 transition-colors first:rounded-t-2xl last:rounded-b-2xl flex-1"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#575652]">
                    <span className="font-semibold text-[#141413]">{pub.publisher}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pub.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{pub.year}</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-display font-bold text-[#141413] group-hover:underline underline-offset-4 leading-snug">
                    “{pub.title}”
                  </h3>
                </div>

                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full border border-[#E6E4DD] group-hover:border-[#141413] flex items-center justify-center text-[#141413] shrink-0 transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </motion.div>
  );
}

export default SpeakingView;
