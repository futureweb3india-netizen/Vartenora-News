import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Home,
  PenTool,
  ShieldCheck,
  FileText,
  DollarSign,
  Users,
  Eye,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Tag,
  MapPin,
  Image as ImageIcon,
  Megaphone,
  Settings as SettingsIcon,
  Crown,
  Search,
  Check,
  Key,
  ExternalLink,
  Filter,
  UserCheck,
  RefreshCw,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { ReportedCorrectionsManager } from '../admin/ReportedCorrectionsManager';
import { PointRulesManagerPanel } from '../performance/admin/PointRulesManagerPanel';
import { EditorialTrustReviewPanel } from '../performance/trust/EditorialTrustReviewPanel';
import { AdminPerformanceAnalyticsSection } from '../performance/dashboards/AdminPerformanceAnalyticsSection';
import { RoleDashboardShell, type DashboardNavItem } from '../dashboard/RoleDashboardShell';
import { AccountRightsPanel } from '../dashboard/AccountRightsPanel';
import { VigyapanPanel } from '../ads/VigyapanPanel';
import { LayoutDashboard, BarChart3, Gift, FolderTree, Sliders, Briefcase, IndianRupee } from 'lucide-react';
import { CareersAdminPanel } from '../careers/CareersAdminPanel';
import { EarningsLedgerPanel } from '../performance/EarningsLedgerPanel';
import { NewsArticle } from '../../types/news';
import { ADSENSE_CONFIG } from '../../config/adsenseConfig';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS, ROLE_SPECIFICATIONS, UserRole, UserStatus } from '../../types/user';
import {
  getLocalUserProfilesList,
  getAllUserProfiles,
  adminUpdateUserRoleAndStatus,
  UserProfileData,
  DEFAULT_STAFF_ACCOUNTS,
} from '../../services/userService';
import { VartenoraLogo } from '../common/VartenoraLogo';

interface AdminDashboardProps {
  onBack: () => void;
  articles: NewsArticle[];
  onAddArticle: (article: NewsArticle) => void;
  subSection?: string;
  onNavigate?: (view: string, payload?: any) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBack,
  articles,
  onAddArticle,
  subSection,
  onNavigate,
}) => {
  const { profile } = useUserProfile();
  const isSuperAdmin = profile?.role === 'super_admin';
  const roleLabel = profile ? ROLE_LABELS[profile.role] : ROLE_LABELS.admin;

  const determineInitialTab = (): 'articles' | 'new-article' | 'corrections' | 'monetization' | 'users' | 'categories' | 'locations' | 'media' | 'settings' | 'scoring-rules' | 'trust-score' | 'earnings' | 'analytics' | 'rights' | 'careers' => {
    if (subSection === 'admin-users') return 'users';
    if (subSection === 'admin-categories') return 'categories';
    if (subSection === 'admin-locations') return 'locations';
    if (subSection === 'admin-media') return 'media';
    if (subSection === 'admin-ads') return 'monetization';
    if (subSection === 'admin-settings') return 'settings';
    if (subSection === 'admin-news') return 'articles';
    if (subSection === 'admin-scoring-rules') return 'scoring-rules';
    if (subSection === 'admin-trust-score') return 'trust-score';
    if (subSection === 'admin-earnings') return 'earnings';
    if (subSection === 'admin-analytics') return 'analytics';
    return 'analytics';
  };

  const [activeTab, setActiveTab] = useState<'articles' | 'new-article' | 'corrections' | 'monetization' | 'users' | 'categories' | 'locations' | 'media' | 'settings' | 'scoring-rules' | 'trust-score' | 'earnings' | 'analytics' | 'rights' | 'careers'>(determineInitialTab);

  useEffect(() => {
    setActiveTab(determineInitialTab());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subSection]);

  // Form State
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<NewsArticle['category']>('national');
  const [stateName, setStateName] = useState('मध्य प्रदेश');
  const [summary, setSummary] = useState('');
  const [contentPara, setContentPara] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [authorName, setAuthorName] = useState('संवाददाता');
  const [isBreaking, setIsBreaking] = useState(false);
  const [isLead, setIsLead] = useState(false);
  const [publishedSuccess, setPublishedSuccess] = useState(false);

  const totalViews = articles.reduce((sum, a) => sum + a.viewsCount, 0);

  const { quickLoginRole } = useAuth();
  const [usersList, setUsersList] = useState<UserProfileData[]>(() => getLocalUserProfilesList());
  const [userSubTab, setUserSubTab] = useState<'accounts' | 'roles-matrix'>('accounts');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [roleChangeFeedback, setRoleChangeFeedback] = useState<string | null>(null);
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getAllUserProfiles().then((list) => {
      if (isMounted) {
        setUsersList(list);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  const refreshUsersList = async () => {
    const list = await getAllUserProfiles();
    setUsersList(list);
  };

  const handleRoleChange = async (uid: string, targetRole: UserRole) => {
    const targetUser = usersList.find((u) => u.uid === uid);
    if (!isSuperAdmin && (targetUser?.role === 'super_admin' || targetRole === 'super_admin')) {
      setRoleChangeFeedback('सुरक्षा प्रतिबंध: केवल सुपर एडमिन ही Super Admin भूमिका संशोधित या आवंटित कर सकते हैं।');
      setTimeout(() => setRoleChangeFeedback(null), 4000);
      return;
    }
    setIsUpdatingUser(true);
    try {
      await adminUpdateUserRoleAndStatus(uid, { role: targetRole });
      refreshUsersList();
      const roleName = ROLE_SPECIFICATIONS[targetRole]?.titleHi || targetRole;
      setRoleChangeFeedback(`सफलतापूर्वक पद बदलकर '${roleName}' कर दिया गया।`);
      setTimeout(() => setRoleChangeFeedback(null), 3500);
    } catch (err: any) {
      setRoleChangeFeedback(`त्रुटि: ${err?.message || 'पद बदलने में समस्या आई'}`);
      setTimeout(() => setRoleChangeFeedback(null), 3500);
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const handleStatusToggle = async (uid: string, currentStatus: UserStatus) => {
    const targetUser = usersList.find((u) => u.uid === uid);
    if (!isSuperAdmin && targetUser?.role === 'super_admin') {
      setRoleChangeFeedback('सुरक्षा प्रतिबंध: एडमिन किसी सुपर एडमिन खाते को निलंबित नहीं कर सकता।');
      setTimeout(() => setRoleChangeFeedback(null), 4000);
      return;
    }
    const nextStatus: UserStatus = currentStatus === 'active' ? 'suspended' : 'active';
    setIsUpdatingUser(true);
    try {
      await adminUpdateUserRoleAndStatus(uid, { status: nextStatus });
      refreshUsersList();
      setRoleChangeFeedback(`खाते की स्थिति '${nextStatus === 'active' ? 'सक्रिय' : 'निलंबित'}' कर दी गई।`);
      setTimeout(() => setRoleChangeFeedback(null), 3500);
    } catch (err: any) {
      setRoleChangeFeedback(`त्रुटि: ${err?.message || 'स्थिति बदलने में समस्या आई'}`);
      setTimeout(() => setRoleChangeFeedback(null), 3500);
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const handleRoleSimulation = async (simRole: UserRole) => {
    if (!isSuperAdmin && simRole === 'super_admin') {
      setRoleChangeFeedback('सुरक्षा प्रतिबंध: केवल सुपर एडमिन (Level 100) ही Super Admin कमांड सेंटर में प्रवेश या सिमुलेट कर सकते हैं।');
      setTimeout(() => setRoleChangeFeedback(null), 4000);
      return;
    }
    try {
      await quickLoginRole(simRole);
      const spec = ROLE_SPECIFICATIONS[simRole];
      if (onNavigate) {
        onNavigate(spec.dashboardRoute);
      }
    } catch (err: any) {
      console.error('Role simulation notice', err);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !contentPara.trim()) return;

    const newArt: NewsArticle = {
      id: `art-${Date.now()}`,
      slug: `news-${Date.now()}`,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      summary: summary.trim(),
      content: contentPara.split('\n\n').filter((p) => p.trim().length > 0),
      category,
      categoryLabelHi: category === 'national' ? 'राष्ट्रीय' : category === 'state' ? 'प्रादेशिक' : 'विशेष',
      imageUrl: imageUrl.trim() || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80',
      location: {
        state: stateName,
        stateId: 'madhya-pradesh',
      },
      author: {
        id: 'auth-user',
        name: authorName.trim(),
        role: 'विशेष संवाददाता',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
        verified: true,
      },
      publishedAt: new Date().toISOString(),
      readTimeMinutes: 3,
      isBreaking,
      isLead,
      viewsCount: 1,
      likesCount: 0,
      commentsCount: 0,
      tags: ['NewStory', 'NewsroomUpdate'],
    };

    onAddArticle(newArt);
    setPublishedSuccess(true);
    setTimeout(() => {
      setPublishedSuccess(false);
      setTitle('');
      setSubtitle('');
      setSummary('');
      setContentPara('');
      setImageUrl('');
      setActiveTab('articles');
    }, 1500);
  };

  const adminNavItems: DashboardNavItem[] = [
    { id: 'analytics', label: 'प्रदर्शन एनालिटिक्स', icon: BarChart3 },
    { id: 'articles', label: 'समाचार प्रबंधन', icon: FileText, count: articles.length },
    { id: 'new-article', label: 'नई खबर प्रकाशित', icon: PlusCircle },
    { id: 'corrections', label: 'त्रुटि सुधार', icon: AlertTriangle },
    { id: 'users', label: 'टीम व भूमिकाएं', icon: Users, count: usersList.length },
    { id: 'careers', label: 'Future With Us (भर्ती)', icon: Briefcase },
    { id: 'categories', label: 'श्रेणियां', icon: FolderTree },
    { id: 'locations', label: 'भौगोलिक क्षेत्र', icon: MapPin },
    { id: 'media', label: 'मीडिया लाइब्रेरी', icon: ImageIcon },
    { id: 'monetization', label: 'विज्ञापन व आय', icon: DollarSign },
    { id: 'earnings', label: 'अर्निंग्स लेज़र', icon: IndianRupee },
    { id: 'scoring-rules', label: 'पॉइंट्स नियम', icon: Sliders },
    { id: 'trust-score', label: 'ट्रस्ट स्कोर समीक्षा', icon: ShieldCheck },
    { id: 'settings', label: 'सेटिंग्स', icon: SettingsIcon },
    { id: 'rights', label: 'खाता व अधिकार', icon: Key },
  ];

  return (
    <RoleDashboardShell
      panelRole={isSuperAdmin ? 'super_admin' : 'admin'}
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as typeof activeTab)}
      navItems={adminNavItems}
      onBack={onBack}
      onNavigate={onNavigate}
      headerActions={
        <div className="flex items-center gap-2">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('admin-rewards')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gift className="h-3.5 w-3.5 text-amber-700" />
              <span>Rewards</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('new-article')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Publish</span>
          </button>
        </div>
      }
    >
      {/* Clean Newsroom Summary Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold text-red-700">
              {isSuperAdmin ? 'सुपर व्यवस्थापक · Level 100 Override' : 'व्यवस्थापक न्यूजरूम कंसोल · Level 80'}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Newsroom Operations Console
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              {profile?.email || 'Admin Console'} · Direct publishing, scoring configuration, rewards, categories, and ads
            </p>
          </div>
          {isSuperAdmin && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('super-admin')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0"
            >
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              <span>Super Admin Command Center</span>
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="py-2 pr-4">
            <span className="text-xs text-slate-500">Published Articles</span>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{articles.length}</div>
          </div>
          <div className="py-2 sm:px-4">
            <span className="text-xs text-slate-500">Total Reader Views</span>
            <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">{totalViews.toLocaleString('en-IN')}</div>
          </div>
          <div className="py-2 sm:px-4">
            <span className="text-xs text-slate-500">Registered Accounts</span>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{usersList.length}</div>
          </div>
          <div className="py-2 sm:pl-4">
            <span className="text-xs text-slate-500">AdSense Status</span>
            <div className="text-sm font-bold text-emerald-700 mt-1.5">Verified Active</div>
          </div>
        </div>
      </div>

      {activeTab === 'analytics' && (
        <AdminPerformanceAnalyticsSection
          onNavigateView={onNavigate ? (view) => onNavigate(view) : undefined}
          onOpenScoringRules={() => setActiveTab('scoring-rules')}
          onOpenTrustReview={() => setActiveTab('trust-score')}
        />
      )}
      {activeTab === 'earnings' && (
        <EarningsLedgerPanel
          uid={profile?.uid || 'staff-admin'}
          role={profile?.role || 'admin'}
          displayName={profile?.name || 'Admin'}
          mode="finance-admin"
        />
      )}
      {activeTab === 'scoring-rules' && <PointRulesManagerPanel />}
      {activeTab === 'trust-score' && <EditorialTrustReviewPanel />}
      {activeTab === 'rights' && (
        <AccountRightsPanel panelRole={isSuperAdmin ? 'super_admin' : 'admin'} profile={profile} />
      )}

      {/* Tab Panels */}
      {activeTab === 'articles' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h3 className="font-editorial text-base font-bold text-slate-900 mb-4">
            हाल में प्रकाशित समाचार
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3">शीर्षक (Headline)</th>
                  <th className="py-2.5 px-3">श्रेणी</th>
                  <th className="py-2.5 px-3">लेखक</th>
                  <th className="py-2.5 px-3">व्यूज</th>
                  <th className="py-2.5 px-3">तारीख</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articles.map((art) => (
                  <tr key={art.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 max-w-sm truncate">
                      {art.title}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 uppercase">
                        {art.categoryLabelHi}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{art.author.name}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-800">{art.viewsCount.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                      {new Date(art.publishedAt).toLocaleDateString('hi-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'new-article' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h3 className="font-editorial text-lg font-bold text-slate-900 mb-4">
            नया समाचार ड्राफ्ट करें एवं प्रकाशित करें
          </h3>

          {publishedSuccess ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 mb-2" />
              <h4 className="font-bold text-slate-900 text-base">समाचार सफलतापूर्वक प्रकाशित हो गया!</h4>
            </div>
          ) : (
            <form onSubmit={handlePublish} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">समाचार का मुख्य शीर्षक *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="उदा. केंद्र सरकार ने नई कृषि एवं सौर सिंचाई योजना का किया शुभारंभ..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">श्रेणी (Category) *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                  >
                    <option value="national">राष्ट्रीय (National)</option>
                    <option value="state">प्रादेशिक (State)</option>
                    <option value="district">शहर/जिला (District)</option>
                    <option value="business">कारोबार (Business)</option>
                    <option value="technology">तकनीक (Technology)</option>
                    <option value="sports">खेल (Sports)</option>
                    <option value="editorial">संपादकीय (Editorial)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">राज्य / क्षेत्र</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">संवाददाता का नाम</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">संक्षिप्त सारांश (Summary) *</label>
                <textarea
                  required
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="1-2 वाक्यों में खबर का सार..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">विस्तृत समाचार सामग्री (Paragraphs) *</label>
                <textarea
                  required
                  rows={6}
                  value={contentPara}
                  onChange={(e) => setContentPara(e.target.value)}
                  placeholder="पैराग्राफ के बीच में दो बार Enter दबाएं..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">चित्र URL (Image Web Link)</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                />
              </div>

              <div className="flex items-center gap-6 py-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBreaking}
                    onChange={(e) => setIsBreaking(e.target.checked)}
                    className="rounded text-red-600"
                  />
                  <span className="font-semibold text-slate-800">ब्रेकिंग न्यूज बार में दिखाएं</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLead}
                    onChange={(e) => setIsLead(e.target.checked)}
                    className="rounded text-red-600"
                  />
                  <span className="font-semibold text-slate-800">होमपेज की मुख्य लीड खबर बनाएं</span>
                </label>
              </div>

              <button
                type="submit"
                className="rounded-lg bg-red-600 px-6 py-2.5 font-bold text-white hover:bg-red-700 cursor-pointer shadow-xs"
              >
                तुरंत लाइव प्रकाशित करें
              </button>
            </form>
          )}
        </div>
      )}

      {activeTab === 'corrections' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <ReportedCorrectionsManager />
        </div>
      )}

      {activeTab === 'monetization' && (
        <div className="space-y-6">
          <VigyapanPanel
            profile={profile}
            mode={isSuperAdmin ? 'super_admin' : 'admin'}
            onOpenClassifieds={() => onNavigate?.('classifieds')}
          />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-editorial text-base font-bold text-slate-900">
                Google AdSense विन्यास एवं अनुपालन रिपोर्ट
              </h3>
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
                AdSense Policy Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <strong className="block text-slate-900">Publisher ID:</strong>
                <div className="font-mono text-slate-700 bg-white p-2 rounded border">{ADSENSE_CONFIG.publisherId}</div>
                <strong className="block text-slate-900 pt-2">ads.txt स्थिति:</strong>
                <div className="text-emerald-700 font-semibold">✓ /public/ads.txt सत्यापित एवं लाइव</div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <strong className="block text-slate-900">सक्रिय विज्ञापन स्लॉट्स:</strong>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>हेडर लीडरबोर्ड (Header Leaderboard 728x90)</li>
                  <li>इन-आर्टिकल नेटिव (In-Article Responsive)</li>
                  <li>साइडबार मीडियम रेक्टेंगल (Sidebar 300x250)</li>
                  <li>फुटर बैनर (Footer Responsive Banner)</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-red-600" />
                <h3 className="font-editorial text-lg font-bold text-slate-900">
                  उपयोगकर्ता, न्यूजरूम पद एवं विशेष अधिकार प्रबंधन
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Admin, Editor, Correspondent, Reporter व Super Admin के पद आवंटन, लॉगिन एवं विशेष अधिकार
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={refreshUsersList}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                title="रिफ्रेश करें"
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                <span>रीफ्रेश</span>
              </button>
              {isSuperAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 px-3 py-1 text-xs font-bold border border-rose-200">
                  <Crown className="h-3.5 w-3.5 text-rose-600" />
                  सुपर एडमिन एक्सेस
                </span>
              )}
            </div>
          </div>

          {/* Feedback message banner */}
          {roleChangeFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{roleChangeFeedback}</span>
            </div>
          )}

          {/* Subtabs Switcher */}
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <button
              type="button"
              onClick={() => setUserSubTab('accounts')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                userSubTab === 'accounts'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              👥 न्यूजरूम सदस्य एवं उपयोगकर्ता सूची ({usersList.length})
            </button>
            <button
              type="button"
              onClick={() => setUserSubTab('roles-matrix')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                userSubTab === 'roles-matrix'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              📜 भूमिकाएं एवं विशेष अधिकार निर्देशिका (Roles & Rights Matrix)
            </button>
          </div>

          {/* Subtab 1: User Accounts List & Role Assignment */}
          {userSubTab === 'accounts' && (
            <div className="space-y-4">
              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="नाम, ईमेल या पद से खोजें..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
                  <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  {(['all', 'super_admin', 'admin', 'editor', 'correspondent', 'reporter', 'user'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setUserRoleFilter(r)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        userRoleFilter === r
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {r === 'all' ? 'सभी' : ROLE_SPECIFICATIONS[r]?.titleHi || r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Users Table / Cards */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                      <th className="p-3">सदस्य / ईमेल</th>
                      <th className="p-3">पदनाम / विवरण</th>
                      <th className="p-3">वर्तमान भूमिका (Role)</th>
                      <th className="p-3">भूमिका बदलें (Assign Role)</th>
                      <th className="p-3">स्थिति</th>
                      <th className="p-3 text-right">त्वरित एक्शन</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList
                      .filter((u) => {
                        const matchesSearch =
                          u.name?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                          u.email.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                          u.designation?.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                          u.role.toLowerCase().includes(userSearchQuery.toLowerCase());
                        const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
                        return matchesSearch && matchesRole;
                      })
                      .map((u) => {
                        const userRole = (u.role as UserRole) || 'user';
                        const spec = ROLE_SPECIFICATIONS[userRole] || ROLE_SPECIFICATIONS.user;
                        return (
                          <tr key={u.uid} className="hover:bg-slate-50/70 transition-colors">
                            {/* Member info */}
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                  {u.photoURL ? (
                                    <img src={u.photoURL} alt={u.name} className="h-full w-full object-cover" />
                                  ) : (
                                    u.name?.slice(0, 1) || u.email.slice(0, 1).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                    <span>{u.name || 'अनामित'}</span>
                                    {u.emailVerified && (
                                      <span title="ईमेल सत्यापित" className="inline-flex">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                                </div>
                              </div>
                            </td>

                            {/* Designation */}
                            <td className="p-3 text-slate-600">
                              <div className="font-medium text-slate-800">{u.designation || 'स्टाफ'}</div>
                              <div className="text-[10px] text-slate-400">UID: {u.uid.slice(0, 12)}...</div>
                            </td>

                            {/* Current Role badge */}
                            <td className="p-3">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${spec.badgeBg} ${spec.badgeText} ${spec.badgeBorder}`}>
                                {u.role === 'super_admin' && <Crown className="h-3 w-3 text-rose-600" />}
                                {u.role === 'admin' && <ShieldCheck className="h-3 w-3 text-red-600" />}
                                {u.role === 'editor' && <PenTool className="h-3 w-3 text-purple-600" />}
                                {spec.titleHi}
                              </span>
                            </td>

                            {/* Role changer dropdown */}
                            <td className="p-3">
                              {!isSuperAdmin && u.role === 'super_admin' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                  🔒 सुपर एडमिन सुरक्षित
                                </span>
                              ) : (
                                <select
                                  value={u.role}
                                  disabled={isUpdatingUser}
                                  onChange={(e) => handleRoleChange(u.uid, e.target.value as UserRole)}
                                  className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-500 cursor-pointer"
                                >
                                  {isSuperAdmin && (
                                    <option value="super_admin">👑 सुपर एडमिन (Super Admin)</option>
                                  )}
                                  <option value="admin">🛡️ एडमिन (Admin)</option>
                                  <option value="editor">✍️ मुख्य संपादक (Editor)</option>
                                  <option value="correspondent">🎙️ विशेष संवाददाता (Correspondent)</option>
                                  <option value="reporter">📹 रिपोर्टर (Reporter)</option>
                                  <option value="user">👤 सामान्य पाठक (Reader)</option>
                                </select>
                              )}
                            </td>

                            {/* Status */}
                            <td className="p-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                  u.status === 'active'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {u.status === 'active' ? 'सक्रिय' : 'निलंबित'}
                              </span>
                            </td>

                            {/* Quick Actions */}
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStatusToggle(u.uid, u.status)}
                                  disabled={isUpdatingUser || (!isSuperAdmin && u.role === 'super_admin')}
                                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 text-[11px] font-semibold cursor-pointer"
                                >
                                  {u.status === 'active' ? 'निलंबित करें' : 'सक्रिय करें'}
                                </button>
                                {(!isSuperAdmin && u.role === 'super_admin') ? (
                                  <span className="px-2 py-1 rounded bg-slate-100 text-slate-400 text-[11px] font-semibold">
                                    लॉक्ड
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleRoleSimulation(u.role)}
                                    className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold cursor-pointer border border-red-200 flex items-center gap-1"
                                    title="इस पद के डैशबोर्ड पर जाएं"
                                  >
                                    <span>डैशबोर्ड</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Subtab 2: Comprehensive Roles & Special Rights Matrix */}
          {userSubTab === 'roles-matrix' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <strong>भूमिका आधारित अधिकार प्रणाली (Role-Based Access Foundation):</strong> प्रत्येक भूमिका के पास स्पष्ट विशेषाधिकार और समर्पित डैशबोर्ड हैं। एडमिनिस्ट्रेटर किसी भी सदस्य को आवश्यकतानुसार पद आवंटित कर सकते हैं।
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(['super_admin', 'admin', 'editor', 'correspondent', 'reporter', 'user'] as const).map((roleKey) => {
                  const spec = ROLE_SPECIFICATIONS[roleKey];
                  return (
                    <div
                      key={roleKey}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div>
                        {/* Role Header */}
                        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${spec.badgeBg} ${spec.badgeText} ${spec.badgeBorder}`}>
                              {roleKey === 'super_admin' && <Crown className="h-3.5 w-3.5 text-rose-600" />}
                              {roleKey === 'admin' && <ShieldCheck className="h-3.5 w-3.5 text-red-600" />}
                              {roleKey === 'editor' && <PenTool className="h-3.5 w-3.5 text-purple-600" />}
                              {spec.titleHi}
                            </span>
                            <div className="text-xs font-mono text-slate-500 mt-1">{spec.titleEn} (Level {spec.hierarchyLevel})</div>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border">
                            {spec.dashboardRoute}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-slate-700 mt-3 font-medium leading-relaxed">
                          {spec.descriptionHi}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1 italic">
                          {spec.descriptionEn}
                        </p>

                        {/* Special Rights List */}
                        <div className="mt-4 pt-3 border-t border-slate-100">
                          <span className="text-xs font-bold text-slate-900 block mb-2 flex items-center gap-1">
                            <Key className="h-3.5 w-3.5 text-amber-500" />
                            विशेष अधिकार (Special Rights):
                          </span>
                          <ul className="space-y-2 text-xs">
                            {spec.specialRights.map((right, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                <Check className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                                <div>
                                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                                    <span>{right.title}</span>
                                    {right.isExclusive && (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-rose-100 text-rose-800 font-bold border border-rose-200">
                                        एक्सक्लूसिव
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{right.description}</p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                        {!isSuperAdmin && roleKey === 'super_admin' ? (
                          <div className="w-full py-1.5 px-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold text-center">
                            🔒 केवल सुपर एडमिन (Level 100) हेतु आरक्षित
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (onNavigate) {
                                  onNavigate(spec.dashboardRoute);
                                }
                              }}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <span>डैशबोर्ड खोलें</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRoleSimulation(roleKey)}
                              className="py-1.5 px-3 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                              title="इस रोल से टेस्ट लॉगिन करें"
                            >
                              सिमुलेट
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-editorial text-base font-bold text-slate-900">
              समाचार श्रेणियां (Category Hierarchy)
            </h3>
            <span className="rounded-full bg-slate-100 text-slate-700 px-3 py-1 text-xs font-semibold">
              8 सक्रिय श्रेणियां
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {['राष्ट्रीय (National)', 'व्यापार (Business)', 'प्रादेशिक (State)', 'खेल (Sports)', 'अंतरराष्ट्रीय (World)', 'संपादकीय (Editorial)', 'तकनीक (Technology)', 'फैक्ट चेक (Fact Check)'].map((cat) => (
              <div key={cat} className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 font-semibold text-slate-800">
                <Tag className="h-3.5 w-3.5 text-red-600" />
                <span>{cat}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Locations Tab */}
      {activeTab === 'locations' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-editorial text-base font-bold text-slate-900">
              भौगोलिक कवरेज क्षेत्र (States & Districts)
            </h3>
            <span className="rounded-full bg-slate-100 text-slate-700 px-3 py-1 text-xs font-semibold">
              प्रादेशिक नेटवर्क
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {['मध्य प्रदेश (भोपाल, इंदौर, ग्वालियर, जबलपुर)', 'उत्तर प्रदेश (लखनऊ, वाराणसी, कानपुर)', 'बिहार (पटना, गया, मुजफ्फरपुर)', 'राजस्थान (जयपुर, जोधपुर, उदयपुर)', 'महाराष्ट्र (मुंबई, पुणे, नागपुर)', 'दिल्ली-एनसीआर (नई दिल्ली, नोएडा)'].map((loc) => (
              <div key={loc} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-800">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                  <MapPin className="h-3.5 w-3.5 text-red-600" />
                  <span>{loc.split(' (')[0]}</span>
                </div>
                <p className="text-[11px] text-slate-500">{loc.split(' (')[1]?.replace(')', '')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Media Tab */}
      {activeTab === 'media' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-editorial text-base font-bold text-slate-900">
              मल्टीमीडिया लाइब्रेरी एवं परिसंपत्तियां (Media Assets)
            </h3>
            <span className="rounded-full bg-slate-100 text-slate-700 px-3 py-1 text-xs font-semibold">
              क्लाउड स्टोरेज गेटवे
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
            मल्टीमीडिया स्टोरेज और CDN प्रबंधन फाउंडेशन सक्रिय है।
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="font-editorial text-base font-bold text-slate-900">
                प्रणाली सेटिंग्स एवं विन्यास (System Settings)
              </h3>
              <p className="text-xs text-slate-500">
                वारतेनोरा पोर्टल के मुख्य विन्यास और सुरक्षा सेटिंग्स
              </p>
            </div>
            <span className="rounded-full bg-slate-100 text-slate-700 px-3 py-1 text-xs font-semibold">
              v1.0.0 Stable
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">सार्वजनिक पंजीकरण मोड</p>
                <p className="text-slate-500 text-[11px]">डिफ़ॉल्ट रोल: user (पाठक)</p>
              </div>
              <span className="font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded">सक्रिय (Strict Role user)</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">फ्रंटएंड रूट सुरक्षा (Frontend RBAC Guard)</p>
                <p className="text-slate-500 text-[11px]">Protected Route Enforcer</p>
              </div>
              <span className="font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded">सक्रिय (Phase 3.4 Enforced)</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900">प्रशासनिक पहुँच स्तर (Clearance Level)</p>
                <p className="text-slate-500 text-[11px]">वर्तमान सत्र विशेषाधिकार</p>
              </div>
              <span className="font-bold text-slate-800 bg-slate-200 px-2.5 py-1 rounded">
                {roleLabel.hi} ({roleLabel.en})
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'careers' && <CareersAdminPanel profile={profile} />}
    </RoleDashboardShell>
  );
};
