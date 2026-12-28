import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Mail,
  Send,
} from 'lucide-react';
import { BUYER_FAQ_ITEMS } from '../data/portfolioData';
import type { CmsSiteSettings } from '../types/cms';
import { useScrambleTitle } from '../lib/scrambleText';

export type EngagementTrack =
  | '1-on-1 Advisory Session'
  | 'Keynote Speaking'
  | 'WCAG Accessibility Audit'
  | 'D&I Strategy Advisory'
  | 'Speaking Fee & Availability Request'
  | 'Media & Press';

export interface SavedInquirySummary {
  referenceId: string;
  name: string;
  email: string;
  organization: string;
  engagementType: string;
  timeline: string;
  budgetRange?: string;
  message: string;
  confirmationMessage: string;
  submittedAt: string;
}

interface ContactViewProps {
  siteSettings: CmsSiteSettings;
  defaultSubstackUrl: string;
  engagementType: EngagementTrack;
  onChangeEngagementType: (type: EngagementTrack) => void;
  contactName: string;
  onChangeContactName: (val: string) => void;
  contactEmail: string;
  onChangeContactEmail: (val: string) => void;
  contactOrg: string;
  onChangeContactOrg: (val: string) => void;
  timeline: string;
  onChangeTimeline: (val: string) => void;
  budgetRange: string;
  onChangeBudgetRange: (val: string) => void;
  contactMessage: string;
  onChangeContactMessage: (val: string) => void;
  ndpaConsent: boolean;
  onChangeNdpaConsent: (val: boolean) => void;
  sendConfirmationCopy: boolean;
  onChangeSendConfirmationCopy: (val: boolean) => void;
  honeypotWebsite: string;
  onChangeHoneypotWebsite: (val: string) => void;
  formErrors: Record<string, string>;
  touchedFields: Record<string, boolean>;
  onFieldBlur: (field: 'name' | 'email' | 'message', val: string) => void;
  onClearOrValidateField: (field: 'name' | 'email' | 'message' | 'ndpaConsent', val: string | boolean) => void;
  isSubmittingEnquiry: boolean;
  submittedInquiry: SavedInquirySummary | null;
  onResetSubmittedInquiry: () => void;
  onSubmitEnquiry: (e: React.FormEvent) => void;
  onOpenPrivacyModal: () => void;
  onDownloadMediaKit: () => void;
  downloadedMediaKit: boolean;
  newsletterEmail: string;
  onChangeNewsletterEmail: (val: string) => void;
  newsletterConsent: boolean;
  onChangeNewsletterConsent: (val: boolean) => void;
  newsletterStatus: 'idle' | 'loading' | 'success' | 'error';
  newsletterErrorMessage: string;
  onSubmitNewsletter: (e: React.FormEvent) => void;
  reduceMotion?: boolean;
}

const ENGAGEMENT_OPTIONS: { id: EngagementTrack; label: string }[] = [
  { id: 'Keynote Speaking', label: 'Keynote Speaking' },
  { id: 'WCAG Accessibility Audit', label: 'WCAG 2.2 Audit' },
  { id: 'D&I Strategy Advisory', label: 'D&I Advisory' },
  { id: 'Speaking Fee & Availability Request', label: 'Fees & Dates' },
  { id: '1-on-1 Advisory Session', label: '1-on-1 Session' },
  { id: 'Media & Press', label: 'Media & Press' },
];

export function ContactView({
  siteSettings,
  defaultSubstackUrl,
  engagementType,
  onChangeEngagementType,
  contactName,
  onChangeContactName,
  contactEmail,
  onChangeContactEmail,
  contactOrg,
  onChangeContactOrg,
  timeline,
  onChangeTimeline,
  budgetRange,
  onChangeBudgetRange,
  contactMessage,
  onChangeContactMessage,
  ndpaConsent,
  onChangeNdpaConsent,
  sendConfirmationCopy,
  onChangeSendConfirmationCopy,
  honeypotWebsite,
  onChangeHoneypotWebsite,
  formErrors,
  touchedFields,
  onFieldBlur,
  onClearOrValidateField,
  isSubmittingEnquiry,
  submittedInquiry,
  onResetSubmittedInquiry,
  onSubmitEnquiry,
  onOpenPrivacyModal,
  onDownloadMediaKit,
  downloadedMediaKit,
  newsletterEmail,
  onChangeNewsletterEmail,
  newsletterConsent,
  onChangeNewsletterConsent,
  newsletterStatus,
  newsletterErrorMessage,
  onSubmitNewsletter,
  reduceMotion = false,
}: ContactViewProps) {
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  useScrambleTitle('#contact-title', !reduceMotion, 0.8);

  return (
    <motion.div
      key="page-contact"
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14 sm:space-y-20"
    >
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E4DD] pb-6">
        <div className="space-y-1.5">
          <h1
            id="contact-title"
            className="text-3xl sm:text-4xl md:text-5xl font-display font-bold tracking-tight text-[#141413]"
          >
            Enquiries &amp; Booking
          </h1>
          <p className="text-xs sm:text-sm text-[#575652]">
            Lagos &amp; Global Remote · Replies within 24–48 hours
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadMediaKit}
          className="px-4 py-2.5 rounded-xl border border-[#E6E4DD] hover:border-[#141413]/40 bg-white text-xs font-semibold text-[#141413] inline-flex items-center gap-2 transition-colors cursor-pointer w-fit whitespace-nowrap"
        >
          {downloadedMediaKit ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>Speaker Kit Downloaded</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Speaker &amp; Fee One-Pager</span>
            </>
          )}
        </button>
      </header>

      {/* Main Split: Direct Booking Rail + Clean Brief Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Rail */}
        <div className="lg:col-span-5 space-y-8">
          {/* Calendar Spotlight Card */}
          <div className="rounded-2xl bg-[#0B0B0B] text-white border border-neutral-800 p-7 space-y-4">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>1-on-1 Advisory</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-white">
              Schedule a Live Consultation
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              Book a strategy call for WCAG 2.2 audits or keynote planning directly on Google
              Calendar.
            </p>
            <a
              href={siteSettings.bookingCalendarUrl || 'https://calendar.app.google/HMDVYAq5z6YdywrE9'}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Book a 1-on-1 session with Stephanie Egharevba on Google Calendar (opens in new tab)"
              className="impact-active-pill w-full min-h-[44px] flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-neutral-950 bg-neutral-100 hover:bg-neutral-200 rounded-full transition-colors whitespace-nowrap"
            >
              <span>Book on Google Calendar</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          {/* Open Contact Directory */}
          <dl className="divide-y divide-[#E6E4DD] border-y border-[#E6E4DD] text-sm">
            <div className="py-4 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#575652] flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Email</span>
              </dt>
              <dd>
                <a
                  href="mailto:stephanieegharevba83@gmail.com"
                  className="font-medium text-[#141413] hover:underline underline-offset-4 break-all"
                >
                  stephanieegharevba83@gmail.com
                </a>
              </dd>
            </div>

            <div className="py-4 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#575652]">Channels</dt>
              <dd className="flex flex-wrap items-center justify-end gap-4 text-xs font-semibold">
                <a
                  href={siteSettings.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#141413] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3 opacity-60" aria-hidden="true" />
                </a>
                <a
                  href={siteSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#141413] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3 h-3 opacity-60" aria-hidden="true" />
                </a>
                <a
                  href={siteSettings.substackUrl || defaultSubstackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#141413] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Substack</span>
                  <ArrowUpRight className="w-3 h-3 opacity-60" aria-hidden="true" />
                </a>
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7 bg-white border border-[#E6E4DD] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8">
          {submittedInquiry ? (
            <div className="space-y-5" role="status" aria-live="polite">
              <div className="flex items-start justify-between gap-4 border-b border-[#E6E4DD] pb-4">
                <div className="space-y-1">
                  <span className="font-mono text-xs text-emerald-700 font-semibold">
                    Confirmed · {submittedInquiry.referenceId}
                  </span>
                  <h2 className="text-xl font-display font-bold text-[#141413]">
                    Enquiry Logged, {submittedInquiry.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onResetSubmittedInquiry}
                  className="text-xs font-medium text-[#141413] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  New Enquiry
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[#3F3E3A] leading-relaxed">
                {submittedInquiry.confirmationMessage}
                {sendConfirmationCopy
                  ? ` A copy has been sent to ${submittedInquiry.email}.`
                  : ''}
              </p>

              <dl className="divide-y divide-[#E6E4DD] border-y border-[#E6E4DD] text-xs">
                <div className="py-3 grid grid-cols-3 gap-2">
                  <dt className="text-[#575652]">Engagement</dt>
                  <dd className="col-span-2 font-medium text-[#141413]">
                    {submittedInquiry.engagementType} · {submittedInquiry.organization}
                  </dd>
                </div>
                <div className="py-3 grid grid-cols-3 gap-2">
                  <dt className="text-[#575652]">Timeline</dt>
                  <dd className="col-span-2 text-[#141413]">
                    {submittedInquiry.timeline}
                    {submittedInquiry.budgetRange ? ` · ${submittedInquiry.budgetRange}` : ''}
                  </dd>
                </div>
                <div className="py-3 space-y-1">
                  <dt className="text-[#575652]">Brief</dt>
                  <dd className="text-[#141413] leading-relaxed whitespace-pre-wrap">
                    {submittedInquiry.message}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const body = `REF: ${submittedInquiry.referenceId}\nTO: stephanieegharevba83@gmail.com\nSUBJECT: ${submittedInquiry.engagementType}\nFROM: ${submittedInquiry.name}\n\n${submittedInquiry.message}`;
                    navigator.clipboard.writeText(body);
                    setCopiedReceipt(true);
                    setTimeout(() => setCopiedReceipt(false), 2000);
                  }}
                  className="impact-active-pill px-5 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 rounded-full inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedReceipt ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedReceipt ? 'Copied' : 'Copy Receipt'}</span>
                </button>

                <a
                  href={`mailto:stephanieegharevba83@gmail.com?subject=${encodeURIComponent(
                    `[${submittedInquiry.referenceId}] ${submittedInquiry.engagementType} | ${submittedInquiry.organization}`
                  )}&body=${encodeURIComponent(submittedInquiry.message)}`}
                  className="px-4 py-2.5 text-xs font-medium text-[#141413] border border-[#E6E4DD] rounded-full inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open in Email App</span>
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmitEnquiry} noValidate className="space-y-5">
              {/* Honeypot */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="c-website">Leave this field empty</label>
                <input
                  id="c-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypotWebsite}
                  onChange={(e) => onChangeHoneypotWebsite(e.target.value)}
                />
              </div>

              {/* Clean Segmented Topic Selector */}
              <div className="space-y-2 pb-4 border-b border-[#E6E4DD]">
                <label className="block text-xs font-semibold text-[#141413]">
                  Enquiry Topic
                </label>
                <div
                  role="group"
                  aria-label="Select enquiry topic"
                  className="flex flex-wrap gap-2"
                >
                  {ENGAGEMENT_OPTIONS.map((opt) => {
                    const isSelected = engagementType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onChangeEngagementType(opt.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'impact-active-pill bg-[#141413] text-white dark:bg-neutral-100 dark:text-neutral-950 font-semibold'
                            : 'bg-[#FAF9F6] text-[#575652] border border-[#E6E4DD] hover:border-[#141413]/40 hover:text-[#141413]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formErrors.general && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
                >
                  {formErrors.general}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="c-name"
                    className="block text-xs font-semibold text-[#141413] mb-1.5"
                  >
                    Full Name <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    aria-invalid={Boolean(formErrors.name)}
                    aria-describedby={formErrors.name ? 'c-name-error' : undefined}
                    value={contactName}
                    onBlur={() => onFieldBlur('name', contactName)}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeContactName(val);
                      if (touchedFields.name || formErrors.name) {
                        onClearOrValidateField('name', val);
                      }
                    }}
                    placeholder="Your name"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-lg transition-colors outline-none ${
                      formErrors.name
                        ? 'bg-red-50/50 border-2 border-red-500 text-[#141413]'
                        : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                    }`}
                  />
                  {formErrors.name && (
                    <p
                      id="c-name-error"
                      role="alert"
                      className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{formErrors.name}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="c-email"
                    className="block text-xs font-semibold text-[#141413] mb-1.5"
                  >
                    Email Address <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    aria-invalid={Boolean(formErrors.email)}
                    aria-describedby={formErrors.email ? 'c-email-error' : undefined}
                    value={contactEmail}
                    onBlur={() => onFieldBlur('email', contactEmail)}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeContactEmail(val);
                      if (touchedFields.email || formErrors.email) {
                        onClearOrValidateField('email', val);
                      }
                    }}
                    placeholder="you@organization.com"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-lg transition-colors outline-none ${
                      formErrors.email
                        ? 'bg-red-50/50 border-2 border-red-500 text-[#141413]'
                        : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                    }`}
                  />
                  {formErrors.email && (
                    <p
                      id="c-email-error"
                      role="alert"
                      className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{formErrors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="c-org"
                    className="block text-xs font-semibold text-[#141413] mb-1.5"
                  >
                    Organization / Event
                  </label>
                  <input
                    id="c-org"
                    type="text"
                    value={contactOrg}
                    onChange={(e) => onChangeContactOrg(e.target.value)}
                    placeholder="Company or conference"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413] rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="c-budget"
                    className="block text-xs font-semibold text-[#141413] mb-1.5"
                  >
                    Fee / Engagement Tier
                  </label>
                  <select
                    id="c-budget"
                    value={budgetRange}
                    onChange={(e) => onChangeBudgetRange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413] rounded-lg outline-none"
                  >
                    <option value="">Select tier (optional)</option>
                    <option value="Corporate / International Keynote">
                      Corporate / International Keynote
                    </option>
                    <option value="Full Platform WCAG Audit">
                      Full Platform WCAG Audit
                    </option>
                    <option value="NGO / Academic / Ecosystem Rate">
                      NGO / Academic Rate
                    </option>
                    <option value="Request Official Fee Schedule">
                      Request Fee Schedule
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="c-timeline"
                  className="block text-xs font-semibold text-[#141413] mb-1.5"
                >
                  {engagementType === 'WCAG Accessibility Audit'
                    ? 'Target Audit Window'
                    : 'Date & Format (In-Person or Virtual)'}
                </label>
                <input
                  id="c-timeline"
                  type="text"
                  value={timeline}
                  onChange={(e) => onChangeTimeline(e.target.value)}
                  placeholder={
                    engagementType === 'WCAG Accessibility Audit'
                      ? 'e.g., Q3 2026 · Web + iOS app'
                      : 'e.g., Nov 15, 2026 · Lagos or Virtual'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413] rounded-lg outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="c-msg"
                  className="block text-xs font-semibold text-[#141413] mb-1.5"
                >
                  Brief <span className="text-red-600" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="c-msg"
                  required
                  rows={4}
                  aria-invalid={Boolean(formErrors.message)}
                  aria-describedby={formErrors.message ? 'c-msg-error' : undefined}
                  value={contactMessage}
                  onBlur={() => onFieldBlur('message', contactMessage)}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeContactMessage(val);
                    if (touchedFields.message || formErrors.message) {
                      onClearOrValidateField('message', val);
                    }
                  }}
                  placeholder={
                    engagementType === 'WCAG Accessibility Audit'
                      ? 'Product URL/platforms, WCAG 2.2 AA goals, and key user flows...'
                      : 'Event city, audience size, session format, and goals...'
                  }
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg transition-colors outline-none ${
                    formErrors.message
                      ? 'bg-red-50/50 border-2 border-red-500 text-[#141413]'
                      : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                  }`}
                />
                {formErrors.message && (
                  <p
                    id="c-msg-error"
                    role="alert"
                    className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{formErrors.message}</span>
                  </p>
                )}
              </div>

              {/* Clean Checkboxes */}
              <div className="space-y-2.5 pt-1 text-xs text-[#3F3E3A]">
                <div>
                  <label
                    htmlFor="c-ndpa-consent"
                    className="flex items-start gap-2.5 cursor-pointer select-none"
                  >
                    <input
                      id="c-ndpa-consent"
                      type="checkbox"
                      required
                      aria-invalid={Boolean(formErrors.ndpaConsent)}
                      aria-describedby={
                        formErrors.ndpaConsent ? 'c-ndpa-consent-error' : undefined
                      }
                      checked={ndpaConsent}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChangeNdpaConsent(checked);
                        onClearOrValidateField('ndpaConsent', checked);
                      }}
                      className="mt-0.5 w-4 h-4 rounded border-[#8E8C84] text-[#141413] cursor-pointer shrink-0"
                    />
                    <span className="leading-relaxed">
                      I consent to enquiry storage under the{' '}
                      <button
                        type="button"
                        onClick={onOpenPrivacyModal}
                        className="underline font-semibold text-[#141413] hover:text-[#575652] cursor-pointer"
                      >
                        NDPA &amp; GDPR Privacy Policy
                      </button>
                      .
                    </span>
                  </label>

                  {formErrors.ndpaConsent && (
                    <p
                      id="c-ndpa-consent-error"
                      role="alert"
                      className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{formErrors.ndpaConsent}</span>
                    </p>
                  )}
                </div>

                <label
                  htmlFor="c-receipt-copy"
                  className="flex items-center gap-2.5 cursor-pointer select-none"
                >
                  <input
                    id="c-receipt-copy"
                    type="checkbox"
                    checked={sendConfirmationCopy}
                    onChange={(e) => onChangeSendConfirmationCopy(e.target.checked)}
                    className="w-4 h-4 rounded border-[#8E8C84] text-[#141413] cursor-pointer shrink-0"
                  />
                  <span>Email me a confirmation copy with reference ID</span>
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmittingEnquiry}
                  className="impact-active-pill w-full sm:w-auto px-7 py-3 text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200 disabled:opacity-50 rounded-full inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isSubmittingEnquiry ? 'Sending...' : 'Send Enquiry'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Newsletter Sign-Up */}
      <section
        aria-label="Newsletter Sign-up"
        className="border-t border-[#E6E4DD] pt-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-1 max-w-md">
          <h2 className="text-xl font-display font-bold text-[#141413]">
            The Unbias Newsletter
          </h2>
          <p className="text-xs sm:text-sm text-[#575652]">
            Notes on WCAG 2.2 audits, inclusive design, and book releases.
          </p>
        </div>

        <div className="w-full lg:w-auto">
          {newsletterStatus === 'success' ? (
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Subscribed. Check your inbox to confirm.</span>
            </div>
          ) : (
            <form
              onSubmit={onSubmitNewsletter}
              noValidate
              className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3"
            >
              <div className="space-y-1.5">
                <label htmlFor="nl-email" className="sr-only">
                  Email address for newsletter
                </label>
                <input
                  id="nl-email"
                  type="email"
                  required
                  aria-invalid={newsletterStatus === 'error'}
                  aria-describedby={newsletterStatus === 'error' ? 'nl-email-error' : undefined}
                  value={newsletterEmail}
                  onChange={(e) => onChangeNewsletterEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className={`px-4 py-2.5 text-sm rounded-lg w-full sm:w-64 outline-none transition-colors ${
                    newsletterStatus === 'error'
                      ? 'bg-red-50/50 border-2 border-red-500 text-[#141413]'
                      : 'bg-white border border-[#E6E4DD] focus:border-[#141413]'
                  }`}
                />
                <label className="flex items-center gap-1.5 text-[11px] text-[#575652] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newsletterConsent}
                    onChange={(e) => onChangeNewsletterConsent(e.target.checked)}
                    className="rounded border-[#8E8C84]"
                  />
                  <span>Agree to email updates</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="impact-active-pill px-5 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-neutral-100 dark:text-neutral-950 disabled:opacity-50 rounded-full transition-colors cursor-pointer shrink-0"
              >
                {newsletterStatus === 'loading' ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          )}
          {newsletterStatus === 'error' && newsletterErrorMessage && (
            <p
              id="nl-email-error"
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-red-600 mt-2"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{newsletterErrorMessage}</span>
            </p>
          )}
        </div>
      </section>

      {/* Booking FAQ */}
      <section aria-labelledby="contact-faq-heading" className="border-t border-[#E6E4DD] pt-10 space-y-5">
        <h2
          id="contact-faq-heading"
          className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]"
        >
          Booking FAQ
        </h2>

        <div className="divide-y divide-[#E6E4DD] border-y border-[#E6E4DD]">
          {BUYER_FAQ_ITEMS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.id}>
                <h3 className="m-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    aria-controls={`contact-faq-panel-${idx}`}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left hover:opacity-75 transition-opacity cursor-pointer"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-mono text-xs text-[#575652] tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm sm:text-base font-display font-bold text-[#141413]">
                        {faq.question}
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-4 h-4 text-[#575652] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={`contact-faq-panel-${idx}`}
                    role="region"
                    className="pb-4 pl-7 text-xs sm:text-sm text-[#3F3E3A] leading-relaxed max-w-3xl"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}

export default ContactView;
