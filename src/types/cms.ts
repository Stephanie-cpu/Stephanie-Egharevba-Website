import { ProjectCategory } from '../data/portfolioData';

export interface CmsSiteSettings {
  heroTagline: string;
  heroQuote: string;
  heroSubtext: string;
  seoTitle: string;
  seoDescription: string;
  linkedinUrl: string;
  instagramUrl: string;
  substackUrl?: string;
  bookingCalendarUrl?: string;
}

export interface CmsProjectRecord {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<ProjectCategory, 'All'>;
  year: string;
  organization: string;
  role: string;
  summary: string;
  challenge: string;
  intervention: string;
  impactMetrics: string;
  imageUrl: string;
  imageAlt: string;
  status: 'draft' | 'published' | 'scheduled';
  scheduledDate?: string;
  authorUid: string;
}

export interface CmsArticleRecord {
  id: string;
  title: string;
  publisher: string;
  year: string;
  category: 'Feature' | 'Profile' | 'Interview' | 'Op-Ed' | 'Testimonial';
  excerpt: string;
  externalUrl?: string;
  imageAlt: string;
  status: 'draft' | 'published' | 'scheduled';
  authorUid: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  organization: string;
  inquiryType: string;
  eventDateOrTimeline?: string;
  budgetRange?: string;
  message: string;
  ndpaConsent: boolean;
  status: 'new' | 'replied' | 'archived';
  createdAt?: { seconds: number };
}

export interface NewsletterRecord {
  id: string;
  email: string;
  consent: boolean;
  createdAt?: { seconds: number };
}
