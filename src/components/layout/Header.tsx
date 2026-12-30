import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  CloudSun,
  FileText,
  Send,
  User,
  Menu,
  X,
  ShieldCheck,
  Globe,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { VartenoraLogo } from '../common/VartenoraLogo';
import { LanguageToggle } from '../common/LanguageToggle';
import { useLanguage } from '../../context/LanguageContext';
import { INDIAN_STATES_CONFIG } from '../../data/mockNewsData';
import { getStateName } from '../../data/indiaStates';
import { UserProfileMenu } from '../auth/UserProfileMenu';
import { NotificationCenterDrawer } from '../common/NotificationCenterDrawer';

import { UserRole } from '../../types/user';
interface HeaderProps {
  currentView: string;
  activeCategory?: string;
  onNavigate: (view: string, payload?: any) => void;
  onOpenNewsTip: () => void;
  selectedState?: string;
  onSelectState?: (stateId: string) => void;
  onOpenEPaper?: () => void;
  onOpenAuth?: (mode?: 'login' | 'register', role?: UserRole) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  activeCategory,
  onNavigate,
  onOpenNewsTip,
  selectedState = 'madhya-pradesh',
  onSelectState,
  onOpenEPaper,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newsMenuOpen, setNewsMenuOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const navScrollRef = useRef<HTMLDivElement | null>(null);
  const newsMenuRef = useRef<HTMLDivElement | null>(null);
  const { t, currentLanguage, changeLanguage, openLanguageModal } = useLanguage();

  const todayDateHindi = 'रविवार, 13 सितंबर 2026 | भाद्रपद शुक्ल';

  const newsSubLinks = [
    { id: 'national', label: t('national', 'राष्ट्रीय'), desc: currentLanguage === 'en' ? 'National & India Desk' : 'अखिल भारतीय समाचार' },
    { id: 'state', label: t('state', 'प्रादेशिक / राज्य'), desc: currentLanguage === 'en' ? 'All 28 States & 8 UTs' : 'सभी 28 राज्य व केंद्रशासित प्रदेश' },
    { id: 'district', label: t('district', 'शहर एवं जिला'), desc: currentLanguage === 'en' ? 'Hyperlocal District Editions' : 'स्थानीय शहर व ज़िला खबरें' },
  ];

  const navLinks = [
    { id: 'home', label: t('home', 'होम') },
    { id: 'entrepreneur', label: t('entrepreneurHub', 'स्व-रोज़गार') },
    { id: 'marketplace', label: t('marketplace', 'काम बाज़ार') },
    { id: 'ecosystem', label: t('ecosystem', 'अवसर हब') },
    { id: 'classifieds', label: t('classifieds', 'विज्ञापन / क्लासीफाइड') },
    { id: 'leaderboards', label: t('leaderboards', 'लीडरबोर्ड') },
    { id: 'rewards', label: t('rewards', 'पुरस्कार') },
    { id: 'future-with-us', label: t('futureWithUs', 'Future With Us') },
    { id: 'business', label: t('business', 'कारोबार') },
    { id: 'markets', label: t('markets', 'शेयर बाजार') },
    { id: 'fact-check', label: t('fact-check', 'फैक्ट चेक') },
    { id: 'world', label: t('world', 'दुनिया') },
    { id: 'sports', label: t('sports', 'खेल') },
    { id: 'editorial', label: t('editorial', 'संपादकीय') },
    { id: 'ai-newsroom', label: currentLanguage === 'en' ? 'AI Newsroom' : 'AI न्यूज़रूम' },
    { id: 'videos', label: t('videos', 'वीडियो') },
    { id: 'photos', label: t('photos', 'फोटो गैलरी') },
  ];

  const updateScrollButtons = () => {
    const el = navScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollButtons();
    const el = navScrollRef.current;
    if (!el) return;
    const onResize = () => updateScrollButtons();
    window.addEventListener('resize', onResize);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollButtons) : null;
    observer?.observe(el);
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [currentLanguage]);

  useEffect(() => {
    if (!newsMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (newsMenuRef.current && !newsMenuRef.current.contains(e.target as Node)) {
        setNewsMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNewsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [newsMenuOpen]);

  const scrollNavBy = (delta: number) => {
    navScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('search', { query: searchQuery.trim() });
    }
  };

  const activeNavId = currentView === 'category' ? (activeCategory || 'national') : currentView;
  const isNewsSectionActive = newsSubLinks.some((s) => s.id === activeNavId);

  return (
    <header className="w-full bg-white border-b border-slate-200 shadow-2xs">
      {/* Top Utility Bar */}
      <div className="border-b border-slate-100 bg-slate-50 text-[11px] text-slate-600">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 gap-2">
          {/* Date & Weather */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-medium text-slate-700 hidden sm:inline">{todayDateHindi}</span>
            <div className="hidden lg:flex items-center gap-1 text-slate-500">
              <CloudSun className="h-3.5 w-3.5 text-amber-500" />
              <span>भोपाल 27°C आंशिक बादल</span>
            </div>
          </div>

          {/* Edition, Language Selector & Actions */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Language Switcher & All Languages Converter */}
            <div className="flex items-center">
              <LanguageToggle variant="full" />
            </div>

            {/* Edition Selector */}
            <div className="hidden md:flex items-center gap-1.5 text-slate-700">
              <span className="text-slate-400">{t('edition', 'संस्करण')}:</span>
              <select
                value={selectedState}
                onChange={(e) => onSelectState?.(e.target.value)}
                className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-800 focus:outline-hidden"
              >
                <option value="national">{t('allIndia', 'अखिल भारतीय (National)')}</option>
                {INDIAN_STATES_CONFIG.map((st) => (
                  <option key={st.id} value={st.id}>
                    {getStateName(st, currentLanguage)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onOpenEPaper) {
                  onOpenEPaper();
                } else {
                  onNavigate('category', { category: 'editorial' });
                }
              }}
              className="hidden md:inline-flex items-center gap-1 text-slate-700 hover:text-red-600 cursor-pointer font-medium"
            >
              <FileText className="h-3 w-3 text-red-600" />
              {t('epaper', 'ई-पेपर')}
            </button>

            {/* Unified Notification Center Drawer */}
            <NotificationCenterDrawer onNavigate={onNavigate} />

            {/* Reader / Public Firebase Authentication Profile */}
            {onOpenAuth && <UserProfileMenu onOpenAuth={onOpenAuth} onNavigate={onNavigate} />}
          </div>
        </div>
      </div>

      {/* Main Branding & Masthead */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 py-3 sm:py-3.5 min-w-0">
        {/* Left Side: Mobile Menu Button + Logo */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden shrink-0 rounded-lg p-1.5 sm:p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5 sm:h-6 sm:w-6" /> : <Menu className="h-5 w-5 sm:h-6 sm:w-6" />}
          </button>

          {/* Logo */}
          <button
            type="button"
            id="vartenora-header-logo-btn"
            onClick={() => onNavigate('home')}
            className="text-left cursor-pointer focus:outline-hidden group min-w-0 shrink"
          >
            <VartenoraLogo variant="full" />
          </button>
        </div>

        {/* Right Side: Search Bar & Newsroom CTA & Mobile Quick Language */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Mobile Quick Language Toggle */}
          <div className="md:hidden">
            <LanguageToggle variant="compact" />
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden md:block relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder', 'समाचार, विषय या नेता खोजें...')}
              className="w-52 lg:w-72 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-3.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-red-600 focus:bg-white focus:outline-hidden"
            />
            <button
              type="submit"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-600 cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('future-with-us')}
            className={`hidden lg:inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap ${
              currentView === 'future-with-us'
                ? 'border-slate-950 bg-slate-950 text-amber-300'
                : 'border-slate-900/20 bg-slate-950 text-amber-300 hover:bg-slate-800'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5 shrink-0" />
            <span>Future With Us</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewsTip}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 sm:px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-red-700 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{t('sendTip', 'खबर भेजें')}</span>
          </button>
        </div>
      </div>

      {/* Primary Category Navigation Bar */}
      <nav className="relative border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-2 sm:px-4">
          <div className="flex items-center gap-1 py-0.5">
            {/* Fixed Home + News Dropdown (never clipped by horizontal scroller) */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  onNavigate('home');
                  setNewsMenuOpen(false);
                  setMobileMenuOpen(false);
                }}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold transition-colors cursor-pointer border-b-2 ${
                  activeNavId === 'home'
                    ? 'border-red-600 text-red-600'
                    : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-red-600'
                }`}
              >
                {t('home', 'होम')}
              </button>

              <div ref={newsMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setNewsMenuOpen((open) => !open)}
                  aria-expanded={newsMenuOpen}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-1 shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold transition-colors cursor-pointer border-b-2 ${
                    isNewsSectionActive || newsMenuOpen
                      ? 'border-red-600 text-red-600'
                      : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-red-600'
                  }`}
                >
                  <span>{currentLanguage === 'en' ? 'News' : 'समाचार'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${newsMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {newsMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-full z-50 mt-0.5 w-60 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg"
                  >
                    {newsSubLinks.map((sub) => {
                      const subActive = activeNavId === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onNavigate(sub.id);
                            setNewsMenuOpen(false);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full px-3.5 py-2 text-left transition-colors cursor-pointer ${
                            subActive
                              ? 'bg-red-50 text-red-700'
                              : 'text-slate-800 hover:bg-slate-50 hover:text-red-600'
                          }`}
                        >
                          <div className="text-xs font-bold">{sub.label}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{sub.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <span className="h-4 w-px bg-slate-200 shrink-0 mx-0.5" aria-hidden="true" />

            {/* Left Scroll Button */}
            <button
              type="button"
              onClick={() => scrollNavBy(-260)}
              disabled={!canScrollLeft}
              aria-label={currentLanguage === 'en' ? 'Scroll menu left' : 'मेनू बाएँ स्क्रॉल करें'}
              className={`shrink-0 rounded-md p-1.5 transition-colors ${
                canScrollLeft
                  ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 cursor-pointer'
                  : 'text-slate-300 cursor-default'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Smooth Scrollable Remaining Options (with usable thin scrollbar) */}
            <div
              ref={navScrollRef}
              onScroll={updateScrollButtons}
              className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scroll-smooth pb-0.5"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
            >
              {navLinks
                .filter((item) => item.id !== 'home')
                .map((item) => {
                  const isActive = activeNavId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setNewsMenuOpen(false);
                        setMobileMenuOpen(false);
                      }}
                      className={`shrink-0 whitespace-nowrap px-3 py-2 text-xs font-bold transition-colors cursor-pointer border-b-2 ${
                        isActive
                          ? 'border-red-600 text-red-600'
                          : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-red-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
            </div>

            {/* Right Scroll Button */}
            <button
              type="button"
              onClick={() => scrollNavBy(260)}
              disabled={!canScrollRight}
              aria-label={currentLanguage === 'en' ? 'Scroll menu right' : 'मेनू दाएँ स्क्रॉल करें'}
              className={`shrink-0 rounded-md p-1.5 transition-colors ${
                canScrollRight
                  ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 cursor-pointer'
                  : 'text-slate-300 cursor-default'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Quick Fact Check badge */}
            <div className="hidden xl:flex items-center gap-2 pl-2 ml-1 border-l border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('fact-check')}
                className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="h-3 w-3 text-amber-600" />
                <span>सत्यता जांच</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white p-4 space-y-4 animate-in slide-in-from-top-2">
          {/* Mobile Drawer Brand Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <VartenoraLogo variant="compact" showTagline={false} />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mobile Search */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="समाचार खोजें..."
              className="w-full rounded-lg border border-slate-300 p-2 text-xs"
            />
            <button
              type="submit"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Dedicated Language Section in Mobile Menu */}
          <div className="rounded-xl border border-red-100 bg-red-50/50 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <div className="flex items-center gap-1.5 text-red-700">
                <Globe className="h-4 w-4" />
                <span>भाषा चुनें (Change Language)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openLanguageModal();
                }}
                className="text-[11px] text-red-600 underline cursor-pointer"
              >
                सभी 25+ भाषाएँ
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { code: 'hi', label: 'हिन्दी', flag: '🇮🇳' },
                { code: 'en', label: 'English', flag: '🇬🇧' },
                { code: 'bn', label: 'বাংলা', flag: '🇮🇳' },
                { code: 'mr', label: 'मराठी', flag: '🇮🇳' },
                { code: 'te', label: 'తెలుగు', flag: '🇮🇳' },
                { code: 'ta', label: 'தமிழ்', flag: '🇮🇳' },
                { code: 'gu', label: 'ગુજરાતી', flag: '🇮🇳' },
                { code: 'ur', label: 'اردو', flag: '🇮🇳' },
                { code: 'pa', label: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    changeLanguage(lang.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                    currentLanguage === lang.code
                      ? 'bg-red-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="mr-1">{lang.flag}</span>
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language Switcher for Mobile */}
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">{t('languageTitle', 'भाषा चुनें')}:</span>
            <LanguageToggle variant="compact" />
          </div>

          {/* State / Edition Selector for Mobile */}
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 shrink-0">{t('edition', 'संस्करण')}:</span>
            <select
              value={selectedState}
              onChange={(e) => {
                onSelectState?.(e.target.value);
                setMobileMenuOpen(false);
              }}
              className="w-full max-w-[200px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden"
            >
              <option value="national">{t('allIndia', 'अखिल भारतीय (National)')}</option>
              {INDIAN_STATES_CONFIG.map((st) => (
                <option key={st.id} value={st.id}>
                  {getStateName(st, currentLanguage)}
                </option>
              ))}
            </select>
          </div>

          {/* News Submenu Section in Mobile Drawer */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
            <div className="text-[11px] font-bold text-slate-600 px-1">
              {currentLanguage === 'en' ? 'News (National, State & District)' : 'समाचार (राष्ट्रीय, राज्य व ज़िला)'}
            </div>
            <div className="grid grid-cols-1 gap-1 text-xs">
              {newsSubLinks.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    onNavigate(sub.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-md px-2.5 py-2 text-left font-semibold ${
                    activeNavId === sub.id
                      ? 'bg-red-50 text-red-600 font-bold'
                      : 'text-slate-800 hover:bg-white'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>

          {/* Other Navigation Links */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`rounded-lg p-2 text-left font-semibold ${
                  activeNavId === item.id
                    ? 'bg-red-50 text-red-600 font-bold'
                    : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {onOpenAuth && (
            <div className="pt-2 pb-1 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">पाठक खाता (Reader Account):</span>
              <UserProfileMenu
                onOpenAuth={(mode, role) => {
                  onOpenAuth(mode, role);
                  setMobileMenuOpen(false);
                }}
                onNavigate={(view, payload) => {
                  onNavigate(view, payload);
                  setMobileMenuOpen(false);
                }}
              />
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (onOpenEPaper) {
                  onOpenEPaper();
                } else {
                  onNavigate('category', { category: 'editorial' });
                }
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-red-600"
            >
              <FileText className="h-3.5 w-3.5 text-red-600" />
              <span>ई-पेपर (E-Paper)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('future-with-us');
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-amber-300"
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Future With Us</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenNewsTip();
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white"
            >
              <Send className="h-3.5 w-3.5" />
              खबर भेजें
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
