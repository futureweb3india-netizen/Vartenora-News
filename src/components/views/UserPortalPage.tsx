import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  IndianRupee,
  LayoutDashboard,
  Megaphone,
  MessageSquarePlus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { RoleDashboardShell, type DashboardNavItem } from '../dashboard/RoleDashboardShell';
import { AccountRightsPanel } from '../dashboard/AccountRightsPanel';
import { EarningsLedgerPanel } from '../performance/EarningsLedgerPanel';
import { VigyapanPanel } from '../ads/VigyapanPanel';

interface UserPortalPageProps {
  initialTab?: 'dashboard' | 'bookmarks' | 'tips' | 'ads' | 'earnings' | 'profile' | 'settings' | 'rights';
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
}

interface SavedItem {
  id: string;
  title: string;
  category: string;
  savedAt: string;
  summary: string;
}

interface CitizenTip {
  id: string;
  headline: string;
  location: string;
  category: string;
  details: string;
  status: 'received' | 'reviewing';
  submittedAt: string;
}

const ALL_TOPICS = [
  'राष्ट्रीय (National)',
  'मध्य प्रदेश (State)',
  'कारोबार (Business)',
  'फैक्ट चेक (Fact Check)',
  'खेल (Sports)',
  'मनोरंजन (Entertainment)',
  'शिक्षा एवं रोज़गार',
  'ग्रामीण विकास',
];

const DEFAULT_BOOKMARKS: SavedItem[] = [
  {
    id: 'art-001',
    title: 'मध्य प्रदेश में ग्रामीण विद्युतीकरण व सोलर पंप परियोजना को वित्तीय स्वीकृति',
    category: 'प्रादेशिक',
    savedAt: '2 घंटे पूर्व',
    summary: 'राज्य शासन द्वारा 15 हजार अतिरिक्त किसानों को सोलर सिंचाई पंप अनुदान देने की कार्ययोजना अनुमोदित।',
  },
  {
    id: 'art-002',
    title: 'भारतीय शेयर बाजार में रिकॉर्ड तेजी: सेंसेक्स और निफ्टी नए शिखर पर',
    category: 'कारोबार',
    savedAt: '1 दिन पूर्व',
    summary: 'विदेशी संस्थागत निवेशकों (FII) की भारी लिवाली और आईटी शेयरों में तेजी से बाजार ने नया इतिहास रचा।',
  },
  {
    id: 'art-003',
    title: 'फैक्ट-चेक: क्या सोशल मीडिया पर वायरल डिजिटल राशन कार्ड नवीनीकरण आदेश सही है?',
    category: 'फैक्ट चेक',
    savedAt: '3 दिन पूर्व',
    summary: 'जांच में पाया गया कि वायरल अधिसूचना फर्जी है और खाद्य आपूर्ति विभाग ने ऐसा कोई नियम लागू नहीं किया।',
  },
];

export const UserPortalPage: React.FC<UserPortalPageProps> = ({
  initialTab = 'dashboard',
  onBack,
  onNavigate,
}) => {
  const { currentUser } = useAuth();
  const { profile } = useUserProfile();
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Bookmarks state
  const [savedNews, setSavedNews] = useState<SavedItem[]>(() => {
    try {
      const raw = localStorage.getItem('vartenora_user_bookmarks');
      return raw ? JSON.parse(raw) : DEFAULT_BOOKMARKS;
    } catch {
      return DEFAULT_BOOKMARKS;
    }
  });
  const [bookmarkQuery, setBookmarkQuery] = useState('');
  const [bookmarkCategory, setBookmarkCategory] = useState('all');

  // Citizen Tips state
  const [tips, setTips] = useState<CitizenTip[]>(() => {
    try {
      const raw = localStorage.getItem('vartenora_citizen_tips');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [tipHeadline, setTipHeadline] = useState('');
  const [tipLocation, setTipLocation] = useState('');
  const [tipCategory, setTipCategory] = useState('जनसमस्या');
  const [tipDetails, setTipDetails] = useState('');

  // Topics & Preferences
  const [selectedTopics, setSelectedTopics] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('vartenora_reader_topics');
      return raw ? JSON.parse(raw) : ALL_TOPICS.slice(0, 4);
    } catch {
      return ALL_TOPICS.slice(0, 4);
    }
  });

  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem('vartenora_reader_prefs');
      return raw
        ? JSON.parse(raw)
        : { breakingNews: true, ePaper: true, editorials: false, districtAlerts: true };
    } catch {
      return { breakingNews: true, ePaper: true, editorials: false, districtAlerts: true };
    }
  });

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const handleRemoveBookmark = (id: string) => {
    const updated = savedNews.filter((item) => item.id !== id);
    setSavedNews(updated);
    localStorage.setItem('vartenora_user_bookmarks', JSON.stringify(updated));
    showToast('समाचार बुकमार्क सूची से हटा दिया गया।');
  };

  const handleToggleTopic = (topic: string) => {
    setSelectedTopics((prev) => {
      const next = prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic];
      localStorage.setItem('vartenora_reader_topics', JSON.stringify(next));
      return next;
    });
  };

  const handleTogglePref = (key: keyof typeof prefs) => {
    setPrefs((prev: typeof prefs) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('vartenora_reader_prefs', JSON.stringify(next));
      return next;
    });
    showToast('सूचना प्राथमिकता सहेजी गई।');
  };

  const handleSubmitTip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipHeadline.trim() || !tipDetails.trim()) return;
    const item: CitizenTip = {
      id: `tip-${Date.now()}`,
      headline: tipHeadline.trim(),
      location: tipLocation.trim() || 'स्थानीय क्षेत्र',
      category: tipCategory,
      details: tipDetails.trim(),
      status: 'received',
      submittedAt: new Date().toISOString(),
    };
    const next = [item, ...tips];
    setTips(next);
    localStorage.setItem('vartenora_citizen_tips', JSON.stringify(next));
    setTipHeadline('');
    setTipLocation('');
    setTipDetails('');
    showToast('आपकी नागरिक समाचार टिप न्यूजरूम को सफलतापूर्वक भेजी गई।');
  };

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(savedNews.map((item) => item.category)))],
    [savedNews]
  );

  const filteredBookmarks = useMemo(() => {
    const q = bookmarkQuery.trim().toLowerCase();
    return savedNews.filter((item) => {
      const matchesCat = bookmarkCategory === 'all' || item.category === bookmarkCategory;
      const matchesText =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesText;
    });
  }, [savedNews, bookmarkQuery, bookmarkCategory]);

  const activeAlertsCount = Object.values(prefs).filter(Boolean).length;
  const displayName = profile?.name || currentUser?.displayName || 'पाठक';

  const navItems: DashboardNavItem[] = [
    { id: 'dashboard', label: 'अवलोकन (Overview)', icon: LayoutDashboard },
    { id: 'bookmarks', label: 'बुकमार्क संग्रह', icon: Bookmark, count: savedNews.length },
    { id: 'tips', label: 'नागरिक समाचार टिप', icon: MessageSquarePlus, count: tips.length },
    { id: 'ads', label: 'मेरे विज्ञापन (My Ads)', icon: Megaphone },
    { id: 'earnings', label: 'आय व भुगतान लेज़र', icon: IndianRupee },
    { id: 'profile', label: 'रुचियां व अलर्ट', icon: Settings },
    { id: 'rights', label: 'मेरा खाता व अधिकार', icon: ShieldCheck },
  ];

  return (
    <RoleDashboardShell
      panelRole="user"
      profile={profile}
      activeTab={activeTab === 'settings' ? 'profile' : activeTab}
      onSelectTab={setActiveTab}
      navItems={navItems}
      onBack={onBack}
      onNavigate={onNavigate}
      headerActions={
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Read News</span>
        </button>
      }
    >
      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2"
        >
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-bold text-emerald-700">
                पाठक पैनल · Reader Workspace
              </p>
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                नमस्ते, {displayName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {profile?.email || currentUser?.email || 'Registered Reader'} · Personal library, topic alerts, and citizen reporting access
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('tips')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span>Send News Tip</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('leaderboards')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-600" />
                <span>Leaderboard</span>
              </button>
            </div>
          </div>

          {/* Hairline KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
            <div className="p-5">
              <p className="text-xs text-slate-500 font-medium">Saved Bookmarks</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1.5">{savedNews.length}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Available offline inside panel</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 font-medium">Followed Topics</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1.5">{selectedTopics.length}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Of {ALL_TOPICS.length} editorial desks</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 font-medium">Citizen Tips Sent</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1.5">{tips.length}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Direct to newsroom inbox</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 font-medium">Active Alerts</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1.5">{activeAlertsCount}/4</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Notification channels enabled</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Recent Bookmarks */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <h2 className="font-editorial text-lg font-bold text-slate-900">Recent Bookmarks</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookmarks')}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Manage All
                </button>
              </div>
              {savedNews.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No saved articles yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {savedNews.slice(0, 3).map((item) => (
                    <article key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                      <p className="text-[11px] text-slate-500">
                        {item.category} · {item.savedAt}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">{item.title}</h3>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{item.summary}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Panel Summary & Active Topics */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-editorial text-lg font-bold text-slate-900">Reader Access Scope</h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  You are signed into the standard Reader Workspace (Level 10). Publishing, editorial approvals, and system controls remain locked to staff roles.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('rights')}
                  className="mt-3 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  View Full Account &amp; Rights Matrix →
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-800 mb-2.5">Subscribed Topics</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {selectedTopics.length > 0 ? selectedTopics.join(' · ') : 'No topics selected yet.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('rewards')}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg border border-slate-200 hover:border-slate-400 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  <span>Explore Monthly Rewards Archive</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BOOKMARKS */}
      {activeTab === 'bookmarks' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h1 className="font-editorial text-2xl font-bold text-slate-900">Saved Bookmarks</h1>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">{savedNews.length} stories stored in your personal library</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookmarkQuery}
                  onChange={(e) => setBookmarkQuery(e.target.value)}
                  placeholder="Search bookmarks..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                />
              </div>
              <select
                value={bookmarkCategory}
                onChange={(e) => setBookmarkCategory(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredBookmarks.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-2">
              <Bookmark className="h-7 w-7 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800">No matching bookmarks found</p>
              <p className="text-xs text-slate-500">Clear filters or browse news to save more articles.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {filteredBookmarks.map((item) => (
                <article key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">
                      {item.category} · Saved {item.savedAt}
                    </p>
                    <h2 className="font-editorial text-lg font-bold text-slate-900 mt-1">{item.title}</h2>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBookmark(item.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg cursor-pointer shrink-0 self-start"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CITIZEN NEWS TIP */}
      {activeTab === 'tips' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSubmitTip} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h1 className="font-editorial text-2xl font-bold text-slate-900">Submit Citizen News Tip</h1>
              <p className="text-xs text-slate-600 mt-1">
                Share civic issues or verified public leads directly with the Vartenora editorial desk.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tip Headline</label>
              <input
                type="text"
                required
                value={tipHeadline}
                onChange={(e) => setTipHeadline(e.target.value)}
                placeholder="e.g. Water pipeline leak near Ward 14 main road"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Location / District</label>
                <input
                  type="text"
                  value={tipLocation}
                  onChange={(e) => setTipLocation(e.target.value)}
                  placeholder="City, district or ward"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={tipCategory}
                  onChange={(e) => setTipCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="जनसमस्या">जनसमस्या (Civic Issue)</option>
                  <option value="दुर्घटना / सुरक्षा">सुरक्षा व यातायात</option>
                  <option value="शिक्षा / स्वास्थ्य">शिक्षा एवं स्वास्थ्य</option>
                  <option value="अन्य सूचना">अन्य जनहित सूचना</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Details &amp; Context</label>
              <textarea
                required
                rows={4}
                value={tipDetails}
                onChange={(e) => setTipDetails(e.target.value)}
                placeholder="Provide factual details, date/time, and any public reference..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold cursor-pointer transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send Tip to Newsroom</span>
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="font-editorial text-lg font-bold text-slate-900 mb-3">My Submitted Tips</h2>
            {tips.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No citizen tips submitted yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {tips.map((tip) => (
                  <li key={tip.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-[11px] text-slate-500">
                      {tip.category} · {tip.location} · {new Date(tip.submittedAt).toLocaleDateString('en-IN')}
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{tip.headline}</p>
                    <p className="text-xs text-slate-600 mt-1">{tip.details}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TOPICS & ALERT PREFERENCES */}
      {(activeTab === 'profile' || activeTab === 'settings') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-editorial text-xl font-bold text-slate-900 flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-700" />
                <span>Preferred News Topics</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">Select desks to personalize your reader workspace.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_TOPICS.map((topic) => {
                const selected = selectedTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => handleToggleTopic(topic)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{topic}</span>
                    {selected && <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-editorial text-xl font-bold text-slate-900 flex items-center gap-2">
                <Bell className="h-4 w-4 text-emerald-700" />
                <span>Notification Controls</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">Manage breaking alerts, morning e-paper, and district updates.</p>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { key: 'breakingNews', label: 'Breaking News Alerts', desc: 'Major verified national & state developments' },
                { key: 'ePaper', label: 'Daily Digital E-Paper', desc: 'Morning PDF digest notification' },
                { key: 'editorials', label: 'Editorial Columns', desc: 'Deep analysis and investigative series' },
                { key: 'districtAlerts', label: 'Local District Updates', desc: 'Important civic notices from your area' },
              ].map((item) => {
                const enabled = Boolean(prefs[item.key]);
                return (
                  <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePref(item.key as keyof typeof prefs)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                        enabled
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {enabled ? 'On' : 'Off'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB: MY VIGYAPAN / ADS */}
      {activeTab === 'ads' && (
        <VigyapanPanel
          profile={profile}
          mode="submitter"
          onOpenClassifieds={() => onNavigate('classifieds')}
        />
      )}

      {/* TAB: EARNINGS LEDGER */}
      {activeTab === 'earnings' && (
        <EarningsLedgerPanel
          uid={currentUser?.uid || profile?.uid || 'guest'}
          role={profile?.role || 'user'}
          displayName={displayName}
          mode="user"
        />
      )}

      {/* TAB 5: ACCOUNT & RIGHTS */}
      {activeTab === 'rights' && <AccountRightsPanel panelRole="user" profile={profile} />}
    </RoleDashboardShell>
  );
};

export default UserPortalPage;
