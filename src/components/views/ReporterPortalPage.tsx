import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Home,
  PenTool,
  Send,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  CreditCard,
  Download,
  Phone,
  ShieldAlert,
  Sparkles,
  RefreshCw,
  Video,
  Mic,
  Calendar,
  DollarSign,
  Eye,
  Camera,
  FileCheck,
  UserCheck,
  ExternalLink,
  ChevronRight,
  Printer,
  Trophy,
  LayoutDashboard,
  ShieldCheck,
  Megaphone
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { ROLE_LABELS, ROLE_SPECIFICATIONS } from '../../types/user';
import { VartenoraLogo } from '../common/VartenoraLogo';
import { INDIAN_STATES_CONFIG, getStateName } from '../../data/indiaStates';
import { useLanguage } from '../../context/LanguageContext';
import { TrustScoreDashboardCard } from '../performance/trust/TrustScoreDashboardCard';
import { ReporterPerformanceSection } from '../performance/dashboards/ReporterPerformanceSection';
import { RoleDashboardShell, type DashboardNavItem } from '../dashboard/RoleDashboardShell';
import { AccountRightsPanel } from '../dashboard/AccountRightsPanel';
import { VigyapanPanel } from '../ads/VigyapanPanel';
import { PressIdCard, PressCardDesignShowcase } from '../dashboard/PressIdCard';
import { AiNewsroomAssistantPanel } from '../editorial/AiNewsroomAssistantPanel';

interface ReporterStory {
  id: string;
  title: string;
  category: string;
  location: string;
  taluka: string;
  content: string;
  eyewitnessQuote?: string;
  officialSource?: string;
  urgency: 'normal' | 'priority' | 'breaking';
  submittedAt: string;
  status: 'pending' | 'approved' | 'revision';
  revisionNote?: string;
  viewsCount?: number;
}

interface ReporterPortalPageProps {
  initialTab?: 'dashboard' | 'submit' | 'my-news' | 'press-id' | 'assignments' | 'safety';
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
}

export const ReporterPortalPage: React.FC<ReporterPortalPageProps> = ({
  initialTab = 'dashboard',
  onBack,
  onNavigate,
}) => {
  const { currentUser, quickLoginRole } = useAuth();
  const { profile } = useUserProfile();
  const { currentLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'submit' | 'my-news' | 'press-id' | 'assignments' | 'safety' | 'trust-score' | 'performance' | 'vigyapan' | 'rights'>(initialTab);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const role = 'reporter';
  const roleInfo = ROLE_LABELS.reporter;
  const roleSpec = ROLE_SPECIFICATIONS.reporter;

  // Form State
  const [headline, setHeadline] = useState('');
  const [category, setCategory] = useState('स्थानीय जिला समाचार');
  const [stateId, setStateId] = useState('madhya-pradesh');
  const [district, setDistrict] = useState('भोपाल');
  const [taluka, setTaluka] = useState('हुजूर तहसील');
  const [urgency, setUrgency] = useState<'normal' | 'priority' | 'breaking'>('normal');
  const [content, setContent] = useState('');
  const [eyewitnessQuote, setEyewitnessQuote] = useState('');
  const [officialSource, setOfficialSource] = useState('');
  const [gpsTagEnabled, setGpsTagEnabled] = useState(true);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Submissions State
  const [submissions, setSubmissions] = useState<ReporterStory[]>(() => {
    const raw = localStorage.getItem('vartenora_reporter_stories');
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    }
    return [
      {
        id: 'rep-101',
        title: 'हुजूर तहसील में नई नहर परियोजना का निर्माण कार्य शुरू, 25 गांवों को मिलेगा सिंचाई का पानी',
        category: 'विकास एवं कृषि',
        location: 'भोपाल, मध्य प्रदेश',
        taluka: 'हुजूर तहसील',
        content: 'स्थानीय जल संसाधन विभाग द्वारा बहुप्रतीक्षित नहर लाइन का कार्य आज विधिवत भूमिपूजन के साथ प्रारंभ किया गया। इससे क्षेत्रीय किसानों की फसल उपज में 40% वृद्धि का अनुमान है।',
        eyewitnessQuote: '"वर्षों से पानी की किल्लत थी, नहर बनने से हमारी दोहरी फसल संभव हो सकेगी।" - रामेश्वर पाटीदार, किसान',
        officialSource: 'कार्यपालन यंत्री, जल संसाधन संभाग, भोपाल',
        urgency: 'priority',
        submittedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        status: 'approved',
        viewsCount: 14200,
      },
      {
        id: 'rep-102',
        title: 'बैरसिया रोड पर भारी बारिश के बाद जलभराव, लोक निर्माण विभाग ने तैनात की पंपिंग टीमें',
        category: 'स्थानीय जनसमस्या',
        location: 'भोपाल, मध्य प्रदेश',
        taluka: 'बैरसिया',
        content: 'सड़क के निचले हिस्से में पानी भरने से सुबह यातायात बाधित हुआ। प्रशासन ने त्वरित कार्रवाई करते हुए पानी निकासी प्रारंभ की।',
        eyewitnessQuote: 'दुकानदारों ने बताया कि ड्रेनेज जाम होने के कारण हर बारिश में यही स्थिति बनती है।',
        officialSource: 'सहायक यंत्री, नगर पालिका परिषद',
        urgency: 'breaking',
        submittedAt: new Date(Date.now() - 3600000 * 8).toISOString(),
        status: 'pending',
        viewsCount: 3800,
      },
      {
        id: 'rep-103',
        title: 'सामुदायिक स्वास्थ्य केंद्र में आधुनिक डिजिटल एक्स-रे मशीन स्थापित',
        category: 'स्वास्थ्य एवं कल्याण',
        location: 'भोपाल, मध्य प्रदेश',
        taluka: 'हुजूर तहसील',
        content: 'ग्रामीण मरीजों को अब जिला अस्पताल जाने की आवश्यकता नहीं होगी। सभी जांचें स्थानीय स्तर पर निःशुल्क उपलब्ध कराई जाएंगी।',
        officialSource: 'मुख्य चिकित्सा एवं स्वास्थ्य अधिकारी (CMHO)',
        urgency: 'normal',
        submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        status: 'revision',
        revisionNote: 'कृपया स्थानीय एसडीएम या विधायक का उद्घाटन संबंधी बयान एवं मशीन की स्पष्ट फोटोग्राफ संलग्न करें।',
        viewsCount: 890,
      },
    ];
  });

  const handleSubmitStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !content.trim()) return;

    const newStory: ReporterStory = {
      id: `rep-${Date.now()}`,
      title: headline.trim(),
      category,
      location: `${district}, ${getStateName(stateId, currentLanguage)}`,
      taluka,
      content: content.trim(),
      eyewitnessQuote: eyewitnessQuote.trim() || undefined,
      officialSource: officialSource.trim() || undefined,
      urgency,
      submittedAt: new Date().toISOString(),
      status: 'pending',
      viewsCount: 0,
    };

    const updated = [newStory, ...submissions];
    setSubmissions(updated);
    localStorage.setItem('vartenora_reporter_stories', JSON.stringify(updated));

    // Also dispatch to main review queue
    const rawMain = localStorage.getItem('vartenora_submitted_stories');
    let mainList: any[] = [];
    if (rawMain) {
      try {
        const parsed = JSON.parse(rawMain);
        if (Array.isArray(parsed)) mainList = parsed;
      } catch {
        mainList = [];
      }
    }
    mainList.unshift({
      id: newStory.id,
      title: newStory.title,
      category: newStory.category,
      location: newStory.location,
      content: newStory.content,
      authorName: profile?.name || currentUser?.displayName || 'फील्ड रिपोर्टर',
      authorRole: 'संवाददाता / रिपोर्टर',
      submittedAt: newStory.submittedAt,
      status: 'pending',
      eyewitnessQuote: newStory.eyewitnessQuote,
      pressReleaseRef: newStory.officialSource,
    });
    localStorage.setItem('vartenora_submitted_stories', JSON.stringify(mainList));

    setSubmitSuccess(true);
    setHeadline('');
    setContent('');
    setEyewitnessQuote('');
    setOfficialSource('');

    setTimeout(() => {
      setSubmitSuccess(false);
      setActiveTab('my-news');
    }, 1200);
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  const revisionCount = submissions.filter((s) => s.status === 'revision').length;
  const totalViews = submissions.reduce((sum, s) => sum + (s.viewsCount || 0), 0);

  const reporterNavItems: DashboardNavItem[] = [
    { id: 'dashboard', label: 'फील्ड अवलोकन (Overview)', icon: LayoutDashboard },
    { id: 'submit', label: 'खबर भेजें (Dispatch)', icon: Send },
    { id: 'my-news', label: 'मेरी खबरें', icon: FileText, count: submissions.length },
    { id: 'assignments', label: 'असाइनमेंट', icon: Calendar },
    { id: 'press-id', label: 'डिजिटल प्रेस आईडी', icon: CreditCard },
    { id: 'performance', label: 'प्रदर्शन एवं रैंक', icon: Trophy },
    { id: 'vigyapan', label: 'विज्ञापन व कमीशन', icon: Megaphone },
    { id: 'trust-score', label: 'ट्रस्ट स्कोर', icon: FileCheck },
    { id: 'safety', label: 'सुरक्षा व हेल्पलाइन', icon: ShieldAlert },
    { id: 'rights', label: 'खाता व अधिकार', icon: ShieldCheck },
  ];

  return (
    <RoleDashboardShell
      panelRole="reporter"
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as typeof activeTab)}
      navItems={reporterNavItems}
      onBack={onBack}
      onNavigate={onNavigate}
      headerActions={
        <button
          type="button"
          onClick={() => setActiveTab('submit')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          <span>New Dispatch</span>
        </button>
      }
    >
      {/* Reporter Header & Live KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold text-sky-700">
              फील्ड रिपोर्टर डेस्क · Press ID VN-REP-2026-089
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {profile?.name || currentUser?.displayName || 'फील्ड रिपोर्टर'}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {profile?.email || currentUser?.email || 'Authorized Field Desk'} · {profile?.assignedDistrictId || 'जिला बीट'} · Level 30
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('press-id')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <CreditCard className="h-3.5 w-3.5 text-sky-700" />
              <span>Press ID</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('entrepreneur', { tab: 'wishes' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 px-3 py-2 text-xs font-semibold cursor-pointer"
            >
              <span>विज्ञापन व कमाई</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="py-2 pr-4">
            <span className="text-xs text-slate-500">Total Filed</span>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{submissions.length}</div>
          </div>
          <div className="py-2 sm:px-4">
            <span className="text-xs text-slate-500">Approved &amp; Live</span>
            <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">{approvedCount}</div>
          </div>
          <div className="py-2 sm:px-4">
            <span className="text-xs text-slate-500">Pending Review</span>
            <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-0.5">{pendingCount}</div>
          </div>
          <div className="py-2 sm:px-4">
            <span className="text-xs text-slate-500">Revisions</span>
            <div className="font-mono text-2xl font-bold text-rose-700 tabular-nums mt-0.5">{revisionCount}</div>
          </div>
          <div className="py-2 sm:pl-4 col-span-2 sm:col-span-1">
            <span className="text-xs text-slate-500">Total Views</span>
            <div className="font-mono text-2xl font-bold text-sky-700 tabular-nums mt-0.5">{totalViews.toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      {/* TAB CONTENT 1: DASHBOARD OVERVIEW */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Urgent Directive from Newsroom */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 text-amber-950 shadow-2xs">
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm">मुख्य संपादक का आज का संपादकीय निर्देश (Editorial Beat Directive)</h3>
                <p className="text-xs mt-1 text-amber-900 leading-relaxed">
                  "सभी जिला एवं तहसील संवाददाताओं को सूचित किया जाता है कि आगामी बजट सत्र एवं ग्रामीण विकास योजनाओं के क्रियान्वयन पर विशेष जमीनी रिपोर्ट्स प्रेषित करें। प्रत्यक्षदर्शियों व हितग्राहियों के स्पष्ट बयान एवं उच्च गुणवत्ता वाले फोटो अवश्य संलग्न करें।"
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-amber-800 font-semibold">
                  <span>जारीकर्ता: मुख्य संपादक डेस्क, भोपाल</span>
                  <span>•</span>
                  <span>आज प्रातः 08:30 बजे</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Left 2 Cols: Recent Filings & Live Status */}
            <div className="xl:col-span-2 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-sky-600" />
                    <span>हालिया ग्राउंड प्रस्तुतियां (Recent Dispatches)</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('my-news')}
                    className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                  >
                    सभी देखें ({submissions.length}) →
                  </button>
                </div>

                <div className="space-y-3">
                  {submissions.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-100 p-4 hover:border-slate-300 hover:bg-slate-50/50 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                              {item.category}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              {item.location} • {item.taluka}
                            </span>
                            {item.urgency === 'breaking' && (
                              <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 animate-pulse">
                                ब्रेकिंग अलर्ट ⚡
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm mt-1.5 leading-snug">
                            {item.title}
                          </h4>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            item.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.status === 'revision'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.status === 'approved'
                            ? 'स्वीकृत व लाइव ✓'
                            : item.status === 'revision'
                            ? 'सुधार आवश्यक ⚠️'
                            : 'समीक्षाधीन ⏳'}
                        </span>
                      </div>

                      {item.revisionNote && item.status === 'revision' && (
                        <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-900">
                          <p className="font-bold">संपादक का फीडबैक:</p>
                          <p className="mt-0.5">{item.revisionNote}</p>
                          <button
                            type="button"
                            onClick={() => {
                              setHeadline(item.title);
                              setContent(item.content);
                              setActiveTab('submit');
                            }}
                            className="mt-2 inline-flex items-center gap-1 font-bold text-rose-700 hover:underline cursor-pointer"
                          >
                            सुधारें और पुनः भेजें →
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Monthly Honorarium & Performance Ledger */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2 mb-3">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  <span>मानदेय एवं प्रोत्साहन राशि विवरण (Honorarium Breakdown)</span>
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                        <th className="p-2.5">मद (Component)</th>
                        <th className="p-2.5">मात्रा (Units)</th>
                        <th className="p-2.5">दर (Rate)</th>
                        <th className="p-2.5 text-right">कुल राशि (Amount)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      <tr>
                        <td className="p-2.5 font-semibold text-slate-800">मासिक आधारभूत रिटेनर (Fixed Retainer)</td>
                        <td className="p-2.5">1 माह</td>
                        <td className="p-2.5">₹18,000</td>
                        <td className="p-2.5 text-right font-bold text-slate-900">₹18,000</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-semibold text-slate-800">स्वीकृत ग्राउंड स्टोरीज इंसेंटिव (Stories Bonus)</td>
                        <td className="p-2.5">26 स्वीकृत खबरें</td>
                        <td className="p-2.5">₹200/खबर</td>
                        <td className="p-2.5 text-right font-bold text-emerald-700">+ ₹5,200</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-semibold text-slate-800">ताज़ा ब्रेकिंग अलर्ट बोनस (Breaking Flash)</td>
                        <td className="p-2.5">4 ब्रेकिंग</td>
                        <td className="p-2.5">₹400/अलर्ट</td>
                        <td className="p-2.5 text-right font-bold text-emerald-700">+ ₹1,600</td>
                      </tr>
                      <tr className="bg-slate-50 font-bold text-slate-900">
                        <td colSpan={3} className="p-2.5 text-right">कुल संकलित मानदेय (Total Net Honorarium):</td>
                        <td className="p-2.5 text-right text-sm text-purple-700">₹24,800</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  * मानदेय राशि प्रत्येक माह की 1 तारीख को पंजीकृत बैंक खाते (NEFT/IMPS) में हस्तांतरित की जाती है।
                </p>
              </div>
            </div>

            {/* Right Col: Press Badge & Quick Actions */}
            <div className="space-y-6">
              {/* Dynamic Role-Specific Mini Press Card Preview */}
              <PressIdCard
                profile={profile}
                mode="compact"
                onExpand={() => setActiveTab('press-id')}
              />

              {/* Field Equipment Checklist */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <Camera className="h-4 w-4 text-slate-600" />
                  <span>ग्राउंड रिपोर्टिंग चेकलिस्ट (Field Checklist)</span>
                </h3>
                <div className="space-y-2 text-xs text-slate-700">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-sky-600 focus:ring-0" />
                    <span>प्रेस पहचान पत्र (Physical Card) साथ रखें</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-sky-600 focus:ring-0" />
                    <span>मोबाइल कैमरा लेंस साफ व बैटरी 80%+</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-sky-600 focus:ring-0" />
                    <span>प्रत्यक्षदर्शी का नाम, पद व अनुमति नोट करें</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-sky-600 focus:ring-0" />
                    <span>घटनास्थल का सही स्थान/तहसील नाम सत्यापित करें</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-sky-600 focus:ring-0" />
                    <span>अपराध या विवाद में पुलिस/प्रशासन का वर्जन अवश्य लें</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: FIELD DISPATCH FORM */}
      {activeTab === 'submit' && (
        <div className="max-w-4xl mx-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Send className="h-5 w-5 text-sky-600" />
                <span>ग्राउंड स्टोरी सबमिशन (Field Story Dispatch Form)</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                सीधे संपादकीय समीक्षा डेस्क को भेजने के लिए नीचे दिए गए विवरण भरें।
              </p>
            </div>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">
              लाइव डेस्क इनपुट
            </span>
          </div>

          {submitSuccess && (
            <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">खबर सफलतापूर्वक संपादकीय डेस्क को प्रेषित कर दी गई है!</p>
                <p className="text-emerald-700 mt-0.5">मुख्य संपादक द्वारा समीक्षा के पश्चात यह पोर्टल पर लाइव हो जाएगी।</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmitStory} className="space-y-5 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                खबर का शीर्षक / हेडलाइन (Headline) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="उदा. हुजूर तहसील में नई जल प्रदाय योजना से 15 गांवों की पेयजल समस्या का समाधान"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">श्रेणी (Category)</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-hidden"
                >
                  <option value="स्थानीय जिला समाचार">स्थानीय जिला समाचार</option>
                  <option value="विकास एवं जनसमस्या">विकास एवं जनसमस्या</option>
                  <option value="अपराध एवं कानून व्यवस्था">अपराध एवं कानून व्यवस्था</option>
                  <option value="कृषि एवं ग्रामीण">कृषि एवं ग्रामीण</option>
                  <option value="स्वास्थ्य एवं शिक्षा">स्वास्थ्य एवं शिक्षा</option>
                  <option value="मौसम एवं प्राकृतिक आपदा">मौसम एवं प्राकृतिक आपदा</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">राज्य (State)</label>
                <select
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:outline-hidden"
                >
                  {INDIAN_STATES_CONFIG.map((st) => (
                    <option key={st.id} value={st.id}>
                      {getStateName(st, currentLanguage)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">जिला एवं तहसील (Taluka/District)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="जिला"
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-900"
                  />
                  <input
                    type="text"
                    value={taluka}
                    onChange={(e) => setTaluka(e.target.value)}
                    placeholder="तहसील"
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Urgency & GPS Tag Bar */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">प्राथमिकता स्तर (Urgency Level):</label>
                <div className="flex gap-2">
                  {[
                    { key: 'normal', label: 'सामान्य (Normal)', bg: 'border-slate-300' },
                    { key: 'priority', label: 'विशेष कवरेज (Priority)', bg: 'border-amber-400' },
                    { key: 'breaking', label: '⚡ ब्रेकिंग फ्लैश (Breaking)', bg: 'border-red-500 text-red-700' },
                  ].map((lvl) => (
                    <button
                      key={lvl.key}
                      type="button"
                      onClick={() => setUrgency(lvl.key as any)}
                      className={`flex-1 rounded-lg border px-2 py-1.5 text-center font-bold text-[11px] cursor-pointer transition-colors ${
                        urgency === lvl.key ? 'bg-sky-600 text-white border-sky-600 shadow-xs' : 'bg-white hover:bg-slate-100'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-red-500" />
                    <span>स्वचालित GPS निर्देशांक टैग (Location Geotag)</span>
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">23.2599° N, 77.4126° E (सत्यापित लोकेशन)</p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={gpsTagEnabled}
                    onChange={(e) => setGpsTagEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="h-5 w-9 rounded-full bg-slate-300 peer-checked:bg-emerald-600 after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-4"></div>
                </label>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                समाचार का विस्तृत विवरण (Ground Story Content) <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="घटना या विषय का संपूर्ण विवरण लिखें: क्या हुआ, कब हुआ, कहाँ हुआ, और स्थानीय लोगों पर इसका क्या प्रभाव पड़ रहा है..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed text-slate-900 focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  प्रत्यक्षदर्शी / नागरिक का बयान (Eyewitness Quote)
                </label>
                <input
                  type="text"
                  value={eyewitnessQuote}
                  onChange={(e) => setEyewitnessQuote(e.target.value)}
                  placeholder="उदा. 'सड़क पर 3 फीट पानी था, प्रशासन ने तुरंत मदद पहुंचाई' - श्यामलाल, निवासी"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  अधिकारी / पुलिस का आधिकारिक वर्जन (Official Statement)
                </label>
                <input
                  type="text"
                  value={officialSource}
                  onChange={(e) => setOfficialSource(e.target.value)}
                  placeholder="उदा. अनुविभागीय दंडाधिकारी (SDM), हुजूर"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            <AiNewsroomAssistantPanel
              uid={currentUser?.uid || profile?.uid || 'reporter-guest'}
              role={(profile?.role || 'reporter')}
              displayName={profile?.name || currentUser?.displayName || 'फील्ड रिपोर्टर'}
              title={headline}
              body={content}
              existingTitles={submissions.map((s) => s.title)}
              onApplyHeadline={(h) => setHeadline(h)}
            />

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-600 hover:bg-sky-700 px-6 py-2.5 text-xs font-bold text-white shadow-md cursor-pointer transition-all"
              >
                संपादकीय समीक्षा हेतु भेजें (Dispatch to Desk) →
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB CONTENT 3: MY SUBMISSIONS & STATUS */}
      {activeTab === 'my-news' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">मेरी प्रस्तुतियां एवं लाइव स्थिति (My News Submissions)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                आपके द्वारा प्रेषित खबरों का संपादकीय अनुमोदन व लाइव स्टेटस ट्रैकर।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 text-white px-3.5 py-2 text-xs font-bold hover:bg-sky-700 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>नई खबर भेजें</span>
            </button>
          </div>

          <div className="space-y-4">
            {submissions.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 p-5 hover:border-slate-300 transition-all bg-white"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {item.category}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-red-500" />
                        {item.location} ({item.taluka})
                      </span>
                      <span className="text-xs text-slate-400">
                        • {new Date(item.submittedAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 mt-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.content}
                    </p>

                    {(item.eyewitnessQuote || item.officialSource) && (
                      <div className="mt-2.5 flex flex-wrap gap-3 text-xs bg-slate-50 p-2 rounded-lg border border-slate-100">
                        {item.eyewitnessQuote && (
                          <span className="text-slate-700 italic">
                            <strong>कथन:</strong> {item.eyewitnessQuote}
                          </span>
                        )}
                        {item.officialSource && (
                          <span className="text-slate-700">
                            <strong>स्रोत:</strong> {item.officialSource}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        item.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : item.status === 'revision'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {item.status === 'approved'
                        ? 'स्वीकृत व लाइव ✓'
                        : item.status === 'revision'
                        ? 'सुधार आवश्यक ⚠️'
                        : 'समीक्षाधीन ⏳'}
                    </span>

                    {item.viewsCount ? (
                      <span className="text-xs font-bold text-sky-700 flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        {item.viewsCount.toLocaleString('en-IN')} व्यूज
                      </span>
                    ) : null}
                  </div>
                </div>

                {item.revisionNote && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-950">
                    <p className="font-bold flex items-center gap-1.5 text-rose-800">
                      <AlertTriangle className="h-4 w-4" />
                      <span>संपादकीय समीक्षा टिप्पणी (Editorial Revision Note):</span>
                    </p>
                    <p className="mt-1 pl-5 text-rose-900">{item.revisionNote}</p>
                    <div className="mt-2 pl-5">
                      <button
                        type="button"
                        onClick={() => {
                          setHeadline(item.title);
                          setContent(item.content);
                          setActiveTab('submit');
                        }}
                        className="rounded-lg bg-rose-700 text-white px-3 py-1 font-bold text-[11px] hover:bg-rose-800 cursor-pointer"
                      >
                        सुधार फॉर्म खोलें →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: OFFICIAL DIGITAL PRESS ID CARD */}
      {activeTab === 'press-id' && (
        <div className="max-w-3xl mx-auto space-y-10">
          <div className="text-center">
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900">
              वार्तेनोरा अधिकृत डिजिटल प्रेस पहचान पत्र
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl mx-auto">
              फील्ड रिपोर्टिंग, प्रशासनिक प्रेस कॉन्फ्रेंस एवं सत्यापन हेतु विश्वस्तरीय डिजिटल पहचान पत्र — आप अपनी फोटो सीधे अपलोड कर सकते हैं और कार्ड को पलटकर (Front/Back) देख व प्रिंट कर सकते हैं।
            </p>
          </div>

          <PressIdCard profile={profile} mode="full" />

          <div className="border-t border-slate-200 pt-8">
            <PressCardDesignShowcase activeRole={profile?.role} />
          </div>
        </div>
      )}

      {/* TAB CONTENT 5: NEWSROOM ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 mb-1">न्यूजरूम कार्य आवंटन (Desk Assignments)</h2>
          <p className="text-xs text-slate-500 mb-5">
            मुख्य संपादक एवं राज्य ब्यूरो द्वारा सौंपी गई विशेष जमीनी कवरेज प्राथमिकताएं।
          </p>

          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    उच्च प्राथमिकता • समयसीमा: आज शाम 5:00 बजे
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm mt-1.5">
                    तहसील मुख्यालय पर खाद वितरण केंद्र की जमीनी पड़ताल
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    किसानों की कतार, डीएपी व यूरिया खाद की उपलब्धता की वास्तविक स्थिति और टोकन व्यवस्था पर प्रत्यक्षदर्शी रिपोर्टिंग करें।
                  </p>
                  <p className="text-[11px] text-amber-800 font-semibold mt-2">
                    स्थान: कृषि उपज मंडी, बैरसिया रोड
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHeadline('खाद वितरण केंद्र की जमीनी पड़ताल: ');
                    setActiveTab('submit');
                  }}
                  className="shrink-0 rounded-xl bg-amber-600 text-white px-3.5 py-1.5 text-xs font-bold hover:bg-amber-700 cursor-pointer"
                >
                  कवरेज शुरू करें →
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    नियमित असाइनमेंट • समयसीमा: कल दोपहर 12:00 बजे
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm mt-1.5">
                    क्षेत्रीय प्राथमिक स्वास्थ्य केंद्र में आयुष्मान कार्ड हितग्राही फीडबैक
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    अस्पताल में निःशुल्क दवाओं की उपलब्धता एवं मरीजों के उपचार अनुभवों पर 3 प्रत्यक्षदर्शी बयान सहित रिपोर्ट।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHeadline('आयुष्मान आरोग्य केंद्र ग्राउंड रिपोर्ट: ');
                    setActiveTab('submit');
                  }}
                  className="shrink-0 rounded-xl border border-slate-300 text-slate-800 px-3.5 py-1.5 text-xs font-bold hover:bg-slate-100 cursor-pointer"
                >
                  स्वीकार करें →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 6: JOURNALIST SAFETY & LEGAL AID DIRECTORY */}
      {activeTab === 'safety' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5 text-rose-950">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm">24x7 पत्रकार कानूनी एवं सुरक्षा हेल्पलाइन (Field Emergency Protocol)</h3>
                <p className="text-xs text-rose-900 mt-1 leading-relaxed">
                  यदि फील्ड रिपोर्टिंग के दौरान किसी असामाजिक तत्व, दबाव अथवा प्रशासनिक बाधा का सामना करना पड़े, तो तुरंत वार्तेनोरा लीगल सेल एवं न्यूजरूम कंट्रोल रूम से संपर्क करें। वार्तेनोरा नेटवर्क अपने प्रत्येक फील्ड पत्रकार के विधिक अधिकारों की पूर्ण सुरक्षा हेतु प्रतिबद्ध है।
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h4 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                <Phone className="h-4 w-4 text-emerald-600" />
                <span>वार्तेनोरा आंतरिक सुरक्षा संपर्क (Internal Helpline)</span>
              </h4>
              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">न्यूजरूम आपातकालीन डेस्क:</span>
                  <strong className="text-slate-900">+91 98765 00010</strong>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">मुख्य कानूनी सलाहकार (Legal Cell):</span>
                  <strong className="text-slate-900">+91 98765 00011</strong>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">राज्य ब्यूरो प्रमुख (Direct Line):</span>
                  <strong className="text-slate-900">+91 98765 00004</strong>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h4 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-sky-600" />
                <span>प्रशासनिक व पुलिस मीडिया सेल डायरेक्टरी</span>
              </h4>
              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">पुलिस कंट्रोल रूम (Police Control):</span>
                  <strong className="text-slate-900">112 / 100</strong>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="font-semibold">जिला जनसंपर्क अधिकारी (PRO):</span>
                  <strong className="text-slate-900">0755-2550111</strong>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">प्रेस क्लब विधिक सहायता प्रकोष्ठ:</span>
                  <strong className="text-slate-900">0755-2660222</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'trust-score' && <TrustScoreDashboardCard />}
      {activeTab === 'performance' && (
        <ReporterPerformanceSection
          onNavigateView={(view) => onNavigate(view)}
          onOpenTrustTab={() => setActiveTab('trust-score')}
        />
      )}
      {activeTab === 'vigyapan' && (
        <VigyapanPanel
          profile={profile}
          mode="submitter"
          onOpenClassifieds={() => onNavigate('classifieds')}
        />
      )}
      {activeTab === 'rights' && <AccountRightsPanel panelRole="reporter" profile={profile} />}
    </RoleDashboardShell>
  );
};
