import React, { useState, useEffect } from 'react';
import {
  PenTool,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Home,
  Send,
  Upload,
  Calendar,
  MapPin,
  UserCheck,
  Key,
  Check,
  Sparkles,
  RefreshCw,
  Video,
  Mic,
  BadgeAlert,
  FileCheck,
  Building2,
  LayoutDashboard,
  ShieldCheck,
  Megaphone
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { ROLE_LABELS, ROLE_SPECIFICATIONS, UserRole } from '../../types/user';
import { TrustScoreDashboardCard } from '../performance/trust/TrustScoreDashboardCard';
import { FranchiseOwnerSection } from '../performance/dashboards/FranchiseOwnerSection';
import { RoleDashboardShell, type DashboardNavItem } from '../dashboard/RoleDashboardShell';
import { AccountRightsPanel } from '../dashboard/AccountRightsPanel';
import { VigyapanPanel } from '../ads/VigyapanPanel';

interface SubmittedStory {
  id: string;
  title: string;
  category: string;
  location: string;
  content: string;
  authorName: string;
  authorRole: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'revision';
  revisionNote?: string;
  eyewitnessQuote?: string;
  pressReleaseRef?: string;
}

interface CorrespondentPortalPageProps {
  initialTab?: 'dashboard' | 'assigned' | 'submit' | 'my-news';
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
}

export const CorrespondentPortalPage: React.FC<CorrespondentPortalPageProps> = ({
  initialTab = 'dashboard',
  onBack,
  onNavigate,
}) => {
  const { currentUser, quickLoginRole } = useAuth();
  const { profile } = useUserProfile();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'assigned' | 'submit' | 'my-news' | 'trust-score' | 'franchise' | 'vigyapan' | 'rights'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Local simulated role toggle for quick testing
  const [activeDeskRole, setActiveDeskRole] = useState<'reporter' | 'correspondent'>(() => {
    return profile?.role === 'correspondent' ? 'correspondent' : 'reporter';
  });

  useEffect(() => {
    if (profile?.role === 'correspondent') {
      setActiveDeskRole('correspondent');
    } else if (profile?.role === 'reporter') {
      setActiveDeskRole('reporter');
    }
  }, [profile?.role]);

  const role: UserRole = activeDeskRole;
  const roleInfo = ROLE_LABELS[role] || ROLE_LABELS.reporter;
  const roleSpec = ROLE_SPECIFICATIONS[role] || ROLE_SPECIFICATIONS.reporter;

  // Form State
  const [headline, setHeadline] = useState('');
  const [category, setCategory] = useState(role === 'reporter' ? 'स्थानीय जिला समाचार' : 'राज्य ब्यूरो एवं नीतिगत');
  const [location, setLocation] = useState(role === 'reporter' ? 'भोपाल ग्रामीण (हुजूर तहसील)' : 'मध्य प्रदेश शासन वल्लभ भवन, भोपाल');
  const [content, setContent] = useState('');
  const [eyewitnessQuote, setEyewitnessQuote] = useState('');
  const [pressReleaseRef, setPressReleaseRef] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Submissions State
  const [submissions, setSubmissions] = useState<SubmittedStory[]>(() => {
    const raw = localStorage.getItem('vartenora_submitted_stories');
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    }
    // Default seed
    return [
      {
        id: 'sub-101',
        title: 'प्रदेश भर में नवीन ग्रामीण डिजिटल सेवा केंद्रों का विस्तार',
        category: 'विकास एवं जनसमस्या',
        location: 'जबलपुर, म.प्र.',
        content: 'ग्रामीण क्षेत्रों में शासन की कल्याणकारी योजनाओं को त्वरित गति से आमजन तक पहुंचाने हेतु विशेष डिजिटल केंद्र प्रारंभ किए गए हैं।',
        authorName: 'क्षेत्रीय संवाददाता',
        authorRole: 'जिला संवाददाता (District Reporter)',
        submittedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        status: 'approved',
        eyewitnessQuote: 'ग्राम सरपंच: "डिजिटल केंद्र खुलने से ग्रामीणों को 20 किमी दूर तहसील नहीं जाना पड़ेगा।"',
      },
      {
        id: 'sub-102',
        title: 'राज्य कैबिनेट बैठक: नई औद्योगिक प्रोत्साहन नीति 2026 को मिली हरी झंडी',
        category: 'राज्य ब्यूरो',
        location: 'मंत्रालय, भोपाल',
        content: 'मुख्यमंत्री की अध्यक्षता में संपन्न कैबिनेट बैठक में नवीन सूक्ष्म एवं मध्यम उद्योगों को विशेष विद्युत सब्सिडी देने का प्रस्ताव पारित हुआ।',
        authorName: 'वरिष्ठ विशेष संवाददाता',
        authorRole: 'राज्य ब्यूरो प्रमुख (State Bureau Head)',
        submittedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
        status: 'pending',
        pressReleaseRef: 'Cabinet-PR-2026/04/89',
      },
    ];
  });

  const saveSubmissions = (newItems: SubmittedStory[]) => {
    setSubmissions(newItems);
    localStorage.setItem('vartenora_submitted_stories', JSON.stringify(newItems));
  };

  const handleSubmitStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !content.trim()) return;

    const newStory: SubmittedStory = {
      id: `sub-${Date.now()}`,
      title: headline.trim(),
      category,
      location: location.trim(),
      content: content.trim(),
      authorName: profile?.name || currentUser?.displayName || (role === 'reporter' ? 'फील्ड रिपोर्टर' : 'विशेष संवाददाता'),
      authorRole: roleSpec.titleHi,
      submittedAt: new Date().toISOString(),
      status: 'pending',
      eyewitnessQuote: eyewitnessQuote.trim() || undefined,
      pressReleaseRef: pressReleaseRef.trim() || undefined,
    };

    const updated = [newStory, ...submissions];
    saveSubmissions(updated);
    setSubmitSuccess(true);
    setHeadline('');
    setContent('');
    setEyewitnessQuote('');
    setPressReleaseRef('');

    setTimeout(() => {
      setSubmitSuccess(false);
      setActiveTab('my-news');
    }, 1500);
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  const revisionCount = submissions.filter((s) => s.status === 'revision').length;

  const bureauNavItems: DashboardNavItem[] = [
    { id: 'dashboard', label: 'ब्यूरो अवलोकन (Overview)', icon: LayoutDashboard },
    { id: 'submit', label: 'प्राथमिकता खबर भेजें', icon: Send },
    { id: 'my-news', label: 'मेरी प्रस्तुतियां', icon: FileText, count: submissions.length },
    { id: 'assigned', label: 'खोजी असाइनमेंट्स', icon: Calendar },
    { id: 'franchise', label: 'ब्यूरो एवं फ्रेंचाइज़ी', icon: Building2 },
    { id: 'vigyapan', label: 'विज्ञापन व कमीशन', icon: Megaphone },
    { id: 'trust-score', label: 'ट्रस्ट स्कोर', icon: FileCheck },
    { id: 'rights', label: 'खाता व अधिकार', icon: ShieldCheck },
  ];

  return (
    <RoleDashboardShell
      panelRole="correspondent"
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as typeof activeTab)}
      navItems={bureauNavItems}
      onBack={onBack}
      onNavigate={onNavigate}
      headerActions={
        <button
          type="button"
          onClick={() => setActiveTab('submit')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          <span>File Priority Beat</span>
        </button>
      }
    >
      {/* Correspondent Bureau Summary Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <p className="text-xs font-bold text-indigo-700">
          विशेष संवाददाता ब्यूरो · Level 40
        </p>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          {profile?.name || currentUser?.displayName || 'वरिष्ठ विशेष संवाददाता'}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {profile?.email || currentUser?.email || 'Bureau Desk'} · राज्य ब्यूरो, खोजी रिपोर्टिंग एवं फ्रेंचाइज़ी संचालन
        </p>
      </div>

      {/* Content based on tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">समीक्षाधीन समाचार</span>
              <p className="mt-2 text-2xl font-bold text-amber-600">{pendingCount}</p>
              <p className="mt-0.5 text-xs text-slate-400">संपादकीय डेस्क समीक्षा में</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">प्रकाशित लेख</span>
              <p className="mt-2 text-2xl font-bold text-emerald-600">{approvedCount}</p>
              <p className="mt-0.5 text-xs text-slate-400">पोर्टल पर लाइव प्रकाशित</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">संशोधन अपेक्षित</span>
              <p className="mt-2 text-2xl font-bold text-rose-600">{revisionCount}</p>
              <p className="mt-0.5 text-xs text-slate-400">सुधार हेतु वापस</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">अभिगम एवं साख स्तर</span>
              <p className="mt-2 text-sm font-bold text-slate-900">{roleSpec.titleHi}</p>
              <p className="mt-0.5 text-xs text-emerald-600 font-semibold">
                {role === 'reporter' ? 'Reporter access Active' : 'Correspondent access Active'}
              </p>
            </div>
          </div>

          {/* Role Special Rights Card */}
          <div className={`rounded-xl border p-5 shadow-xs ${
            role === 'reporter' ? 'border-sky-200 bg-sky-50/40' : 'border-blue-200 bg-blue-50/40'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              <Key className="h-4 w-4 text-blue-700" />
              <h2 className="text-sm font-bold text-slate-900">
                आपके पद के विशेष अधिकार ({roleSpec.titleHi} • {role === 'reporter' ? 'Reporter Access' : 'Correspondent Access'})
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {roleSpec.specialRights.map((right, idx) => (
                <div key={idx} className="p-3 bg-white rounded-lg border border-slate-200 flex items-start gap-2 shadow-2xs">
                  <Check className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900">{right.title}</span>
                    <p className="text-slate-600 text-[11px] mt-0.5">{right.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Action Button */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {role === 'reporter' ? 'स्थानीय या ब्रेकिंग स्टोरी भेजें' : 'ब्यूरो विशेष अथवा खोजी समाचार भेजें'}
              </h3>
              <p className="text-xs text-slate-500">
                सीधे मुख्य संपादक समीक्षा कतार (Editorial Review Queue) में प्रेषित होगा
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              समाचार सबमिट करें →
            </button>
          </div>
        </div>
      )}

      {/* Tab: Submit News */}
      {activeTab === 'submit' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs max-w-3xl">
          <div className="border-b border-slate-100 pb-4 mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {role === 'reporter' ? 'क्षेत्रीय समाचार सबमिशन फॉर्म' : 'विशेष संवाददाता एवं ब्यूरो स्टोरी फॉर्म'}
              </h2>
              <p className="text-xs text-slate-500">
                सटीक तथ्य, प्रत्यक्षदर्शी साक्ष्य और निष्पक्ष विवरण दर्ज करें
              </p>
            </div>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
              role === 'reporter' ? 'bg-sky-100 text-sky-800' : 'bg-blue-100 text-blue-800'
            }`}>
              {role === 'reporter' ? 'Reporter Access' : 'Correspondent Access'}
            </span>
          </div>

          {submitSuccess && (
            <div className="mb-6 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">समाचार सफलतापूर्वक संपादकीय डेस्क को प्रेषित किया गया!</p>
                <p className="text-emerald-700 text-[11px]">मुख्य संपादक द्वारा समीक्षा उपरांत यह पोर्टल पर लाइव हो जाएगा।</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmitStory} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                समाचार शीर्षक (Headline) *
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={role === 'reporter' ? 'उदा. सीहोर में भारी ओलावृष्टि से गेहूं की फसल को नुकसान, प्रशासन ने शुरू किया सर्वे' : 'उदा. राज्य बजट 2026: स्वास्थ्य और शिक्षा क्षेत्र में 18% अधिक बजट का प्रावधान'}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  श्रेणी (Category)
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 bg-white focus:border-red-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="स्थानीय जिला समाचार">स्थानीय जिला समाचार (District News)</option>
                  <option value="प्रादेशिक (State)">प्रादेशिक (State)</option>
                  <option value="राजनीति एवं शासन">राजनीति एवं शासन (Politics & Governance)</option>
                  <option value="विकास एवं जनसमस्या">विकास एवं जनसमस्या (Public Issues)</option>
                  <option value="अपराध एवं पुलिस">अपराध एवं पुलिस (Crime & Police)</option>
                  <option value="कृषि एवं ग्रामीण">कृषि एवं ग्रामीण (Agriculture)</option>
                  <option value="राज्य ब्यूरो एवं नीतिगत">राज्य ब्यूरो एवं नीतिगत (Bureau & Policy)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  स्थान (Location / District) *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="उदा. भोपाल / इंदौर / ग्वालियर / रीवा"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Role-Specific Field 1: Reporter -> Eyewitness Quotes */}
            {role === 'reporter' && (
              <div>
                <label className="block font-bold text-sky-900 mb-1">
                  📹 स्थानीय प्रत्यक्षदर्शी / अधिकारी बयान (Eyewitness / Officer Statement)
                </label>
                <input
                  type="text"
                  value={eyewitnessQuote}
                  onChange={(e) => setEyewitnessQuote(e.target.value)}
                  placeholder='उदा. तहसीलदार: "सर्वे दल गठित कर दिए गए हैं और 48 घंटे में रिपोर्ट तैयार होगी।"'
                  className="w-full rounded-lg border border-sky-200 bg-sky-50/40 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-hidden"
                />
              </div>
            )}

            {/* Role-Specific Field 2: Correspondent -> Press Release Reference */}
            {role === 'correspondent' && (
              <div>
                <label className="block font-bold text-blue-900 mb-1">
                  🎙️ आधिकारिक प्रेस विज्ञप्ति संदर्भ / मंत्रालय आदेश संख्या (Official Release Ref)
                </label>
                <input
                  type="text"
                  value={pressReleaseRef}
                  onChange={(e) => setPressReleaseRef(e.target.value)}
                  placeholder="उदा. सामान्य प्रशासन विभाग (GAD) आदेश क्र. F-12/2026/08"
                  className="w-full rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                विस्तृत समाचार विवरण (Full Story Content) *
              </label>
              <textarea
                required
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="समाचार का सम्पूर्ण विवरण यहां लिखें... कौन, कब, कहाँ, क्या और क्यों का समावेश अनिवार्य है।"
                className="w-full rounded-lg border border-slate-200 p-3 text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-hidden leading-relaxed"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setHeadline('');
                  setContent('');
                  setEyewitnessQuote('');
                  setPressReleaseRef('');
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold transition-colors cursor-pointer"
              >
                साफ़ करें
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-6 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>संपादक को भेजें (Send to Editor)</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab: My News Submissions */}
      {activeTab === 'my-news' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">मेरी भेजी गई प्रस्तुतियां (Submission Queue)</h2>
              <p className="text-xs text-slate-500">
                आपके द्वारा मुख्य संपादक को भेजी गई खबरें एवं उनकी स्वीकृति स्थिति
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
              कुल {submissions.length} प्रस्तुतियां
            </span>
          </div>

          <div className="space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {sub.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      📍 {sub.location}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      • {new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {sub.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2">
                    {sub.content}
                  </p>

                  {sub.eyewitnessQuote && (
                    <p className="text-[11px] text-sky-800 italic bg-sky-50 p-1.5 rounded">
                      {sub.eyewitnessQuote}
                    </p>
                  )}
                  {sub.pressReleaseRef && (
                    <p className="text-[11px] text-blue-800 bg-blue-50 p-1.5 rounded font-mono">
                      संदर्भ: {sub.pressReleaseRef}
                    </p>
                  )}
                  {sub.revisionNote && (
                    <p className="text-[11px] text-rose-800 bg-rose-50 p-1.5 rounded">
                      संपादकीय टिप्पणी: {sub.revisionNote}
                    </p>
                  )}
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {sub.status === 'pending' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                      <Clock className="h-3.5 w-3.5 text-amber-600 animate-spin" />
                      <span>समीक्षाधीन (Pending)</span>
                    </span>
                  )}
                  {sub.status === 'approved' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      <span>लाइव स्वीकृत (Approved)</span>
                    </span>
                  )}
                  {sub.status === 'revision' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 border border-rose-200">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                      <span>संशोधन अपेक्षित (Revision)</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Assigned News */}
      {activeTab === 'assigned' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">न्यूजरूम असाइनमेंट्स (Assigned Beats)</h2>
          <p className="text-xs text-slate-500 mb-4">
            संपादकीय डेस्क द्वारा आपकी बीट पर सौंपे गए विशिष्ट कवरेज कार्य
          </p>

          <div className="space-y-3">
            <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-200 text-blue-900">उच्च प्राथमिकता (High Priority)</span>
                <h4 className="text-sm font-bold text-slate-900 mt-1">
                  {role === 'reporter'
                    ? 'जिला कलेक्ट्रेट में जनसुनवाई के लंबित प्रकरणों पर विशेष ग्राउंड रिपोर्ट'
                    : 'राज्य बजट सत्र 2026: वित्त मंत्री की प्रेस ब्रीफिंग का लाइव कवरेज'}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">समय सीमा: आज शाम 5:00 बजे तक विस्तृत ड्राफ्ट भेजें</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('submit')}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-2xs self-start sm:self-auto"
              >
                रिपोर्ट तैयार करें →
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'trust-score' && <TrustScoreDashboardCard />}
      {activeTab === 'franchise' && (
        <FranchiseOwnerSection onNavigateView={(view) => onNavigate(view)} />
      )}
      {activeTab === 'vigyapan' && (
        <VigyapanPanel
          profile={profile}
          mode="bureau"
          onOpenClassifieds={() => onNavigate('classifieds')}
        />
      )}
      {activeTab === 'rights' && <AccountRightsPanel panelRole="correspondent" profile={profile} />}
    </RoleDashboardShell>
  );
};

export default CorrespondentPortalPage;
