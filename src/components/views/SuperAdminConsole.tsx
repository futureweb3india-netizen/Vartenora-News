import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Crown,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  Gift,
  Key,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Newspaper,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { ROLE_LABELS, ROLE_SPECIFICATIONS, UserRole, UserStatus } from '../../types/user';
import {
  adminUpdateUserRoleAndStatus,
  getAllUserProfiles,
  getLocalUserProfilesList,
  UserProfileData,
} from '../../services/userService';
import { useUserProfile } from '../../hooks/useUserProfile';
import { RBAC_PERMISSION_MATRIX, ROLE_PANEL_CONFIGS } from '../../config/rolePermissions';
import { RoleDashboardShell, type DashboardNavItem } from '../dashboard/RoleDashboardShell';
import { AccountRightsPanel } from '../dashboard/AccountRightsPanel';
import { MultiRoleGovernancePanel } from '../dashboard/MultiRoleGovernancePanel';
import { AdminPerformanceAnalyticsSection } from '../performance/dashboards/AdminPerformanceAnalyticsSection';
import { PointRulesManagerPanel } from '../performance/admin/PointRulesManagerPanel';
import { EditorialTrustReviewPanel } from '../performance/trust/EditorialTrustReviewPanel';
import { EarningsLedgerPanel } from '../performance/EarningsLedgerPanel';
import { VigyapanPanel } from '../ads/VigyapanPanel';
import {
  VIGYAPAN_EVENT_NAME,
  exportVigyapanCsv,
  getAllVigyapan,
  getVigyapanFinancialSummary,
} from '../../services/vigyapanService';
import {
  VIGYAPAN_CATEGORIES,
  VIGYAPAN_PLACEMENTS,
  VigyapanCampaign,
  isVigyapanLive,
} from '../../types/vigyapan';
import { NetworkDirectoryPanel } from '../directory/NetworkDirectoryPanel';
import { CareersAdminPanel } from '../careers/CareersAdminPanel';
import {
  DIRECTORY_EVENT_NAME,
  NetworkDirectoryEntry,
  VacancyApplication,
  getDirectoryEntries,
  getDirectorySummary,
  getVacancyApplications,
} from '../../services/networkDirectoryService';

interface EmergencyAlertRecord {
  id: string;
  headline: string;
  severity: 'breaking' | 'urgent' | 'advisory';
  issuedBy: string;
  issuedAt: string;
}

interface GovernanceLogEntry {
  id: string;
  action: string;
  actor: string;
  target: string;
  timestamp: string;
}

interface SubmittedStoryRecord {
  id: string;
  title: string;
  category?: string;
  location?: string;
  content?: string;
  authorName?: string;
  authorRole?: string;
  submittedAt?: string;
  status: 'pending' | 'approved' | 'revision' | 'rejected';
  factVerdict?: 'verified' | 'needs_review' | 'flagged';
  revisionNote?: string;
}

interface SuperAdminConsoleProps {
  articles: NewsArticle[];
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
}

const ALL_ROLES: UserRole[] = ['user', 'reporter', 'correspondent', 'editor', 'admin', 'super_admin'];
const fmtINR = (val: number) => `₹${Math.round(Number.isFinite(val) ? val : 0).toLocaleString('en-IN')}`;
const FACT_VERDICTS_KEY = 'vartenora_superadmin_fact_verdicts';

export const SuperAdminConsole: React.FC<SuperAdminConsoleProps> = ({
  articles,
  onBack,
  onNavigate,
}) => {
  const { profile } = useUserProfile();
  const [activeTab, setActiveTab] = useState<
    | 'command'
    | 'directory'
    | 'careers'
    | 'vigyapan'
    | 'fact-approvals'
    | 'reports'
    | 'broadcast'
    | 'roles'
    | 'governance'
    | 'security'
    | 'analytics'
    | 'earnings'
    | 'scoring-rules'
    | 'trust-score'
    | 'rights'
  >('command');

  const [usersList, setUsersList] = useState<UserProfileData[]>(() => getLocalUserProfilesList());
  const [campaigns, setCampaigns] = useState<VigyapanCampaign[]>(() => getAllVigyapan());
  const [dirEntries, setDirEntries] = useState<NetworkDirectoryEntry[]>(() => getDirectoryEntries());
  const [dirApps, setDirApps] = useState<VacancyApplication[]>(() => getVacancyApplications());
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  // Submitted Stories & Fact-Check Verdicts
  const [submittedStories, setSubmittedStories] = useState<SubmittedStoryRecord[]>(() => {
    try {
      const raw = localStorage.getItem('vartenora_submitted_stories');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [articleVerdicts, setArticleVerdicts] = useState<Record<string, 'verified' | 'flagged'>>(() => {
    try {
      const raw = localStorage.getItem(FACT_VERDICTS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  });

  // Emergency Broadcast state
  const [activeAlert, setActiveAlert] = useState<EmergencyAlertRecord | null>(() => {
    try {
      const raw = localStorage.getItem('vartenora_emergency_broadcast');
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' && typeof parsed.headline === 'string' ? parsed : null;
    } catch {
      return null;
    }
  });
  const [alertText, setAlertText] = useState('');
  const [alertSeverity, setAlertSeverity] = useState<EmergencyAlertRecord['severity']>('breaking');

  // Local Governance Audit Log
  const [auditLogs, setAuditLogs] = useState<GovernanceLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem('vartenora_superadmin_audit');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let mounted = true;
    getAllUserProfiles().then((list) => {
      if (mounted) setUsersList(list);
    });
    const refreshVigyapan = () => setCampaigns(getAllVigyapan());
    const refreshDirectory = () => {
      setDirEntries(getDirectoryEntries());
      setDirApps(getVacancyApplications());
    };
    window.addEventListener(VIGYAPAN_EVENT_NAME, refreshVigyapan);
    window.addEventListener(DIRECTORY_EVENT_NAME, refreshDirectory);
    window.addEventListener('storage', refreshVigyapan);
    window.addEventListener('storage', refreshDirectory);
    return () => {
      mounted = false;
      window.removeEventListener(VIGYAPAN_EVENT_NAME, refreshVigyapan);
      window.removeEventListener(DIRECTORY_EVENT_NAME, refreshDirectory);
      window.removeEventListener('storage', refreshVigyapan);
      window.removeEventListener('storage', refreshDirectory);
    };
  }, []);

  const pushLog = (action: string, target: string) => {
    const entry: GovernanceLogEntry = {
      id: `gov-${Date.now()}`,
      action,
      actor: profile?.name || profile?.email || 'Super Admin',
      target,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      localStorage.setItem('vartenora_superadmin_audit', JSON.stringify(next));
      return next;
    });
  };

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const adSummary = useMemo(() => getVigyapanFinancialSummary(campaigns), [campaigns]);
  const dirSummary = useMemo(() => getDirectorySummary(dirEntries, dirApps), [dirEntries, dirApps]);

  const categoryRevenue = useMemo(() => {
    const map: Record<string, { label: string; gross: number; commission: number; count: number }> = {};
    campaigns.forEach((c) => {
      if (c.status === 'rejected') return;
      const meta = VIGYAPAN_CATEGORIES.find((m) => m.id === c.category);
      if (!map[c.category]) {
        map[c.category] = { label: meta?.labelHi || c.category, gross: 0, commission: 0, count: 0 };
      }
      const gross = Number.isFinite(Number(c.pricing?.grossTotal)) ? Number(c.pricing?.grossTotal) : 0;
      const commission = Number.isFinite(Number(c.pricing?.commissionAmount)) ? Number(c.pricing?.commissionAmount) : 0;
      map[c.category].gross += gross;
      map[c.category].commission += commission;
      map[c.category].count += 1;
    });
    return Object.values(map).sort((a, b) => b.gross - a.gross);
  }, [campaigns]);

  const maxCategoryRevenue = useMemo(
    () => Math.max(1, ...categoryRevenue.map((c) => c.gross)),
    [categoryRevenue]
  );

  const placementRevenue = useMemo(() => {
    return VIGYAPAN_PLACEMENTS.map((p) => {
      const matching = campaigns.filter((c) => c.placement === p.id && c.status !== 'rejected');
      const gross = matching.reduce(
        (s, c) => s + (Number.isFinite(Number(c.pricing?.grossTotal)) ? Number(c.pricing?.grossTotal) : 0),
        0
      );
      const live = matching.filter((c) => isVigyapanLive(c)).length;
      return { id: p.id, label: p.labelHi, live, total: matching.length, gross };
    }).sort((a, b) => b.gross - a.gross);
  }, [campaigns]);

  const roleCommissionReport = useMemo(() => {
    return (['reporter', 'correspondent', 'editor'] as UserRole[]).map((r) => {
      const matching = campaigns.filter((c) => c.submittedByRole === r && c.status !== 'rejected');
      const comm = (c: VigyapanCampaign) =>
        Number.isFinite(Number(c.pricing?.commissionAmount)) ? Number(c.pricing?.commissionAmount) : 0;
      const total = matching.reduce((s, c) => s + comm(c), 0);
      const payable = matching
        .filter((c) => c.commissionPayoutStatus === 'payable')
        .reduce((s, c) => s + comm(c), 0);
      const paid = matching
        .filter((c) => c.commissionPayoutStatus === 'paid')
        .reduce((s, c) => s + comm(c), 0);
      return { role: r, label: ROLE_LABELS[r].hi, count: matching.length, total, payable, paid };
    });
  }, [campaigns]);

  const pendingStoriesCount = submittedStories.filter((s) => s.status === 'pending').length;
  const pendingAdsCount = adSummary.pendingAds + adSummary.endorsedAds;
  const totalViews = useMemo(() => articles.reduce((sum, a) => sum + (a.viewsCount || 0), 0), [articles]);
  const verifiedArticlesCount = useMemo(
    () => articles.filter((a) => articleVerdicts[a.id] === 'verified').length,
    [articles, articleVerdicts]
  );

  const handleStoryAction = (
    storyId: string,
    status: SubmittedStoryRecord['status'],
    factVerdict?: SubmittedStoryRecord['factVerdict']
  ) => {
    const next = submittedStories.map((s) =>
      s.id === storyId ? { ...s, status, factVerdict: factVerdict || s.factVerdict } : s
    );
    setSubmittedStories(next);
    localStorage.setItem('vartenora_submitted_stories', JSON.stringify(next));
    const target = submittedStories.find((s) => s.id === storyId);
    pushLog(`Story ${status} (${factVerdict || 'reviewed'})`, target?.title || storyId);
    showToast(
      status === 'approved'
        ? 'खबर तथ्य-सत्यापित कर स्वीकृत की गई।'
        : status === 'revision'
        ? 'संशोधन अनुरोध संवाददाता को भेजा गया।'
        : 'खबर अस्वीकृत की गई।'
    );
  };

  const handleArticleFactVerdict = (article: NewsArticle, verdict: 'verified' | 'flagged') => {
    const next = { ...articleVerdicts, [article.id]: verdict };
    setArticleVerdicts(next);
    localStorage.setItem(FACT_VERDICTS_KEY, JSON.stringify(next));
    pushLog(verdict === 'verified' ? 'Fact-Check Verified' : 'Fact-Check Flagged', article.title);
    showToast(verdict === 'verified' ? 'लेख को तथ्य-सत्यापित चिह्नित किया गया।' : 'लेख को पुनः समीक्षा हेतु फ्लैग किया गया।');
  };

  const handlePublishAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertText.trim()) return;
    const record: EmergencyAlertRecord = {
      id: `alert-${Date.now()}`,
      headline: alertText.trim(),
      severity: alertSeverity,
      issuedBy: profile?.name || 'Super Admin',
      issuedAt: new Date().toISOString(),
    };
    setActiveAlert(record);
    localStorage.setItem('vartenora_emergency_broadcast', JSON.stringify(record));
    pushLog(`Emergency ${alertSeverity} broadcast issued`, record.headline);
    setAlertText('');
    showToast('आपातकालीन प्रसारण सक्रिय कर दिया गया है।');
  };

  const handleClearAlert = () => {
    if (activeAlert) {
      pushLog('Emergency broadcast cleared', activeAlert.headline);
    }
    setActiveAlert(null);
    localStorage.removeItem('vartenora_emergency_broadcast');
    showToast('आपातकालीन प्रसारण हटा दिया गया है।');
  };

  const handleRoleUpdate = async (uid: string, nextRole: UserRole) => {
    setUpdatingUid(uid);
    try {
      await adminUpdateUserRoleAndStatus(uid, { role: nextRole });
      const refreshed = await getAllUserProfiles();
      setUsersList(refreshed);
      const userObj = refreshed.find((u) => u.uid === uid);
      pushLog(`Role updated to ${ROLE_LABELS[nextRole].en}`, userObj?.email || uid);
      showToast(`भूमिका सफलतापूर्वक '${ROLE_LABELS[nextRole].hi}' कर दी गई।`);
    } catch (err: any) {
      showToast(`त्रुटि: ${err?.message || 'रोल अपडेट असफल'}`);
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleStatusUpdate = async (uid: string, current: UserStatus) => {
    const next: UserStatus = current === 'active' ? 'suspended' : 'active';
    setUpdatingUid(uid);
    try {
      await adminUpdateUserRoleAndStatus(uid, { status: next });
      const refreshed = await getAllUserProfiles();
      setUsersList(refreshed);
      const userObj = refreshed.find((u) => u.uid === uid);
      pushLog(`Account status set to ${next}`, userObj?.email || uid);
      showToast(`खाता स्थिति '${next === 'active' ? 'सक्रिय' : 'निलंबित'}' की गई।`);
    } catch (err: any) {
      showToast(`त्रुटि: ${err?.message || 'स्थिति अपडेट असफल'}`);
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleDownloadFullReport = () => {
    const csv = exportVigyapanCsv(campaigns);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vartenora-super-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushLog('Downloaded executive CSV report', `${campaigns.length} campaigns`);
    showToast('समेकित रिपोर्ट CSV डाउनलोड हो गई।');
  };

  const roleCounts = useMemo(() => {
    const counts: Record<UserRole, number> = {
      super_admin: 0,
      admin: 0,
      editor: 0,
      correspondent: 0,
      reporter: 0,
      user: 0,
    };
    usersList.forEach((u) => {
      if (counts[u.role] !== undefined) counts[u.role] += 1;
    });
    return counts;
  }, [usersList]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return usersList.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [usersList, userQuery, roleFilter]);

  const navItems: DashboardNavItem[] = [
    { id: 'command', label: 'कमांड सेंटर (Overview)', icon: LayoutDashboard },
    { id: 'directory', label: 'नियुक्ति व रिक्त पद डायरेक्टरी', icon: MapPin, count: dirSummary.pendingApps || undefined },
    { id: 'careers', label: 'Future With Us (भर्ती व आवेदन)', icon: Briefcase },
    { id: 'vigyapan', label: 'विज्ञापन व कमीशन केंद्र', icon: Megaphone, count: pendingAdsCount || undefined },
    { id: 'fact-approvals', label: 'तथ्य-जांच व अनुमोदन', icon: FileCheck2, count: pendingStoriesCount || undefined },
    { id: 'reports', label: 'समेकित रिपोर्ट एवं लेखा', icon: FileSpreadsheet },
    { id: 'broadcast', label: 'आपातकालीन प्रसारण', icon: AlertTriangle },
    { id: 'roles', label: 'भूमिका व अधिकार नियंत्रण', icon: Users, count: usersList.length },
    { id: 'governance', label: 'बहु-भूमिका शासन व ऑडिट', icon: ShieldCheck },
    { id: 'security', label: 'सुरक्षा एवं RBAC मैट्रिक्स', icon: ShieldAlert },
    { id: 'analytics', label: 'राष्ट्रीय एनालिटिक्स', icon: BarChart3 },
    { id: 'earnings', label: 'अर्निंग्स लेज़र (वित्त)', icon: Wallet },
    { id: 'scoring-rules', label: 'पॉइंट्स नियम इंजन', icon: Sliders },
    { id: 'trust-score', label: 'ट्रस्ट स्कोर डेस्क', icon: ShieldCheck },
    { id: 'rights', label: 'सुपर एडमिन क्लियरेंस', icon: Key },
  ];

  return (
    <RoleDashboardShell
      panelRole="super_admin"
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as typeof activeTab)}
      navItems={navItems}
      onBack={onBack}
      onNavigate={onNavigate}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('classifieds')}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5 text-amber-700" />
            <span>Classifieds</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Newspaper className="h-3.5 w-3.5 text-red-700" />
            <span>Newsroom</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin-rewards')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Gift className="h-3.5 w-3.5" />
            <span>Rewards</span>
          </button>
        </div>
      }
    >
      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* TAB 1: EXECUTIVE COMMAND OVERVIEW */}
      {activeTab === 'command' && (
        <div className="space-y-6">
          <div className="bg-slate-950 text-white rounded-2xl p-6 sm:p-8 border border-slate-800">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5">
                  <Crown className="h-4 w-4" />
                  <span>Master Governance · Level 100 Sovereign Control</span>
                </p>
                <h1 className="font-editorial text-2xl sm:text-4xl font-bold mt-2 text-balance">
                  सुपर एडमिन कमांड सेंटर
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                  सभी 6 पैनलों का नियंत्रण, तथ्य-जांच अनुमोदन, लाइव विज्ञापन राजस्व, फ्रीलांसर कमीशन भुगतान और समेकित रिपोर्ट — एक ही स्थान पर।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadFullReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-slate-900 text-slate-100 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-amber-400" />
                  <span>CSV रिपोर्ट</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('vigyapan')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>विज्ञापन स्वीकृति ({pendingAdsCount})</span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <p className="text-[11px] text-slate-400">सकल विज्ञापन राजस्व</p>
                <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums mt-1">
                  {fmtINR(adSummary.grossRevenue)}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">{adSummary.liveAds} लाइव</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">फ्रीलांसर कमीशन देय</p>
                <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                  {fmtINR(adSummary.commissionPayable)}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                  पूर्ण: {fmtINR(adSummary.commissionPaid)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">लंबित अनुमोदन</p>
                <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                  {pendingAdsCount + pendingStoriesCount}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                  {pendingAdsCount} विज्ञापन · {pendingStoriesCount} खबर
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">कुल समाचार व पाठक</p>
                <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                  {articles.length}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                  {totalViews.toLocaleString('en-IN')} व्यूज़
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">नेटवर्क खाते</p>
                <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                  {usersList.length}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeAlert ? `अलर्ट: ${activeAlert.severity}` : 'ब्रॉडकास्ट स्टैंडबाय'}
                </p>
              </div>
            </div>
          </div>

          {/* Pan-India Network Directory Snapshot */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>State · Division · District · Block · Village Directory</span>
                </p>
                <h2 className="font-editorial text-xl font-bold text-slate-900 mt-1">
                  नियुक्ति एवं रिक्त पद डायरेक्टरी सारांश
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  किस राज्य, संभाग, जिले, ब्लॉक या ग्राम में कौन नियुक्त है और कहाँ पद रिक्त हैं — पूरा नियंत्रण व अनुमोदन कतार।
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('search')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 text-red-700" />
                  <span>स्थान-वार समाचार खोज</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('directory')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>पूरी डायरेक्टरी खोलें →</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">कुल सृजित पद</p>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{dirSummary.total}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5">
                <p className="text-[11px] font-medium text-emerald-800">नियुक्त (Filled)</p>
                <p className="font-mono text-2xl font-bold text-emerald-800 tabular-nums mt-0.5">{dirSummary.filled}</p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
                <p className="text-[11px] font-medium text-amber-800">रिक्त स्थान (Vacant)</p>
                <p className="font-mono text-2xl font-bold text-amber-800 tabular-nums mt-0.5">{dirSummary.vacant}</p>
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5">
                <p className="text-[11px] font-medium text-red-800">लंबित आवेदन</p>
                <p className="font-mono text-2xl font-bold text-red-800 tabular-nums mt-0.5">{dirSummary.pendingApps}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3.5 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-medium text-slate-500">कवरेज (राज्य / जिले)</p>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {dirSummary.coveredStates} / {dirSummary.coveredDistricts}
                </p>
              </div>
            </div>
          </section>

          {/* Priority Action Strip + Category Revenue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-editorial text-lg font-bold text-slate-900">त्वरित कार्रवाई केंद्र</h2>
                <p className="text-xs text-slate-500 mt-0.5">सीधे लंबित निर्णयों व रिपोर्ट पर पहुंचें।</p>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('vigyapan')}
                  className="w-full py-3 flex items-center justify-between hover:text-amber-800 cursor-pointer"
                >
                  <span className="font-semibold text-slate-800">लंबित विज्ञापन अनुमोदन</span>
                  <span className="font-mono font-bold text-amber-700 tabular-nums">{pendingAdsCount} →</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('fact-approvals')}
                  className="w-full py-3 flex items-center justify-between hover:text-amber-800 cursor-pointer"
                >
                  <span className="font-semibold text-slate-800">तथ्य-जांच एवं समाचार अनुमोदन</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{pendingStoriesCount} लंबित · {verifiedArticlesCount} सत्यापित →</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="w-full py-3 flex items-center justify-between hover:text-amber-800 cursor-pointer"
                >
                  <span className="font-semibold text-slate-800">फ्रीलांसर कमीशन व राजस्व रिपोर्ट</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">{fmtINR(adSummary.netPortalEarnings)} नेट →</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('broadcast')}
                  className="w-full py-3 flex items-center justify-between hover:text-amber-800 cursor-pointer"
                >
                  <span className="font-semibold text-slate-800">आपातकालीन पोर्टल ब्रॉडकास्ट</span>
                  <span className="font-semibold text-slate-600">{activeAlert ? 'सक्रिय' : 'प्रबंधित करें →'}</span>
                </button>
              </div>
            </section>

            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-editorial text-lg font-bold text-slate-900">
                    श्रेणी अनुसार विज्ञापन राजस्व
                  </h2>
                  <p className="text-xs text-slate-500">GST सहित सकल आय एवं फ्रीलांसर हिस्सा</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('reports')}
                  className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  पूर्ण रिपोर्ट →
                </button>
              </div>
              <div className="space-y-3">
                {categoryRevenue.slice(0, 6).map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {row.label} <span className="text-slate-400 font-normal tabular-nums">({row.count})</span>
                      </span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {fmtINR(row.gross)}
                        <span className="text-[11px] font-normal text-emerald-700 ml-2">
                          कमीशन {fmtINR(row.commission)}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-slate-900"
                        style={{ width: `${Math.max(4, Math.round((row.gross / maxCategoryRevenue) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* 6 Login Panel Directory & Headcount */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h2 className="font-editorial text-xl font-bold text-slate-900">
                सभी 6 लॉगिन पैनल एवं सक्रिय खाते
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
              >
                RBAC मैट्रिक्स देखें →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ALL_ROLES.map((r) => {
                const cfg = ROLE_PANEL_CONFIGS[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRoleFilter(r);
                      setActiveTab('roles');
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer bg-white"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${cfg.theme.accentText}`}>
                        {cfg.levelCode}
                      </span>
                      <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                        {roleCounts[r]}
                      </span>
                    </div>
                    <p className="font-editorial text-base font-bold text-slate-900 mt-1.5">
                      {cfg.panelTitleEn}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{cfg.panelTitleHi}</p>
                    <p className="text-[11px] text-slate-500 mt-2 tabular-nums">
                      {cfg.allowedRights.length} अधिकार · {cfg.restrictedRights.length} प्रतिबंधित
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: VIGYAPAN & COMMISSION COMMAND CENTER */}
      {activeTab === 'vigyapan' && (
        <VigyapanPanel
          profile={profile}
          mode="super_admin"
          onOpenClassifieds={() => onNavigate('classifieds')}
        />
      )}

      {/* TAB 3: FACT-CHECK & STORY APPROVAL CENTER */}
      {activeTab === 'fact-approvals' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-editorial text-xl font-bold text-slate-900">
                संवाददाता व रिपोर्टर समाचार अनुमोदन कतार
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                लंबित समाचारों की तथ्य-जांच करें और सीधे स्वीकृति, संशोधन या अस्वीकृति जारी करें।
              </p>
            </div>
            {submittedStories.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                अभी कोई नया लंबित फील्ड समाचार कतार में नहीं है। नीचे प्रकाशित लेखों का तथ्य-सत्यापन करें।
              </p>
            ) : (
              <div className="space-y-3">
                {submittedStories.map((st) => (
                  <div
                    key={st.id}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] text-slate-500">
                        {st.category || 'समाचार'} · {st.location || 'क्षेत्रीय'} · {st.authorName || 'रिपोर्टर'} · स्थिति: <strong className="text-slate-900">{st.status}</strong>
                      </p>
                      <h3 className="font-editorial text-base font-bold text-slate-900">{st.title}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStoryAction(st.id, 'approved', 'verified')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>सत्यापित व स्वीकृत</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStoryAction(st.id, 'revision', 'needs_review')}
                        className="rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        संशोधन
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStoryAction(st.id, 'rejected', 'flagged')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>अस्वीकृत</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-editorial text-xl font-bold text-slate-900">
                  पोर्टल लेख तथ्य-जांच ऑडिट (Fact-Check Verification)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  सत्यापित लेख: <strong className="font-mono tabular-nums text-emerald-700">{verifiedArticlesCount}</strong> / {articles.length}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">समाचार शीर्षक</th>
                    <th className="py-2 pr-3 font-semibold">श्रेणी</th>
                    <th className="py-2 pr-3 font-semibold">सत्यता स्थिति</th>
                    <th className="py-2 text-right font-semibold">निर्णय</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {articles.slice(0, 12).map((art) => {
                    const verdict = articleVerdicts[art.id];
                    return (
                      <tr key={art.id}>
                        <td className="py-3 pr-3 font-semibold text-slate-900 max-w-md truncate">
                          {art.title}
                        </td>
                        <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">
                          {art.categoryLabelHi}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          {verdict === 'verified' ? (
                            <span className="font-semibold text-emerald-700">✓ तथ्य-सत्यापित</span>
                          ) : verdict === 'flagged' ? (
                            <span className="font-semibold text-rose-700">पुनः समीक्षा</span>
                          ) : (
                            <span className="text-slate-400">जांच प्रतीक्षित</span>
                          )}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleArticleFactVerdict(art, 'verified')}
                              className="rounded-lg bg-slate-900 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              सत्यापित करें
                            </button>
                            <button
                              type="button"
                              onClick={() => handleArticleFactVerdict(art, 'flagged')}
                              className="rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              फ्लैग
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: CONSOLIDATED EXECUTIVE REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-bold text-slate-900">
                समेकित राजस्व, फ्रीलांसर कमीशन व प्रकाशन रिपोर्ट
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                लेखा, ऑडिट और बोर्ड समीक्षा हेतु वास्तविक समय की गणना।
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadFullReport}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV डाउनलोड करें</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] text-slate-500">मूल विज्ञापन राजस्व</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">{fmtINR(adSummary.baseRevenue)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] text-slate-500">GST संग्रह</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">{fmtINR(adSummary.gstCollected)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] text-slate-500">कुल फ्रीलांसर कमीशन</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">{fmtINR(adSummary.totalCommission)}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] text-slate-500">नेट पोर्टल आय</p>
              <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">{fmtINR(adSummary.netPortalEarnings)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-700" />
                <span>पद अनुसार फ्रीलांसर कमीशन रिपोर्ट</span>
              </h3>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 font-semibold">पद</th>
                    <th className="py-2 text-right font-semibold">विज्ञापन</th>
                    <th className="py-2 text-right font-semibold">कुल</th>
                    <th className="py-2 text-right font-semibold">देय</th>
                    <th className="py-2 text-right font-semibold">भुगतान</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roleCommissionReport.map((row) => (
                    <tr key={row.role}>
                      <td className="py-2.5 font-semibold text-slate-900">{row.label}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{row.count}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-bold">{fmtINR(row.total)}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-amber-700">{fmtINR(row.payable)}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-emerald-700">{fmtINR(row.paid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-amber-700" />
                <span>विज्ञापन स्थान अनुसार प्रदर्शन</span>
              </h3>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 font-semibold">प्रकाशन स्थान</th>
                    <th className="py-2 text-right font-semibold">लाइव</th>
                    <th className="py-2 text-right font-semibold">कुल</th>
                    <th className="py-2 text-right font-semibold">राजस्व</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {placementRevenue.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 font-semibold text-slate-900">{row.label}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-emerald-700">{row.live}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{row.total}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-bold">{fmtINR(row.gross)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </div>
      )}

      {/* TAB 5: EMERGENCY BROADCAST */}
      {activeTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handlePublishAlert} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-editorial text-2xl font-bold text-slate-900">
                Emergency Portal Broadcast
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Exclusive Level 100 authority to publish immediate high-priority announcements across Vartenora News.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alert Message</label>
              <textarea
                rows={3}
                required
                value={alertText}
                onChange={(e) => setAlertText(e.target.value)}
                placeholder="Write concise verified emergency announcement..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Severity Level</label>
              <select
                value={alertSeverity}
                onChange={(e) => setAlertSeverity(e.target.value as EmergencyAlertRecord['severity'])}
                className="w-full sm:w-56 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="breaking">Breaking Alert</option>
                <option value="urgent">Urgent Notice</option>
                <option value="advisory">Public Advisory</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-300 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Megaphone className="h-3.5 w-3.5" />
              <span>Publish Emergency Alert</span>
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <h3 className="font-editorial text-lg font-bold text-slate-900">Currently Active Broadcast</h3>
            {!activeAlert ? (
              <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                No emergency broadcast currently live.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-950">
                  <p className="text-[11px] font-bold text-red-700">
                    {activeAlert.severity} · Issued by {activeAlert.issuedBy}
                  </p>
                  <p className="text-sm font-bold mt-1.5 leading-relaxed">{activeAlert.headline}</p>
                  <p className="text-[11px] text-red-700 mt-2 tabular-nums">
                    {new Date(activeAlert.issuedAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClearAlert}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 px-3.5 py-2 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Active Broadcast</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: UNIVERSAL ROLE CONTROL */}
      {activeTab === 'roles' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-editorial text-xl font-bold text-slate-900">
                Universal Role &amp; Status Control
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Assign, revoke, or suspend access across all 6 panels including Admins.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Search name or email..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">All Roles</option>
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r].en}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">User</th>
                  <th className="py-2.5 pr-4 font-semibold">Current Panel</th>
                  <th className="py-2.5 pr-4 font-semibold">Change Role</th>
                  <th className="py-2.5 text-right font-semibold">Status Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-700 font-medium">
                      {ROLE_SPECIFICATIONS[u.role]?.titleEn || u.role} · L{ROLE_SPECIFICATIONS[u.role]?.hierarchyLevel || 10}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        disabled={updatingUid === u.uid}
                        value={u.role}
                        onChange={(e) => handleRoleUpdate(u.uid, e.target.value as UserRole)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>{ROLE_LABELS[r].en}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={updatingUid === u.uid}
                        onClick={() => handleStatusUpdate(u.uid, u.status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          u.status === 'active'
                            ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                            : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      No matching accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: SECURITY & RBAC MATRIX */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="font-editorial text-xl font-bold text-slate-900 mb-1">
              6-Panel Permission Enforcement Matrix
            </h2>
            <p className="text-xs text-slate-600 mb-4">
              Exact authority boundaries separating Reader, Reporter, Correspondent, Editor, Admin, and Super Admin workspaces.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 pr-4 font-bold">Capability</th>
                    {ALL_ROLES.map((r) => (
                      <th key={r} className="py-2.5 px-2 text-center font-bold whitespace-nowrap">
                        {ROLE_LABELS[r].en}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {RBAC_PERMISSION_MATRIX.map((row) => (
                    <tr key={row.capability}>
                      <td className="py-3 pr-4">
                        <p className="font-bold text-slate-900">{row.capability}</p>
                        <p className="text-[11px] text-slate-500">{row.description}</p>
                      </td>
                      {ALL_ROLES.map((r) => (
                        <td key={r} className="py-3 px-2 text-center">
                          {row.roles[r] ? (
                            <Check className="h-4 w-4 text-emerald-600 mx-auto" aria-label="Allowed" />
                          ) : (
                            <X className="h-4 w-4 text-slate-300 mx-auto" aria-label="Restricted" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h3 className="font-editorial text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Recent Governance Audit Log</span>
            </h3>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Actions taken inside this console (role updates, fact-checks, ads, broadcasts) are recorded here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {auditLogs.slice(0, 15).map((log) => (
                  <li key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">{log.action}</span>
                      <span className="text-slate-500"> · {log.target} · by {log.actor}</span>
                    </div>
                    <span className="text-slate-400 tabular-nums">
                      {new Date(log.timestamp).toLocaleString('en-IN')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === 'directory' && (
        <NetworkDirectoryPanel profile={profile} mode="super_admin" onActionLog={pushLog} />
      )}
      {activeTab === 'careers' && (
        <CareersAdminPanel profile={profile} onActionLog={pushLog} />
      )}
      {activeTab === 'analytics' && (
        <AdminPerformanceAnalyticsSection
          onNavigateView={onNavigate}
          onOpenScoringRules={() => setActiveTab('scoring-rules')}
          onOpenTrustReview={() => setActiveTab('trust-score')}
        />
      )}
      {activeTab === 'earnings' && (
        <EarningsLedgerPanel
          uid={profile?.uid || 'staff-super_admin'}
          role={profile?.role || 'super_admin'}
          displayName={profile?.name || 'Super Admin'}
          mode="finance-admin"
        />
      )}
      {activeTab === 'scoring-rules' && <PointRulesManagerPanel />}
      {activeTab === 'trust-score' && <EditorialTrustReviewPanel />}
      {activeTab === 'governance' && (
        <MultiRoleGovernancePanel profile={profile} onActionLog={pushLog} />
      )}
      {activeTab === 'rights' && <AccountRightsPanel panelRole="super_admin" profile={profile} />}
    </RoleDashboardShell>
  );
};

export default SuperAdminConsole;
