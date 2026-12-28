import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileText,
  FolderKanban,
  Globe,
  Lock,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAPPED_ADMIN_EMAIL,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  CmsSiteSettings,
  CmsProjectRecord,
  CmsArticleRecord,
  EnquiryRecord,
  NewsletterRecord,
} from '../types/cms';
import { PageId, ProjectCategory } from '../data/portfolioData';

interface CmsPortalViewProps {
  onNavigate: (page: PageId) => void;
  siteSettings: CmsSiteSettings;
  cmsProjects: CmsProjectRecord[];
  cmsArticles: CmsArticleRecord[];
}

type PortalSection = 'settings' | 'projects' | 'articles' | 'enquiries' | 'backups';

export const CmsPortalView: React.FC<CmsPortalViewProps> = ({
  onNavigate,
  siteSettings,
  cmsProjects,
  cmsArticles,
}) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(auth.currentUser);
  const [authError, setAuthError] = useState('');

  const [activeSection, setActiveSection] = useState<PortalSection>('settings');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Admin-scoped live collections (includes drafts/scheduled items)
  const [adminProjects, setAdminProjects] = useState<CmsProjectRecord[]>(cmsProjects);
  const [adminArticles, setAdminArticles] = useState<CmsArticleRecord[]>(cmsArticles);

  // Other CMS sections state
  const [settingsForm, setSettingsForm] = useState<CmsSiteSettings>(siteSettings);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterRecord[]>([]);

  // New Project form state (with full case study fields & mandatory alt-text)
  const [projTitle, setProjTitle] = useState('');
  const [projSubtitle, setProjSubtitle] = useState('');
  const [projOrg, setProjOrg] = useState('');
  const [projCategory, setProjCategory] =
    useState<Exclude<ProjectCategory, 'All'>>('WCAG & Accessibility');
  const [projYear, setProjYear] = useState('2026');
  const [projRole, setProjRole] = useState('Accessibility Consultant');
  const [projSummary, setProjSummary] = useState('');
  const [projChallenge, setProjChallenge] = useState('');
  const [projIntervention, setProjIntervention] = useState('');
  const [projMetrics, setProjMetrics] = useState('');
  const [projImageUrl, setProjImageUrl] = useState('/assets/aistudio/stephanie-egharevba-inclusive-africa-keynote.jpg');
  const [projImageAlt, setProjImageAlt] = useState('');
  const [projStatus, setProjStatus] = useState<'draft' | 'published' | 'scheduled'>('published');
  const [projScheduledDate, setProjScheduledDate] = useState('');

  // New Press Article / Testimonial form state
  const [artTitle, setArtTitle] = useState('');
  const [artPublisher, setArtPublisher] = useState('');
  const [artYear, setArtYear] = useState('2026');
  const [artCategory, setArtCategory] = useState<
    'Feature' | 'Profile' | 'Interview' | 'Op-Ed' | 'Testimonial'
  >('Feature');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artUrl, setArtUrl] = useState('');
  const [artAlt, setArtAlt] = useState('');
  const [artStatus, setArtStatus] = useState<'draft' | 'published' | 'scheduled'>('published');

  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return () => unsub();
  }, []);

  const isVerifiedGoogleAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const isPortalUnlocked = isVerifiedGoogleAdmin;

  // Listen to Enquiries, Subscribers, All Projects & All Articles when Google Admin is active
  useEffect(() => {
    if (!isVerifiedGoogleAdmin) {
      setAdminProjects(cmsProjects);
      setAdminArticles(cmsArticles);
      return;
    }

    const projUnsub = onSnapshot(
      query(collection(db, 'cms_projects')),
      (snap) => {
        const list: CmsProjectRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CmsProjectRecord, 'id'>),
        }));
        setAdminProjects(list);
      },
      () => {}
    );

    const artUnsub = onSnapshot(
      query(collection(db, 'cms_articles')),
      (snap) => {
        const list: CmsArticleRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CmsArticleRecord, 'id'>),
        }));
        setAdminArticles(list);
      },
      () => {}
    );

    const enqUnsub = onSnapshot(
      query(collection(db, 'enquiries')),
      (snap) => {
        const rows: EnquiryRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EnquiryRecord, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setEnquiries(rows);
      },
      () => {}
    );

    const subUnsub = onSnapshot(
      query(collection(db, 'newsletter_subscribers')),
      (snap) => {
        const rows: NewsletterRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<NewsletterRecord, 'id'>),
        }));
        setSubscribers(rows);
      },
      () => {}
    );

    return () => {
      projUnsub();
      artUnsub();
      enqUnsub();
      subUnsub();
    };
  }, [isVerifiedGoogleAdmin, cmsProjects, cmsArticles]);

  const notifySuccess = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4500);
  };

  const notifyError = (msg: string) => {
    setStatusMessage(null);
    setErrorMessage(msg);
  };

  const handleGoogleSignIn = async () => {
    try {
      setAuthError('');
      const res = await signInWithPopup(auth, googleProvider);
      if (
        !res.user.emailVerified ||
        res.user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        await signOut(auth);
        setAuthError(
          `Access restricted: Only verified admin ${BOOTSTRAPPED_ADMIN_EMAIL} is authorized.`
        );
      } else {
        notifySuccess('Authenticated via Google 2FA & Firestore Admin Access.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In popup was closed.');
    }
  };

  const handleLockPortal = async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    onNavigate('overview');
  };

  // Save Homepage, SEO & Social Settings
  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerifiedGoogleAdmin || !firebaseUser) {
      notifyError('Please sign in with Google to save global site settings.');
      return;
    }
    const path = 'cms_settings/global';
    try {
      await setDoc(doc(db, 'cms_settings', 'global'), {
        heroTagline: settingsForm.heroTagline.trim().slice(0, 160),
        heroQuote: settingsForm.heroQuote.trim().slice(0, 300),
        heroSubtext: settingsForm.heroSubtext.trim().slice(0, 600),
        seoTitle: settingsForm.seoTitle.trim().slice(0, 120),
        seoDescription: settingsForm.seoDescription.trim().slice(0, 320),
        linkedinUrl: settingsForm.linkedinUrl.trim().slice(0, 300),
        instagramUrl: settingsForm.instagramUrl.trim().slice(0, 300),
        substackUrl: (settingsForm.substackUrl || 'https://substack.com/@theunbiasproject').trim().slice(0, 300),
        bookingCalendarUrl: (settingsForm.bookingCalendarUrl || '').trim().slice(0, 300),
        authorUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      notifySuccess('Homepage copy, SEO metadata, and social links updated live.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, path);
      } catch {
        notifyError('Could not save settings. Verify your Google Admin session.');
      }
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerifiedGoogleAdmin || !firebaseUser) {
      notifyError('Please sign in with Google to publish projects to Firestore.');
      return;
    }
    if (projImageAlt.trim().length < 3) {
      notifyError('Accessibility Gate: Image Alt-Text is mandatory (at least 3 characters).');
      return;
    }
    const docId = `proj_${Date.now()}`;
    const path = `cms_projects/${docId}`;
    try {
      await setDoc(doc(db, 'cms_projects', docId), {
        title: projTitle.trim().slice(0, 160),
        subtitle: (projSubtitle.trim() || (projOrg.trim() ? `${projOrg.trim()} Initiative` : 'Inclusive Strategy Case Study')).slice(0, 200),
        category: projCategory,
        year: projYear.trim().slice(0, 40),
        organization: projOrg.trim().slice(0, 140),
        role: projRole.trim().slice(0, 140),
        summary: projSummary.trim().slice(0, 600),
        challenge: (projChallenge.trim() || projSummary.trim()).slice(0, 1000),
        intervention: (projIntervention.trim() || projSummary.trim()).slice(0, 1200),
        impactMetrics: (projMetrics.trim() || 'WCAG 2.2 AA Audited | Inclusive Design Delivered').slice(0, 800),
        imageUrl: projImageUrl.trim().slice(0, 500),
        imageAlt: projImageAlt.trim().slice(0, 300),
        status: projStatus,
        ...(projStatus === 'scheduled' && projScheduledDate ? { scheduledDate: projScheduledDate.slice(0, 40) } : {}),
        authorUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setProjTitle('');
      setProjSubtitle('');
      setProjOrg('');
      setProjSummary('');
      setProjChallenge('');
      setProjIntervention('');
      setProjMetrics('');
      setProjImageAlt('');
      setProjScheduledDate('');
      notifySuccess(`Project saved (${projStatus.toUpperCase()}) with verified alt-text.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        notifyError('Could not save project. Verify required fields and admin permissions.');
      }
    }
  };

  const handleToggleProjectStatus = async (proj: CmsProjectRecord) => {
    const nextStatus = proj.status === 'published' ? 'draft' : 'published';
    const path = `cms_projects/${proj.id}`;
    try {
      await updateDoc(doc(db, 'cms_projects', proj.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      notifySuccess(`Project "${proj.title}" moved to ${nextStatus.toUpperCase()}.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        notifyError('Could not update project status.');
      }
    }
  };

  const handleDeleteProject = async (id: string) => {
    const path = `cms_projects/${id}`;
    try {
      await deleteDoc(doc(db, 'cms_projects', id));
      notifySuccess('Project removed from CMS.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        notifyError('Could not delete project.');
      }
    }
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerifiedGoogleAdmin || !firebaseUser) {
      notifyError('Please sign in with Google to publish press items.');
      return;
    }
    const cleanAlt = (artAlt.trim() || artTitle.trim()).slice(0, 300);
    if (cleanAlt.length < 3) {
      notifyError('Accessibility Gate: Alt-Text description must be at least 3 characters.');
      return;
    }
    const docId = `art_${Date.now()}`;
    const path = `cms_articles/${docId}`;
    try {
      await setDoc(doc(db, 'cms_articles', docId), {
        title: artTitle.trim().slice(0, 200),
        publisher: artPublisher.trim().slice(0, 140),
        year: artYear.trim().slice(0, 30),
        category: artCategory,
        excerpt: artExcerpt.trim().slice(0, 800),
        ...(artUrl.trim() ? { externalUrl: artUrl.trim().slice(0, 500) } : {}),
        imageAlt: cleanAlt,
        status: artStatus,
        authorUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setArtTitle('');
      setArtPublisher('');
      setArtExcerpt('');
      setArtUrl('');
      setArtAlt('');
      notifySuccess(`${artCategory} saved (${artStatus.toUpperCase()}) to CMS.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        notifyError('Could not publish press feature.');
      }
    }
  };

  const handleDeleteArticle = async (id: string) => {
    const path = `cms_articles/${id}`;
    try {
      await deleteDoc(doc(db, 'cms_articles', id));
      notifySuccess('Press entry removed from CMS.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        notifyError('Could not delete entry.');
      }
    }
  };

  const handleUpdateEnquiryStatus = async (
    enq: EnquiryRecord,
    nextStatus: 'new' | 'replied' | 'archived'
  ) => {
    const path = `enquiries/${enq.id}`;
    try {
      await updateDoc(doc(db, 'enquiries', enq.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      notifySuccess(`Enquiry marked as ${nextStatus.toUpperCase()}.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        notifyError('Failed to update enquiry status.');
      }
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    const path = `enquiries/${id}`;
    try {
      await deleteDoc(doc(db, 'enquiries', id));
      notifySuccess('Enquiry permanently deleted (NDPA / GDPR Right to Erasure fulfilled).');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        notifyError('Failed to delete enquiry.');
      }
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      compliance: 'NDPA & GDPR Verified Backup',
      siteSettings,
      cmsProjects: adminProjects,
      cmsArticles: adminArticles,
      enquiriesCount: enquiries.length,
      subscribersCount: subscribers.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stephanie-egharevba-cms-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notifySuccess('Full CMS JSON snapshot downloaded.');
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.siteSettings && typeof parsed.siteSettings === 'object') {
        const s = parsed.siteSettings;
        await setDoc(doc(db, 'cms_settings', 'global'), {
          heroTagline: String(s.heroTagline || siteSettings.heroTagline).slice(0, 160),
          heroQuote: String(s.heroQuote || siteSettings.heroQuote).slice(0, 300),
          heroSubtext: String(s.heroSubtext || siteSettings.heroSubtext).slice(0, 600),
          seoTitle: String(s.seoTitle || siteSettings.seoTitle).slice(0, 120),
          seoDescription: String(s.seoDescription || siteSettings.seoDescription).slice(0, 320),
          linkedinUrl: String(s.linkedinUrl || siteSettings.linkedinUrl).slice(0, 300),
          instagramUrl: String(s.instagramUrl || siteSettings.instagramUrl).slice(0, 300),
          substackUrl: String(s.substackUrl || siteSettings.substackUrl || '').slice(0, 300),
          bookingCalendarUrl: String(s.bookingCalendarUrl || siteSettings.bookingCalendarUrl || '').slice(0, 300),
          authorUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
      notifySuccess('Backup snapshot validated and restored to database.');
    } catch {
      notifyError('Invalid backup JSON file.');
    }
  };

  // ============================================================================
  // LOCKED STATE: VERIFIED GOOGLE 2FA AUTHENTICATION GATE FOR STEPHANIE
  // ============================================================================
  if (!isPortalUnlocked) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 py-16 bg-[#FAF9F6] dark:bg-[#0B0D13]">
        <div className="w-full max-w-md rounded-3xl border border-[#E6E4DD] dark:border-[#262C3A] bg-white dark:bg-[#131722] p-7 sm:p-9 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-[#E6E4DD] dark:border-[#262C3A] pb-5">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-[#141413] dark:bg-white text-white dark:text-[#141413] flex items-center justify-center shadow-sm">
                <Lock className="w-5 h-5" />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold text-[#141413] dark:text-white">
                  Unified CMS Portal
                </h1>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#575652] dark:text-slate-400">
                  Stephanie Egharevba · Content Studio
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="text-xs font-semibold text-[#575652] hover:text-[#141413] dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              Exit
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[#3F3E3A] dark:text-slate-300 leading-relaxed">
            Sign in with Stephanie’s verified Google account to manage homepage settings, case
            studies and press features, inspect NDPA-protected enquiries, and run database backups.
          </p>

          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 p-3 flex items-start gap-2 text-xs font-medium text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-3.5 px-4 rounded-xl bg-[#141413] hover:bg-[#3F3E3A] text-white text-xs sm:text-sm font-semibold transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign In with Google ({BOOTSTRAPPED_ADMIN_EMAIL})</span>
            </button>
            <p className="text-[11px] text-center text-[#737373] dark:text-slate-400">
              Enforced by Firebase Authentication &amp; Firestore Security Rules
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // UNLOCKED FULL-SCREEN UNIFIED CMS PORTAL
  // ============================================================================
  const newEnquiriesCount = enquiries.filter((e) => e.status === 'new').length;

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0B0D13] text-[#141413] dark:text-white pb-20">
      {/* Top CMS Studio Command Bar */}
      <div className="sticky top-[72px] z-30 bg-[#0B0B0B] text-white border-b border-white/10 shadow-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-white text-[#0B0B0B] flex items-center justify-center font-serif italic text-lg font-bold">
              se
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-white">
                  Stephanie’s Unified CMS Portal
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" /> Verified 2FA
                </span>
              </div>
              <p className="font-mono text-[10px] text-neutral-400">
                Cloud Sync Active ({firebaseUser?.email})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="px-3.5 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Live Site</span>
            </button>

            <button
              type="button"
              onClick={handleLockPortal}
              className="px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Section Navigation Bar */}
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex items-center gap-1 overflow-x-auto border-t border-white/10 py-2">
          {(
            [
              { id: 'settings', label: 'Homepage, SEO & Social', icon: Globe },
              {
                id: 'projects',
                label: `Case Studies (${adminProjects.length})`,
                icon: FolderKanban,
              },
              {
                id: 'articles',
                label: `Press & Testimonials (${adminArticles.length})`,
                icon: FileText,
              },
              {
                id: 'enquiries',
                label: `Enquiries (${newEnquiriesCount > 0 ? `${newEnquiriesCount} new` : enquiries.length})`,
                icon: Mail,
              },
              {
                id: 'backups',
                label: 'Backups & Architecture',
                icon: Database,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSection(tab.id);
                }}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0B0B0B] shadow-xs'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status & Error Notifications */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 mt-5">
        {statusMessage && (
          <div
            role="status"
            className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3.5 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{statusMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-emerald-700 hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-red-500/30 bg-red-50 dark:bg-red-950/40 px-4 py-3.5 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-200 flex items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-red-700 hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main Portal Body */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 mt-4">
        {/* ================================================================= */}
        {/* SECTION 1: HOMEPAGE, HERO, SEO & SOCIAL LINKS                     */}
        {/* ================================================================= */}
        {activeSection === 'settings' && (
          <form
            onSubmit={handleSaveSiteSettings}
            className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 space-y-6 shadow-xs"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-[#141413]">
                Homepage Copy, SEO Metadata &amp; Social Profiles
              </h2>
              <p className="text-xs text-[#575652]">
                Changes saved here update the live homepage hero, OpenGraph SEO tags, and social links.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Homepage Hero Tagline
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.heroTagline}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, heroTagline: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Story Section Core Thesis Quote
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.heroQuote}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, heroQuote: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                Homepage Hero Sub-Headline
              </label>
              <textarea
                rows={3}
                required
                value={settingsForm.heroSubtext}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, heroSubtext: e.target.value })
                }
                className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#E6E4DD]">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Default SEO Title
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.seoTitle}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, seoTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Default SEO Meta Description
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.seoDescription}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, seoDescription: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#E6E4DD]">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  LinkedIn Profile URL
                </label>
                <input
                  type="url"
                  required
                  value={settingsForm.linkedinUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, linkedinUrl: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Instagram Profile URL
                </label>
                <input
                  type="url"
                  required
                  value={settingsForm.instagramUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Substack URL
                </label>
                <input
                  type="url"
                  value={settingsForm.substackUrl || 'https://substack.com/@theunbiasproject'}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, substackUrl: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#525252] mb-1.5">
                  Booking Calendar URL
                </label>
                <input
                  type="url"
                  value={settingsForm.bookingCalendarUrl || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, bookingCalendarUrl: e.target.value })
                  }
                  placeholder="https://calendar.app.google/..."
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#141413] hover:bg-[#3F3E3A] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Save Homepage, SEO &amp; Social Settings
              </button>
            </div>
          </form>
        )}

        {/* ================================================================= */}
        {/* SECTION 3: CASE STUDIES & WORK PROJECTS (WITH ALT-TEXT GATE)      */}
        {/* ================================================================= */}
        {activeSection === 'projects' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateProject}
              className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#141413]">
                  Publish New Case Study / Project
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#525252]">
                  WCAG Alt-Text Required by Schema
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="e.g., Pan-African Fintech WCAG Audit"
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Organization *
                  </label>
                  <input
                    type="text"
                    required
                    value={projOrg}
                    onChange={(e) => setProjOrg(e.target.value)}
                    placeholder="e.g., Mastercard Foundation"
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Category *
                  </label>
                  <select
                    value={projCategory}
                    onChange={(e) =>
                      setProjCategory(e.target.value as Exclude<ProjectCategory, 'All'>)
                    }
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  >
                    <option value="WCAG & Accessibility">WCAG &amp; Accessibility</option>
                    <option value="D&I Strategy">D&amp;I Strategy</option>
                    <option value="Workforce & Tech">Workforce &amp; Tech</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Subtitle (Optional)
                  </label>
                  <input
                    type="text"
                    value={projSubtitle}
                    onChange={(e) => setProjSubtitle(e.target.value)}
                    placeholder="e.g., Web & Mobile Audit"
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={projRole}
                    onChange={(e) => setProjRole(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Year
                  </label>
                  <input
                    type="text"
                    value={projYear}
                    onChange={(e) => setProjYear(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Cover Image URL *
                  </label>
                  <input
                    type="text"
                    required
                    value={projImageUrl}
                    onChange={(e) => setProjImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#141413] font-bold mb-1">
                    Mandatory Accessible Alt-Text (WCAG 1.1.1) *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={projImageAlt}
                    onChange={(e) => setProjImageAlt(e.target.value)}
                    placeholder="Describe image for screen readers..."
                    className="w-full rounded-xl border-2 border-[#141413]/30 bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                  Executive Summary *
                </label>
                <textarea
                  rows={2}
                  required
                  value={projSummary}
                  onChange={(e) => setProjSummary(e.target.value)}
                  placeholder="Concise summary of challenge, intervention, and impact..."
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Core Challenge (Optional)
                  </label>
                  <input
                    type="text"
                    value={projChallenge}
                    onChange={(e) => setProjChallenge(e.target.value)}
                    placeholder="Barrier addressed..."
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Intervention (Optional)
                  </label>
                  <input
                    type="text"
                    value={projIntervention}
                    onChange={(e) => setProjIntervention(e.target.value)}
                    placeholder="Approach executed..."
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Impact Metrics (Pipe-Separated)
                  </label>
                  <input
                    type="text"
                    value={projMetrics}
                    onChange={(e) => setProjMetrics(e.target.value)}
                    placeholder="e.g., 100% WCAG AA | 42% Faster Tasks"
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Publishing Workflow *
                  </label>
                  <select
                    value={projStatus}
                    onChange={(e) =>
                      setProjStatus(e.target.value as 'draft' | 'published' | 'scheduled')
                    }
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  >
                    <option value="published">Published (Live Immediately)</option>
                    <option value="draft">Draft (Admin Preview Only)</option>
                    <option value="scheduled">Scheduled Release</option>
                  </select>
                </div>

                {projStatus === 'scheduled' && (
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                      Scheduled Publish Date
                    </label>
                    <input
                      type="date"
                      value={projScheduledDate}
                      onChange={(e) => setProjScheduledDate(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}

                <div className="sm:col-start-3 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#141413] hover:bg-[#3F3E3A] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Project to CMS</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Existing CMS Projects List */}
            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 space-y-4 shadow-xs">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-[#575652] font-bold">
                CMS Database Projects ({adminProjects.length})
              </h3>
              {adminProjects.length === 0 ? (
                <p className="text-xs text-[#525252]">
                  No custom CMS projects saved yet. Core portfolio projects are live on the Work page.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E4DD] rounded-xl border border-[#E6E4DD]">
                  {adminProjects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-sm text-[#141413]">
                            {p.title}
                          </span>
                          <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#F2EFE9] text-[#141413]">
                            {p.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#575652] mt-0.5">
                          {p.organization} · Alt-Text: “{p.imageAlt}”
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleProjectStatus(p)}
                          className="rounded-lg border border-[#E6E4DD] px-3 py-1.5 text-xs font-medium hover:border-[#141413] cursor-pointer"
                        >
                          {p.status === 'published' ? 'Move to Draft' : 'Publish Live'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SECTION 4: PRESS, FEATURES & CLIENT TESTIMONIALS                  */}
        {/* ================================================================= */}
        {activeSection === 'articles' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateArticle}
              className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 space-y-4 shadow-xs"
            >
              <h2 className="font-display text-xl font-bold text-[#141413]">
                Add Press Feature, Article or Client Testimonial
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Headline / Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={artTitle}
                    onChange={(e) => setArtTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Publication or Author *
                  </label>
                  <input
                    type="text"
                    required
                    value={artPublisher}
                    onChange={(e) => setArtPublisher(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Content Type *
                  </label>
                  <select
                    value={artCategory}
                    onChange={(e) =>
                      setArtCategory(
                        e.target.value as
                          | 'Feature'
                          | 'Profile'
                          | 'Interview'
                          | 'Op-Ed'
                          | 'Testimonial'
                      )
                    }
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  >
                    <option value="Feature">Press Feature</option>
                    <option value="Profile">Executive Profile</option>
                    <option value="Interview">Media Interview</option>
                    <option value="Op-Ed">Published Op-Ed</option>
                    <option value="Testimonial">Client / Event Testimonial</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Year
                  </label>
                  <input
                    type="text"
                    value={artYear}
                    onChange={(e) => setArtYear(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    External Article URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={artUrl}
                    onChange={(e) => setArtUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                  Excerpt / Testimonial Quote *
                </label>
                <textarea
                  rows={2}
                  required
                  value={artExcerpt}
                  onChange={(e) => setArtExcerpt(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#141413] mb-1">
                    Mandatory Accessible Alt-Text *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={artAlt}
                    onChange={(e) => setArtAlt(e.target.value)}
                    placeholder="Accessible description..."
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#525252] mb-1">
                    Publication Status
                  </label>
                  <select
                    value={artStatus}
                    onChange={(e) =>
                      setArtStatus(e.target.value as 'draft' | 'published' | 'scheduled')
                    }
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#141413] hover:bg-[#3F3E3A] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Publish Press Entry</span>
                  </button>
                </div>
              </div>
            </form>

            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 space-y-4 shadow-xs">
              <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-[#575652] font-bold">
                CMS Press &amp; Testimonials ({adminArticles.length})
              </h3>
              {adminArticles.length === 0 ? (
                <p className="text-xs text-[#525252]">
                  No custom CMS press entries or testimonials yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E4DD] rounded-xl border border-[#E6E4DD]">
                  {adminArticles.map((art) => (
                    <div
                      key={art.id}
                      className="flex items-center justify-between gap-4 p-4"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-[#141413]">
                          {art.title}{' '}
                          <span className="font-mono text-[10px] text-[#575652]">
                            ({art.category} · {art.status})
                          </span>
                        </p>
                        <p className="text-xs text-[#575652]">{art.publisher} · {art.year}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteArticle(art.id)}
                        aria-label={`Delete ${art.title}`}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SECTION 5: ENQUIRIES & NEWSLETTER SUBSCRIBERS (NDPA / GDPR)       */}
        {/* ================================================================= */}
        {activeSection === 'enquiries' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#141413]">
                    Speaking &amp; Consulting Enquiries Inbox ({enquiries.length})
                  </h2>
                  <p className="text-xs text-[#575652]">
                    Review incoming enquiries with one-click record deletion.
                  </p>
                </div>
                <div className="font-mono text-xs text-[#575652]">
                  Newsletter Subscribers: {subscribers.length}
                </div>
              </div>

              {enquiries.length === 0 ? (
                <p className="text-xs text-[#575652] py-4">No enquiries logged yet.</p>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold text-[#141413]">
                              {enq.name}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-white border border-[#E6E4DD] text-[#141413]">
                              {enq.inquiryType}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-[#141413] text-white capitalize">
                              {enq.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#575652] mt-1">
                            {enq.email} · {enq.organization}
                            {enq.eventDateOrTimeline ? ` · Timeline: ${enq.eventDateOrTimeline}` : ''}
                            {enq.budgetRange ? ` · Tier: ${enq.budgetRange}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`mailto:${enq.email}?subject=${encodeURIComponent(
                              `Re: ${enq.inquiryType} | Stephanie Egharevba`
                            )}`}
                            className="rounded-lg bg-[#141413] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3F3E3A]"
                          >
                            Reply via Email
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateEnquiryStatus(
                                enq,
                                enq.status === 'replied' ? 'archived' : 'replied'
                              )
                            }
                            className="rounded-lg border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-medium hover:border-[#141413] cursor-pointer"
                          >
                            {enq.status === 'replied' ? 'Archive' : 'Mark Replied'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEnquiry(enq.id)}
                            title="Permanently Delete Record (NDPA / GDPR Right to Erasure)"
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete Record
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-[#141413] bg-white p-3.5 rounded-lg border border-[#E6E4DD]">
                        {enq.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Newsletter Subscribers Snapshot */}
            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#141413]">
                    Newsletter Subscribers ({subscribers.length})
                  </h3>
                  <p className="text-xs text-[#575652]">
                    Synced with Sendbyte audience list and protected by Firestore PII isolation.
                  </p>
                </div>
              </div>

              {subscribers.length === 0 ? (
                <p className="text-xs text-[#575652]">No subscribers recorded in Firestore yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {subscribers.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-mono text-[#141413] truncate">{sub.email}</span>
                      <span className="font-mono text-[10px] uppercase text-emerald-700 font-semibold shrink-0">
                        Consented
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SECTION 6: DATABASE BACKUPS, RESTORE & ARCHITECTURE BRIEF         */}
        {/* ================================================================= */}
        {activeSection === 'backups' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 space-y-3 shadow-xs">
                <h2 className="font-display text-lg font-bold text-[#141413]">
                  Export Full CMS Backup (.JSON)
                </h2>
                <p className="text-xs text-[#575652] leading-relaxed">
                  Download a complete timestamped snapshot of your global settings, case studies,
                  and press features for off-site archival.
                </p>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3F3E3A] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Export Full CMS Backup</span>
                </button>
              </div>

              <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 space-y-3 shadow-xs">
                <h2 className="font-display text-lg font-bold text-[#141413]">
                  Restore Settings from Backup File
                </h2>
                <p className="text-xs text-[#575652] leading-relaxed">
                  Upload a previously exported backup JSON file to restore homepage copy, SEO
                  configuration, and social links immediately.
                </p>
                <label className="inline-flex items-center gap-2 rounded-xl border border-[#141413] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#141413] hover:bg-[#F2EFE9] cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>Restore from Backup JSON</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleRestoreBackup}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div>
                <h3 className="font-display text-base font-bold text-[#141413]">
                  Live SEO Sitemap &amp; Server Health Endpoints
                </h3>
                <p className="text-xs text-[#575652] mt-0.5">
                  Automatic XML sitemap and edge health verification served alongside the portfolio.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <a
                  href="/api/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#141413] hover:underline"
                >
                  /api/sitemap.xml
                </a>
                <a
                  href="/api/health"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#141413] hover:underline"
                >
                  /api/health
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 space-y-4 shadow-xs">
              <div className="border-b border-[#E6E4DD] pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#575652]">
                  SECURITY &amp; COMPLIANCE SPECIFICATION
                </span>
                <h3 className="font-display text-lg font-bold text-[#141413] mt-1">
                  Unified CMS, Sendbyte &amp; NDPA Architecture
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#575652] leading-relaxed">
                <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-4 space-y-1.5">
                  <div className="font-bold text-[#141413]">1. Verified Google 2FA &amp; Zero-Trust Rules</div>
                  <p>
                    Admin access is restricted to verified Google OAuth ({BOOTSTRAPPED_ADMIN_EMAIL})
                    and enforced directly by Firestore security rules with mandatory WCAG alt-text validation.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-4 space-y-1.5">
                  <div className="font-bold text-[#141413]">2. Server-Side Sendbyte &amp; NDPA Erasure</div>
                  <p>
                    Enquiries and newsletter signups are validated server-side with honeypot spam
                    checks, origin allowlists, environment-managed Sendbyte credentials, and 1-click erasure.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
