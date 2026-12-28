import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Check, SlidersHorizontal, X } from 'lucide-react';
import {
  ProjectItem,
  ProjectCategory,
  PageId,
  ServicePillarItem,
} from '../data/portfolioData';
import { FilterTabs } from './FilterTabs';
import { AccessibilitySandbox } from './AccessibilitySandbox';
import { useScrambleTitle } from '../lib/scrambleText';

interface WorkViewProps {
  allProjects: ProjectItem[];
  selectedCategory: ProjectCategory;
  onSelectCategory: (cat: ProjectCategory) => void;
  onNavigate: (page: PageId) => void;
  onInquireWithContext: (
    contextTitle: string,
    enquiryType: ServicePillarItem['enquiryType']
  ) => void;
  reduceMotion?: boolean;
}

const COMPACT_SERVICES: {
  num: string;
  title: string;
  scope: string;
  enquiryType: ServicePillarItem['enquiryType'];
}[] = [
  {
    num: '01',
    title: 'WCAG 2.2 Audits',
    scope: 'Manual & automated web and mobile remediation.',
    enquiryType: 'WCAG Accessibility Audit',
  },
  {
    num: '02',
    title: 'Inclusive Program & D&I Advisory',
    scope: 'Accessible grantmaking, LMS, and hiring pipelines.',
    enquiryType: 'D&I Strategy Advisory',
  },
  {
    num: '03',
    title: 'Keynotes & Workshops',
    scope: 'Executive briefings and engineering accessibility sprints.',
    enquiryType: 'Keynote Speaking',
  },
];

export function WorkView({
  allProjects,
  selectedCategory,
  onSelectCategory,
  onNavigate,
  onInquireWithContext,
  reduceMotion = false,
}: WorkViewProps) {
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [showContrastTool, setShowContrastTool] = useState(false);
  useScrambleTitle('#work-title', !reduceMotion, 0.8);

  const filteredProjects = useMemo(
    () =>
      selectedCategory === 'All'
        ? allProjects
        : allProjects.filter((p) => p.category === selectedCategory),
    [allProjects, selectedCategory]
  );

  const handleCloseModal = useCallback(() => {
    setActiveProject(null);
  }, []);

  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, handleCloseModal]);

  return (
    <motion.div
      key="page-work"
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12 sm:space-y-16"
    >
      {/* Header + Filter Controls */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-[#E6E4DD] pb-6">
        <h1
          id="work-title"
          className="text-3xl sm:text-4xl md:text-5xl font-display font-bold tracking-tight text-[#141413]"
        >
          Work &amp; Audits
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterTabs
            ariaLabel="Filter projects by category"
            value={selectedCategory}
            onChange={onSelectCategory}
            options={(
              ['All', 'WCAG & Accessibility', 'D&I Strategy', 'Workforce & Tech'] as const
            ).map((cat) => ({
              value: cat,
              label: cat,
              count:
                cat === 'All'
                  ? allProjects.length
                  : allProjects.filter((p) => p.category === cat).length,
            }))}
          />

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="impact-active-pill px-4 py-2 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            Book an Audit
          </button>
        </div>
      </header>

      {/* Editorial 2-Column Case Study Grid */}
      <section aria-label="Selected Case Studies">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredProjects.map((project, idx) => {
            const indexLabel = String(idx + 1).padStart(2, '0');
            const isLeadSpan =
              selectedCategory === 'All' && filteredProjects.length % 2 === 1 && idx === 0;

            return (
              <button
                key={project.id}
                type="button"
                onClick={() => setActiveProject(project)}
                className={`group text-left rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413]/35 dark:border-white/[0.08] dark:hover:border-white/25 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors cursor-pointer ${
                  isLeadSpan ? 'md:col-span-2' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 text-xs text-[#575652]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums font-semibold text-[#141413]">
                        {indexLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.category}</span>
                    </div>
                    <time className="font-mono tabular-nums">{project.year}</time>
                  </div>

                  <h2
                    className={`font-display font-bold tracking-tight text-[#141413] text-balance ${
                      isLeadSpan ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                    }`}
                  >
                    {project.title}
                  </h2>

                  <p className="text-xs sm:text-sm font-medium text-[#575652]">
                    {project.organization} — {project.role}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E6E4DD] flex items-end justify-between gap-4">
                  <p className="text-xs sm:text-sm text-[#272725] dark:text-neutral-200 leading-relaxed line-clamp-2">
                    {project.impactMetrics[0]}
                  </p>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] shrink-0 whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                    <span>Case Study</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Lean 3-Column Services Row */}
      <section aria-label="Services" className="pt-10 border-t border-[#E6E4DD]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {COMPACT_SERVICES.map((service) => (
            <div key={service.num} className="flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="font-mono text-xs tabular-nums text-[#575652]">
                  {service.num}
                </div>
                <h2 className="text-lg font-display font-bold text-[#141413]">
                  {service.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#575652] leading-relaxed">
                  {service.scope}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onInquireWithContext(service.title, service.enquiryType)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:underline underline-offset-4 cursor-pointer w-fit"
              >
                <span>Commission</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Optional Expandable WCAG Contrast Tool */}
      <section aria-label="WCAG Contrast Tool" className="pt-8 border-t border-[#E6E4DD]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#141413]">
            <SlidersHorizontal className="w-4 h-4 text-[#575652]" aria-hidden="true" />
            <span>WCAG 2.2 Contrast Checker</span>
          </div>

          <button
            type="button"
            aria-expanded={showContrastTool}
            onClick={() => setShowContrastTool((prev) => !prev)}
            className="px-4 py-2 rounded-full border border-[#E6E4DD] hover:border-[#141413]/40 text-xs font-medium text-[#141413] transition-colors cursor-pointer whitespace-nowrap"
          >
            {showContrastTool ? 'Hide Tool' : 'Open Tool'}
          </button>
        </div>

        {showContrastTool && (
          <div className="pt-6">
            <AccessibilitySandbox />
          </div>
        )}
      </section>

      {/* Full Case Study Reader Modal */}
      <AnimatePresence>
        {activeProject && (
          <motion.div
            key="case-study-modal-backdrop"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={handleCloseModal}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="case-study-modal-title"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#E6E4DD] p-6 sm:p-8 text-[#141413] shadow-2xl space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#575652]">
                    <span>{activeProject.category}</span>
                    <span aria-hidden="true">·</span>
                    <time className="font-mono tabular-nums">{activeProject.year}</time>
                  </div>
                  <h2
                    id="case-study-modal-title"
                    className="text-xl sm:text-2xl font-display font-bold text-[#141413]"
                  >
                    {activeProject.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#575652]">
                    {activeProject.organization} — {activeProject.role}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  aria-label="Close case study"
                  className="w-10 h-10 rounded-full bg-[#F2EFE9] hover:bg-[#E6E4DD] text-[#575652] hover:text-[#141413] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 text-sm text-[#3F3E3A] leading-relaxed border-t border-[#E6E4DD] pt-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#141413] mb-1">Challenge</h3>
                  <p>{activeProject.challenge}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#141413] mb-1">Approach</h3>
                  <p>{activeProject.intervention}</p>
                </div>
              </div>

              <div className="border-t border-[#E6E4DD] pt-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#141413]">Outcomes</h3>
                <ul className="space-y-2">
                  {activeProject.impactMetrics.map((metric, mIdx) => (
                    <li
                      key={mIdx}
                      className="text-xs sm:text-sm text-[#3F3E3A] flex items-start gap-2.5"
                    >
                      <Check
                        aria-hidden="true"
                        className="w-4 h-4 text-[#141413] shrink-0 mt-0.5"
                      />
                      <span>{metric}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[#E6E4DD] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const projectToInquire = activeProject;
                    handleCloseModal();
                    onInquireWithContext(
                      projectToInquire.title,
                      projectToInquire.category === 'WCAG & Accessibility'
                        ? 'WCAG Accessibility Audit'
                        : 'D&I Strategy Advisory'
                    );
                  }}
                  className="impact-active-pill px-6 py-3 rounded-full bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Enquire About Similar Work</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2.5 rounded-full text-xs font-medium text-[#575652] hover:text-[#141413] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default WorkView;
