import React, { useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { SpeakingEngagement } from '../data/portfolioData';

interface SpeakingReaderModalProps {
  item: SpeakingEngagement | null;
  onClose: () => void;
  onBookTopic: (topicTitle: string) => void;
}

export const SpeakingReaderModal: React.FC<SpeakingReaderModalProps> = ({
  item,
  onClose,
  onBookTopic,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (item) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-speaking-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-[#FAF9F6] text-[#141413] rounded-t-2xl sm:rounded-2xl border border-[#E6E4DD] overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E6E4DD] bg-white shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#575652]">
            <span className="font-medium text-[#141413]">{item.format}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{item.date}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-lg border border-[#E6E4DD] flex items-center justify-center text-[#141413] hover:bg-[#141413] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto space-y-5">
          <div className="space-y-1.5 border-b border-[#E6E4DD] pb-5">
            <div className="text-xs text-[#575652]">
              {item.event} · {item.location}
            </div>
            <h2
              id="modal-speaking-title"
              className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]"
            >
              {item.title}
            </h2>
          </div>

          <div className="space-y-3">
            {item.fullText.map((paragraph, index) => (
              <p key={index} className="text-sm sm:text-base text-[#272725] leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E6E4DD] space-y-2.5">
            <h3 className="text-xs font-semibold text-[#141413]">Key Takeaways</h3>
            <ol className="space-y-2">
              {item.keyTakeaways.map((takeaway, idx) => (
                <li key={idx} className="text-sm text-[#3F3E3A] flex items-start gap-2.5">
                  <span className="text-xs font-semibold text-[#575652] tabular-nums pt-0.5">
                    {idx + 1}.
                  </span>
                  <span>{takeaway}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-[#E6E4DD] bg-white flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              const title = item.title;
              onClose();
              onBookTopic(title);
            }}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            Book This Talk
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
