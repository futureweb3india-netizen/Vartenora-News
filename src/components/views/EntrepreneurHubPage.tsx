import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Home,
  MapPin,
  Printer,
  Share2,
  ThumbsUp,
  Briefcase,
  MessageSquare,
  AlertCircle,
  BookOpen,
  Calculator,
  Building2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { ALL_INDIAN_STATES, getStateName } from '../../data/indiaStates';
import ruralHeroImg from '../../assets/images/rural_entrepreneur_hero_1797863595149.jpg';
import {
  CASE_STUDIES,
  ENTREPRENEUR_STORAGE_KEYS,
  INITIAL_CIVIC_ISSUES,
  INITIAL_LOCAL_JOBS,
  INITIAL_WISHES_AND_ADS,
  REVENUE_STREAMS,
  WISH_AD_PACKAGES,
  calculateMonthlyProjection,
  formatINR,
  loadFromStorage,
  saveToStorage,
} from '../../data/entrepreneurData';
import {
  CivicIssue,
  CivicIssueCategory,
  CivicIssueStatus,
  EntrepreneurTab,
  LocalJobGig,
  PartnerStudio,
  WishAdType,
  WishAndAdItem,
} from '../../types/entrepreneur';
import { FreelancerPerformanceSection } from '../performance/dashboards/FreelancerPerformanceSection';

interface EntrepreneurHubPageProps {
  initialTab?: EntrepreneurTab;
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
}

const CIVIC_CATEGORIES: CivicIssueCategory[] = [
  'सड़क एवं परिवहन',
  'पेयजल एवं नल-जल',
  'बिजली एवं स्ट्रीट लाइट',
  'स्वास्थ्य एवं अस्पताल',
  'स्कूल एवं शिक्षा',
  'राशन एवं सरकारी योजना',
  'कृषि एवं सिंचाई',
  'सफाई एवं जल-निकासी',
];

const ISSUE_STATUS_META: Record<
  CivicIssueStatus,
  { label: string; textClass: string; next?: CivicIssueStatus; nextLabel?: string }
> = {
  reported: {
    label: 'दर्ज हुई',
    textClass: 'text-slate-700',
    next: 'verified',
    nextLabel: 'सत्यापित करें',
  },
  verified: {
    label: 'सत्यापित',
    textClass: 'text-sky-700',
    next: 'escalated',
    nextLabel: 'अधिकारी को भेजें',
  },
  escalated: {
    label: 'अधिकारी को भेजी गई',
    textClass: 'text-amber-700',
    next: 'resolved',
    nextLabel: 'हल हुआ चिह्नित करें',
  },
  resolved: {
    label: 'हल हुई',
    textClass: 'text-emerald-700',
  },
};

function formatDateHi(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('hi-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const EntrepreneurHubPage: React.FC<EntrepreneurHubPageProps> = ({
  initialTab = 'overview',
  onBack,
  onNavigate,
}) => {
  const { currentLanguage } = useLanguage();
  const [activeTab, setActiveTab] = useState<EntrepreneurTab>(initialTab);

  // Sync if parent switches deep-link tab
  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Persistent state across all entrepreneurship modules
  const [partnerStudio, setPartnerStudio] = useState<PartnerStudio | null>(() =>
    loadFromStorage<PartnerStudio | null>(ENTREPRENEUR_STORAGE_KEYS.partnerStudio, null)
  );
  const [issues, setIssues] = useState<CivicIssue[]>(() =>
    loadFromStorage<CivicIssue[]>(ENTREPRENEUR_STORAGE_KEYS.civicIssues, INITIAL_CIVIC_ISSUES)
  );
  const [wishes, setWishes] = useState<WishAndAdItem[]>(() =>
    loadFromStorage<WishAndAdItem[]>(ENTREPRENEUR_STORAGE_KEYS.wishesAndAds, INITIAL_WISHES_AND_ADS)
  );
  const [jobs, setJobs] = useState<LocalJobGig[]>(() =>
    loadFromStorage<LocalJobGig[]>(ENTREPRENEUR_STORAGE_KEYS.localJobs, INITIAL_LOCAL_JOBS)
  );

  // Toast notice (inline, no window.alert)
  const [notice, setNotice] = useState<string | null>(null);
  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // --- Income Calculator State ---
  const [calcStories, setCalcStories] = useState(18);
  const [calcViewsK, setCalcViewsK] = useState(45);
  const [calcAds, setCalcAds] = useState(8);
  const [calcWishes, setCalcWishes] = useState(16);
  const [calcEvents, setCalcEvents] = useState(2);

  const projection = useMemo(
    () =>
      calculateMonthlyProjection({
        stories: calcStories,
        viewsInThousands: calcViewsK,
        localAds: calcAds,
        wishes: calcWishes,
        events: calcEvents,
      }),
    [calcStories, calcViewsK, calcAds, calcWishes, calcEvents]
  );

  // --- Territory Claim Form State ---
  const [studioName, setStudioName] = useState(partnerStudio?.studioName || '');
  const [ownerName, setOwnerName] = useState(partnerStudio?.ownerName || '');
  const [ownerPhone, setOwnerPhone] = useState(partnerStudio?.phone || '');
  const [studioStateId, setStudioStateId] = useState(partnerStudio?.stateId || 'madhya-pradesh');
  const [studioDistrict, setStudioDistrict] = useState(partnerStudio?.district || 'भोपाल');
  const [blockOrPanchayat, setBlockOrPanchayat] = useState(partnerStudio?.blockOrPanchayat || '');
  const [territoryLevel, setTerritoryLevel] = useState<'panchayat' | 'block' | 'district'>(
    partnerStudio?.territoryLevel || 'panchayat'
  );
  const [focusArea, setFocusArea] = useState(
    partnerStudio?.focusArea || 'ग्राम पंचायत रिपोर्ट, जनसमस्या एवं स्थानीय विज्ञापन'
  );

  // --- Civic Issue Form & Filter State ---
  const [issueFilterState, setIssueFilterState] = useState<string>('all');
  const [issueFilterStatus, setIssueFilterStatus] = useState<string>('all');
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueCategory, setIssueCategory] = useState<CivicIssueCategory>('सड़क एवं परिवहन');
  const [issueStateId, setIssueStateId] = useState(partnerStudio?.stateId || 'madhya-pradesh');
  const [issueDistrict, setIssueDistrict] = useState(partnerStudio?.district || 'भोपाल');
  const [issuePanchayat, setIssuePanchayat] = useState('');
  const [issueReporter, setIssueReporter] = useState(partnerStudio?.ownerName || '');
  const [issueDesc, setIssueDesc] = useState('');
  const [issueUrgency, setIssueUrgency] = useState<'normal' | 'urgent'>('normal');

  // --- Wishes & Local Ads Form & Filter State ---
  const [wishFilterType, setWishFilterType] = useState<string>('all');
  const [showWishForm, setShowWishForm] = useState(false);
  const [wishType, setWishType] = useState<WishAdType>('wish');
  const [wishTitle, setWishTitle] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishSponsor, setWishSponsor] = useState('');
  const [wishPhone, setWishPhone] = useState('');
  const [wishStateId, setWishStateId] = useState(partnerStudio?.stateId || 'madhya-pradesh');
  const [wishDistrict, setWishDistrict] = useState(partnerStudio?.district || 'भोपाल');
  const [wishPanchayat, setWishPanchayat] = useState('');

  // --- Jobs Form & Filter State ---
  const [jobKindFilter, setJobKindFilter] = useState<'all' | 'media-gig' | 'local-job'>('all');
  const [jobStateFilter, setJobStateFilter] = useState<string>('all');
  const [showJobForm, setShowJobForm] = useState(false);
  const [jobKind, setJobKind] = useState<'media-gig' | 'local-job'>('local-job');
  const [jobTitle, setJobTitle] = useState('');
  const [jobOrg, setJobOrg] = useState('');
  const [jobStateId, setJobStateId] = useState(partnerStudio?.stateId || 'madhya-pradesh');
  const [jobDistrict, setJobDistrict] = useState(partnerStudio?.district || 'भोपाल');
  const [jobLocationDetail, setJobLocationDetail] = useState('');
  const [jobCompensation, setJobCompensation] = useState('');
  const [jobSchedule, setJobSchedule] = useState('');
  const [jobContact, setJobContact] = useState('');
  const [jobDesc, setJobDesc] = useState('');

  // Image fallback tracker
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const markImageBroken = (id: string) =>
    setBrokenImages((prev) => ({ ...prev, [id]: true }));

  // Partner commission totals from booked wishes & local ads
  const partnerBookedWishes = useMemo(
    () =>
      partnerStudio
        ? wishes.filter((w) => w.bookedByPartner === partnerStudio.studioName)
        : [],
    [wishes, partnerStudio]
  );

  const totalPartnerCommission = useMemo(
    () => wishes.reduce((acc, w) => acc + w.partnerCommissionAmount, 0),
    [wishes]
  );

  const myBookedCommission = useMemo(
    () => partnerBookedWishes.reduce((acc, w) => acc + w.partnerCommissionAmount, 0),
    [partnerBookedWishes]
  );

  const filteredIssues = useMemo(
    () =>
      issues.filter((i) => {
        if (issueFilterState !== 'all' && i.stateId !== issueFilterState) return false;
        if (issueFilterStatus !== 'all' && i.status !== issueFilterStatus) return false;
        return true;
      }),
    [issues, issueFilterState, issueFilterStatus]
  );

  const filteredWishes = useMemo(
    () => wishes.filter((w) => (wishFilterType === 'all' ? true : w.type === wishFilterType)),
    [wishes, wishFilterType]
  );

  const filteredJobs = useMemo(
    () =>
      jobs.filter((j) => {
        if (jobKindFilter !== 'all' && j.kind !== jobKindFilter) return false;
        if (jobStateFilter !== 'all' && j.stateId !== jobStateFilter) return false;
        return true;
      }),
    [jobs, jobKindFilter, jobStateFilter]
  );

  // Handlers
  const handleClaimTerritory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studioName.trim() || !ownerName.trim() || !blockOrPanchayat.trim()) return;

    const codePrefix = studioStateId.slice(0, 2).toUpperCase();
    const numeric = String(Math.floor(1000 + Math.random() * 9000));
    const newStudio: PartnerStudio = {
      studioId: partnerStudio?.studioId || `VN-ENT-${codePrefix}-${numeric}`,
      studioName: studioName.trim(),
      ownerName: ownerName.trim(),
      phone: ownerPhone.trim() || 'पंजीकरण उपरांत सत्यापित',
      stateId: studioStateId,
      district: studioDistrict.trim() || 'जिला मुख्यालय',
      blockOrPanchayat: blockOrPanchayat.trim(),
      territoryLevel,
      focusArea: focusArea.trim(),
      joinedAt: partnerStudio?.joinedAt || new Date().toISOString(),
      storyTarget: calcStories,
      adTarget: calcAds,
      wishTarget: calcWishes,
    };

    setPartnerStudio(newStudio);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.partnerStudio, newStudio);
    showNotice(`बधाई! आपका लोकल मीडिया स्टूडियो "${newStudio.studioName}" (${newStudio.studioId}) सक्रिय हो गया है।`);
  };

  const handleSubmitIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim() || !issueDesc.trim() || !issuePanchayat.trim()) return;

    const created: CivicIssue = {
      id: `issue-${Date.now()}`,
      title: issueTitle.trim(),
      category: issueCategory,
      stateId: issueStateId,
      district: issueDistrict.trim() || 'जिला मुख्यालय',
      gramPanchayat: issuePanchayat.trim(),
      description: issueDesc.trim(),
      reporterName: issueReporter.trim() || partnerStudio?.ownerName || 'नागरिक रिपोर्टर',
      urgency: issueUrgency,
      status: 'reported',
      supportCount: 1,
      supportedByUser: true,
      createdAt: new Date().toISOString(),
    };

    const updated = [created, ...issues];
    setIssues(updated);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.civicIssues, updated);
    setIssueTitle('');
    setIssueDesc('');
    setIssuePanchayat('');
    setShowIssueForm(false);
    showNotice('जनसमस्या सफलतापूर्वक दर्ज हो गई है और ग्राम पंचायत बोर्ड पर लाइव दिख रही है।');
  };

  const handleSupportIssue = (id: string) => {
    const updated = issues.map((item) => {
      if (item.id !== id) return item;
      const already = Boolean(item.supportedByUser);
      return {
        ...item,
        supportedByUser: !already,
        supportCount: Math.max(0, item.supportCount + (already ? -1 : 1)),
      };
    });
    setIssues(updated);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.civicIssues, updated);
  };

  const handleAdvanceIssueStatus = (id: string) => {
    const updated = issues.map((item) => {
      if (item.id !== id) return item;
      const next = ISSUE_STATUS_META[item.status].next;
      if (!next) return item;
      return {
        ...item,
        status: next,
        resolutionNote:
          next === 'resolved'
            ? 'स्थानीय फॉलो-अप एवं सामुदायिक प्रयास से यह समस्या हल हुई चिह्नित की गई।'
            : item.resolutionNote,
      };
    });
    setIssues(updated);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.civicIssues, updated);
    showNotice('समस्या की फॉलो-अप स्थिति अद्यतन कर दी गई है।');
  };

  const handleBookWishOrAd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishTitle.trim() || !wishMessage.trim() || !wishSponsor.trim()) return;

    const pkg = WISH_AD_PACKAGES[wishType];
    const commission = Math.round(pkg.price * pkg.commissionRate);
    const created: WishAndAdItem = {
      id: `wish-${Date.now()}`,
      type: wishType,
      title: wishTitle.trim(),
      message: wishMessage.trim(),
      sponsorName: wishSponsor.trim(),
      contactPhone: wishPhone.trim() || undefined,
      stateId: wishStateId,
      district: wishDistrict.trim() || 'जिला मुख्यालय',
      gramPanchayat: wishPanchayat.trim() || 'मुख्य बाज़ार',
      packageAmount: pkg.price,
      partnerCommissionRate: pkg.commissionRate,
      partnerCommissionAmount: commission,
      bookedByPartner: partnerStudio?.studioName || 'मेरा लोकल स्टूडियो',
      createdAt: new Date().toISOString(),
    };

    const updated = [created, ...wishes];
    setWishes(updated);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.wishesAndAds, updated);
    setWishTitle('');
    setWishMessage('');
    setWishSponsor('');
    setWishPhone('');
    setWishPanchayat('');
    setShowWishForm(false);
    showNotice(
      `प्रकाशन सफल! ${pkg.label} बोर्ड पर जुड़ गया और ${formatINR(commission)} पार्टनर कमीशन खाते में दर्ज हुआ।`
    );
  };

  const handleApplyJob = (id: string) => {
    const updated = jobs.map((j) => {
      if (j.id !== id || j.applied) return j;
      return { ...j, applied: true, applicantsCount: j.applicantsCount + 1 };
    });
    setJobs(updated);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.localJobs, updated);
    showNotice('आपकी रुचि / आवेदन सफलतापूर्वक दर्ज कर लिया गया है।');
  };

  const handlePostJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobOrg.trim() || !jobCompensation.trim()) return;

    const created: LocalJobGig = {
      id: `job-${Date.now()}`,
      kind: jobKind,
      title: jobTitle.trim(),
      organization: jobOrg.trim(),
      stateId: jobStateId,
      district: jobDistrict.trim() || 'जिला मुख्यालय',
      locationDetail: jobLocationDetail.trim() || 'स्थानीय क्षेत्र',
      compensation: jobCompensation.trim(),
      schedule: jobSchedule.trim() || 'पूर्णकालिक / सुविधाजनक समय',
      description: jobDesc.trim() || 'विस्तृत जानकारी के लिए सीधे संपर्क करें।',
      contactInfo: jobContact.trim() || 'स्टूडियो डेस्क से संपर्क करें',
      applicantsCount: 0,
      postedAt: new Date().toISOString(),
    };

    const updated = [created, ...jobs];
    setJobs(updated);
    saveToStorage(ENTREPRENEUR_STORAGE_KEYS.localJobs, updated);
    setJobTitle('');
    setJobOrg('');
    setJobLocationDetail('');
    setJobCompensation('');
    setJobSchedule('');
    setJobContact('');
    setJobDesc('');
    setShowJobForm(false);
    showNotice('नई स्थानीय रोज़गार सूचना सफलतापूर्वक प्रकाशित हो गई है।');
  };

  const tabs: { id: EntrepreneurTab; label: string }[] = [
    { id: 'overview', label: 'अवलोकन व कमाई के रास्ते' },
    { id: 'territory', label: 'अपना क्षेत्र क्लेम करें' },
    { id: 'issues', label: `जनसमस्या मंच (${issues.length})` },
    { id: 'wishes', label: `शुभकामना व विज्ञापन (${wishes.length})` },
    { id: 'jobs', label: `स्थानीय रोज़गार (${jobs.length})` },
    { id: 'performance', label: 'प्रदर्शन एवं पुरस्कार' },
    { id: 'playbook', label: '30-दिन मार्गदर्शिका' },
  ];

  const selectedStateDistricts = useMemo(() => {
    return (stId: string) =>
      ALL_INDIAN_STATES.find((s) => s.id === stId)?.districts || ['मुख्य मुख्यालय'];
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      {/* Top Breadcrumb & Return Home Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 font-semibold text-slate-800 hover:text-red-600 transition-colors cursor-pointer"
          >
            <Home className="h-3.5 w-3.5" />
            <span>मुख्य पृष्ठ</span>
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-semibold text-slate-900">स्व-रोज़गार एवं ग्राम-उद्यमी केंद्र</span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('reporter-dashboard')}
          className="text-xs font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          रिपोर्टर डैशबोर्ड खोलें →
        </button>
      </div>

      {/* Inline Action Notice */}
      {notice && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2"
        >
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Editorial Split Hero */}
      <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wider text-red-700">
            ग्राम पंचायत · ब्लॉक · जिला मीडिया उद्यमिता
          </p>
          <h1
            className="mt-3 font-editorial text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            नौकरी नहीं, अपने गांव और जिले का स्वतंत्र मीडिया बिज़नेस बनाएं
          </h1>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600 max-w-xl">
            वार्तेनोरा अब केवल समाचार पोर्टल नहीं है। यह गांव, कस्बे और जिले के युवाओं व
            फ़्रीलांसरों के लिए एक स्व-रोज़गार मंच है — जहाँ आप अपने क्षेत्र की समस्याएं उठाते हैं,
            स्थानीय दुकानों के विज्ञापन व शुभकामना संदेश बुक करते हैं और एक डिजिटल उद्यमी की तरह
            स्वतंत्र आय बनाते हैं।
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('territory')}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-5 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{partnerStudio ? 'अपना स्टूडियो प्रबंधित करें' : 'अपना क्षेत्र चुनें व शुरू करें'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('overview');
                setTimeout(() => {
                  document.getElementById('income-calculator')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Calculator className="h-4 w-4 text-slate-600" />
              <span>आय कैलकुलेटर देखें</span>
            </button>
          </div>

          {partnerStudio && (
            <p className="mt-4 text-xs text-slate-600">
              सक्रिय पार्टनर स्टूडियो: <strong className="text-slate-900">{partnerStudio.studioName}</strong>
              {' · '}
              <span className="font-mono tabular-nums">{partnerStudio.studioId}</span>
              {' · '}
              {partnerStudio.blockOrPanchayat}, {partnerStudio.district}
            </p>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
            {!brokenImages['hero'] ? (
              <img
                src={ruralHeroImg}
                alt="गांव और कस्बे में स्मार्टफोन से स्वतंत्र पत्रकारिता करती युवा मीडिया उद्यमी"
                referrerPolicy="no-referrer"
                onError={() => markImageBroken('hero')}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 p-6 text-center text-white">
                <Building2 className="h-10 w-10 text-amber-400 mb-3" />
                <p className="font-editorial text-xl font-bold">वार्तेनोरा ग्राम-उद्यमी नेटवर्क</p>
                <p className="text-xs text-slate-300 mt-1">अपने क्षेत्र का डिजिटल न्यूज़ स्टूडियो</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 sm:p-5 text-white">
              <p className="text-xs font-medium text-amber-200">
                स्मार्टफोन · स्थानीय नेटवर्क · शून्य कार्यालय खर्च
              </p>
              <p className="text-sm font-semibold mt-0.5">
                36 राज्य एवं केंद्र शासित प्रदेशों में स्वतंत्र ग्राम पंचायत डेस्क के लिए खुला
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width Operational Metrics Strip */}
      <section className="mt-8 grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 bg-white">
        <div className="p-4 sm:p-5 border-r border-b lg:border-b-0 border-slate-200">
          <p className="text-xs text-slate-500">उपलब्ध नेटवर्क विस्तार</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {ALL_INDIAN_STATES.length} राज्य / UT
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">ग्राम पंचायत से जिला स्तर तक</p>
        </div>
        <div className="p-4 sm:p-5 lg:border-r border-b lg:border-b-0 border-slate-200">
          <p className="text-xs text-slate-500">विज्ञापन व शुभकामना हिस्सेदारी</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            40% – 50%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">इवेंट कवरेज पर 70% तक</p>
        </div>
        <div className="p-4 sm:p-5 border-r border-slate-200">
          <p className="text-xs text-slate-500">सक्रिय जनसमस्या रिपोर्ट्स</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {issues.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {issues.filter((i) => i.status === 'resolved').length} हल हो चुकीं
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">लोकल शुभकामना व विज्ञापन पूल</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatINR(totalPartnerCommission)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">दर्ज पार्टनर कमीशन मूल्य</p>
        </div>
      </section>

      {/* Primary Workspace Tabs */}
      <div className="mt-8 border-b border-slate-200 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap shrink-0 px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-red-600 text-red-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: OVERVIEW, 6 REVENUE STREAMS & INCOME CALCULATOR            */}
      {/* ================================================================= */}
      {activeTab === 'overview' && (
        <div className="mt-10 space-y-14">
          {/* 6 Revenue Streams */}
          <section>
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                आम इंसान के लिए 6 वास्तविक कमाई के रास्ते
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                केवल खबर लिखने से बड़ी आय नहीं होती। असली उद्यमिता तब बनती है जब आपका लोकल डेस्क
                खबर, जनसमस्या समाधान, दुकान विज्ञापन, त्योहार शुभकामनाएं, लोकल जॉब्स और इवेंट
                कवरेज — छहों को एक साथ जोड़ता है।
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
              {REVENUE_STREAMS.map((stream) => (
                <article
                  key={stream.id}
                  className="flex flex-col justify-between pt-5 border-t border-slate-200"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-semibold text-red-700">
                        {stream.index}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-700">
                        {stream.typicalMonthly}
                      </span>
                    </div>
                    <h3 className="mt-2 font-editorial text-lg font-bold text-slate-900">
                      {stream.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">{stream.shareLabel}</p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {stream.howItWorks}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      उदाहरण: {stream.example}
                    </p>
                  </div>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab(stream.targetTab)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer"
                    >
                      <span>यह विकल्प खोलें</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive Monthly Self-Employment Income Calculator */}
          <section
            id="income-calculator"
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-slate-900">
                    मासिक स्व-रोज़गार आय कैलकुलेटर
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    स्लाइडर बदलकर देखें कि अपने गांव या ब्लॉक में वास्तविक काम के हिसाब से आप कितना
                    अर्जित कर सकते हैं।
                  </p>
                </div>

                <div className="space-y-4">
                  <label className="block">
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1.5">
                      <span>मासिक स्वीकृत ग्राम/जिला रिपोर्ट्स</span>
                      <span className="font-mono tabular-nums">{calcStories} रिपोर्ट × ₹200</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={calcStories}
                      onChange={(e) => setCalcStories(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1.5">
                      <span>कुल मासिक स्थानीय पाठक व्यूज़ (हज़ार में)</span>
                      <span className="font-mono tabular-nums">{calcViewsK}K व्यूज़ × ₹35</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={300}
                      step={5}
                      value={calcViewsK}
                      onChange={(e) => setCalcViewsK(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1.5">
                      <span>स्थानीय दुकान विज्ञापन पैकेज (₹799 का 40%)</span>
                      <span className="font-mono tabular-nums">{calcAds} विज्ञापन / माह</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={calcAds}
                      onChange={(e) => setCalcAds(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1.5">
                      <span>शुभकामना, बधाई व श्रद्धांजलि संदेश (50% शेयर)</span>
                      <span className="font-mono tabular-nums">{calcWishes} संदेश / माह</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={calcWishes}
                      onChange={(e) => setCalcWishes(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1.5">
                      <span>लोकल इवेंट / मेला वीडियो कवरेज (70% शेयर)</span>
                      <span className="font-mono tabular-nums">{calcEvents} इवेंट / माह</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      value={calcEvents}
                      onChange={(e) => setCalcEvents(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-lg bg-slate-50 border border-slate-200 p-5 sm:p-6">
                <p className="text-xs font-semibold text-slate-500">अनुमानित मासिक स्वतंत्र आय</p>
                <p className="mt-1 font-mono text-3xl sm:text-4xl font-bold tabular-nums text-slate-900">
                  {formatINR(projection.total)}
                  <span className="text-sm font-sans font-normal text-slate-500"> / माह</span>
                </p>

                <dl className="mt-5 divide-y divide-slate-200 text-xs">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-600">रिपोर्ट प्रकाशन शुल्क</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(projection.storyEarnings)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-600">स्थानीय व्यूज़ रेवेन्यू बोनस</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(projection.viewBonus)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-600">दुकान विज्ञापन कमीशन (40%)</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(projection.adCommission)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-600">शुभकामना व बधाई कमीशन (50%)</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(projection.wishCommission)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-slate-600">इवेंट कवरेज आय (70%)</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(projection.eventEarnings)}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 text-[11px] text-slate-500 leading-relaxed">
                  * यह एक यथार्थवादी उदाहरण मॉडल है। वास्तविक आय आपके क्षेत्र की सक्रियता,
                  संपादकीय स्वीकृति और स्थानीय व्यापार नेटवर्क पर निर्भर करती है।
                </p>

                <button
                  type="button"
                  onClick={() => setActiveTab('territory')}
                  className="mt-5 w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer"
                >
                  इस लक्ष्य के साथ अपना क्षेत्र क्लेम करें →
                </button>
              </div>
            </div>
          </section>

          {/* Attributable Entrepreneur Case Studies */}
          <section>
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                ज़मीनी उदाहरण: नौकरी से स्वतंत्र उद्यमिता तक
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                कैसे छोटे कस्बों और ग्राम पंचायतों में रहने वाले साथी बिना भारी निवेश के अपनी पहचान
                और आय बना रहे हैं।
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
              {CASE_STUDIES.map((cs) => (
                <article
                  key={cs.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200">
                    {cs.image && !brokenImages[cs.id] ? (
                      <img
                        src={cs.image}
                        alt={`${cs.name} — ${cs.location}`}
                        referrerPolicy="no-referrer"
                        onError={() => markImageBroken(cs.id)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-500 text-sm font-semibold">
                        {cs.location}
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{cs.roleTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cs.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cs.timeframe}</span>
                      </div>
                      <h3 className="mt-2 font-editorial text-xl font-bold text-slate-900">
                        {cs.name}
                      </h3>
                      <div className="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed">
                        <p>
                          <strong className="text-slate-800">पहले:</strong> {cs.beforeText}
                        </p>
                        <p>
                          <strong className="text-slate-800">कदम:</strong> {cs.actionText}
                        </p>
                        <p>
                          <strong className="text-slate-800">परिणाम:</strong> {cs.outcomeText}
                        </p>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                      <span className="text-slate-500">औसत मासिक स्व-रोज़गार आय</span>
                      <span className="font-mono tabular-nums font-bold text-emerald-700">
                        {cs.monthlyIncome}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: CLAIM TERRITORY & PARTNER STUDIO SETUP                     */}
      {/* ================================================================= */}
      {activeTab === 'territory' && (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Registration / Update Form */}
          <form
            onSubmit={handleClaimTerritory}
            className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div>
              <h2 className="font-editorial text-2xl font-bold text-slate-900">
                {partnerStudio ? 'अपना लोकल मीडिया स्टूडियो अपडेट करें' : 'अपना ग्राम पंचायत / ब्लॉक / जिला क्लेम करें'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                यहाँ पंजीकरण कर आप अपना स्वतंत्र स्टूडियो नाम, कार्यक्षेत्र और लक्ष्य निर्धारित करते
                हैं। यह जानकारी आपके ब्राउज़र में सुरक्षित सहेजी जाती है।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs">
                <span className="font-semibold text-slate-800">आपका स्टूडियो / मीडिया नाम *</span>
                <input
                  type="text"
                  required
                  value={studioName}
                  onChange={(e) => setStudioName(e.target.value)}
                  placeholder="उदा. नर्मदा जन-आवाज़ न्यूज़ स्टूडियो"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">आपका पूरा नाम *</span>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="उदा. अमित कुमार वर्मा"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs">
                <span className="font-semibold text-slate-800">मोबाइल / WhatsApp नंबर</span>
                <input
                  type="tel"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="उदा. 98260-12345"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">कार्यक्षेत्र स्तर चुनें</span>
                <select
                  value={territoryLevel}
                  onChange={(e) =>
                    setTerritoryLevel(e.target.value as 'panchayat' | 'block' | 'district')
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                >
                  <option value="panchayat">ग्राम पंचायत / वार्ड स्तर</option>
                  <option value="block">ब्लॉक / तहसील स्तर</option>
                  <option value="district">जिला मुख्यालय पार्टनर</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-xs">
                <span className="font-semibold text-slate-800">राज्य चुनें (सभी 36) *</span>
                <select
                  value={studioStateId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setStudioStateId(nextId);
                    const firstDist = selectedStateDistricts(nextId)[0];
                    setStudioDistrict(firstDist);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                >
                  {ALL_INDIAN_STATES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {getStateName(st, currentLanguage)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">जिला *</span>
                <input
                  type="text"
                  required
                  list="studio-districts"
                  value={studioDistrict}
                  onChange={(e) => setStudioDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
                <datalist id="studio-districts">
                  {selectedStateDistricts(studioStateId).map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">ग्राम पंचायत / ब्लॉक / वार्ड *</span>
                <input
                  type="text"
                  required
                  value={blockOrPanchayat}
                  onChange={(e) => setBlockOrPanchayat(e.target.value)}
                  placeholder="उदा. रामपुर कलां"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </label>
            </div>

            <label className="block text-xs">
              <span className="font-semibold text-slate-800">मुख्य प्राथमिकता / सेवाएं</span>
              <input
                type="text"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
              />
            </label>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="rounded-lg bg-red-600 hover:bg-red-700 px-5 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                {partnerStudio ? 'स्टूडियो विवरण सहेजें' : 'अपना स्वतंत्र पार्टनर कार्ड बनाएं'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('wishes')}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                पहला शुभकामना/विज्ञापन बुक करें
              </button>
            </div>
          </form>

          {/* Active Partner Card & Commission Ledger */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-white">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-700">
                <div>
                  <p className="text-[11px] font-medium text-amber-300">
                    वार्तेनोरा स्वतंत्र मीडिया उद्यमी कार्ड
                  </p>
                  <h3 className="mt-1 font-editorial text-xl font-bold text-white">
                    {partnerStudio?.studioName || 'आपका लोकल मीडिया स्टूडियो'}
                  </h3>
                </div>
                <span className="font-mono text-xs text-slate-300 shrink-0">
                  {partnerStudio?.studioId || 'VN-ENT-NEW'}
                </span>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-400">संचालक</dt>
                  <dd className="font-semibold text-white">
                    {partnerStudio?.ownerName || 'पंजीकरण की प्रतीक्षा'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">आबंटित क्षेत्र</dt>
                  <dd className="font-semibold text-white text-right">
                    {partnerStudio
                      ? `${partnerStudio.blockOrPanchayat}, ${partnerStudio.district}`
                      : 'अपना क्षेत्र चुनें'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">राज्य</dt>
                  <dd className="font-semibold text-white">
                    {partnerStudio ? getStateName(partnerStudio.stateId, currentLanguage) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">अनुमानित मासिक लक्ष्य</dt>
                  <dd className="font-mono tabular-nums font-bold text-amber-300">
                    {formatINR(projection.total)} / माह
                  </dd>
                </div>
              </dl>

              <div className="mt-5 pt-4 border-t border-slate-700 flex items-center justify-between text-xs">
                <span className="text-slate-400">मेरे द्वारा बुक कमीशन</span>
                <span className="font-mono tabular-nums text-base font-bold text-emerald-400">
                  {formatINR(myBookedCommission)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-editorial text-base font-bold text-slate-900">
                मेरा हालिया कमीशन लेजर
              </h3>
              {partnerBookedWishes.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                  अभी आपके स्टूडियो द्वारा कोई शुभकामना या विज्ञापन बुक नहीं किया गया है।
                  &ldquo;शुभकामना व विज्ञापन&rdquo; टैब में जाकर पहला संदेश बुक करें और कमीशन
                  यहाँ जुड़ते हुए देखें।
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100 text-xs">
                  {partnerBookedWishes.slice(0, 5).map((item) => (
                    <li key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {WISH_AD_PACKAGES[item.type].shortLabel} · {item.gramPanchayat}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-emerald-700 shrink-0">
                        +{formatINR(item.partnerCommissionAmount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GRAM PANCHAYAT CIVIC ISSUES TRACKER                        */}
      {/* ================================================================= */}
      {activeTab === 'issues' && (
        <div className="mt-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                ग्राम पंचायत से जिला तक जनसमस्या मंच
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                सड़क, नल-जल, बिजली, राशन, स्कूल या सिंचाई की समस्याएं दर्ज करें, नागरिकों का
                समर्थन जुटाएं और समाधान होने तक फॉलो-अप करें।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIssueForm(!showIssueForm)}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              {showIssueForm ? 'फॉर्म बंद करें' : 'नई जनसमस्या दर्ज करें'}
            </button>
          </div>

          {showIssueForm && (
            <form
              onSubmit={handleSubmitIssue}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                नई स्थानीय समस्या रिपोर्ट
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">समस्या का शीर्षक *</span>
                  <input
                    type="text"
                    required
                    value={issueTitle}
                    onChange={(e) => setIssueTitle(e.target.value)}
                    placeholder="उदा. वार्ड 3 में नाली जाम होने से मुख्य मार्ग पर जलभराव"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">विषय चुनें</span>
                  <select
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value as CivicIssueCategory)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                  >
                    {CIVIC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">राज्य</span>
                  <select
                    value={issueStateId}
                    onChange={(e) => setIssueStateId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {ALL_INDIAN_STATES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {getStateName(st, currentLanguage)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">जिला *</span>
                  <input
                    type="text"
                    required
                    value={issueDistrict}
                    onChange={(e) => setIssueDistrict(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">ग्राम पंचायत / वार्ड *</span>
                  <input
                    type="text"
                    required
                    value={issuePanchayat}
                    onChange={(e) => setIssuePanchayat(e.target.value)}
                    placeholder="उदा. हरहुआ"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">प्राथमिकता</span>
                  <select
                    value={issueUrgency}
                    onChange={(e) => setIssueUrgency(e.target.value as 'normal' | 'urgent')}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="normal">सामान्य</option>
                    <option value="urgent">अति आवश्यक</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">विस्तृत विवरण एवं प्रभाव *</span>
                <textarea
                  required
                  rows={3}
                  value={issueDesc}
                  onChange={(e) => setIssueDesc(e.target.value)}
                  placeholder="कितने परिवार प्रभावित हैं, कब से समस्या है और किस अधिकारी को सूचित किया गया..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
                />
              </label>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <label className="block text-xs w-full sm:w-64">
                  <span className="font-semibold text-slate-800">आपका नाम</span>
                  <input
                    type="text"
                    value={issueReporter}
                    onChange={(e) => setIssueReporter(e.target.value)}
                    placeholder="नागरिक / स्थानीय संवाददाता"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  समस्या प्रकाशित करें
                </button>
              </div>
            </form>
          )}

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 text-xs">
            <select
              value={issueFilterState}
              onChange={(e) => setIssueFilterState(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-800"
            >
              <option value="all">सभी राज्य</option>
              {ALL_INDIAN_STATES.map((st) => (
                <option key={st.id} value={st.id}>
                  {getStateName(st, currentLanguage)}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {[
                { key: 'all', label: 'सभी' },
                { key: 'reported', label: 'दर्ज हुई' },
                { key: 'verified', label: 'सत्यापित' },
                { key: 'escalated', label: 'भेजी गई' },
                { key: 'resolved', label: 'हल हुई' },
              ].map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setIssueFilterStatus(s.key)}
                  className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    issueFilterStatus === s.key
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Issues List */}
          <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl overflow-hidden">
            {filteredIssues.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                इस फ़िल्टर में अभी कोई जनसमस्या दर्ज नहीं है।
              </div>
            ) : (
              filteredIssues.map((item) => {
                const statusMeta = ISSUE_STATUS_META[item.status];
                return (
                  <article key={item.id} className="p-5 sm:p-6">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.gramPanchayat}, {item.district},{' '}
                            {getStateName(item.stateId, currentLanguage)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateHi(item.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusMeta.textClass}`}>
                            स्थिति: {statusMeta.label}
                          </span>
                          {item.urgency === 'urgent' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-red-700 inline-flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                अति आवश्यक
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-2 font-editorial text-lg font-bold text-slate-900 leading-snug">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-3xl">
                          {item.description}
                        </p>
                        {item.resolutionNote && (
                          <p className="mt-2 text-xs font-medium text-emerald-800">
                            अपडेट: {item.resolutionNote}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-slate-500">
                          रिपोर्टकर्ता: {item.reporterName}
                        </p>
                      </div>

                      <div className="flex flex-wrap md:flex-col items-center md:items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSupportIssue(item.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                            item.supportedByUser
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span className="font-mono tabular-nums">{item.supportCount}</span>
                          <span>{item.supportedByUser ? 'समर्थित' : 'समर्थन दें'}</span>
                        </button>

                        {statusMeta.next && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceIssueStatus(item.id)}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            {statusMeta.nextLabel} →
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: SHUBHKAMNAEN, WISHES & LOCAL ADS BOARD                     */}
      {/* ================================================================= */}
      {activeTab === 'wishes' && (
        <div className="mt-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                शुभकामनाएं, बधाई एवं स्थानीय व्यापार विज्ञापन
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                गांव और कस्बे के परिवारों व दुकानदारों से जन्मदिन, शादी, त्योहार बधाई, उद्घाटन या
                दुकान विज्ञापन बुक करें। हर बुकिंग पर 40%–50% सीधी पार्टनर हिस्सेदारी।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowWishForm(!showWishForm)}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              {showWishForm ? 'बुकिंग फॉर्म बंद करें' : 'नया शुभकामना / विज्ञापन बुक करें'}
            </button>
          </div>

          {/* Transparent Rate Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-y border-slate-200 py-5">
            {(Object.keys(WISH_AD_PACKAGES) as WishAdType[]).map((key) => {
              const pkg = WISH_AD_PACKAGES[key];
              const commission = Math.round(pkg.price * pkg.commissionRate);
              return (
                <div
                  key={key}
                  className="flex items-start justify-between gap-3 p-3 rounded-lg hover:bg-white transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{pkg.label}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{pkg.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono tabular-nums text-sm font-bold text-slate-900">
                      {formatINR(pkg.price)}
                    </p>
                    <p className="font-mono tabular-nums text-[11px] font-semibold text-emerald-700">
                      कमीशन {formatINR(commission)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {showWishForm && (
            <form
              onSubmit={handleBookWishOrAd}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <h3 className="font-editorial text-lg font-bold text-slate-900">
                  शुभकामना / लोकल विज्ञापन बुकिंग
                </h3>
                <p className="font-mono tabular-nums text-xs font-bold text-emerald-700">
                  अनुमानित पार्टनर कमीशन:{' '}
                  {formatINR(
                    Math.round(
                      WISH_AD_PACKAGES[wishType].price *
                        WISH_AD_PACKAGES[wishType].commissionRate
                    )
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">श्रेणी व पैकेज</span>
                  <select
                    value={wishType}
                    onChange={(e) => setWishType(e.target.value as WishAdType)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {(Object.keys(WISH_AD_PACKAGES) as WishAdType[]).map((key) => (
                      <option key={key} value={key}>
                        {WISH_AD_PACKAGES[key].label} — {formatINR(WISH_AD_PACKAGES[key].price)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">शीर्षक *</span>
                  <input
                    type="text"
                    required
                    value={wishTitle}
                    onChange={(e) => setWishTitle(e.target.value)}
                    placeholder="उदा. श्रीराम ट्रेडर्स की ओर से दीपावली की हार्दिक शुभकामनाएं"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">संदेश / विज्ञापन विवरण *</span>
                <textarea
                  required
                  rows={3}
                  value={wishMessage}
                  onChange={(e) => setWishMessage(e.target.value)}
                  placeholder="पूरा शुभकामना संदेश या दुकान/सेवा का पता व खासियत लिखें..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">निवेदक / दुकान नाम *</span>
                  <input
                    type="text"
                    required
                    value={wishSponsor}
                    onChange={(e) => setWishSponsor(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">संपर्क फोन</span>
                  <input
                    type="text"
                    value={wishPhone}
                    onChange={(e) => setWishPhone(e.target.value)}
                    placeholder="वैकल्पिक"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">राज्य</span>
                  <select
                    value={wishStateId}
                    onChange={(e) => setWishStateId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {ALL_INDIAN_STATES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {getStateName(st, currentLanguage)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">जिला</span>
                  <input
                    type="text"
                    value={wishDistrict}
                    onChange={(e) => setWishDistrict(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">ग्राम / बाज़ार</span>
                  <input
                    type="text"
                    value={wishPanchayat}
                    onChange={(e) => setWishPanchayat(e.target.value)}
                    placeholder="उदा. मुख्य चौक"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  प्रकाशन करें व कमीशन दर्ज करें
                </button>
              </div>
            </form>
          )}

          {/* Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg w-fit">
            {[
              { key: 'all', label: 'सभी' },
              { key: 'wish', label: 'शुभकामना' },
              { key: 'festival', label: 'त्योहार बधाई' },
              { key: 'ad', label: 'लोकल विज्ञापन' },
              { key: 'opening', label: 'उद्घाटन' },
              { key: 'tribute', label: 'श्रद्धांजलि' },
              { key: 'notice', label: 'पंचायत सूचना' },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setWishFilterType(f.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  wishFilterType === f.key
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Wishes & Ads Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredWishes.map((item) => {
              const meta = WISH_AD_PACKAGES[item.type];
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        <strong className="text-red-700">{meta.shortLabel}</strong>
                        <span aria-hidden="true"> · </span>
                        {item.gramPanchayat}, {item.district}
                      </span>
                      <span>{formatDateHi(item.createdAt)}</span>
                    </div>
                    <h3 className="mt-2.5 font-editorial text-lg font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-700 leading-relaxed">{item.message}</p>
                    <p className="mt-3 text-xs font-semibold text-slate-800">
                      निवेदक: {item.sponsorName}
                      {item.contactPhone ? ` · ${item.contactPhone}` : ''}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>स्टूडियो: {item.bookedByPartner || 'वार्तेनोरा लोकल डेस्क'}</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {formatINR(item.packageAmount)} (कमीशन {formatINR(item.partnerCommissionAmount)})
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: LOCAL JOBS & SELF-EMPLOYMENT GIGS                          */}
      {/* ================================================================= */}
      {activeTab === 'jobs' && (
        <div className="mt-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                स्थानीय रोज़गार एवं मीडिया स्व-रोज़गार अवसर
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                गांव के युवाओं के लिए मीडिया उद्यमिता गिग्स और स्थानीय बाज़ार की सीधी नौकरियां —
                दोनों एक स्थान पर। स्थानीय दुकानदार या उद्यमी नई वैकेंसी भी जोड़ सकते हैं।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowJobForm(!showJobForm)}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              {showJobForm ? 'फॉर्म बंद करें' : 'स्थानीय नौकरी / काम पोस्ट करें'}
            </button>
          </div>

          {showJobForm && (
            <form
              onSubmit={handlePostJob}
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                नया स्थानीय रोज़गार अवसर जोड़ें
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">प्रकार</span>
                  <select
                    value={jobKind}
                    onChange={(e) => setJobKind(e.target.value as 'media-gig' | 'local-job')}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="local-job">स्थानीय दुकान / संस्था की नौकरी</option>
                    <option value="media-gig">मीडिया स्व-रोज़गार गिग</option>
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">पद / कार्य का नाम *</span>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="उदा. मेडिकल स्टोर सहायक"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">संस्थान / दुकान नाम *</span>
                  <input
                    type="text"
                    required
                    value={jobOrg}
                    onChange={(e) => setJobOrg(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">राज्य</span>
                  <select
                    value={jobStateId}
                    onChange={(e) => setJobStateId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {ALL_INDIAN_STATES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {getStateName(st, currentLanguage)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">जिला *</span>
                  <input
                    type="text"
                    required
                    value={jobDistrict}
                    onChange={(e) => setJobDistrict(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">वेतन / आय *</span>
                  <input
                    type="text"
                    required
                    value={jobCompensation}
                    onChange={(e) => setJobCompensation(e.target.value)}
                    placeholder="उदा. ₹10,000 / माह"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">संपर्क विवरण</span>
                  <input
                    type="text"
                    value={jobContact}
                    onChange={(e) => setJobContact(e.target.value)}
                    placeholder="फोन या पता"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">स्थान विवरण</span>
                  <input
                    type="text"
                    value={jobLocationDetail}
                    onChange={(e) => setJobLocationDetail(e.target.value)}
                    placeholder="उदा. बस स्टैंड रोड, बैरसिया"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-semibold text-slate-800">समय / शिफ्ट</span>
                  <input
                    type="text"
                    value={jobSchedule}
                    onChange={(e) => setJobSchedule(e.target.value)}
                    placeholder="उदा. सुबह 10 – शाम 7"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-800">कार्य का संक्षिप्त विवरण</span>
                <textarea
                  rows={2}
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  रोज़गार सूचना प्रकाशित करें
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 text-xs">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {[
                { key: 'all', label: 'सभी अवसर' },
                { key: 'media-gig', label: 'मीडिया स्व-रोज़गार' },
                { key: 'local-job', label: 'स्थानीय नौकरियां' },
              ].map((k) => (
                <button
                  key={k.key}
                  type="button"
                  onClick={() => setJobKindFilter(k.key as any)}
                  className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    jobKindFilter === k.key
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <select
              value={jobStateFilter}
              onChange={(e) => setJobStateFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-800"
            >
              <option value="all">सभी राज्य</option>
              {ALL_INDIAN_STATES.map((st) => (
                <option key={st.id} value={st.id}>
                  {getStateName(st, currentLanguage)}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl overflow-hidden">
            {filteredJobs.map((job) => (
              <article
                key={job.id}
                className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span
                      className={`font-semibold ${
                        job.kind === 'media-gig' ? 'text-red-700' : 'text-slate-800'
                      }`}
                    >
                      {job.kind === 'media-gig' ? 'मीडिया स्व-रोज़गार' : 'स्थानीय नौकरी'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{job.organization}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {job.locationDetail}, {job.district},{' '}
                      {getStateName(job.stateId, currentLanguage)}
                    </span>
                  </div>
                  <h3 className="font-editorial text-lg font-bold text-slate-900">{job.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{job.description}</p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700">
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {job.compensation}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span>{job.schedule}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span>संपर्क: {job.contactInfo}</span>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={job.applied}
                    onClick={() => handleApplyJob(job.id)}
                    className={`rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                      job.applied
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                        : 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                    }`}
                  >
                    {job.applied ? 'आवेदन दर्ज है' : 'रुचि / आवेदन दर्ज करें'}
                  </button>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500">
                    {job.applicantsCount} उम्मीदवारों ने रुचि दिखाई
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 6: 30-DAY PLAYBOOK & PRINTABLE RATE CARD                      */}
      {/* ================================================================= */}
      {activeTab === 'playbook' && (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                पहले 30 दिन: ज़ीरो से लोकल मीडिया उद्यमी बनने की राह
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                किसी बड़े कैमरे या ऑफिस की ज़रूरत नहीं। एक सामान्य स्मार्टफोन, सही तथ्य-सत्यापन और
                स्थानीय रिश्तों से अपना काम शुरू करें।
              </p>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl overflow-hidden">
              {[
                {
                  week: 'सप्ताह 1',
                  title: 'अपना क्षेत्र चुनें और पहली 3 जनसमस्या रिपोर्ट बनाएं',
                  detail:
                    'अपनी ग्राम पंचायत या वार्ड की 3 असली समस्याएं (सड़क, पानी, बिजली या राशन) फोटो व लोगों के बयान सहित दर्ज करें ताकि लोग आपके नाम को पहचानने लगें।',
                },
                {
                  week: 'सप्ताह 2',
                  title: 'बाज़ार के 10 स्थानीय दुकानदारों से संवाद करें',
                  detail:
                    'किराना, खाद-बीज, कोचिंग, मोबाइल या मेडिकल स्टोर से मिलकर बताएं कि आप उनके गांव का डिजिटल नोटिस बोर्ड चला रहे हैं और शुभकामना या विज्ञापन बहुत कम दर में लग सकता है।',
                },
                {
                  week: 'सप्ताह 3',
                  title: 'पहला त्योहार / शुभकामना और लोकल जॉब अभियान चलाएं',
                  detail:
                    'आने वाले त्योहार, शादी या दुकान उद्घाटन पर ₹199–₹499 वाले संदेश बुक करें और कस्बे की 3–5 छोटी नौकरियां पोर्टल पर जोड़ें।',
                },
                {
                  week: 'सप्ताह 4',
                  title: 'फॉलो-अप असर और मासिक ग्राहकों की सूची बनाएं',
                  detail:
                    'जिन जनसमस्याओं पर काम हुआ उनकी अपडेट स्टोरी डालें और हर महीने नियमित विज्ञापन देने वाले 5–10 स्थायी ग्राहक जोड़ें।',
                },
              ].map((step) => (
                <div key={step.week} className="p-5 sm:p-6 flex flex-col sm:flex-row gap-4">
                  <span className="font-mono text-xs font-bold text-red-700 shrink-0 sm:w-20 pt-0.5">
                    {step.week}
                  </span>
                  <div>
                    <h3 className="font-editorial text-base font-bold text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-slate-900">
                  प्रिंटेबल लोकल रेट कार्ड
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  दुकानदारों व परिवारों को दिखाने के लिए मानक दरें
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer no-print"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>प्रिंट करें</span>
              </button>
            </div>

            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2">सेवा</th>
                  <th className="py-2 text-right">ग्राहक दर</th>
                  <th className="py-2 text-right">पार्टनर हिस्सा</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(Object.keys(WISH_AD_PACKAGES) as WishAdType[]).map((key) => {
                  const pkg = WISH_AD_PACKAGES[key];
                  return (
                    <tr key={key}>
                      <td className="py-2.5 pr-2 font-medium text-slate-800">{pkg.shortLabel}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatINR(pkg.price)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-bold text-emerald-700">
                        {Math.round(pkg.commissionRate * 100)}%
                      </td>
                    </tr>
                  );
                })}
                <tr>
                  <td className="py-2.5 pr-2 font-medium text-slate-800">लोकल इवेंट कवरेज</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                    ₹2,000
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-bold text-emerald-700">
                    70%
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2 no-print">
              <button
                type="button"
                onClick={() => setActiveTab('territory')}
                className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                अपना स्टूडियो शुरू करें
              </button>
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }
                  showNotice('स्व-रोज़गार केंद्र का लिंक कॉपी कर लिया गया है — दोस्तों से साझा करें।');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>लिंक कॉपी</span>
              </button>
            </div>
          </aside>
        </div>
      )}
      {activeTab === 'performance' && (
        <div className="mt-10">
          <FreelancerPerformanceSection onNavigateView={(view) => onNavigate(view)} />
        </div>
      )}
    </div>
  );
};
