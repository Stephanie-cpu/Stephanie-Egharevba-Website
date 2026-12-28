import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileText,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Mic,
  Phone,
  Play,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import {
  CORE_SERVICE_PILLARS,
  BUYER_FAQ_ITEMS,
  INITIAL_PROJECTS,
  PageId,
  ProjectCategory,
  ProjectItem,
  PUBLICATIONS_AND_FEATURES,
  SPEAKING_AND_WRITING,
  SPEAKING_VIDEOS,
  SpeakingEngagement,
  STEPHANIE_BOOKS,
  STEPHANIE_PORTRAITS,
} from './data/portfolioData';
import { BookMockup } from './components/BookMockup';
import { AccessibilitySandbox } from './components/AccessibilitySandbox';
import { EditorialPreloader } from './components/EditorialPreloader';
import { SpeakingReaderModal } from './components/ProjectModals';
import { PhotoGalleryPressKit } from './components/PhotoGalleryPressKit';
import { StoryAndCvView } from './components/StoryAndCvView';
import { BlogView } from './components/BlogView';
import NavigationDrawer from './components/NavigationDrawer';
import SocialMarqueeFooter from './components/SocialMarqueeFooter';
import MyImpactSection from './components/MyImpactSection';
import { ImpactView } from './components/ImpactView';
import { FilterTabs } from './components/FilterTabs';
import {
  FloatingAccessibilityWidget,
  AccessibilityPreferences,
} from './components/FloatingAccessibilityWidget';
import type {
  CmsSiteSettings,
  CmsProjectRecord,
  CmsArticleRecord,
} from './types/cms';
import { downloadSpeakerMediaKitOnePager } from './lib/mediaKitDownload';
import { CmsPortalView } from './components/CmsPortalView';
import { db } from './lib/firebase';

const DEFAULT_LINKEDIN_URL =
  'https://www.linkedin.com/in/egharevbastephanie?utm_source=share_via&utm_content=profile&utm_medium=member_android';
const DEFAULT_INSTAGRAM_URL =
  'https://www.instagram.com/egharevba_stephanie?psln=ODI1cDZpbHk2MjNz';
const DEFAULT_SUBSTACK_URL = 'https://substack.com/@theunbiasproject';
const DEFAULT_BOOKING_CALENDAR_URL = 'https://calendar.app.google/HMDVYAq5z6YdywrE9';

const DEFAULT_SITE_SETTINGS: CmsSiteSettings = {
  heroTagline: 'DIVERSITY & INCLUSION LEAD · SPEAKER · AUTHOR',
  heroQuote: 'Disability is not the problem, design is the problem.',
  heroSubtext:
    'Scaling digital accessibility, inclusive systems, and global talent pipelines.',
  seoTitle: 'Stephanie Egharevba | Digital Accessibility Consultant',
  seoDescription:
    'Stephanie Egharevba: Digital Accessibility Consultant in Nigeria & Africa, WCAG 2.2 AA Auditor, and Disability Inclusion Keynote Speaker.',
  linkedinUrl: DEFAULT_LINKEDIN_URL,
  instagramUrl: DEFAULT_INSTAGRAM_URL,
  substackUrl: DEFAULT_SUBSTACK_URL,
  bookingCalendarUrl: DEFAULT_BOOKING_CALENDAR_URL,
};

function getInitialPage(): PageId {
  if (typeof window === 'undefined') return 'overview';
  const path = window.location.pathname.toLowerCase().replace(/\/$/, '');
  const search = new URLSearchParams(window.location.search);
  const pageParam = search.get('page');

  if (pageParam === 'cv' || pageParam === 'story' || path === '/story' || path === '/cv') return 'cv';
  if (pageParam === 'work' || path === '/work') return 'work';
  if (pageParam === 'speaking' || path === '/speaking') return 'speaking';
  if (pageParam === 'books' || path === '/books') return 'books';
  if (
    pageParam === 'cms' ||
    pageParam === 'admin' ||
    path === '/cms' ||
    path === '/admin' ||
    path === '/blog-admin'
  ) {
    return 'cms';
  }
  if (pageParam === 'blog' || path === '/blog') return 'blog';
  if (pageParam === 'gallery' || path === '/gallery') return 'gallery';
  if (pageParam === 'impact' || path === '/impact') return 'impact';
  if (
    pageParam === 'contact' ||
    pageParam === 'enquiries' ||
    path === '/contact' ||
    path === '/enquiries'
  ) {
    return 'contact';
  }
  return 'overview';
}

const DEFAULT_A11Y_PREFS: AccessibilityPreferences = {
  theme: 'light',
  fontScale: 'normal',
  readableFont: false,
  highlightLinks: false,
  reduceMotion: false,
};

interface SavedInquiry {
  id: string;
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

const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(getInitialPage);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Accessibility & Theme Preferences (Light / Dark / Contrast + Font Scale + Motion)
  const [a11yPrefs, setA11yPrefs] = useState<AccessibilityPreferences>(() => {
    try {
      const saved = localStorage.getItem('stephanie_a11y_prefs_v1');
      return saved ? { ...DEFAULT_A11Y_PREFS, ...JSON.parse(saved) } : DEFAULT_A11Y_PREFS;
    } catch {
      return DEFAULT_A11Y_PREFS;
    }
  });

  // WCAG AA Motion Sensitivity: OS prefers-reduced-motion hook + in-app toggle
  const systemPrefersReducedMotion = useReducedMotion();
  const prefersReduced = Boolean(systemPrefersReducedMotion || a11yPrefs.reduceMotion);

  // Editorial Language Greeting Preloader (Plays once per browser tab session)
  const [showPreloader, setShowPreloader] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const alreadyPlayed = sessionStorage.getItem('stephanie_intro_played_v2');
      if (alreadyPlayed) return false;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });

  const handlePreloaderComplete = () => {
    setShowPreloader(false);
    try {
      sessionStorage.setItem('stephanie_intro_played_v2', 'true');
    } catch {
      // ignore
    }
  };

  // Apply Accessibility & Theme Preferences to <html> attributes
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', a11yPrefs.theme);
    html.setAttribute('data-font-scale', a11yPrefs.fontScale);
    html.setAttribute('data-readable-font', String(a11yPrefs.readableFont));
    html.setAttribute('data-highlight-links', String(a11yPrefs.highlightLinks));
    html.setAttribute('data-reduce-motion', String(a11yPrefs.reduceMotion));
    try {
      localStorage.setItem('stephanie_a11y_prefs_v1', JSON.stringify(a11yPrefs));
    } catch {
      // ignore
    }
  }, [a11yPrefs]);

  // Real-time CMS State from Firestore
  const [siteSettings, setSiteSettings] = useState<CmsSiteSettings>(DEFAULT_SITE_SETTINGS);
  const [cmsProjects, setCmsProjects] = useState<CmsProjectRecord[]>([]);
  const [cmsArticles, setCmsArticles] = useState<CmsArticleRecord[]>([]);
  const [cmsEditPostId, setCmsEditPostId] = useState<string | null>(null);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);

  // NDPA / GDPR Cookie & Privacy Consent Banner
  const [cookieConsent, setCookieConsent] = useState<'accepted' | 'essential' | null>(() => {
    try {
      return (localStorage.getItem('stephanie_ndpa_consent_v1') as 'accepted' | 'essential') || null;
    } catch {
      return null;
    }
  });

  // Work page filter & expandable case study state (URL query-synced)
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>(() => {
    if (typeof window === 'undefined') return 'All';
    const cat = new URLSearchParams(window.location.search).get('category');
    return cat === 'WCAG & Accessibility' || cat === 'D&I Strategy' || cat === 'Workforce & Tech'
      ? cat
      : 'All';
  });
  const [expandedWorkProjectId, setExpandedWorkProjectId] = useState<string | null>(null);

  // Speaking page filter (URL query-synced)
  const [selectedSpeakingFormat, setSelectedSpeakingFormat] = useState<
    'All' | SpeakingEngagement['format']
  >(() => {
    if (typeof window === 'undefined') return 'All';
    const fmt = new URLSearchParams(window.location.search).get('format');
    return fmt === 'Keynote' || fmt === 'Fireside Chat' || fmt === 'Panel' || fmt === 'Broadcast'
      ? fmt
      : 'All';
  });

  // Modals state
  const [activeSpeakingItem, setActiveSpeakingItem] = useState<SpeakingEngagement | null>(null);

  // Accessible Enquiries & Speaker-Fee Request Form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [engagementType, setEngagementType] = useState<
    | '1-on-1 Advisory Session'
    | 'Keynote Speaking'
    | 'WCAG Accessibility Audit'
    | 'D&I Strategy Advisory'
    | 'Speaking Fee & Availability Request'
    | 'Media & Press'
  >('Keynote Speaking');
  const [timeline, setTimeline] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [ndpaConsent, setNdpaConsent] = useState(true);
  const [sendConfirmationCopy, setSendConfirmationCopy] = useState(true);
  const [honeypotWebsite, setHoneypotWebsite] = useState('');
  const [downloadedMediaKitContact, setDownloadedMediaKitContact] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<SavedInquiry | null>(null);
  const [copiedEmailBrief, setCopiedEmailBrief] = useState(false);

  // Newsletter Sign-up state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(true);
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterErrorMessage, setNewsletterErrorMessage] = useState('');

  // Collapsible FAQ state (collapsed by default to save space)
  const [openWorkFaqIndex, setOpenWorkFaqIndex] = useState<number | null>(null);
  const [openContactFaqIndex, setOpenContactFaqIndex] = useState<number | null>(null);

  // Next Webinar Video Play state
  const [isWebinarVideoPlaying, setIsWebinarVideoPlaying] = useState(false);
  const [isWebinarArrowActive, setIsWebinarArrowActive] = useState(false);
  const [webinarArrowPulse, setWebinarArrowPulse] = useState(0);
  const webinarIframeRef = useRef<HTMLIFrameElement | null>(null);

  const handlePlayWebinarVideo = () => {
    setIsWebinarVideoPlaying(true);
    try {
      webinarIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        '*'
      );
    } catch {
      // ignore cross-origin postMessage errors
    }
  };

  useEffect(() => {
    const handleYouTubeMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      try {
        const data = JSON.parse(event.data);
        if (
          data?.event === 'infoDelivery' &&
          data?.info &&
          typeof data.info.playerState === 'number'
        ) {
          if (data.info.playerState === 1) {
            setIsWebinarVideoPlaying(true);
          }
        } else if (data?.event === 'onStateChange' && data?.info === 1) {
          setIsWebinarVideoPlaying(true);
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener('message', handleYouTubeMessage);
    return () => window.removeEventListener('message', handleYouTubeMessage);
  }, []);

  // Sync Firestore CMS Data
  useEffect(() => {
    const settingsUnsub = onSnapshot(
      doc(db, 'cms_settings', 'global'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<CmsSiteSettings>;
          setSiteSettings((prev) => ({
            ...prev,
            ...data,
            heroQuote: (data.heroQuote || prev.heroQuote).replace(/\s*—\s*/g, ', '),
            linkedinUrl: data.linkedinUrl || DEFAULT_LINKEDIN_URL,
            instagramUrl: data.instagramUrl || DEFAULT_INSTAGRAM_URL,
            substackUrl: data.substackUrl || DEFAULT_SUBSTACK_URL,
          }));
        }
      },
      (err) => {
        console.warn('CMS settings read note:', err.message);
      }
    );

    const projUnsub = onSnapshot(
      query(collection(db, 'cms_projects'), where('status', '==', 'published')),
      (snap) => {
        const list: CmsProjectRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CmsProjectRecord, 'id'>),
        }));
        setCmsProjects(list);
      },
      (err) => {
        console.warn('CMS projects read note:', err.message);
      }
    );

    const artUnsub = onSnapshot(
      query(collection(db, 'cms_articles'), where('status', '==', 'published')),
      (snap) => {
        const list: CmsArticleRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CmsArticleRecord, 'id'>),
        }));
        setCmsArticles(list);
      },
      (err) => {
        console.warn('CMS articles read note:', err.message);
      }
    );

    return () => {
      settingsUnsub();
      projUnsub();
      artUnsub();
    };
  }, []);

  // Dynamically update document <title> (<60 chars), unique meta description (<155 chars), canonical URL, OpenGraph, Twitter Cards & Schema.org JSON-LD
  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.stephanieegharevba.com';

    const PAGE_SEO: Record<PageId, { title: string; description: string; keywords: string; image: string; path: string }> = {
      overview: {
        title: 'Stephanie Egharevba | Digital Accessibility Consultant',
        description:
          'Stephanie Egharevba: Digital Accessibility Consultant in Nigeria & Africa, WCAG 2.2 AA Auditor, and Disability Inclusion Keynote Speaker.',
        keywords:
          'WCAG audit services, digital accessibility consultant Africa, digital accessibility consultant Nigeria, mobile app accessibility testing, inclusive digital design for NGOs, disability inclusion strategy consultant, AI accessibility keynote speaker, disability inclusion speaker Africa, Stephanie Egharevba',
        image: '/og_social_preview.jpg',
        path: '/',
      },
      cv: {
        title: 'About & Executive CV | Stephanie Egharevba',
        description:
          'Read the biography and executive CV of Stephanie Egharevba: Digital Accessibility Consultant, WCAG Strategist, and D&I Lead in Lagos, Nigeria.',
        keywords:
          'Stephanie Egharevba CV, Digital Accessibility Consultant Nigeria, Disability Inclusion Strategy Consultant, WCAG Compliance Auditor, Tech Accessibility Africa',
        image: '/og_social_preview.jpg',
        path: '/cv',
      },
      work: {
        title: 'WCAG Audits & Case Studies | Stephanie Egharevba',
        description:
          'Explore WCAG 2.2 AA accessibility audits, inclusive program advisory for NGOs, and remediation case studies by Stephanie Egharevba.',
        keywords:
          'WCAG audit services, digital accessibility consultant Africa, mobile app accessibility testing, inclusive digital design for NGOs, accessible grantmaking programs, Nigerian Disability Act compliance',
        image: '/og_social_preview.jpg',
        path: '/work',
      },
      speaking: {
        title: 'AI & Inclusion Keynote Speaker | Stephanie Egharevba',
        description:
          'Book Stephanie Egharevba, Top 3% Global Speaker on Sessionize, for keynotes on AI accessibility, assistive technology, and disability inclusion.',
        keywords:
          'AI accessibility keynote speaker, disability inclusion speaker Africa, assistive tech speaker Nigeria, Top 3% Speaker Sessionize, Inclusive Africa speaker',
        image: '/og_social_preview.jpg',
        path: '/speaking',
      },
      books: {
        title: 'Accessibility Books & Toolkits | Stephanie Egharevba',
        description:
          'Practical WCAG 2.2 engineering books and audit toolkits by Stephanie Egharevba: Code for Every Body and Accessibility Made Easy on Selar.',
        keywords:
          'Code for Every Body, Is Your Product Excluding 15% of Nigerians, Accessibility Made Easy Toolkit, WCAG 2.2 Starter Kit, Digital Accessibility Books',
        image: '/og_social_preview.jpg',
        path: '/books',
      },
      blog: {
        title: 'Digital Accessibility Blog | Stephanie Egharevba',
        description:
          'Field notes and essays by Stephanie Egharevba on WCAG 2.2 AA compliance, NGO-funded program accessibility, and the Nigerian Disability Act.',
        keywords:
          'NGO digital accessibility, WCAG 2.2 AA checklist African fintech, Nigerian Disability Act digital compliance, accessible grantmaking programs, The Unbias Project',
        image: '/og_social_preview.jpg',
        path: '/blog',
      },
      gallery: {
        title: 'Speaker Media Kit & Photos | Stephanie Egharevba',
        description:
          'Download official high-resolution press portraits, speaker headshots, and conference bios for Stephanie Egharevba.',
        keywords:
          'Stephanie Egharevba Press Photos, Speaker Headshots, Media Kit Digital Accessibility Consultant, Disability Inclusion Speaker Africa',
        image: '/og_social_preview.jpg',
        path: '/gallery',
      },
      contact: {
        title: 'Book WCAG Audit or Keynote | Stephanie Egharevba',
        description:
          'Commission a WCAG 2.2 AA digital accessibility audit, NGO inclusion advisory, or keynote speaking engagement with Stephanie Egharevba.',
        keywords:
          'WCAG audit services, book digital accessibility consultant Nigeria, disability inclusion speaker booking, accessible grantmaking advisory, Stephanie Egharevba contact',
        image: '/og_social_preview.jpg',
        path: '/enquiries',
      },
      impact: {
        title: 'Client & Speaker Endorsements | Stephanie Egharevba',
        description:
          'Read verified client and conference organizer endorsements for Stephanie Egharevba across WCAG audits, D&I strategy, and keynote speaking.',
        keywords:
          'Stephanie Egharevba Recommendations, Digital Accessibility Testimonials, Inclusive Africa Conference Speaker Endorsements, Disability Inclusion Reviews',
        image: '/og_social_preview.jpg',
        path: '/impact',
      },
      cms: {
        title: 'Editorial CMS Portal | Stephanie Egharevba',
        description: 'Editorial CMS Portal for managing blog posts, case studies, and site content.',
        keywords: 'Stephanie Egharevba CMS Portal',
        image: '/og_social_preview.jpg',
        path: '/cms',
      },
    };

    const currentSeo = PAGE_SEO[activePage] || PAGE_SEO.overview;
    const finalTitle = currentSeo.title;
    const finalDesc = currentSeo.description;
    const fullImageUrl = currentSeo.image.startsWith('http')
      ? currentSeo.image
      : `${origin}${currentSeo.image}`;
    const fullPageUrl = `https://www.stephanieegharevba.com${currentSeo.path}`;

    document.title = finalTitle;

    const setOrUpdateMeta = (selector: string, attrName: string, attrVal: string, content: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrVal);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setOrUpdateMeta('meta[name="description"]', 'name', 'description', finalDesc);
    setOrUpdateMeta('meta[name="keywords"]', 'name', 'keywords', currentSeo.keywords);
    setOrUpdateMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'Stephanie Egharevba');
    setOrUpdateMeta('meta[property="og:title"]', 'property', 'og:title', finalTitle);
    setOrUpdateMeta('meta[property="og:description"]', 'property', 'og:description', finalDesc);
    setOrUpdateMeta('meta[property="og:image"]', 'property', 'og:image', fullImageUrl);
    setOrUpdateMeta('meta[property="og:url"]', 'property', 'og:url', fullPageUrl);
    setOrUpdateMeta('meta[property="og:type"]', 'property', 'og:type', activePage === 'blog' ? 'article' : 'website');
    setOrUpdateMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setOrUpdateMeta('meta[name="twitter:title"]', 'name', 'twitter:title', finalTitle);
    setOrUpdateMeta('meta[name="twitter:description"]', 'name', 'twitter:description', finalDesc);
    setOrUpdateMeta('meta[name="twitter:image"]', 'name', 'twitter:image', fullImageUrl);

    if (activePage !== 'blog') {
      let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', fullPageUrl);
    }

    // Dynamic JSON-LD Schema Markup (WebSite, Person, Service, Book, FAQPage)
    let schemaEl = document.getElementById('dynamic-page-schema') as HTMLScriptElement | null;
    if (!schemaEl) {
      schemaEl = document.createElement('script');
      schemaEl.id = 'dynamic-page-schema';
      schemaEl.type = 'application/ld+json';
      document.head.appendChild(schemaEl);
    }

    const websiteNode = {
      '@type': 'WebSite',
      '@id': 'https://www.stephanieegharevba.com/#website',
      name: 'Stephanie Egharevba',
      url: 'https://www.stephanieegharevba.com/',
    };

    const personNode = {
      '@type': 'Person',
      '@id': 'https://www.stephanieegharevba.com/#person',
      name: 'Stephanie Egharevba',
      alternateName: 'Stephanie Osasumwen Egharevba',
      url: 'https://www.stephanieegharevba.com',
      jobTitle: 'Digital Accessibility Consultant & WCAG Strategist',
      description:
        'Digital Accessibility Consultant in Nigeria & Africa, WCAG 2.1 / 2.2 AA Compliance Auditor, Disability Inclusion Strategy Consultant, Author, and Top 3% Global Keynote Speaker on Sessionize.',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Lagos',
        addressCountry: 'NG',
      },
      sameAs: [
        'https://www.wikidata.org/wiki/Q142065190',
        'https://www.linkedin.com/in/egharevbastephanie',
        'https://www.instagram.com/egharevba_stephanie',
        'https://www.tiktok.com/@egharevba_stephanie',
        'https://sessionize.com/stephanie-egharevba',
        'https://substack.com/@theunbiasproject',
      ],
    };

    const serviceNodes = CORE_SERVICE_PILLARS.map((s) => ({
      '@type': 'Service',
      '@id': `https://www.stephanieegharevba.com/work#${s.id}`,
      name: s.title,
      serviceType: s.kicker,
      provider: { '@id': 'https://www.stephanieegharevba.com/#person' },
      areaServed: ['Nigeria', 'West Africa', 'Africa', 'Global'],
      description: s.paragraphs[0],
      keywords: s.targetKeywords.join(', '),
    }));

    const bookNodes = STEPHANIE_BOOKS.map((b) => ({
      '@type': 'Book',
      '@id': `https://www.stephanieegharevba.com/books#${b.id}`,
      name: b.title,
      alternativeHeadline: b.subtitle,
      author: { '@id': 'https://www.stephanieegharevba.com/#person' },
      description: b.description,
      url: b.selarUrl,
      image: `https://www.stephanieegharevba.com${b.coverImageUrl}`,
      inLanguage: 'en',
    }));

    const faqNode = {
      '@type': 'FAQPage',
      '@id': `${fullPageUrl}#faq`,
      url: fullPageUrl,
      name:
        activePage === 'work'
          ? 'Common Questions About WCAG Audits & Inclusion Advisory'
          : 'Frequently Asked Questions: WCAG Accessibility Audits & Inclusion Advisory',
      mainEntity: BUYER_FAQ_ITEMS.map((f) => ({
        '@type': 'Question',
        '@id': `${fullPageUrl}#${f.id}`,
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    };

    schemaEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [websiteNode, personNode, ...serviceNodes, ...bookNodes, faqNode],
    });

    // Dedicated top-level FAQPage JSON-LD script for Home, Work, and Enquiries pages
    let faqSchemaEl = document.getElementById('faq-schema-jsonld') as HTMLScriptElement | null;
    if (!faqSchemaEl) {
      faqSchemaEl = document.createElement('script');
      faqSchemaEl.id = 'faq-schema-jsonld';
      faqSchemaEl.type = 'application/ld+json';
      document.head.appendChild(faqSchemaEl);
    }
    faqSchemaEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      ...faqNode,
    });
  }, [activePage]);

  // Handle browser back/forward buttons (smooth SSG / SPA navigation + URL query sync)
  useEffect(() => {
    const handlePopState = () => {
      setActivePage(getInitialPage());
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      setSelectedCategory(
        cat === 'WCAG & Accessibility' || cat === 'D&I Strategy' || cat === 'Workforce & Tech'
          ? cat
          : 'All'
      );
      const fmt = params.get('format');
      setSelectedSpeakingFormat(
        fmt === 'Keynote' || fmt === 'Fireside Chat' || fmt === 'Panel' || fmt === 'Broadcast'
          ? fmt
          : 'All'
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSelectWorkCategory = (cat: ProjectCategory) => {
    setSelectedCategory(cat);
    setExpandedWorkProjectId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (cat === 'All') url.searchParams.delete('category');
      else url.searchParams.set('category', cat);
      window.history.replaceState(null, '', url.toString());
    }
  };

  const handleSelectSpeakingFormat = (fmt: 'All' | SpeakingEngagement['format']) => {
    setSelectedSpeakingFormat(fmt);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (fmt === 'All') url.searchParams.delete('format');
      else url.searchParams.set('format', fmt);
      window.history.replaceState(null, '', url.toString());
    }
  };

  // Discrete admin shortcut (Ctrl+Shift+A or Meta+Shift+A) to access CMS Portal
  useEffect(() => {
    const handleAdminKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setActivePage('cms');
        if (typeof window !== 'undefined' && window.location.pathname !== '/cms') {
          window.history.pushState({ page: 'cms' }, '', '/cms');
        }
      }
    };
    window.addEventListener('keydown', handleAdminKey);
    return () => window.removeEventListener('keydown', handleAdminKey);
  }, []);

  const navigateTo = (page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: a11yPrefs.reduceMotion ? 'auto' : 'smooth' });
    const routeMap: Record<PageId, string> = {
      overview: '/',
      cv: '/cv',
      work: '/work',
      speaking: '/speaking',
      books: '/books',
      blog: '/blog',
      gallery: '/gallery',
      contact: '/enquiries',
      impact: '/impact',
      cms: '/cms',
    };
    const targetPath = routeMap[page] || '/';
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({ page }, '', targetPath);
    }
  };

  const handleInquireWithContext = (
    subjectTitle: string,
    type:
      | 'Keynote Speaking'
      | 'WCAG Accessibility Audit'
      | 'D&I Strategy Advisory'
      | 'Speaking Fee & Availability Request'
      | 'Media & Press'
  ) => {
    setEngagementType(type);
    setContactMessage(`Hi Stephanie, I'd love to discuss "${subjectTitle}".`);
    setSubmittedInquiry(null);
    navigateTo('contact');
  };

  // Validate individual contact form fields for immediate inline feedback
  const validateContactField = (
    field: 'name' | 'email' | 'message' | 'ndpaConsent',
    value: string | boolean
  ): string => {
    if (field === 'name') {
      const trimmed = String(value).trim();
      if (trimmed.length === 0) {
        return 'Full name is required. Please enter your name.';
      }
      if (trimmed.length < 2) {
        return 'Please enter at least 2 characters for your full name.';
      }
      return '';
    }
    if (field === 'email') {
      const trimmed = String(value).trim();
      if (trimmed.length === 0) {
        return 'Email address is required so Stephanie can reply to you.';
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmed)) {
        return 'Please enter a valid email address (e.g., name@organization.org).';
      }
      return '';
    }
    if (field === 'message') {
      const trimmed = String(value).trim();
      if (trimmed.length === 0) {
        return 'Enquiry message is required. Please share details of your event or project.';
      }
      if (trimmed.length < 10) {
        return 'Please share at least 10 characters so Stephanie has context to respond.';
      }
      return '';
    }
    if (field === 'ndpaConsent') {
      if (!value) {
        return 'Required: Please confirm consent under the Nigeria Data Protection Act (NDPA) & GDPR to submit your enquiry.';
      }
      return '';
    }
    return '';
  };

  const handleFieldBlur = (
    field: 'name' | 'email' | 'message',
    currentValue: string
  ) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const errorMsg = validateContactField(field, currentValue);
    setFormErrors((prev) => {
      const next = { ...prev };
      if (errorMsg) {
        next[field] = errorMsg;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  // Submit Enquiry via Express Backend (/api/enquiries) + Sendbyte Email Dispatch + Firestore Persistence
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setTouchedFields({ name: true, email: true, message: true, ndpaConsent: true });
    setIsSubmittingEnquiry(true);

    // 1. Client-side field validation with descriptive inline messages
    const errors: Record<string, string> = {};
    const trimmedName = contactName.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedMessage = contactMessage.trim();

    const nameError = validateContactField('name', trimmedName);
    if (nameError) errors.name = nameError;

    const emailError = validateContactField('email', trimmedEmail);
    if (emailError) errors.email = emailError;

    const messageError = validateContactField('message', trimmedMessage);
    if (messageError) errors.message = messageError;

    const consentError = validateContactField('ndpaConsent', ndpaConsent);
    if (consentError) errors.ndpaConsent = consentError;

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setIsSubmittingEnquiry(false);
      return;
    }

    let referenceId = `SE-${Date.now().toString(36).toUpperCase()}`;
    let confirmationMessage = `Thank you, ${trimmedName}. Your ${engagementType} enquiry (Ref: ${referenceId}) has been validated and dispatched to Stephanie Egharevba.`;

    const requestPayload = {
      name: trimmedName,
      email: trimmedEmail,
      organization: contactOrg.trim() || 'Individual',
      inquiryType: engagementType,
      timeline: timeline.trim() || 'Flexible',
      eventDateOrTimeline: timeline.trim() || 'Flexible',
      budget: budgetRange.trim() || 'Not specified',
      budgetRange: budgetRange.trim() || 'Not specified',
      message: trimmedMessage,
      ndpaConsent: Boolean(ndpaConsent),
      sendConfirmationCopy: Boolean(sendConfirmationCopy),
      website: honeypotWebsite,
    };

    // 2. Dispatch to Express Backend (/api/enquiries) -> Sendbyte API
    const candidateEndpoints = [
      '/api/enquiries',
      'https://ais-pre-oqisuoqbjfqfiftzdo6mjm-588064163307.europe-west2.run.app/api/enquiries',
      'https://ais-dev-oqisuoqbjfqfiftzdo6mjm-588064163307.europe-west2.run.app/api/enquiries',
    ];

    let dispatchedSuccessfully = false;

    for (const endpoint of candidateEndpoints) {
      try {
        console.info(`[Enquiry Dispatch] POST ${endpoint}`, requestPayload);
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(requestPayload),
        });

        const contentType = response.headers.get('content-type') || '';
        if (response.ok && contentType.includes('application/json')) {
          const data = await response.json();
          console.info(`[Enquiry Dispatch] Response from ${endpoint}:`, data);
          if (data.ok && data.emailDispatched) {
            if (data.referenceId) referenceId = data.referenceId;
            if (data.confirmationMessage) confirmationMessage = data.confirmationMessage;
            dispatchedSuccessfully = true;
            break;
          }
        } else if (response.status === 400 && contentType.includes('application/json')) {
          const errData = await response.json();
          if (errData.errors) {
            setFormErrors(errData.errors);
            setIsSubmittingEnquiry(false);
            return;
          }
        } else if (response.status === 429 && contentType.includes('application/json')) {
          const errData = await response.json();
          setFormErrors({
            general: errData.message || 'Too many submissions in a short window. Please try again shortly.',
          });
          setIsSubmittingEnquiry(false);
          return;
        }
      } catch (networkErr) {
        console.warn(`[Enquiry Dispatch] Endpoint ${endpoint} unreachable:`, networkErr);
      }
    }

    if (!dispatchedSuccessfully) {
      console.warn('[Enquiry Dispatch] Falling back to Firestore persistence.');
    }

    // 3. Persist to Firestore `enquiries` collection
    try {
      await addDoc(collection(db, 'enquiries'), {
        name: trimmedName,
        email: trimmedEmail,
        organization: contactOrg.trim() || 'Independent / Direct',
        inquiryType: engagementType,
        ...(timeline.trim() ? { eventDateOrTimeline: timeline.trim() } : {}),
        ...(budgetRange.trim() ? { budgetRange: budgetRange.trim() } : {}),
        message: trimmedMessage,
        ndpaConsent: true,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (firestoreErr) {
      console.warn('Firestore direct write note:', firestoreErr);
    }

    // 4. Display the confirmation receipt with reference ID and reset form inputs
    const newInquiry: SavedInquiry = {
      id: `inq-${Date.now()}`,
      referenceId,
      name: trimmedName,
      email: trimmedEmail,
      organization: contactOrg.trim() || 'Independent / Direct',
      engagementType,
      timeline: timeline.trim() || 'Flexible',
      budgetRange: budgetRange.trim(),
      message: trimmedMessage,
      confirmationMessage,
      submittedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    setSubmittedInquiry(newInquiry);
    setIsSubmittingEnquiry(false);
  };

  // Newsletter Subscription (/api/subscribe)
  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterErrorMessage('');

    const email = newsletterEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      setNewsletterStatus('error');
      setNewsletterErrorMessage('Please enter your email address to subscribe.');
      return;
    }

    if (!emailRegex.test(email)) {
      setNewsletterStatus('error');
      setNewsletterErrorMessage('Please enter a valid email address (e.g., name@domain.com).');
      return;
    }

    setNewsletterStatus('loading');

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        try {
          await addDoc(collection(db, 'newsletter_subscribers'), {
            email,
            consent: newsletterConsent,
            createdAt: serverTimestamp(),
          });
        } catch {
          // ignore duplicate/offline
        }
        setNewsletterEmail('');
        setNewsletterStatus('success');
      } else {
        setNewsletterStatus('error');
        setNewsletterErrorMessage(data.message || 'Could not subscribe right now.');
      }
    } catch {
      setNewsletterStatus('error');
      setNewsletterErrorMessage('Could not subscribe right now.');
    }
  };

  const handleSaveCookieConsent = (choice: 'accepted' | 'essential') => {
    setCookieConsent(choice);
    try {
      localStorage.setItem('stephanie_ndpa_consent_v1', choice);
    } catch {
      // ignore
    }
  };

  // Merge CMS published projects with curated CV projects
  const mappedCmsProjects: ProjectItem[] = cmsProjects.map((cp) => ({
    id: cp.id,
    title: cp.title,
    subtitle: cp.subtitle,
    category: cp.category,
    year: cp.year,
    organization: cp.organization,
    role: cp.role,
    visualTheme: 'audit',
    customImageUrl: cp.imageUrl,
    summary: cp.summary,
    challenge: cp.challenge,
    intervention: cp.intervention,
    impactMetrics: cp.impactMetrics.split('|').map((s) => s.trim()),
    deliverables: ['WCAG 2.2 AA Audit Report'],
  }));

  const allProjects = [...mappedCmsProjects, ...INITIAL_PROJECTS];

  const filteredProjects =
    selectedCategory === 'All'
      ? allProjects
      : allProjects.filter((p) => p.category === selectedCategory);

  const filteredSpeaking =
    selectedSpeakingFormat === 'All'
      ? SPEAKING_AND_WRITING
      : SPEAKING_AND_WRITING.filter((s) => s.format === selectedSpeakingFormat);

  const toggleDarkLightMode = () => {
    setA11yPrefs((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413] font-sans overflow-x-hidden">
      {/* Editorial Cultural Greeting Intro (English, Yoruba, Hausa, Igbo, French, Spanish) */}
      {showPreloader && (
        <EditorialPreloader
          onComplete={handlePreloaderComplete}
          reduceMotion={prefersReduced}
        />
      )}

      {/* Skip to Main Content */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#141413] focus:text-white focus:rounded-lg text-xs font-medium"
      >
        Skip to main content
      </a>

      {/* Global Right Slide-Out Navigation Drawer (Steven Bartlett Style) */}
      <NavigationDrawer
        activePage={activePage}
        onNavigate={navigateTo}
        isDarkMode={a11yPrefs.theme === 'dark'}
        toggleDarkMode={toggleDarkLightMode}
        linkedinUrl={siteSettings.linkedinUrl}
        instagramUrl={siteSettings.instagramUrl}
        tiktokUrl="https://www.tiktok.com/@egharevba_stephanie?_r=1&_t=ZS-9B9xLrUfv1d"
        substackUrl={siteSettings.substackUrl || DEFAULT_SUBSTACK_URL}
      />

      {/* Main Content (With top padding to offset the fixed navbar) */}
      <main id="main-content" className="flex-1 pt-[72px]">
        <AnimatePresence mode="wait">
          {/* ================================================================= */}
          {/* PAGE 1: HOME (EXECUTIVE EDITORIAL HERO - AEONIK TRIAL)            */}
          {/* ================================================================= */}
          {activePage === 'overview' && (
            <motion.div
              key="page-overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
            >
              {/* EXECUTIVE EDITORIAL HERO */}
              <motion.section
                initial={prefersReduced ? false : { opacity: 0.95, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
                className="bg-[#0B0B0B] text-white origin-center"
              >
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-8 sm:pt-20 sm:pb-12">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-center">
                    {/* Left Column: Aeonik Trial Hierarchy + Simplified CTAs (No Partner Strips) */}
                    <div className="lg:col-span-7 flex flex-col justify-between space-y-6 sm:space-y-8">
                      <div className="space-y-4 sm:space-y-5">
                        {/* 1. Subdued Slate Eyebrow in Aeonik Regular/Medium */}
                        <motion.p
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                          className="font-sans text-[11px] sm:text-[13px] font-medium uppercase tracking-[0.08em] text-[#94A3B8]"
                        >
                          {siteSettings.heroTagline}
                        </motion.p>

                        {/* 2. Single Page-Level H1 with Keyword-Rich Role Subtitle */}
                        <motion.h1
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.55, delay: 0.08, ease: EASE_EDITORIAL }}
                          className="font-display font-bold tracking-[-0.03em] text-white leading-[1.05]"
                          style={{
                            fontSize: 'clamp(2.35rem, 6.5vw, 4rem)',
                          }}
                        >
                          <span>Stephanie Egharevba</span>
                          <span className="block text-base sm:text-xl lg:text-2xl font-sans font-medium tracking-[-0.01em] text-[#94A3B8] mt-2.5 leading-snug">
                            Digital Accessibility Consultant &amp; WCAG Strategist
                          </span>
                        </motion.h1>

                        {/* 3. Polished Sub-headline in Aeonik Regular (#CBD5E1, 18px-20px, 1.6 line-height) */}
                        <motion.p
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.55, delay: 0.15, ease: EASE_EDITORIAL }}
                          className="font-sans text-[16px] sm:text-[19px] lg:text-[20px] font-normal text-[#CBD5E1] leading-[1.6] max-w-[44ch]"
                        >
                          {siteSettings.heroSubtext}
                        </motion.p>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.22, ease: EASE_EDITORIAL }}
                        className="pt-1"
                      >
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-3.5">
                          <a
                            href="/enquiries"
                            onClick={(e) => {
                              e.preventDefault();
                              navigateTo('contact');
                            }}
                            aria-label="Book Stephanie Egharevba for a Keynote or WCAG Consultation"
                            className="group px-7 py-3.5 text-sm font-semibold text-[#000000] bg-[#FFFFFF] hover:bg-[#E2E8F0] active:scale-[0.98] rounded-full transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm w-fit"
                          >
                            <span>Book Stephanie for a Keynote</span>
                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                          </a>

                          <a
                            href="/work"
                            onClick={(e) => {
                              e.preventDefault();
                              navigateTo('work');
                            }}
                            aria-label="Explore WCAG Case Studies and Digital Accessibility Audits"
                            className="group px-7 py-3.5 text-sm font-semibold text-white border border-white/25 hover:border-white/60 hover:bg-white/10 active:scale-[0.98] rounded-full transition-all inline-flex items-center justify-center gap-2 cursor-pointer w-fit"
                          >
                            <span>Explore WCAG Case Studies</span>
                            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                          </a>
                        </div>
                      </motion.div>
                    </div>

                    {/* Right Column: Pure Magazine Portrait */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.65, delay: 0.1, ease: EASE_EDITORIAL }}
                      className="lg:col-span-5"
                    >
                      <div className="relative h-[340px] sm:h-[480px] lg:h-[520px] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#141413] border border-white/[0.08] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)]">
                        <img
                          src={STEPHANIE_PORTRAITS[2].src}
                          alt={STEPHANIE_PORTRAITS[2].caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
                      </div>
                    </motion.div>
                  </div>
                </div>
              </motion.section>

              {/* SECTION 2: THE STORY SECTION (SPEAKER PORTRAIT IN SKY-BLUE BLAZER + ANCHOR THESIS QUOTE) */}
              <motion.section
                initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-20 lg:py-24"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-16 items-center">
                  {/* Left: Speaker Portrait in Sky-Blue Blazer (Properly Framed & Uncropped) */}
                  <motion.div
                    initial={a11yPrefs.reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.7, delay: 0.08, ease: EASE_EDITORIAL }}
                    className="lg:col-span-5"
                  >
                    <div
                      onClick={() => navigateTo('cv')}
                      role="button"
                      tabIndex={0}
                      aria-label="View Stephanie's story and executive CV"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigateTo('cv');
                        }
                      }}
                      className="group relative w-full h-[380px] sm:h-[480px] lg:h-[520px] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#FAF9F6] border border-[#E6E4DD] shadow-[0_20px_50px_-20px_rgba(20,20,19,0.16)] cursor-pointer"
                    >
                      <img
                        src={STEPHANIE_PORTRAITS[1].src}
                        alt={STEPHANIE_PORTRAITS[1].caption}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-[center_20%] transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </div>
                  </motion.div>

                  {/* Right: High-Impact Aeonik Thesis Quote + Simplified CTAs */}
                  <motion.div
                    initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.7, delay: 0.16, ease: EASE_EDITORIAL }}
                    className="lg:col-span-7 space-y-5 sm:space-y-6"
                  >
                    <h2
                      className="font-display font-bold tracking-[-0.03em] text-[#141413] leading-[1.12]"
                      style={{
                        fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
                      }}
                    >
                      “{siteSettings.heroQuote}”
                    </h2>

                    <p className="font-sans text-[15px] sm:text-[18px] text-[#3F3E3A] leading-[1.65] max-w-[54ch]">
                      Born with Osteogenesis Imperfecta in Lagos, Stephanie turns lived experience
                      and technical expertise into action, leading disability inclusion strategy,
                      WCAG platform auditing, and inclusive workforce programs across Africa and
                      beyond.
                    </p>

                    <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-6">
                      <a
                        href="/cv"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateTo('cv');
                        }}
                        aria-label="See Stephanie Egharevba's journey and executive CV"
                        className="group px-7 py-3.5 text-sm font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] active:scale-[0.98] rounded-full transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-sm w-fit"
                      >
                        <span>See Stephanie Egharevba&apos;s Journey</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </a>
                    </div>
                  </motion.div>
                </div>
              </motion.section>

              {/* SECTION 3: "WHAT STEPHANIE DOES" - EDITORIAL PRACTICE CARDS */}
              <motion.section
                initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="border-t border-[#E6E4DD] bg-white py-12 sm:py-20 lg:py-24"
              >
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8 sm:space-y-10">
                  <motion.div
                    initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                    className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                  >
                    <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
                      What Stephanie Does
                    </h2>
                    <a
                      href="/work"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateTo('work');
                      }}
                      aria-label="Explore WCAG Case Studies and Interactive Contrast Lab"
                      className="text-sm font-semibold text-[#141413] hover:text-[#575652] transition-colors inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                      <span>Explore WCAG Case Studies &amp; Contrast Lab</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </motion.div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                    {/* Card 1: WCAG & Digital Accessibility */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.38, delay: 0, ease: EASE_EDITORIAL }
                      }
                      onClick={() => navigateTo('work')}
                      role="button"
                      tabIndex={0}
                      aria-label="Explore WCAG and Digital Accessibility case studies"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigateTo('work');
                        }
                      }}
                      className="group p-6 sm:p-8 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors duration-200 flex flex-col justify-between space-y-6 cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-[#575652]">
                          Rushbox &amp; Enterprise Platforms
                        </div>
                        <h3 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]">
                          WCAG &amp; Digital Accessibility Audits
                        </h3>
                        <p className="text-[14px] sm:text-[15px] text-[#3F3E3A] leading-relaxed">
                          End-to-end WCAG 2.1 and 2.2 Level AA accessibility auditing for web and
                          mobile platforms, uncovering keyboard focus traps, screen-reader barriers,
                          and shipping remediated user journeys across Nigeria and Africa.
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between text-xs font-semibold text-[#141413] group-hover:text-[#575652] transition-colors">
                        <span>Explore WCAG Case Studies &amp; Contrast Lab</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </motion.div>

                    {/* Card 2: D&I Strategy & Policy */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.38, delay: 0.08, ease: EASE_EDITORIAL }
                      }
                      onClick={() => navigateTo('work')}
                      role="button"
                      tabIndex={0}
                      aria-label="Explore Inclusive Program and D&I Strategy Advisory case studies"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigateTo('work');
                        }
                      }}
                      className="group p-6 sm:p-8 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors duration-200 flex flex-col justify-between space-y-6 cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-[#575652]">
                          Mastercard Foundation &amp; NGO Advisory
                        </div>
                        <h3 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]">
                          Inclusive Program &amp; D&amp;I Advisory
                        </h3>
                        <p className="text-[14px] sm:text-[15px] text-[#3F3E3A] leading-relaxed">
                          Promoting disability inclusion across NGOs, foundations, and the Youth
                          Advisory Council through accessible grantmaking portals, inclusive
                          communication, and workforce placement governance.
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between text-xs font-semibold text-[#141413] group-hover:text-[#575652] transition-colors">
                        <span>Review Inclusive Program Case Studies</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </motion.div>

                    {/* Card 3: Keynotes & Speaking */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.38, delay: 0.16, ease: EASE_EDITORIAL }
                      }
                      onClick={() => navigateTo('speaking')}
                      role="button"
                      tabIndex={0}
                      aria-label="Explore Keynote Speaking and Executive Stages engagements"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigateTo('speaking');
                        }
                      }}
                      className="group p-6 sm:p-8 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors duration-200 flex flex-col justify-between space-y-6 cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-[#575652]">
                          Sessionize Top 3% Global Speaker
                        </div>
                        <h3 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]">
                          Keynote Speaking &amp; Executive Stages
                        </h3>
                        <p className="text-[14px] sm:text-[15px] text-[#3F3E3A] leading-relaxed">
                          High-authority keynotes on AI accessibility, inclusive product leadership,
                          and resilient ecosystems delivered across Africa’s premier technology stages.
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between text-xs font-semibold text-[#141413] group-hover:text-[#575652] transition-colors">
                        <span>Watch Keynotes &amp; Speaking Topics</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </motion.div>

                    {/* Card 4: Frameworks & Toolkits */}
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.38, delay: 0.24, ease: EASE_EDITORIAL }
                      }
                      onClick={() => navigateTo('books')}
                      role="button"
                      tabIndex={0}
                      aria-label="Explore Published Frameworks and Accessibility Toolkits"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigateTo('books');
                        }
                      }}
                      className="group p-6 sm:p-8 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors duration-200 flex flex-col justify-between space-y-6 cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="text-xs font-medium text-[#575652]">
                          Published Frameworks &amp; Selar Editions
                        </div>
                        <h3 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]">
                          Frameworks &amp; Accessibility Toolkits
                        </h3>
                        <p className="text-[14px] sm:text-[15px] text-[#3F3E3A] leading-relaxed">
                          Ready-to-deploy WCAG audit checklists, semantic HTML engineering guides,
                          and executive playbooks built for product teams and founders.
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between text-xs font-semibold text-[#141413] group-hover:text-[#575652] transition-colors">
                        <span>Explore Accessibility Books &amp; Toolkits</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </motion.div>
                  </div>
                </div>
              </motion.section>

              {/* FLAGSHIP INITIATIVE & WEBINARS SPOTLIGHT: BUILDING PRODUCTS THAT REFUSE TO LEAVE ANYONE BEHIND */}
              <motion.section
                initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="bg-[#FAF9F6] py-10 sm:py-14 border-y border-[#E6E4DD]"
              >
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
                  {/* Top Editorial Header Row */}
                  <div className="flex items-center gap-6 sm:gap-12">
                    <span className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413] shrink-0">
                      Webinars
                    </span>
                    <div className="flex-1 h-[2px] bg-[#E6E4DD] relative flex items-center justify-end">
                      <motion.a
                        href="https://bwbhq.vercel.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => setIsWebinarArrowActive(true)}
                        onMouseLeave={() => setIsWebinarArrowActive(false)}
                        onFocus={() => setIsWebinarArrowActive(true)}
                        onBlur={() => setIsWebinarArrowActive(false)}
                        onClick={() => {
                          setIsWebinarArrowActive(true);
                          setWebinarArrowPulse((prev) => prev + 1);
                        }}
                        aria-label="Sign up for the next webinar on Build Without Barrier (opens in a new tab)"
                        whileTap={{ scale: 0.92 }}
                        animate={
                          webinarArrowPulse > 0
                            ? {
                                x: [0, -8, 8, 0],
                              }
                            : { x: isWebinarArrowActive ? 4 : 0 }
                        }
                        transition={{
                          duration: 0.45,
                          ease: [0.34, 1.56, 0.64, 1],
                        }}
                        className="group relative py-4 pl-6 -mr-1 flex items-center justify-end cursor-pointer focus:outline-none"
                      >
                        <motion.span
                          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                          className="relative block w-12 sm:w-20 h-[3px] bg-[#141413] rounded-full transition-transform duration-300 group-hover:scale-x-105 origin-right"
                        >
                          {/* Top Arrowhead Wing */}
                          <motion.span
                            initial={false}
                            animate={
                              isWebinarArrowActive
                                ? {
                                    width: 14,
                                    rotate: 38,
                                    opacity: 1,
                                    x: 1,
                                    y: -0.5,
                                  }
                                : {
                                    width: 0,
                                    rotate: 0,
                                    opacity: 0,
                                    x: 0,
                                    y: 0,
                                  }
                            }
                            transition={{ type: 'spring', stiffness: 460, damping: 18 }}
                            style={{ transformOrigin: '100% 50%' }}
                            className="absolute right-0 top-0 h-[3px] bg-[#141413] rounded-full"
                          />

                          {/* Bottom Arrowhead Wing */}
                          <motion.span
                            initial={false}
                            animate={
                              isWebinarArrowActive
                                ? {
                                    width: 14,
                                    rotate: -38,
                                    opacity: 1,
                                    x: 1,
                                    y: 0.5,
                                  }
                                : {
                                    width: 0,
                                    rotate: 0,
                                    opacity: 0,
                                    x: 0,
                                    y: 0,
                                  }
                            }
                            transition={{ type: 'spring', stiffness: 460, damping: 18 }}
                            style={{ transformOrigin: '100% 50%' }}
                            className="absolute right-0 bottom-0 h-[3px] bg-[#141413] rounded-full"
                          />
                        </motion.span>
                      </motion.a>
                    </div>
                  </div>

                  {/* Section Headline & Concise Context */}
                  <div className="max-w-3xl space-y-2">
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold tracking-tight text-[#141413] leading-[1.12] text-balance">
                      Building products that refuse to leave anyone behind.
                    </h2>
                    <p className="text-sm sm:text-base text-[#575652] leading-relaxed">
                      Practical webinars and live masterclasses training founders, designers, and engineering teams to build accessible digital products from sprint zero.
                    </p>
                  </div>

                  {/* YouTube Video Showcase Frame (Increased Width & Centered in the Middle with Custom Minimalist Play Overlay) */}
                  <div className="relative w-full max-w-[860px] mx-auto aspect-video rounded-xl sm:rounded-2xl overflow-hidden bg-[#141413] border border-[#E6E4DD] shadow-sm group">
                    <iframe
                      ref={webinarIframeRef}
                      width="560"
                      height="315"
                      src="https://www.youtube.com/embed/qXBhHzLhYRg?si=clJOnxnZ6tzpebYF&enablejsapi=1&rel=0"
                      title="Stephanie Egharevba — Building products that refuse to leave anyone behind"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                      onLoad={() => {
                        try {
                          webinarIframeRef.current?.contentWindow?.postMessage(
                            JSON.stringify({ event: 'listening', id: 'webinar-yt-player' }),
                            '*'
                          );
                        } catch {
                          // ignore
                        }
                      }}
                      className="w-full h-full border-0"
                    />

                    {/* Custom Minimalist Play Icon Overlay (Centered & fades out once video starts playing) */}
                    <button
                      type="button"
                      onClick={handlePlayWebinarVideo}
                      aria-label="Play webinar video"
                      aria-hidden={isWebinarVideoPlaying ? 'true' : undefined}
                      tabIndex={isWebinarVideoPlaying ? -1 : 0}
                      className={`absolute inset-0 z-10 w-full h-full flex items-center justify-center bg-black/5 hover:bg-black/15 transition-all duration-500 ease-out cursor-pointer focus:outline-none ${
                        isWebinarVideoPlaying
                          ? 'opacity-0 pointer-events-none scale-105'
                          : 'opacity-100 pointer-events-auto scale-100'
                      }`}
                    >
                      <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#141413] text-[#FAF9F6] border border-[#FAF9F6]/25 shadow-xl flex items-center justify-center transition-transform duration-300 ease-out group-hover:scale-105 active:scale-95">
                        <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-1" />
                      </span>
                    </button>
                  </div>

                  {/* Single Primary CTA Button Linking to Build Without Barriers (Centered with Video) */}
                  <div className="w-full max-w-[860px] mx-auto pt-1 flex justify-center">
                    <a
                      href="https://bwbhq.vercel.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Sign up to be on Stephanie's next webinar on Build Without Barriers (opens in new tab)"
                      className="px-7 py-3.5 text-xs sm:text-sm font-bold text-white bg-[#141413] hover:bg-[#3F3E3A] active:scale-[0.99] rounded-xl transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-sm"
                    >
                      <span>Sign Up to Be on My Next Webinar</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </motion.section>


              {/* SECTION 4: BOOKS & TOOLKITS */}
              <motion.section
                initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-20 lg:py-24 space-y-8 sm:space-y-10 border-t border-[#E6E4DD]"
              >
                <motion.div
                  initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                  className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                >
                  <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]">
                    Books &amp; Toolkits
                  </h2>

                  <button
                    type="button"
                    onClick={() => navigateTo('books')}
                    aria-label="View complete publication details and Selar book list"
                    className="text-sm font-semibold text-[#141413] hover:text-[#575652] transition-colors inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <span>View Complete Publication Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {STEPHANIE_BOOKS.map((book, idx) => (
                    <motion.a
                      key={book.id}
                      href={book.selarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Get ${book.title} on Selar (opens in new tab)`}
                      initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 28 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-50px' }}
                      transition={{ duration: 0.65, delay: idx * 0.12, ease: EASE_EDITORIAL }}
                      className="group p-6 sm:p-8 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#141413] transition-colors duration-200 flex flex-col justify-between space-y-6"
                    >
                      <div className="space-y-6">
                        <div className="text-xs font-medium text-[#575652]">
                          {book.tag}
                        </div>

                        {/* Physical 2D/3D Hardcover Book Mockup */}
                        <BookMockup book={book} />

                        {/* Title */}
                        <div className="pt-1">
                          <h3 className="text-xl font-display font-bold tracking-tight text-[#141413] group-hover:text-[#575652] transition-colors">
                            {book.title}
                          </h3>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#E6E4DD] flex items-center justify-between text-xs font-semibold text-[#141413] group-hover:text-[#575652] transition-colors">
                        <span>Buy {book.title} on Selar</span>
                        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </motion.a>
                  ))}
                </div>
              </motion.section>

              {/* SECTION 5: MY IMPACT */}
              <MyImpactSection
                onNavigateToImpact={() => navigateTo('impact')}
                reduceMotion={a11yPrefs.reduceMotion}
              />

              {/* SECTION 6: PERSONAL SIGN-OFF WITH CARTOON ILLUSTRATION */}
              <motion.section
                initial={a11yPrefs.reduceMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
                aria-label="Connect with Stephanie"
                className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 pb-16 sm:pb-24"
              >
                <div className="relative overflow-hidden rounded-3xl bg-[#F2EFE9] dark:bg-[#161922] border border-[#E6E4DD] dark:border-neutral-800 px-6 py-10 sm:px-12 sm:py-14">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 items-center">
                    {/* Left: Editorial Sign-Off Copy & CTA */}
                    <div className="md:col-span-7 lg:col-span-8 space-y-4 text-center md:text-left order-2 md:order-1">
                      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold tracking-tight text-[#141413] dark:text-white leading-[1.12]">
                        Have a stage, product, or big idea in mind?
                      </h2>
                      <p className="text-sm sm:text-base text-[#575652] dark:text-neutral-300 leading-relaxed max-w-[52ch] mx-auto md:mx-0">
                        Whether you are booking a keynote, auditing a digital platform, or building
                        a more inclusive team, I would love to hear from you.
                      </p>
                      <div className="pt-2 flex justify-center md:justify-start">
                        <a
                          href="/enquiries"
                          onClick={(e) => {
                            e.preventDefault();
                            navigateTo('contact');
                          }}
                          className="group px-7 py-3.5 text-sm font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] dark:bg-white dark:text-[#141413] dark:hover:bg-neutral-200 active:scale-[0.98] rounded-full transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-sm"
                        >
                          <span>Start a Conversation</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </a>
                      </div>
                    </div>

                    {/* Right: Stephanie's Transparent Cartoon Illustration */}
                    <div className="md:col-span-5 lg:col-span-4 flex justify-center md:justify-end order-1 md:order-2">
                      <motion.div
                        whileHover={
                          a11yPrefs.reduceMotion
                            ? undefined
                            : { y: -6, rotate: -3, scale: 1.04 }
                        }
                        whileTap={
                          a11yPrefs.reduceMotion
                            ? undefined
                            : { scale: 0.94, rotate: 3 }
                        }
                        transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                        className="relative w-44 h-44 sm:w-52 sm:h-52 lg:w-56 lg:h-56 select-none cursor-pointer"
                      >
                        <img
                          src="/assets/aistudio/Untitled_design_aedf6123.png"
                          alt="Illustrated cartoon portrait of Stephanie Egharevba smiling in her wheelchair wearing a white blazer"
                          loading="lazy"
                          className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(20,20,19,0.12)]"
                        />
                      </motion.div>
                    </div>
                  </div>
                </div>
              </motion.section>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 2: WORK (MINIMALIST EDITORIAL INDEX)                         */}
          {/* ================================================================= */}
          {activePage === 'work' && (
            <motion.div
              key="page-work"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14 sm:space-y-20"
            >
              {/* 1. Minimalist Header + Filter Tabs */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E6E4DD] pb-6">
                <div className="space-y-1.5">
                  <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-[#141413]">
                    Work &amp; Audits
                  </h1>
                  <p className="text-sm text-[#575652]">
                    Case studies across WCAG 2.2 compliance, inclusive programs, and workforce strategy.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <FilterTabs
                    ariaLabel="Filter projects by category"
                    value={selectedCategory}
                    onChange={handleSelectWorkCategory}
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
                    onClick={() => navigateTo('contact')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-xl transition-colors cursor-pointer"
                  >
                    Book an Audit
                  </button>
                </div>
              </div>

              {/* 2. Minimalist Interactive Ledger (1 Line Per Project, Click to Expand) */}
              <section aria-label="Selected Projects Index" className="divide-y divide-[#E6E4DD] border-b border-[#E6E4DD]">
                {filteredProjects.map((project, idx) => {
                  const isExpanded = expandedWorkProjectId === project.id;
                  return (
                    <div key={project.id} className="transition-colors">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedWorkProjectId(isExpanded ? null : project.id)
                        }
                        aria-expanded={isExpanded}
                        className="w-full py-5 sm:py-6 grid grid-cols-12 gap-3 sm:gap-6 items-center text-left hover:bg-[#F2EFE9]/50 px-2 sm:px-3 rounded-xl transition-colors cursor-pointer group"
                      >
                        {/* Index */}
                        <span className="col-span-2 sm:col-span-1 font-mono text-xs text-[#575652] tabular-nums">
                          {idx + 1}.
                        </span>

                        {/* Client / Organization */}
                        <span className="col-span-10 sm:col-span-3 text-xs sm:text-sm font-semibold text-[#575652] truncate">
                          {project.organization}
                        </span>

                        {/* Project Title */}
                        <span className="col-span-12 sm:col-span-5 text-base sm:text-lg font-display font-bold text-[#141413] group-hover:underline underline-offset-4">
                          {project.title}
                        </span>

                        {/* Category & Toggle Symbol */}
                        <span className="col-span-12 sm:col-span-3 flex items-center justify-between sm:justify-end gap-4 text-xs font-mono text-[#575652] tabular-nums">
                          <span>{project.year}</span>
                          <span className="w-7 h-7 rounded-full border border-[#E6E4DD] flex items-center justify-center text-sm font-mono text-[#141413] group-hover:border-[#141413] transition-colors">
                            {isExpanded ? '−' : '+'}
                          </span>
                        </span>
                      </button>

                      {/* Compact 3-Column Spec Sheet on Click */}
                      {isExpanded && (
                        <div className="px-2 sm:px-3 pb-6 pt-2 grid grid-cols-1 md:grid-cols-12 gap-6 text-xs border-t border-[#FAF9F6]">
                          <div className="md:col-span-1 hidden md:block" />

                          <div className="md:col-span-3 space-y-1">
                            <div className="text-xs font-medium text-[#575652]">
                              Role &amp; Practice
                            </div>
                            <div className="font-semibold text-[#141413] text-sm">
                              {project.role}
                            </div>
                            <div className="text-[#575652]">{project.category}</div>
                          </div>

                          <div className="md:col-span-5 space-y-2">
                            <div className="text-xs font-medium text-[#575652]">
                              Key Result
                            </div>
                            <p className="text-[#141413] text-sm leading-relaxed">
                              {project.impactMetrics[0]}
                            </p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {project.deliverables.map((deliv, dIdx) => (
                                <span
                                  key={dIdx}
                                  className="px-2.5 py-1 rounded bg-[#F2EFE9] text-[11px] text-[#3F3E3A]"
                                >
                                  {deliv}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="md:col-span-3 flex md:justify-end items-end">
                            <button
                              type="button"
                              onClick={() =>
                                handleInquireWithContext(
                                  project.title,
                                  project.category === 'WCAG & Accessibility'
                                    ? 'WCAG Accessibility Audit'
                                    : 'D&I Strategy Advisory'
                                )
                              }
                              className="px-4 py-2 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-lg transition-colors cursor-pointer"
                            >
                              Enquire About Similar Work
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>

              {/* 3. Compact 3-Column Services Strip */}
              <section aria-label="Services" className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {CORE_SERVICE_PILLARS.map((service) => (
                  <div
                    key={service.id}
                    className="p-6 rounded-2xl bg-white border border-[#E6E4DD] flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-2">
                      <h2 className="text-lg font-display font-bold text-[#141413]">
                        {service.title}
                      </h2>
                      <p className="text-xs text-[#575652] leading-relaxed">
                        {service.leadSummary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleInquireWithContext(service.title, service.enquiryType)
                      }
                      className="text-xs font-semibold text-[#141413] hover:underline underline-offset-4 text-left cursor-pointer w-fit"
                    >
                      Book Service →
                    </button>
                  </div>
                ))}
              </section>

              {/* 4. Live WCAG Contrast Tester */}
              <div id="contrast-lab-section" className="pt-6 border-t border-[#E6E4DD]">
                <AccessibilitySandbox />
              </div>

              {/* 5. Compact Collapsible FAQ */}
              <section
                id="faq"
                aria-labelledby="work-faq-heading"
                itemScope
                itemType="https://schema.org/FAQPage"
                className="pt-6 border-t border-[#E6E4DD] space-y-4"
              >
                <h2
                  id="work-faq-heading"
                  className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#141413]"
                >
                  Frequently Asked Questions
                </h2>

                <div className="divide-y divide-[#E6E4DD] border-y border-[#E6E4DD]">
                  {BUYER_FAQ_ITEMS.map((faq, idx) => {
                    const isOpen = openWorkFaqIndex === idx;
                    return (
                      <div
                        key={faq.id}
                        itemScope
                        itemProp="mainEntity"
                        itemType="https://schema.org/Question"
                      >
                        <h3 className="m-0">
                          <button
                            type="button"
                            onClick={() => setOpenWorkFaqIndex(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                            aria-controls={`work-faq-panel-${idx}`}
                            className="w-full py-4 flex items-center justify-between gap-4 text-left hover:opacity-75 transition-opacity cursor-pointer"
                          >
                            <span className="flex items-baseline gap-3">
                              <span className="font-mono text-xs text-[#575652] tabular-nums shrink-0">
                                {idx + 1}.
                              </span>
                              <span
                                itemProp="name"
                                className="text-sm sm:text-base font-display font-bold text-[#141413]"
                              >
                                {faq.question}
                              </span>
                            </span>
                            <span className="font-mono text-sm text-[#141413] shrink-0">
                              {isOpen ? '−' : '+'}
                            </span>
                          </button>
                        </h3>
                        <div
                          id={`work-faq-panel-${idx}`}
                          role="region"
                          hidden={!isOpen}
                          itemScope
                          itemProp="acceptedAnswer"
                          itemType="https://schema.org/Answer"
                          className={`${
                            isOpen ? 'block' : 'hidden'
                          } pb-4 pl-7 text-xs sm:text-sm text-[#575652] leading-relaxed max-w-3xl`}
                        >
                          <p itemProp="text" className="m-0">
                            {faq.answer}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 3: SPEAKING (EMBEDDED YOUTUBE VIDEOS + TALKS ARCHIVE)        */}
          {/* ================================================================= */}
          {activePage === 'speaking' && (
            <motion.div
              key="page-speaking"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12"
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E4DD] pb-6">
                <div className="space-y-1">
                  <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#141413]">
                    Speaking &amp; Featured Videos
                  </h1>
                  <p className="text-sm text-[#575652]">
                    Top 3% Global Speaker on Sessionize covering AI accessibility, inclusive design, and disability equity.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleInquireWithContext(
                        'Speaking Fee & Keynote Availability',
                        'Speaking Fee & Availability Request'
                      )
                    }
                    className="px-4 py-2.5 text-xs font-medium text-[#141413] bg-white border border-[#E6E4DD] hover:border-[#141413] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#141413]" />
                    Request Speaking Fee
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="px-4 py-2.5 text-xs font-medium text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-lg inline-flex items-center gap-1.5 w-fit cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    Book Stephanie
                  </button>
                </div>
              </div>

              {/* Embedded YouTube Speaking Videos Showcase */}
              <section aria-label="Featured Speaking Videos" className="space-y-4">
                <h2 className="text-xl sm:text-2xl font-display font-bold text-[#141413]">
                  Featured Keynotes &amp; Interviews
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {SPEAKING_VIDEOS.map((video) => (
                    <div
                      key={video.id}
                      className="bg-white border border-[#E6E4DD] rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className="relative w-full aspect-video bg-[#0B0B0B]">
                        <iframe
                          src={video.embedUrl}
                          title={video.title}
                          loading="lazy"
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      </div>
                      <div className="p-4 sm:p-5 space-y-1">
                        <div className="text-xs font-medium text-[#575652]">{video.tag}</div>
                        <h3 className="text-base sm:text-lg font-display font-bold text-[#141413]">
                          {video.title}
                        </h3>
                        <p className="text-xs text-[#575652]">{video.subtitle}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Speaking Archive List */}
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E4DD] pb-4">
                  <h2 className="text-xl sm:text-2xl font-display font-bold text-[#141413]">
                    Key Speaking Engagements
                  </h2>

                  <FilterTabs
                    ariaLabel="Filter speaking engagements"
                    value={selectedSpeakingFormat}
                    onChange={handleSelectSpeakingFormat}
                    options={(['All', 'Keynote', 'Fireside Chat', 'Panel', 'Broadcast'] as const).map(
                      (fmt) => ({
                        value: fmt,
                        label: fmt,
                      })
                    )}
                  />
                </div>

                <div className="divide-y divide-[#E6E4DD] border-b border-[#E6E4DD]">
                  {filteredSpeaking.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => setActiveSpeakingItem(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveSpeakingItem(item);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      className="group py-5 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-center cursor-pointer"
                    >
                      <div className="sm:col-span-3 flex sm:flex-col items-center sm:items-start gap-2 sm:gap-0.5 text-xs text-[#575652] font-mono">
                        <span className="text-[#141413] font-medium tabular-nums">{item.year}</span>
                        <span className="sm:hidden">·</span>
                        <span className="font-sans">{item.format}</span>
                      </div>

                      <div className="sm:col-span-7 space-y-0.5">
                        <div className="text-xs text-[#575652] font-medium">{item.event}</div>
                        <h3 className="text-base sm:text-lg font-display font-bold text-[#141413] group-hover:text-[#575652] transition-colors">
                          {item.title}
                        </h3>
                      </div>

                      <div className="sm:col-span-2 flex sm:justify-end">
                        <span className="text-xs font-medium text-[#575652] group-hover:text-[#141413] inline-flex items-center gap-1">
                          Read summary
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* Publications & Press Grid */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl sm:text-2xl font-display font-bold text-[#141413]">
                    Publications, Press &amp; Testimonials
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {cmsArticles.map((art) => {
                    const hasLink = Boolean(art.externalUrl && art.externalUrl !== '#');
                    const CardContent = (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-[#575652]">
                            {art.category} · {art.publisher} · <span className="tabular-nums">{art.year}</span>
                          </div>
                          {hasLink && (
                            <ArrowUpRight className="w-4 h-4 text-[#575652] group-hover:text-[#141413] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                          )}
                        </div>
                        <h3 className="text-base font-display font-bold text-[#141413] group-hover:text-[#575652] transition-colors leading-snug">
                          “{art.title}”
                        </h3>
                        <p className="text-xs text-[#575652] leading-relaxed">{art.excerpt}</p>
                        {hasLink && (
                          <div className="text-[11px] font-semibold text-[#141413] inline-flex items-center gap-1 pt-1">
                            <span>Read publication</span>
                          </div>
                        )}
                      </>
                    );

                    return hasLink ? (
                      <a
                        key={art.id}
                        href={art.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Read "${art.title}" published in ${art.publisher} (opens in new tab)`}
                        className="group bg-white border border-[#E6E4DD] hover:border-[#141413] rounded-xl p-5 space-y-1.5 transition-all shadow-xs hover:shadow-sm block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                      >
                        {CardContent}
                      </a>
                    ) : (
                      <div
                        key={art.id}
                        className="bg-white border border-[#E6E4DD] rounded-xl p-5 space-y-1.5"
                      >
                        {CardContent}
                      </div>
                    );
                  })}
                  {PUBLICATIONS_AND_FEATURES.map((pub) => {
                    const hasLink = Boolean(pub.url);
                    const CardContent = (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-[#575652]">
                            {pub.category} · {pub.publisher} · <span className="tabular-nums">{pub.year}</span>
                          </div>
                          {hasLink && (
                            <ArrowUpRight className="w-4 h-4 text-[#575652] group-hover:text-[#141413] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                          )}
                        </div>
                        <h3 className="text-base font-display font-bold text-[#141413] group-hover:text-[#575652] transition-colors leading-snug">
                          “{pub.title}”
                        </h3>
                        {hasLink && (
                          <div className="text-[11px] font-semibold text-[#141413] inline-flex items-center gap-1 pt-1">
                            <span>Read publication</span>
                          </div>
                        )}
                      </>
                    );

                    return hasLink ? (
                      <a
                        key={pub.id}
                        href={pub.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Read "${pub.title}" published in ${pub.publisher} (opens in new tab)`}
                        className="group bg-white border border-[#E6E4DD] hover:border-[#141413] rounded-xl p-5 space-y-1.5 transition-all shadow-xs hover:shadow-sm block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                      >
                        {CardContent}
                      </a>
                    ) : (
                      <div
                        key={pub.id}
                        className="bg-white border border-[#E6E4DD] rounded-xl p-5 space-y-1.5"
                      >
                        {CardContent}
                      </div>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 4: BOOKS & TOOLKITS (SELAR PUBLICATIONS PAGE)                */}
          {/* ================================================================= */}
          {activePage === 'books' && (
            <motion.div
              key="page-books"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12"
            >
              {/* Header */}
              <div className="space-y-2 border-b border-[#E6E4DD] pb-6">
                <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#141413]">
                  Books by Stephanie Egharevba
                </h1>
                <p className="text-sm sm:text-base text-[#3F3E3A] max-w-[58ch]">
                  Practical guides, blueprints, and WCAG starter kits helping founders, engineers,
                  and designers build accessible products.
                </p>
              </div>

              {/* 3 Featured Books Showcase (Cohesive Single-Surface Cards + Physical Book Mockups) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
                {STEPHANIE_BOOKS.map((book, idx) => (
                  <motion.article
                    key={book.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.08, ease: EASE_EDITORIAL }}
                    className="p-8 bg-white border border-[#E6E4DD] hover:border-[#141413] rounded-2xl flex flex-col justify-between space-y-6 transition-colors"
                  >
                    <div className="space-y-6">
                      <div className="text-xs font-medium text-[#575652]">
                        {book.tag}
                      </div>

                      {/* Physical 3D Book Mockup */}
                      <BookMockup book={book} />

                      {/* Book Title, Subtitle & Untruncated Description */}
                      <div className="space-y-3">
                        <h2 className="text-2xl font-display font-bold tracking-tight text-[#141413]">
                          {book.title}
                        </h2>
                        <p className="text-xs font-medium text-[#575652]">{book.subtitle}</p>
                        <p className="text-sm text-[#3F3E3A] leading-relaxed">{book.description}</p>

                        <ul className="space-y-2 pt-3 border-t border-[#E6E4DD]">
                          {book.highlights.map((hl, i) => (
                            <li key={i} className="text-xs text-[#3F3E3A] flex items-start gap-2.5">
                              <span className="font-sans text-[#141413] font-bold">•</span>
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <a
                      href={book.selarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buy ${book.title} by Stephanie Egharevba on Selar (opens in new tab)`}
                      className="w-full py-3.5 px-5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-full transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <span>Buy {book.title} on Selar</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </motion.article>
                ))}
              </div>
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 4B: BLOG & FIELD NOTES (THE UNBIAS DISPATCH)                 */}
          {/* ================================================================= */}
          {activePage === 'blog' && (
            <motion.div
              key="page-blog"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
            >
              <BlogView
                cmsArticles={cmsArticles}
                substackUrl={siteSettings.substackUrl || DEFAULT_SUBSTACK_URL}
                onDiscussArticle={(articleTitle) =>
                  handleInquireWithContext(articleTitle, 'Media & Press')
                }
                onOpenCmsPortal={(editId) => {
                  if (editId) setCmsEditPostId(editId);
                  navigateTo('cms');
                }}
              />
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 5: GALLERY & PRESS KIT                                       */}
          {/* ================================================================= */}
          {activePage === 'gallery' && (
            <motion.div
              key="page-gallery"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16"
            >
              <PhotoGalleryPressKit
                onNavigateToCV={() => navigateTo('cv')}
                onNavigateToContact={() => navigateTo('contact')}
                reduceMotion={prefersReduced}
              />
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 6: STORY & CV (INTERACTIVE STORY VS. CV EXPERIENCE)          */}
          {/* ================================================================= */}
          {activePage === 'cv' && (
            <motion.div
              key="page-cv"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
            >
              <StoryAndCvView
                onNavigateToContact={() => navigateTo('contact')}
                onNavigateToWork={() => navigateTo('work')}
              />
            </motion.div>
          )}

          {/* ================================================================= */}
          {/* PAGE 7: ENQUIRIES, SPEAKING-FEE REQUEST & SOCIAL CHANNELS         */}
          {/* ================================================================= */}
          {activePage === 'contact' && (
            <motion.div
              key="page-contact"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left Column: Direct Contact, Social Media & Booking Links */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-2">
                    <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[#141413]">
                      Enquiries &amp; Booking
                    </h1>
                    <p className="text-sm sm:text-base text-[#3F3E3A]">
                      Book Stephanie for keynotes, request speaking fees, or commission a WCAG
                      accessibility audit.
                    </p>
                  </div>

                  <div className="bg-white border border-[#E6E4DD] rounded-2xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-3 text-sm">
                      <Mail className="w-4 h-4 text-[#141413] shrink-0" />
                      <a
                        href="mailto:stephanieegharevba83@gmail.com"
                        aria-label="Send email to stephanieegharevba83@gmail.com"
                        className="font-medium text-[#141413] hover:text-[#575652] break-all"
                      >
                        stephanieegharevba83@gmail.com
                      </a>
                    </div>

                    <div className="flex items-center gap-3 border-t border-[#E6E4DD] pt-3.5 text-sm">
                      <Phone className="w-4 h-4 text-[#141413] shrink-0" />
                      <a
                        href="tel:+2348162447467"
                        aria-label="Call Stephanie Egharevba at +234 816 244 7467"
                        className="font-mono font-medium text-[#141413] hover:text-[#575652]"
                      >
                        +234 816 244 7467
                      </a>
                    </div>

                    <div className="flex items-center gap-3 border-t border-[#E6E4DD] pt-3.5 text-sm">
                      <MapPin className="w-4 h-4 text-[#141413] shrink-0" />
                      <span className="text-[#575652]">Lagos, Nigeria · Global Remote</span>
                    </div>

                    {/* Social Media Channels */}
                    <div className="border-t border-[#E6E4DD] pt-4 space-y-2.5">
                      <div className="text-xs font-medium text-[#575652]">
                        Social Channels
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <a
                          href={siteSettings.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open Stephanie Egharevba's LinkedIn profile in a new tab"
                          className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2.5 px-3 text-xs font-semibold text-[#141413] hover:border-[#141413] transition-colors"
                        >
                          <Linkedin className="w-4 h-4 text-[#141413]" />
                          <span>LinkedIn</span>
                        </a>
                        <a
                          href={siteSettings.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open Stephanie Egharevba's Instagram profile in a new tab"
                          className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2.5 px-3 text-xs font-semibold text-[#141413] hover:border-[#141413] transition-colors"
                        >
                          <Instagram className="w-4 h-4 text-[#141413]" />
                          <span>Instagram</span>
                        </a>
                        <a
                          href={siteSettings.substackUrl || DEFAULT_SUBSTACK_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open Stephanie Egharevba's Substack (The Unbias Project) in a new tab"
                          className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2.5 px-3 text-xs font-semibold text-[#141413] hover:border-[#141413] transition-colors"
                        >
                          <BookOpen className="w-4 h-4 text-[#141413]" />
                          <span>Substack</span>
                        </a>
                      </div>
                    </div>

                    {/* Direct Google Calendar Booking Card */}
                    <div className="bg-[#0B0B0B] text-white rounded-2xl p-5 sm:p-6 space-y-3.5 border border-white/10 shadow-lg">
                      <h2 className="text-lg sm:text-xl font-display font-bold text-white flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#94A3B8] shrink-0" />
                        <span>Book a 1-on-1 Session</span>
                      </h2>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">
                        Schedule a 1-on-1 WCAG strategy consultation, keynote planning briefing, or advisory call on Google Calendar.
                      </p>
                      <a
                        href={siteSettings.bookingCalendarUrl || 'https://calendar.app.google/HMDVYAq5z6YdywrE9'}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Book a 1-on-1 session with Stephanie Egharevba on Google Calendar (opens in new tab)"
                        className="w-full min-h-[44px] flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-[#0B0B0B] bg-white hover:bg-[#E6E4DD] rounded-xl transition-all cursor-pointer shadow-sm"
                      >
                        <span>Book on Google Calendar</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right Column: Direct Guided Booking Flow (Track Selector + Accessible Brief) */}
                <div className="lg:col-span-7 bg-white border border-[#E6E4DD] rounded-2xl p-5 sm:p-8">
                  {submittedInquiry ? (
                    <div className="space-y-5" role="status" aria-live="polite">
                      <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-4">
                        <div className="space-y-0.5">
                          <span className="font-mono text-xs text-emerald-700 font-semibold">
                            Confirmed · {submittedInquiry.referenceId}
                          </span>
                          <h2 className="text-xl font-display font-bold text-[#141413]">
                            Enquiry Logged, {submittedInquiry.name}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSubmittedInquiry(null)}
                          className="text-xs font-medium text-[#141413] underline cursor-pointer"
                        >
                          Submit Another
                        </button>
                      </div>

                      <p className="text-xs sm:text-sm text-[#3F3E3A] leading-relaxed">
                        {submittedInquiry.confirmationMessage}
                        {sendConfirmationCopy
                          ? ` A confirmation copy has also been sent to ${submittedInquiry.email}.`
                          : ''}
                      </p>

                      <dl className="bg-[#FAF9F6] border border-[#E6E4DD] rounded-xl p-4 space-y-2.5 text-xs">
                        <div className="grid grid-cols-3 gap-2">
                          <dt className="text-[#575652] font-medium">Reference ID</dt>
                          <dd className="col-span-2 font-mono font-semibold text-[#141413]">
                            {submittedInquiry.referenceId}
                          </dd>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <dt className="text-[#575652] font-medium">Engagement</dt>
                          <dd className="col-span-2 text-[#141413]">
                            {submittedInquiry.engagementType} · {submittedInquiry.organization}
                          </dd>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <dt className="text-[#575652] font-medium">Timeline</dt>
                          <dd className="col-span-2 text-[#141413]">
                            {submittedInquiry.timeline}
                            {submittedInquiry.budgetRange ? ` · ${submittedInquiry.budgetRange}` : ''}
                          </dd>
                        </div>
                        <div className="pt-2 border-t border-[#E6E4DD]">
                          <dt className="text-[#575652] font-medium mb-1">Brief</dt>
                          <dd className="text-[#141413] leading-relaxed whitespace-pre-wrap">
                            {submittedInquiry.message}
                          </dd>
                        </div>
                      </dl>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const body = `REF: ${submittedInquiry.referenceId}\nTO: stephanieegharevba83@gmail.com\nSUBJECT: ${submittedInquiry.engagementType}\nFROM: ${submittedInquiry.name}\n\n${submittedInquiry.message}`;
                            navigator.clipboard.writeText(body);
                            setCopiedEmailBrief(true);
                            setTimeout(() => setCopiedEmailBrief(false), 2000);
                          }}
                          className="px-4 py-2.5 text-xs font-medium text-white bg-[#141413] hover:bg-[#3F3E3A] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedEmailBrief ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedEmailBrief ? 'Copied Receipt' : 'Copy Confirmation Brief'}
                        </button>

                        <a
                          href={`mailto:stephanieegharevba83@gmail.com?subject=${encodeURIComponent(
                            `[${submittedInquiry.referenceId}] ${submittedInquiry.engagementType} | ${submittedInquiry.organization}`
                          )}&body=${encodeURIComponent(submittedInquiry.message)}`}
                          className="px-4 py-2.5 text-xs font-medium text-[#141413] bg-[#FAF9F6] border border-[#E6E4DD] rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Also Open in Email App
                        </a>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} noValidate className="space-y-5">
                      {/* Honeypot anti-spam trap (hidden visually and from assistive tech) */}
                      <div className="sr-only" aria-hidden="true">
                        <label htmlFor="c-website">Leave this field empty</label>
                        <input
                          id="c-website"
                          name="website"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypotWebsite}
                          onChange={(e) => setHoneypotWebsite(e.target.value)}
                        />
                      </div>

                      {/* Step 1: Guided Engagement Track Selector */}
                      <div className="space-y-2.5 pb-4 border-b border-[#E6E4DD]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#141413]">
                            1. Choose your engagement type
                          </span>
                          <span className="text-xs text-[#575652]">
                            Replies within 24–48 hours
                          </span>
                        </div>

                        <div
                          role="group"
                          aria-label="Select primary engagement track"
                          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                        >
                          {(
                            [
                              {
                                id: 'Keynote Speaking',
                                label: 'Keynote Speaking',
                                hint: 'Conferences, summits & panels',
                                icon: Mic,
                              },
                              {
                                id: 'WCAG Accessibility Audit',
                                label: 'WCAG 2.2 AA Audit',
                                hint: 'Web, mobile & screen-reader QA',
                                icon: Eye,
                              },
                              {
                                id: 'D&I Strategy Advisory',
                                label: 'D&I Strategy Advisory',
                                hint: 'Inclusive hiring, ERGs & training',
                                icon: ShieldCheck,
                              },
                              {
                                id: 'Speaking Fee & Availability Request',
                                label: 'Speaking Fee & Dates',
                                hint: 'Rate schedule & Q2–Q4 holds',
                                icon: FileText,
                              },
                            ] as const
                          ).map((track) => {
                            const Icon = track.icon;
                            const isSelected = engagementType === track.id;
                            return (
                              <button
                                key={track.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setEngagementType(track.id)}
                                className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                                  isSelected
                                    ? 'bg-[#141413] text-white border-[#141413] shadow-sm'
                                    : 'bg-[#FAF9F6] text-[#141413] border-[#E6E4DD] hover:border-[#141413]'
                                }`}
                              >
                                <Icon
                                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                                    isSelected ? 'text-white' : 'text-[#575652]'
                                  }`}
                                />
                                <div>
                                  <div className="text-xs font-bold leading-snug">{track.label}</div>
                                  <div
                                    className={`text-[11px] leading-snug mt-0.5 ${
                                      isSelected ? 'text-white/75' : 'text-[#575652]'
                                    }`}
                                  >
                                    {track.hint}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              ['1-on-1 Advisory Session', 'Media & Press'] as const
                            ).map((altTrack) => {
                              const active = engagementType === altTrack;
                              return (
                                <button
                                  key={altTrack}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setEngagementType(altTrack)}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#141413] text-white border-[#141413]'
                                      : 'bg-white text-[#575652] border-[#E6E4DD] hover:border-[#141413] hover:text-[#141413]'
                                  }`}
                                >
                                  {altTrack}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              downloadSpeakerMediaKitOnePager({
                                bookingCalendarUrl: siteSettings.bookingCalendarUrl,
                                linkedinUrl: siteSettings.linkedinUrl,
                                substackUrl: siteSettings.substackUrl,
                              });
                              setDownloadedMediaKitContact(true);
                              setTimeout(() => setDownloadedMediaKitContact(false), 3000);
                            }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#141413] underline hover:text-[#575652] cursor-pointer"
                          >
                            {downloadedMediaKitContact ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Media Kit One-Pager Downloaded</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span>Download Speaker &amp; Fee One-Pager</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="text-xs font-semibold text-[#141413]">
                        2. Brief and contact details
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
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="c-name"
                              className="block text-xs font-semibold text-[#141413]"
                            >
                              Full Name <span className="text-red-600" aria-hidden="true">*</span>
                            </label>
                            {touchedFields.name && !formErrors.name && contactName.trim().length >= 2 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" /> Valid
                              </span>
                            )}
                          </div>
                          <input
                            id="c-name"
                            type="text"
                            required
                            aria-invalid={Boolean(formErrors.name)}
                            aria-describedby={formErrors.name ? 'c-name-error' : undefined}
                            value={contactName}
                            onBlur={() => handleFieldBlur('name', contactName)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setContactName(val);
                              if (touchedFields.name || formErrors.name) {
                                const err = validateContactField('name', val);
                                setFormErrors((prev) => {
                                  const next = { ...prev };
                                  if (err) next.name = err;
                                  else delete next.name;
                                  return next;
                                });
                              }
                            }}
                            placeholder="Your full name"
                            className={`w-full px-3.5 py-2.5 text-sm rounded-lg transition-colors outline-none ${
                              formErrors.name
                                ? 'bg-red-50/50 border-2 border-red-500 text-[#141413] focus:ring-2 focus:ring-red-500/20'
                                : touchedFields.name && contactName.trim().length >= 2
                                ? 'bg-[#FAF9F6] border border-emerald-600/60 focus:border-[#141413]'
                                : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                            }`}
                          />
                          {formErrors.name && (
                            <p
                              id="c-name-error"
                              role="alert"
                              className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{formErrors.name}</span>
                            </p>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="c-email"
                              className="block text-xs font-semibold text-[#141413]"
                            >
                              Email Address <span className="text-red-600" aria-hidden="true">*</span>
                            </label>
                            {touchedFields.email &&
                              !formErrors.email &&
                              /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()) && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                  <CheckCircle2 className="w-3 h-3" /> Valid
                                </span>
                              )}
                          </div>
                          <input
                            id="c-email"
                            type="email"
                            required
                            aria-invalid={Boolean(formErrors.email)}
                            aria-describedby={formErrors.email ? 'c-email-error' : undefined}
                            value={contactEmail}
                            onBlur={() => handleFieldBlur('email', contactEmail)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setContactEmail(val);
                              if (touchedFields.email || formErrors.email) {
                                const err = validateContactField('email', val);
                                setFormErrors((prev) => {
                                  const next = { ...prev };
                                  if (err) next.email = err;
                                  else delete next.email;
                                  return next;
                                });
                              }
                            }}
                            placeholder="you@organization.com"
                            className={`w-full px-3.5 py-2.5 text-sm rounded-lg transition-colors outline-none ${
                              formErrors.email
                                ? 'bg-red-50/50 border-2 border-red-500 text-[#141413] focus:ring-2 focus:ring-red-500/20'
                                : touchedFields.email &&
                                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
                                ? 'bg-[#FAF9F6] border border-emerald-600/60 focus:border-[#141413]'
                                : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                            }`}
                          />
                          {formErrors.email && (
                            <p
                              id="c-email-error"
                              role="alert"
                              className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{formErrors.email}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="c-org"
                            className="block text-xs font-semibold text-[#141413] mb-1"
                          >
                            Organization or Event Name
                          </label>
                          <input
                            id="c-org"
                            type="text"
                            value={contactOrg}
                            onChange={(e) => setContactOrg(e.target.value)}
                            placeholder="Company, Conference or NGO"
                            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E4DD] rounded-lg"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="c-budget"
                            className="block text-xs font-semibold text-[#141413] mb-1"
                          >
                            Speaking Fee / Consulting Tier (Optional)
                          </label>
                          <select
                            id="c-budget"
                            value={budgetRange}
                            onChange={(e) => setBudgetRange(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E4DD] rounded-lg"
                          >
                            <option value="">Select tier (optional)</option>
                            <option value="Corporate / International Keynote">
                              Corporate / International Keynote
                            </option>
                            <option value="Full Platform WCAG Audit">
                              Full Platform WCAG Audit
                            </option>
                            <option value="NGO / Academic / Ecosystem Rate">
                              NGO / Academic / Ecosystem Rate
                            </option>
                            <option value="Request Official Fee Schedule">
                              Request Official Fee Schedule
                            </option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="c-timeline"
                          className="block text-xs font-semibold text-[#141413] mb-1"
                        >
                          {engagementType === 'WCAG Accessibility Audit'
                            ? 'Target Launch / Audit Window (Optional)'
                            : 'Event Date, Format (In-Person/Virtual) or Timeline (Optional)'}
                        </label>
                        <input
                          id="c-timeline"
                          type="text"
                          value={timeline}
                          onChange={(e) => setTimeline(e.target.value)}
                          placeholder={
                            engagementType === 'WCAG Accessibility Audit'
                              ? 'e.g., Q3 2026 sprint · Web + iOS app'
                              : 'e.g., Nov 15, 2026 · Lagos or Virtual'
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E4DD] rounded-lg"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="c-msg"
                            className="block text-xs font-semibold text-[#141413]"
                          >
                            Enquiry Details <span className="text-red-600" aria-hidden="true">*</span>
                          </label>
                          {touchedFields.message && !formErrors.message && contactMessage.trim().length >= 10 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                              <CheckCircle2 className="w-3 h-3" /> Valid
                            </span>
                          )}
                        </div>
                        <textarea
                          id="c-msg"
                          required
                          rows={4}
                          aria-invalid={Boolean(formErrors.message)}
                          aria-describedby={formErrors.message ? 'c-msg-error' : undefined}
                          value={contactMessage}
                          onBlur={() => handleFieldBlur('message', contactMessage)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setContactMessage(val);
                            if (touchedFields.message || formErrors.message) {
                              const err = validateContactField('message', val);
                              setFormErrors((prev) => {
                                const next = { ...prev };
                                if (err) next.message = err;
                                else delete next.message;
                                return next;
                              });
                            }
                          }}
                          placeholder={
                            engagementType === 'WCAG Accessibility Audit'
                              ? 'Share your product URL/app platforms, target WCAG 2.2 AA goals, and key user journeys...'
                              : engagementType === 'Speaking Fee & Availability Request'
                              ? 'Share your event city/timezone, audience size, session format (keynote/panel/workshop), and dates...'
                              : 'Share your event theme, audience, or accessibility advisory goals...'
                          }
                          className={`w-full px-3.5 py-2.5 text-sm rounded-lg transition-colors outline-none ${
                            formErrors.message
                              ? 'bg-red-50/50 border-2 border-red-500 text-[#141413] focus:ring-2 focus:ring-red-500/20'
                              : touchedFields.message && contactMessage.trim().length >= 10
                              ? 'bg-[#FAF9F6] border border-emerald-600/60 focus:border-[#141413]'
                              : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                          }`}
                        />
                        {formErrors.message && (
                          <p
                            id="c-msg-error"
                            role="alert"
                            className="flex items-start gap-1.5 text-xs font-medium text-red-600 mt-1.5"
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{formErrors.message}</span>
                          </p>
                        )}
                      </div>

                      {/* NDPA & GDPR Consent + Optional Enquirer Receipt Copy */}
                      <div className="pt-1 space-y-3">
                        <div
                          className={`rounded-xl p-3.5 sm:p-4 transition-colors border ${
                            formErrors.ndpaConsent
                              ? 'border-2 border-red-500 bg-red-50/70'
                              : 'border-[#E6E4DD] bg-[#FAF9F6]'
                          }`}
                        >
                          <label
                            htmlFor="c-ndpa-consent"
                            className="flex items-start gap-3 text-xs text-[#272725] cursor-pointer select-none"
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
                                setNdpaConsent(checked);
                                setTouchedFields((prev) => ({ ...prev, ndpaConsent: true }));
                                const err = validateContactField('ndpaConsent', checked);
                                setFormErrors((prev) => {
                                  const next = { ...prev };
                                  if (err) next.ndpaConsent = err;
                                  else delete next.ndpaConsent;
                                  return next;
                                });
                              }}
                              className="mt-0.5 w-4 h-4 rounded border-[#8E8C84] text-[#141413] focus:ring-2 focus:ring-[#141413] cursor-pointer shrink-0"
                            />
                            <span className="leading-relaxed">
                              I consent to having my enquiry stored securely under the{' '}
                              <button
                                type="button"
                                onClick={() => setIsPrivacyModalOpen(true)}
                                className="underline font-semibold text-[#141413] hover:text-[#575652] cursor-pointer"
                              >
                                Nigeria Data Protection Act (NDPA) &amp; GDPR Privacy Policy
                              </button>
                              .
                            </span>
                          </label>

                          {formErrors.ndpaConsent && (
                            <p
                              id="c-ndpa-consent-error"
                              role="alert"
                              className="flex items-start gap-1.5 text-xs font-semibold text-red-700 mt-2.5 pt-2 border-t border-red-200"
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{formErrors.ndpaConsent}</span>
                            </p>
                          )}
                        </div>

                        <label
                          htmlFor="c-receipt-copy"
                          className="flex items-center gap-2.5 text-xs text-[#3F3E3A] cursor-pointer select-none px-1"
                        >
                          <input
                            id="c-receipt-copy"
                            type="checkbox"
                            checked={sendConfirmationCopy}
                            onChange={(e) => setSendConfirmationCopy(e.target.checked)}
                            className="w-4 h-4 rounded border-[#8E8C84] text-[#141413] focus:ring-2 focus:ring-[#141413] cursor-pointer shrink-0"
                          />
                          <span>
                            Email me a confirmation copy with my reference ID
                          </span>
                        </label>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={isSubmittingEnquiry}
                          className="w-full sm:w-auto px-6 py-3 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] disabled:opacity-50 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {isSubmittingEnquiry
                            ? 'Sending enquiry...'
                            : `Send ${engagementType} Enquiry`}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Optional Newsletter Sign-Up Section */}
              <section
                aria-label="Newsletter Sign-up"
                className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="space-y-1 max-w-xl">
                  <h2 className="text-xl font-display font-bold text-[#141413]">
                    Subscribe to Stephanie’s Newsletter
                  </h2>
                  <p className="text-xs sm:text-sm text-[#575652]">
                    Occasional field notes on WCAG 2.2 audits, disability policy across Africa, and
                    new book releases.
                  </p>
                </div>

                <div className="w-full lg:w-auto">
                  {newsletterStatus === 'success' ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>You are subscribed! Check your inbox to confirm.</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubscribe}
                      noValidate
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto"
                    >
                      <div className="flex flex-col gap-1.5">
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
                          onChange={(e) => {
                            setNewsletterEmail(e.target.value);
                            if (newsletterStatus === 'error') {
                              setNewsletterStatus('idle');
                              setNewsletterErrorMessage('');
                            }
                          }}
                          placeholder="Enter your email..."
                          className={`px-4 py-2.5 text-sm rounded-lg min-w-[240px] outline-none transition-colors ${
                            newsletterStatus === 'error'
                              ? 'bg-red-50/50 border-2 border-red-500 text-[#141413]'
                              : 'bg-[#FAF9F6] border border-[#E6E4DD] focus:border-[#141413]'
                          }`}
                        />
                        <label className="flex items-center gap-1.5 text-[11px] text-[#575652]">
                          <input
                            type="checkbox"
                            checked={newsletterConsent}
                            onChange={(e) => setNewsletterConsent(e.target.checked)}
                          />
                          <span>I agree to receive email updates (unsubscribe anytime)</span>
                        </label>
                      </div>
                      <button
                        type="submit"
                        disabled={newsletterStatus === 'loading'}
                        className="px-5 py-2.5 text-xs font-semibold text-white bg-[#141413] hover:bg-[#3F3E3A] disabled:opacity-50 rounded-lg transition-colors cursor-pointer shrink-0 self-start"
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
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{newsletterErrorMessage}</span>
                    </p>
                  )}
                </div>
              </section>

              {/* Buyer FAQ Section on Enquiries Page (Collapsible Dropdown Accordion) */}
              <section
                aria-labelledby="contact-faq-heading"
                className="border-t border-[#E6E4DD] pt-12 space-y-6"
              >
                <h2
                  id="contact-faq-heading"
                  className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#141413]"
                >
                  Frequently Asked Questions Before Booking
                </h2>

                <div className="max-w-4xl divide-y divide-[#E6E4DD] border border-[#E6E4DD] rounded-2xl bg-white overflow-hidden">
                  {BUYER_FAQ_ITEMS.map((faq, idx) => {
                    const isOpen = openContactFaqIndex === idx;
                    return (
                      <div key={idx} className="transition-colors">
                        <h3 className="m-0">
                          <button
                            type="button"
                            onClick={() => setOpenContactFaqIndex(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                            aria-controls={`contact-faq-panel-${idx}`}
                            className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                          >
                            <span className="flex items-baseline gap-3.5 pr-2">
                              <span className="font-mono text-xs font-semibold text-[#575652] tabular-nums shrink-0">
                                {idx + 1}.
                              </span>
                              <span className="text-sm sm:text-base font-display font-bold text-[#141413] leading-snug">
                                {faq.question}
                              </span>
                            </span>
                            <span
                              className={`w-7 h-7 rounded-full border border-[#E6E4DD] flex items-center justify-center shrink-0 transition-colors ${
                                isOpen
                                  ? 'bg-[#141413] border-[#141413] text-white'
                                  : 'bg-[#FAF9F6] text-[#141413]'
                              }`}
                            >
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </span>
                          </button>
                        </h3>
                        {isOpen && (
                          <div
                            id={`contact-faq-panel-${idx}`}
                            role="region"
                            className="px-5 sm:px-6 pb-5 pt-1 sm:pl-14 text-xs sm:text-sm text-[#3F3E3A] leading-relaxed border-t border-[#FAF9F6]"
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
          )}

          {/* ================================================================= */}
          {/* PAGE: IMPACT (LINKEDIN RECOMMENDATIONS & ENDORSEMENTS)            */}
          {/* ================================================================= */}
          {activePage === 'impact' && (
            <ImpactView onNavigate={navigateTo} reduceMotion={a11yPrefs.reduceMotion} />
          )}

          {/* ================================================================= */}
          {/* PAGE: EDITORIAL CMS PORTAL (/cms, /admin, /blog-admin)            */}
          {/* ================================================================= */}
          {activePage === 'cms' && (
            <motion.div
              key="page-cms"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
            >
              <CmsPortalView
                onNavigate={navigateTo}
                siteSettings={siteSettings}
                cmsProjects={cmsProjects}
                cmsArticles={cmsArticles}
                initialEditPostId={cmsEditPostId}
                onClearInitialEditPostId={() => setCmsEditPostId(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* NDPA & GDPR Cookie / Privacy Consent Banner */}
      <AnimatePresence>
        {!cookieConsent && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            role="region"
            aria-label="Cookie and Privacy Consent"
            className="fixed bottom-4 left-4 right-20 sm:right-auto sm:max-w-md z-40 rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xl text-[#141413]"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413]">
                  NDPA &amp; GDPR Privacy Notice
                </span>
                <button
                  type="button"
                  onClick={() => setIsPrivacyModalOpen(true)}
                  className="font-mono text-[10px] underline text-[#575652] hover:text-[#141413] cursor-pointer"
                >
                  Privacy Policy
                </button>
              </div>
              <p className="text-xs text-[#3F3E3A] leading-relaxed">
                We use privacy-friendly storage to remember your accessibility preferences (dark
                mode, text size) and protect enquiries under the Nigeria Data Protection Act (NDPA)
                &amp; GDPR.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSaveCookieConsent('accepted')}
                  className="rounded-lg bg-[#141413] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3F3E3A] cursor-pointer"
                >
                  Accept All
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCookieConsent('essential')}
                  className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] cursor-pointer"
                >
                  Essential Only
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Accessibility Circle Button on All Pages */}
      <FloatingAccessibilityWidget
        preferences={a11yPrefs}
        onUpdatePreferences={setA11yPrefs}
        onResetPreferences={() => setA11yPrefs(DEFAULT_A11Y_PREFS)}
        onNavigateToContrastLab={() => {
          navigateTo('work');
          setTimeout(() => {
            document
              .getElementById('contrast-lab-section')
              ?.scrollIntoView({ behavior: 'smooth' });
          }, 250);
        }}
      />

      {/* Clean Single-Instance Social & Site Directory Footer */}
      <SocialMarqueeFooter
        linkedinUrl={siteSettings.linkedinUrl || DEFAULT_LINKEDIN_URL}
        instagramUrl={siteSettings.instagramUrl || DEFAULT_INSTAGRAM_URL}
        tiktokUrl="https://www.tiktok.com/@egharevba_stephanie?_r=1&_t=ZS-9B9xLrUfv1d"
        substackUrl={siteSettings.substackUrl || DEFAULT_SUBSTACK_URL}
        onOpenPrivacyPolicy={() => setIsPrivacyModalOpen(true)}
      />

      {/* Privacy Policy & NDPA / GDPR Data Rights Modal */}
      {isPrivacyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="NDPA and GDPR Privacy Policy"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#E6E4DD] bg-white p-6 text-[#141413] space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-3">
              <h2 className="font-display text-lg font-bold">
                Privacy Policy (Nigeria Data Protection Act &amp; GDPR)
              </h2>
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                aria-label="Close privacy policy"
                className="rounded-lg p-1.5 text-[#575652] hover:bg-[#FAF9F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs sm:text-sm text-[#3F3E3A] leading-relaxed">
              <p>
                <strong>1. Data Collection &amp; Purpose:</strong> When you submit a speaking or
                consulting enquiry, we collect your name, email address, organization, and message
                strictly to respond to your request.
              </p>
              <p>
                <strong>2. Zero Tracking Without Consent:</strong> Accessibility settings (theme
                mode, font size, reduced motion) are stored locally on your device.
              </p>
              <p>
                <strong>3. Right to Erasure (NDPA &amp; GDPR):</strong> You may request immediate
                permanent deletion of any stored enquiry by emailing{' '}
                <a
                  href="mailto:stephanieegharevba83@gmail.com"
                  className="text-[#141413] font-semibold underline"
                >
                  stephanieegharevba83@gmail.com
                </a>
                . Administrators can purge any record from the Enquiries dashboard.
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="rounded-lg bg-[#141413] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Speaking Modal */}
      <SpeakingReaderModal
        item={activeSpeakingItem}
        onClose={() => setActiveSpeakingItem(null)}
        onBookTopic={(topicTitle) => handleInquireWithContext(topicTitle, 'Keynote Speaking')}
      />
    </div>
  );
}
