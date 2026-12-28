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
    scope: 'Web & mobile accessibility remediation.',
    enquiryType: 'WCAG Accessibility Audit',
  },
  {
    num: '02',
    title: 'D&I Advisory',
    scope: 'Accessible grantmaking & hiring pipelines.',
    enquiryType: 'D&I Strategy Advisory',
  },
  {
    num: '03',
    title: 'Keynotes & Workshops',
    scope: 'Executive briefings & engineering sprints.',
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
      className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12 sm:space-y-14"
    >
      {/* Header + Filters */}
      <header className="space-y-5 border-b border-[#E6E4DD] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold tracking-tight text-[#141413]">
            Work &amp; Audits
          </h1>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="impact-active-pill px-5 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-white dark:text-[#141413] dark:hover:bg-neutral-200 rounded-full transition-colors inline-flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto shrink-0 whitespace-nowrap"
          >
            <span>Book an Audit</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <FilterTabs
          ariaLabel="Filter case studies by category"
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
      </header>

      {/* Crisp, Scannable Case Study Cards (Photo-Free, Minimal Copy) */}
      <section aria-label="Case Studies">
        {filteredProjects.length === 0 ? (
          <div className="py-12 text-center border border-[#E6E4DD] rounded-2xl bg-white space-y-3">
            <p className="text-sm text-[#575652]">No projects in this category.</p>
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="text-xs font-semibold text-[#141413] underline underline-offset-4 cursor-pointer"
            >
              View All
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {filteredProjects.map((project, idx) => {
              const indexLabel = String(idx + 1).padStart(2, '0');
              const isLeadSpan = filteredProjects.length % 2 === 1 && idx === 0;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setActiveProject(project)}
                  className={`group text-left rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] dark:border-[#262C3A] dark:hover:border-white/50 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors cursor-pointer ${
                    isLeadSpan ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#575652]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono tabular-nums font-semibold text-[#141413]">
                          {indexLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{project.category}</span>
                      </div>
                      <time className="font-mono tabular-nums shrink-0">{project.year}</time>
                    </div>

                    <h2
                      className={`font-display font-bold tracking-tight text-[#141413] leading-snug text-balance ${
                        isLeadSpan ? 'text-xl sm:text-2xl md:text-3xl' : 'text-lg sm:text-xl'
                      }`}
                    >
                      {project.title}
                    </h2>
                  </div>

                  <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#575652] truncate">
                      {project.organization}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] shrink-0 whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                      <span>View</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Lean 3-Column Consulting Row */}
      <section aria-label="Services" className="pt-10 border-t border-[#E6E4DD]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          {COMPACT_SERVICES.map((service) => (
            <div key={service.num} className="flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="font-mono text-xs tabular-nums text-[#575652]">
                  {service.num}
                </div>
                <h2 className="text-base sm:text-lg font-display font-bold text-[#141413]">
                  {service.title}
                </h2>
                <p className="text-xs text-[#575652]">{service.scope}</p>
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

      {/* Compact Expandable WCAG 2.2 Contrast Checker */}
      <section
        id="contrast-lab-section"
        aria-label="WCAG Contrast Lab"
        className="pt-8 border-t border-[#E6E4DD]"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#141413]">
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

      {/* Case Study Detail Modal */}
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
              className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#E6E4DD] p-6 sm:p-8 text-[#141413] shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#575652]">
                    {activeProject.category} ·{' '}
                    <time className="font-mono tabular-nums">{activeProject.year}</time>
                  </div>
                  <h2
                    id="case-study-modal-title"
                    className="text-xl sm:text-2xl font-display font-bold text-[#141413]"
                  >
                    {activeProject.title}
                  </h2>
                  <p className="text-xs text-[#575652]">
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

              <div className="space-y-3 text-xs sm:text-sm text-[#3F3E3A] leading-relaxed border-t border-[#E6E4DD] pt-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#141413] mb-0.5">Challenge</h3>
                  <p>{activeProject.challenge}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#141413] mb-0.5">Approach</h3>
                  <p>{activeProject.intervention}</p>
                </div>
              </div>

              <div className="border-t border-[#E6E4DD] pt-4 space-y-2">
                <h3 className="text-xs font-semibold text-[#141413]">Outcomes</h3>
                <ul className="space-y-1.5">
                  {activeProject.impactMetrics.map((metric, mIdx) => (
                    <li
                      key={mIdx}
                      className="text-xs sm:text-sm text-[#3F3E3A] flex items-start gap-2"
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

              <div className="pt-3 border-t border-[#E6E4DD] flex flex-wrap items-center justify-between gap-3">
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
                  className="impact-active-pill px-5 py-2.5 rounded-full bg-[#141413] hover:bg-[#3F3E3A] dark:bg-white dark:text-[#141413] text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Enquire About Similar Work</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-full text-xs font-medium text-[#575652] hover:text-[#141413] cursor-pointer"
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
