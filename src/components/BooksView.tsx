import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, BookOpen, Check, X } from 'lucide-react';
import { STEPHANIE_BOOKS, BookItem, PageId } from '../data/portfolioData';
import { BookMockup } from './BookMockup';
import { useScrambleTitle } from '../lib/scrambleText';

interface BooksViewProps {
  onNavigate?: (page: PageId) => void;
  reduceMotion?: boolean;
}

function formatTagLabel(tag: string): string {
  return tag
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function BooksView({ reduceMotion = false }: BooksViewProps) {
  const [previewBook, setPreviewBook] = useState<BookItem | null>(null);
  useScrambleTitle('#books-title', !reduceMotion, 0.8);

  const handleClosePreview = useCallback(() => {
    setPreviewBook(null);
  }, []);

  useEffect(() => {
    if (!previewBook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClosePreview();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewBook, handleClosePreview]);

  return (
    <motion.div
      key="page-books"
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-10 sm:space-y-12"
    >
      <header className="border-b border-[#E6E4DD] pb-6">
        <h1
          id="books-title"
          className="text-3xl sm:text-4xl md:text-5xl font-display font-bold tracking-tight text-[#141413]"
        >
          Books &amp; Toolkits
        </h1>
      </header>

      <div className="divide-y divide-[#E6E4DD]">
        {STEPHANIE_BOOKS.map((book, idx) => {
          const editionNum = String(idx + 1).padStart(2, '0');
          const imageOnRight = idx % 2 === 1;

          return (
            <article
              key={book.id}
              className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center ${
                idx === 0 ? 'pb-12 sm:pb-14' : 'py-12 sm:py-14'
              }`}
            >
              {/* Tactile Book Stage */}
              <div
                className={`lg:col-span-5 ${
                  imageOnRight ? 'order-1 lg:order-2' : 'order-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPreviewBook(book)}
                  aria-label={`Preview ${book.title}`}
                  className="group w-full rounded-2xl bg-[#F2EFE9] border border-[#E6E4DD] hover:border-[#141413]/30 dark:border-white/[0.08] p-8 sm:p-10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <BookMockup book={book} variant="showcase" />
                </button>
              </div>

              {/* Concise Editorial Details */}
              <div
                className={`lg:col-span-7 space-y-5 ${
                  imageOnRight ? 'order-2 lg:order-1' : 'order-2'
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-[#575652]">
                  <span className="font-mono tabular-nums font-semibold text-[#141413]">
                    {editionNum}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatTagLabel(book.tag)}</span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413] text-balance">
                    {book.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#575652]">
                    {book.subtitle}
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={book.selarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Get ${book.title} on Selar (opens in new tab)`}
                    className="impact-active-pill px-6 py-3 rounded-full bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Get on Selar</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setPreviewBook(book)}
                    className="px-5 py-3 rounded-full border border-[#E6E4DD] hover:border-[#141413]/40 text-[#141413] text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Book Preview Modal */}
      <AnimatePresence>
        {previewBook && (
          <motion.div
            key="book-preview-backdrop"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={handleClosePreview}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="book-preview-title"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#E6E4DD] p-6 sm:p-8 text-[#141413] shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#575652]">
                    {formatTagLabel(previewBook.tag)}
                  </div>
                  <h2
                    id="book-preview-title"
                    className="text-xl sm:text-2xl font-display font-bold text-[#141413]"
                  >
                    {previewBook.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleClosePreview}
                  aria-label="Close book preview"
                  className="w-10 h-10 rounded-full bg-[#F2EFE9] hover:bg-[#E6E4DD] text-[#575652] hover:text-[#141413] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <p className="text-sm text-[#3F3E3A] leading-relaxed">
                {previewBook.description}
              </p>

              <ul className="space-y-2.5 border-t border-[#E6E4DD] pt-4">
                {previewBook.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-xs sm:text-sm text-[#3F3E3A] flex items-start gap-2.5"
                  >
                    <Check
                      aria-hidden="true"
                      className="w-4 h-4 text-[#141413] shrink-0 mt-0.5"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex items-center justify-between gap-3">
                <a
                  href={previewBook.selarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="impact-active-pill px-6 py-3 rounded-full bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Get on Selar</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleClosePreview}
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

export default BooksView;
