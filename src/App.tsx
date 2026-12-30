import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { BreakingNewsBar } from './components/common/BreakingNewsBar';
import { LiveFinancialTicker } from './components/layout/LiveFinancialTicker';
import { NewsTipModal } from './components/layout/NewsTipModal';
import { EPaperModal } from './components/common/EPaperModal';
import { AuthModal, AuthMode } from './components/auth/AuthModal';
import { EmailVerificationBanner } from './components/auth/EmailVerificationBanner';
import { CookieConsentBanner } from './components/consent/CookieConsentBanner';
import { HeaderAd } from './components/adsense/AdSlot';
import { LanguageModal } from './components/common/LanguageModal';
import { FloatingLanguageWidget } from './components/common/FloatingLanguageWidget';
import { useLanguage } from './context/LanguageContext';

// Homepage Sections
import { HeroNewsSection } from './components/home/HeroNewsSection';
import { StateNewsSection } from './components/home/StateNewsSection';
import { DistrictLocalSection } from './components/home/DistrictLocalSection';
import { MultimediaSections } from './components/home/MultimediaSections';
import { SpecialSpotlightSection } from './components/home/SpecialSpotlightSection';
import { LatestNewsFeed } from './components/home/LatestNewsFeed';
import { EntrepreneurSpotlightSection } from './components/home/EntrepreneurSpotlightSection';
import { ClassifiedsSpotlightSection } from './components/home/ClassifiedsSpotlightSection';

// Views (lazy-loaded to avoid huge initial request bursts in preview)
const ArticleDetailPage = React.lazy(() => import('./components/views/ArticleDetailPage').then((m) => ({ default: m.ArticleDetailPage })));
const CategoryPage = React.lazy(() => import('./components/views/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const FinancialMarketsPage = React.lazy(() => import('./components/views/FinancialMarketsPage').then((m) => ({ default: m.FinancialMarketsPage })));
const StatePage = React.lazy(() => import('./components/views/StatePage').then((m) => ({ default: m.StatePage })));
const VideosPage = React.lazy(() => import('./components/views/VideosPage').then((m) => ({ default: m.VideosPage })));
const PhotoGalleryPage = React.lazy(() => import('./components/views/PhotoGalleryPage').then((m) => ({ default: m.PhotoGalleryPage })));
const SearchPage = React.lazy(() => import('./components/views/SearchPage').then((m) => ({ default: m.SearchPage })));
const AdminDashboard = React.lazy(() => import('./components/views/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const LegalPolicyPage = React.lazy(() => import('./components/views/LegalPolicyPage').then((m) => ({ default: m.LegalPolicyPage })));
const UserPortalPage = React.lazy(() => import('./components/views/UserPortalPage').then((m) => ({ default: m.UserPortalPage })));
const ReporterPortalPage = React.lazy(() => import('./components/views/ReporterPortalPage').then((m) => ({ default: m.ReporterPortalPage })));
const CorrespondentPortalPage = React.lazy(() => import('./components/views/CorrespondentPortalPage').then((m) => ({ default: m.CorrespondentPortalPage })));
const EditorialPortalPage = React.lazy(() => import('./components/views/EditorialPortalPage').then((m) => ({ default: m.EditorialPortalPage })));
const SuperAdminConsole = React.lazy(() => import('./components/views/SuperAdminConsole').then((m) => ({ default: m.SuperAdminConsole })));
const EntrepreneurHubPage = React.lazy(() => import('./components/views/EntrepreneurHubPage').then((m) => ({ default: m.EntrepreneurHubPage })));
const LeaderboardPage = React.lazy(() => import('./components/views/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })));
const RewardsPage = React.lazy(() => import('./components/views/RewardsPage').then((m) => ({ default: m.RewardsPage })));
const ClassifiedsPage = React.lazy(() => import('./components/views/ClassifiedsPage').then((m) => ({ default: m.ClassifiedsPage })));
const FutureWithUsPage = React.lazy(() => import('./components/views/FutureWithUsPage').then((m) => ({ default: m.FutureWithUsPage })));
const FreelanceMarketplacePage = React.lazy(() => import('./components/views/FreelanceMarketplacePage').then((m) => ({ default: m.FreelanceMarketplacePage })));
const EcosystemHubPage = React.lazy(() => import('./components/views/EcosystemHubPage').then((m) => ({ default: m.EcosystemHubPage })));
const AiNewsroomCommandDesk = React.lazy(() => import('./components/views/AiNewsroomCommandDesk').then((m) => ({ default: m.AiNewsroomCommandDesk })));

// Route Protection
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ROUTE_PERMISSIONS, getDashboardRouteForRole } from './utils/rbac';

// Data & Types
import { MOCK_ARTICLES, MOCK_BREAKING_NEWS, MOCK_MARKETS } from './data/mockNewsData';
import { NewsArticle } from './types/news';
import { UserRole } from './types/user';

export function App() {
  const [articles, setArticles] = useState<NewsArticle[]>(() => {
    try {
      const saved = localStorage.getItem('vartenora_articles');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore restricted or corrupted localStorage in preview iframes
    }
    return MOCK_ARTICLES;
  });

  // Views: 'home' | 'article' | 'category' | 'state' | 'markets' | 'videos' | 'photos' | 'search' | 'admin' | 'legal'
  const [currentView, setCurrentView] = useState<string>('home');
  const [viewPayload, setViewPayload] = useState<any>(null);
  const [selectedState, setSelectedState] = useState<string>('madhya-pradesh');
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isEPaperOpen, setIsEPaperOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');
  const [authModalRole, setAuthModalRole] = useState<UserRole | undefined>();

  const authJustSucceededRef = React.useRef(false);

  const handleOpenAuth = React.useCallback((mode: AuthMode = 'login', role?: UserRole) => {
    authJustSucceededRef.current = false;
    setAuthModalMode(mode);
    setAuthModalRole(role);
    setIsAuthModalOpen(true);
  }, []);

  const handleCloseAuth = React.useCallback(() => {
    setIsAuthModalOpen(false);
    // Never redirect home if the modal is closing right after a successful login
    if (authJustSucceededRef.current) {
      authJustSucceededRef.current = false;
      return;
    }
    // If user cancelled login on a protected route, smoothly return them to home view
    setCurrentView((prev) => {
      const isProtected =
        prev.startsWith('super-admin') ||
        prev.startsWith('admin') ||
        prev.startsWith('editorial') ||
        prev.startsWith('correspondent') ||
        prev.startsWith('reporter') ||
        prev.startsWith('user-') ||
        prev === 'pending-news' ||
        prev === 'review-news' ||
        prev === 'submit-news' ||
        prev === 'my-news' ||
        prev === 'assigned-news';
      return isProtected ? 'home' : prev;
    });
  }, []);

  const handleAuthSuccess = React.useCallback((role?: UserRole) => {
    authJustSucceededRef.current = true;
    setIsAuthModalOpen(false);
    const targetDashboard = getDashboardRouteForRole(role);
    setCurrentView(targetDashboard);
    // Release guard after the current event batch finishes
    setTimeout(() => {
      authJustSucceededRef.current = false;
    }, 0);
  }, []);

  // Scroll to top when view changes & manage search-engine indexing on private views
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const isPrivateView =
      currentView.startsWith('super-admin') ||
      currentView.startsWith('admin') ||
      currentView.startsWith('editorial-dashboard') ||
      currentView.startsWith('reporter-') ||
      currentView.startsWith('correspondent-') ||
      currentView.startsWith('user-') ||
      currentView === 'pending-news' ||
      currentView === 'review-news' ||
      currentView === 'submit-news' ||
      currentView === 'my-news' ||
      currentView === 'assigned-news' ||
      currentView === 'ai-newsroom';
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = isPrivateView ? 'noindex, nofollow' : 'index, follow';
  }, [currentView, viewPayload]);

  // Open Classifieds detail when user clicks any live Vigyapan ad slot
  useEffect(() => {
    const onOpenClassifieds = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      setViewPayload(detail || null);
      setCurrentView('classifieds');
    };
    const onLogout = () => {
      authJustSucceededRef.current = false;
      setIsAuthModalOpen(false);
      setCurrentView((prev) => {
        const isProtected =
          prev.startsWith('super-admin') ||
          prev.startsWith('admin') ||
          prev.startsWith('editorial') ||
          prev.startsWith('correspondent') ||
          prev.startsWith('reporter') ||
          prev.startsWith('user-') ||
          prev === 'pending-news' ||
          prev === 'review-news' ||
          prev === 'submit-news' ||
          prev === 'my-news' ||
          prev === 'assigned-news';
        return isProtected ? 'home' : prev;
      });
    };
    window.addEventListener('vartenora_open_classifieds', onOpenClassifieds);
    window.addEventListener('vartenora_logout', onLogout);
    return () => {
      window.removeEventListener('vartenora_open_classifieds', onOpenClassifieds);
      window.removeEventListener('vartenora_logout', onLogout);
    };
  }, []);

  const handleSelectArticle = (article: NewsArticle) => {
    // Increase view count
    setArticles((prev) =>
      prev.map((a) => (a.id === article.id ? { ...a, viewsCount: a.viewsCount + 1 } : a))
    );
    setViewPayload({ article });
    setCurrentView('article');
  };

  const handleNavigate = (view: string, payload?: any) => {
    const categoryRoutes = [
      'national',
      'business',
      'district',
      'world',
      'sports',
      'editorial',
      'technology',
      'fact-check',
    ];

    if (view === 'state') {
      const stateId = payload?.stateId || selectedState || 'madhya-pradesh';
      setSelectedState(stateId);
      setCurrentView('state');
      setViewPayload({ stateId });
      return;
    }

    if (view === 'markets') {
      setCurrentView('markets');
      setViewPayload(payload || null);
      return;
    }

    if (view === 'trending') {
      setCurrentView('category');
      setViewPayload({ category: 'national', isTrending: true });
      return;
    }

    if (view === 'gallery') {
      setCurrentView('photos');
      setViewPayload(payload || null);
      return;
    }

    if (view === 'district') {
      setCurrentView('category');
      setViewPayload({ category: 'district', ...payload });
      return;
    }

    if (view === 'taluka') {
      const stateId = payload?.stateId || selectedState || 'madhya-pradesh';
      setCurrentView('state');
      setViewPayload({ stateId, taluka: payload?.taluka });
      return;
    }

    if (categoryRoutes.includes(view)) {
      setCurrentView('category');
      setViewPayload({ category: view, ...payload });
      return;
    }

    if (view === 'category') {
      setCurrentView('category');
      setViewPayload(payload || { category: 'national' });
      return;
    }

    setCurrentView(view);
    setViewPayload(payload || null);
  };

  const handleSearch = (query: string) => {
    setCurrentView('search');
    setViewPayload({ query });
  };

  const handleAddArticle = (newArticle: NewsArticle) => {
    const updated = [newArticle, ...articles];
    setArticles(updated);
    localStorage.setItem('vartenora_articles', JSON.stringify(updated));
  };

  const { translateArticle, translateBreakingNews, t } = useLanguage();

  const translatedArticles = useMemo(() => {
    return articles.map((art) => translateArticle(art));
  }, [articles, translateArticle]);

  const activeArticle = useMemo(() => {
    if (viewPayload?.article) {
      return translateArticle(viewPayload.article);
    }
    return null;
  }, [viewPayload?.article, translateArticle]);

  const breakingItems = translatedArticles
    .filter((a) => a.isBreaking)
    .map((a) => ({
      id: a.id,
      title: a.title,
      category: a.categoryLabelHi,
      timestamp: t('justNow', 'अभी-अभी'),
      slug: a.slug,
    }));

  const allBreaking = breakingItems.length > 0
    ? breakingItems
    : MOCK_BREAKING_NEWS.map((brk) => translateBreakingNews(brk));

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/60 font-sans text-slate-900 antialiased selection:bg-red-600 selection:text-white">
      {/* 1–4. Portal chrome hidden only on full-screen dark-slate AI Newsroom Command Desk */}
      {currentView !== 'ai-newsroom' && (
        <>
          <Header
            currentView={currentView}
            activeCategory={viewPayload?.category}
            selectedState={selectedState}
            onSelectState={(stId) => {
              setSelectedState(stId);
              if (stId === 'national') {
                handleNavigate('category', { category: 'national' });
              } else {
                handleNavigate('state', { stateId: stId });
              }
            }}
            onNavigate={(view, payload) => handleNavigate(view, payload)}
            onOpenNewsTip={() => setIsTipModalOpen(true)}
            onOpenEPaper={() => setIsEPaperOpen(true)}
            onOpenAuth={handleOpenAuth}
          />

          {/* Global Email Verification Alert (Shown only when logged in with unverified email) */}
          <EmailVerificationBanner />

          {/* 2. Breaking News Ticker */}
          <BreakingNewsBar
            items={allBreaking}
            onSelectArticle={(articleId: string) => {
              const matched = translatedArticles.find((a) => a.id === articleId);
              if (matched) {
                handleSelectArticle(matched);
              }
            }}
          />

          {/* 3. Live Financial Ticker */}
          <LiveFinancialTicker
            quotes={MOCK_MARKETS}
            onSelectMarket={() => handleNavigate('markets')}
          />

          {/* 4. Top Header Leaderboard Ad (728x90) */}
          <div className="mx-auto max-w-7xl px-4 pt-3">
            <HeaderAd />
          </div>
        </>
      )}

      {/* 5. Main View Content */}
      <main className="flex-1">
        <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-center text-xs font-semibold text-slate-500">लोड हो रहा है…</div>}>
        {currentView === 'home' && (
          <div className="mx-auto max-w-7xl px-4 py-6">
            {/* Hero Lead & Trending */}
            <HeroNewsSection
              articles={translatedArticles}
              onSelectArticle={handleSelectArticle}
              onNavigateTrending={() => handleNavigate('category', { category: 'national' })}
            />

            {/* Regional State News */}
            <StateNewsSection
              articles={translatedArticles}
              onSelectArticle={handleSelectArticle}
              onNavigateState={(stId) => handleNavigate('state', { stateId: stId })}
            />

            {/* Hyperlocal District Desk */}
            <DistrictLocalSection
              articles={translatedArticles}
              onSelectArticle={handleSelectArticle}
            />

            {/* Self-Employment & Local Media Entrepreneurship Spotlight */}
            <EntrepreneurSpotlightSection
              onOpenHub={(tab) => handleNavigate('entrepreneur', { tab: tab || 'overview' })}
            />

            {/* Live Verified Classifieds & Vigyapan Spotlight */}
            <ClassifiedsSpotlightSection
              onOpenClassifieds={(payload) => handleNavigate('classifieds', payload)}
            />

            {/* Multimedia: Video & Photo Stories */}
            <MultimediaSections
              onNavigateVideos={() => handleNavigate('videos')}
              onNavigatePhotos={() => handleNavigate('photos')}
              onSelectVideo={() => handleNavigate('videos')}
              onSelectPhotoStory={() => handleNavigate('photos')}
            />

            {/* Spotlight: Fact Check & Editorials */}
            <SpecialSpotlightSection
              articles={translatedArticles}
              onSelectArticle={handleSelectArticle}
              onNavigateCategory={(cat) => handleNavigate('category', { category: cat })}
            />

            {/* Latest News Feed with Continuous Loading */}
            <LatestNewsFeed
              articles={translatedArticles}
              onSelectArticle={handleSelectArticle}
            />
          </div>
        )}

        {currentView === 'article' && (activeArticle || viewPayload?.article) && (
          <ArticleDetailPage
            article={activeArticle || viewPayload.article}
            allArticles={translatedArticles}
            onBack={() => handleNavigate('home')}
            onSelectArticle={handleSelectArticle}
          />
        )}

        {currentView === 'category' && (
          <CategoryPage
            category={viewPayload?.category || 'national'}
            articles={translatedArticles}
            onSelectArticle={handleSelectArticle}
            onBack={() => handleNavigate('home')}
          />
        )}

        {currentView === 'state' && (
          <StatePage
            stateId={viewPayload?.stateId || 'madhya-pradesh'}
            articles={translatedArticles}
            onSelectArticle={handleSelectArticle}
            onBack={() => handleNavigate('home')}
          />
        )}

        {currentView === 'markets' && (
          <FinancialMarketsPage
            onBack={() => handleNavigate('home')}
            onSelectArticle={handleSelectArticle}
          />
        )}

        {currentView === 'videos' && (
          <VideosPage onBack={() => handleNavigate('home')} />
        )}

        {currentView === 'photos' && (
          <PhotoGalleryPage onBack={() => handleNavigate('home')} />
        )}

        {currentView === 'search' && (
          <SearchPage
            initialQuery={viewPayload?.query || ''}
            articles={translatedArticles}
            onSelectArticle={handleSelectArticle}
            onBack={() => handleNavigate('home')}
          />
        )}

        {/* Authenticated User Pages */}
        {(currentView === 'user-dashboard' || currentView === 'user-profile' || currentView === 'user-settings') && (
          <ProtectedRoute
            allowedRoles={['user', 'reporter', 'correspondent', 'editor', 'admin', 'super_admin']}
            pageTitle="पाठक प्रोफ़ाइल एवं सेटिंग्स"
            onRequireLogin={() => handleOpenAuth('login', 'user')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <UserPortalPage
              initialTab={currentView === 'user-profile' ? 'profile' : currentView === 'user-settings' ? 'settings' : 'dashboard'}
              onBack={() => handleNavigate('home')}
              onNavigate={handleNavigate}
            />
          </ProtectedRoute>
        )}

        {/* Field Reporter Pages */}
        {(currentView === 'reporter-dashboard' || currentView === 'reporter-submit' || currentView === 'reporter-news' || currentView === 'reporter-id') && (
          <ProtectedRoute
            allowedRoles={['reporter', 'correspondent', 'editor', 'admin', 'super_admin']}
            pageTitle="फील्ड रिपोर्टर कंट्रोल डेस्क"
            onRequireLogin={() => handleOpenAuth('login', 'reporter')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <ReporterPortalPage
              initialTab={currentView === 'reporter-submit' ? 'submit' : currentView === 'reporter-news' ? 'my-news' : currentView === 'reporter-id' ? 'press-id' : 'dashboard'}
              onBack={() => handleNavigate('home')}
              onNavigate={handleNavigate}
            />
          </ProtectedRoute>
        )}

        {/* Correspondent / Bureau Desk Pages */}
        {(currentView === 'correspondent-dashboard' || currentView === 'assigned-news' || currentView === 'submit-news' || currentView === 'my-news') && (
          <ProtectedRoute
            allowedRoles={['correspondent', 'editor', 'admin', 'super_admin']}
            pageTitle="विशेष संवाददाता एवं राज्य ब्यूरो डेस्क"
            onRequireLogin={() => handleOpenAuth('login', 'correspondent')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <CorrespondentPortalPage
              initialTab={currentView === 'assigned-news' ? 'assigned' : currentView === 'submit-news' ? 'submit' : currentView === 'my-news' ? 'my-news' : 'dashboard'}
              onBack={() => handleNavigate('home')}
              onNavigate={handleNavigate}
            />
          </ProtectedRoute>
        )}

        {/* Editorial Desk Pages */}
        {(currentView === 'editorial-dashboard' || currentView === 'pending-news' || currentView === 'review-news') && (
          <ProtectedRoute
            allowedRoles={['editor', 'admin', 'super_admin']}
            pageTitle="संपादकीय समीक्षा एवं डेस्क"
            onRequireLogin={() => handleOpenAuth('login', 'editor')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <EditorialPortalPage
              initialTab={currentView === 'pending-news' ? 'pending' : currentView === 'review-news' ? 'review' : 'dashboard'}
              onBack={() => handleNavigate('home')}
              onNavigate={handleNavigate}
            />
          </ProtectedRoute>
        )}

        {/* Phase 3: AI Newsroom Command Desk (Dark-Slate Broadcast Layout) */}
        {currentView === 'ai-newsroom' && (
          <ProtectedRoute
            allowedRoles={['reporter', 'correspondent', 'editor', 'admin', 'super_admin']}
            pageTitle="AI न्यूज़रूम कमांड डेस्क"
            onRequireLogin={() => handleOpenAuth('login', 'editor')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <AiNewsroomCommandDesk
              articles={articles}
              onBack={() => handleNavigate('editorial-dashboard')}
            />
          </ProtectedRoute>
        )}

        {/* Admin Pages (including Admin Dashboard, Users, Categories, Locations, News, Media, Ads, Settings) */}
        {(currentView === 'admin' ||
          currentView === 'admin-dashboard' ||
          currentView === 'admin-users' ||
          currentView === 'admin-categories' ||
          currentView === 'admin-locations' ||
          currentView === 'admin-news' ||
          currentView === 'admin-media' ||
          currentView === 'admin-ads' ||
          currentView === 'admin-scoring-rules' ||
          currentView === 'admin-trust-score' ||
          currentView === 'admin-settings') && (
          <ProtectedRoute
            allowedRoles={['admin', 'super_admin']}
            pageTitle="व्यवस्थापक न्यूजरूम कंसोल"
            onRequireLogin={() => handleOpenAuth('login', 'admin')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <AdminDashboard
              onBack={() => handleNavigate('home')}
              articles={articles}
              onAddArticle={handleAddArticle}
              subSection={currentView}
              onNavigate={handleNavigate}
            />
          </ProtectedRoute>
        )}

        {/* Dedicated Super Admin Master Command Center (strictly super_admin only) */}
        {currentView === 'super-admin' && (
          <ProtectedRoute
            allowedRoles={['super_admin']}
            pageTitle="सुपर एडमिन कमांड सेंटर"
            onRequireLogin={() => handleOpenAuth('login', 'super_admin')}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <SuperAdminConsole
              articles={articles}
              onBack={() => handleNavigate('home')}
              onNavigate={handleNavigate}
            />
          </ProtectedRoute>
        )}

        {(currentView === 'entrepreneur' ||
          currentView === 'civic-issues' ||
          currentView === 'shubhkamna' ||
          currentView === 'local-jobs') && (
          <EntrepreneurHubPage
            initialTab={
              currentView === 'civic-issues'
                ? 'issues'
                : currentView === 'shubhkamna'
                ? 'wishes'
                : currentView === 'local-jobs'
                ? 'jobs'
                : viewPayload?.tab || 'overview'
            }
            onBack={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'classifieds' && (
          <ClassifiedsPage
            onBack={() => handleNavigate('home')}
            initialCampaignId={viewPayload?.campaignId}
            initialCategory={viewPayload?.category || 'all'}
          />
        )}

        {currentView === 'future-with-us' && (
          <FutureWithUsPage onBack={() => handleNavigate('home')} onNavigate={handleNavigate} />
        )}

        {currentView === 'marketplace' && (
          <FreelanceMarketplacePage
            onBack={() => handleNavigate('home')}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'ecosystem' && (
          <EcosystemHubPage
            initialTab={viewPayload?.tab || 'search'}
            onBack={() => handleNavigate('home')}
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'leaderboards' && (
          <LeaderboardPage onBack={() => handleNavigate('home')} onNavigate={(view) => handleNavigate(view)} />
        )}

        {currentView === 'rewards' && (
          <RewardsPage onBack={() => handleNavigate('home')} initialTab={viewPayload?.tab || 'showcase'} />
        )}

        {currentView === 'admin-rewards' && (
          <ProtectedRoute
            allowedRoles={['admin', 'super_admin']}
            pageTitle="मासिक पुरस्कार एवं सम्मान प्रबंधन"
            onRequireLogin={handleOpenAuth}
            onBackToHome={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          >
            <RewardsPage onBack={() => handleNavigate('admin')} initialTab="admin" />
          </ProtectedRoute>
        )}

        {currentView === 'legal' && (
          <LegalPolicyPage
            initialTab={viewPayload?.tab || 'about'}
            onBack={() => handleNavigate('home')}
          />
        )}
        </React.Suspense>
      </main>

      {/* 6. Portal Footer */}
      {currentView !== 'ai-newsroom' && (
        <Footer
          onNavigate={handleNavigate}
          onOpenLegal={(tab) => handleNavigate('legal', { tab })}
        />
      )}

      {/* 7. Interactive Modals & Banners */}
      <NewsTipModal
        isOpen={isTipModalOpen}
        onClose={() => setIsTipModalOpen(false)}
      />

      <EPaperModal
        isOpen={isEPaperOpen}
        onClose={() => setIsEPaperOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        initialRole={authModalRole}
        onClose={handleCloseAuth}
        onSuccess={handleAuthSuccess}
      />

      {/* 8. Global Language Translation Components */}
      <LanguageModal />
      <FloatingLanguageWidget />

      <CookieConsentBanner />
    </div>
  );
}

export default App;
