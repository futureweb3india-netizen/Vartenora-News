import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  IndianRupee,
  Megaphone,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { UserProfile, UserRole, ROLE_LABELS } from '../../types/user';
import { INDIAN_STATES_CONFIG } from '../../data/indiaStates';
import {
  ClassifiedCategory,
  PAYOUT_DISPLAY,
  PaymentCollectionStatus,
  STATUS_DISPLAY,
  VIGYAPAN_AD_FORMATS,
  VIGYAPAN_CATEGORIES,
  VIGYAPAN_FORMAT_MAP,
  VIGYAPAN_PLACEMENTS,
  VigyapanAdFormat,
  VigyapanCampaign,
  VigyapanPlacement,
  VigyapanRateCard,
  canApproveVigyapan,
  canEndorseVigyapan,
  canManageVigyapan,
  getEffectiveVigyapanStatus,
  getNextApproverLabel,
  getRemainingDays,
} from '../../types/vigyapan';
import {
  VIGYAPAN_EVENT_NAME,
  VigyapanActor,
  approveAndPublishVigyapan,
  calculateVigyapanPricing,
  deleteVigyapan,
  endorseVigyapan,
  exportVigyapanCsv,
  getAllVigyapan,
  getRateCard,
  getVigyapanFinancialSummary,
  markCommissionPaid,
  rejectVigyapan,
  renewVigyapan,
  requestRevisionVigyapan,
  resubmitVigyapan,
  setVigyapanStatus,
  submitVigyapan,
  updateRateCard,
} from '../../services/vigyapanService';
import { VigyapanEditModal } from './VigyapanEditModal';

interface VigyapanPanelProps {
  profile: UserProfile | null;
  mode: 'submitter' | 'bureau' | 'editor' | 'admin' | 'super_admin';
  onOpenClassifieds?: () => void;
}

const fmtINR = (val: number) => `₹${Math.round(Number.isFinite(val) ? val : 0).toLocaleString('en-IN')}`;

type SubTab = 'queue' | 'submit' | 'mine' | 'commissions' | 'rates';

export const VigyapanPanel: React.FC<VigyapanPanelProps> = ({
  profile,
  mode,
  onOpenClassifieds,
}) => {
  const actorRole: UserRole = profile?.role || (mode === 'super_admin' ? 'super_admin' : mode === 'admin' ? 'admin' : mode === 'editor' ? 'editor' : mode === 'bureau' ? 'correspondent' : 'reporter');
  const actorUid = profile?.uid || `staff-${actorRole}`;
  const actorName = profile?.name || ROLE_LABELS[actorRole]?.hi || 'सदस्य';
  const actorEmail = profile?.email || `${actorRole}@vartenora.com`;

  const canManageRates = mode === 'admin' || mode === 'super_admin';
  const canSeeApprovalQueue = mode === 'bureau' || mode === 'editor' || mode === 'admin' || mode === 'super_admin';
  const canSubmit = true;

  const defaultTab: SubTab =
    mode === 'submitter' ? 'submit' : canSeeApprovalQueue ? 'queue' : 'mine';

  const [subTab, setSubTab] = useState<SubTab>(defaultTab);
  const [campaigns, setCampaigns] = useState<VigyapanCampaign[]>(() => getAllVigyapan());
  const [rateCard, setRateCard] = useState<VigyapanRateCard>(() => getRateCard());
  const [draftRates, setDraftRates] = useState<VigyapanRateCard>(() => getRateCard());

  const actor: VigyapanActor = useMemo(
    () => ({ uid: actorUid, name: actorName, email: actorEmail, role: actorRole }),
    [actorUid, actorName, actorEmail, actorRole]
  );

  const [toast, setToast] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'stopped' | 'expired' | 'revision' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [payoutRefById, setPayoutRefById] = useState<Record<string, string>>({});
  const [modalTarget, setModalTarget] = useState<{ campaign: VigyapanCampaign; mode: 'edit' | 'replace' } | null>(null);

  // Submit form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ClassifiedCategory>('jobs');
  const [placement, setPlacement] = useState<VigyapanPlacement>('classified_only');
  const [adFormat, setAdFormat] = useState<VigyapanAdFormat>('image_text');
  const [isFeatured, setIsFeatured] = useState(false);
  const [advertiserName, setAdvertiserName] = useState('');
  const [advertiserPhone, setAdvertiserPhone] = useState('');
  const [advertiserWhatsapp, setAdvertiserWhatsapp] = useState('');
  const [priceDisplay, setPriceDisplay] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoPosterUrl, setVideoPosterUrl] = useState('');
  const [videoDurationLabel, setVideoDurationLabel] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [geoScope, setGeoScope] = useState<'national' | 'state' | 'district'>('district');
  const [stateId, setStateId] = useState(profile?.assignedStateId || 'madhya-pradesh');
  const [districtName, setDistrictName] = useState(profile?.assignedDistrictId || 'भोपाल');
  const [durationDays, setDurationDays] = useState(7);
  const [paymentStatus, setPaymentStatus] = useState<PaymentCollectionStatus>('advance_paid');
  const [paymentRef, setPaymentRef] = useState('');

  useEffect(() => {
    const refresh = () => {
      setCampaigns(getAllVigyapan());
      const rc = getRateCard();
      setRateCard(rc);
    };
    window.addEventListener(VIGYAPAN_EVENT_NAME, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(VIGYAPAN_EVENT_NAME, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const showMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const livePricing = useMemo(
    () =>
      calculateVigyapanPricing(
        placement,
        category,
        durationDays,
        actorRole,
        rateCard,
        isFeatured,
        adFormat
      ),
    [placement, category, durationDays, actorRole, rateCard, isFeatured, adFormat]
  );

  // Scoped datasets
  const myCampaigns = useMemo(
    () =>
      campaigns.filter(
        (c) => c.submittedByUid === actorUid || c.submittedByEmail.toLowerCase() === actorEmail.toLowerCase()
      ),
    [campaigns, actorUid, actorEmail]
  );

  const reviewQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (mode === 'bureau' && c.submittedByRole !== 'reporter' && c.submittedByRole !== 'user') {
        return false;
      }
      const effStatus = getEffectiveVigyapanStatus(c);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'pending' && (effStatus === 'pending_review' || effStatus === 'endorsed')) ||
        (statusFilter === 'approved' && effStatus === 'approved') ||
        (statusFilter === 'stopped' && (effStatus === 'paused' || effStatus === 'closed')) ||
        (statusFilter === 'expired' && effStatus === 'expired') ||
        (statusFilter === 'revision' && effStatus === 'revision_requested') ||
        (statusFilter === 'rejected' && effStatus === 'rejected');
      const matchesText =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.advertiserName.toLowerCase().includes(q) ||
        c.referenceCode.toLowerCase().includes(q) ||
        (c.districtName || '').toLowerCase().includes(q);
      return matchesStatus && matchesText;
    });
  }, [campaigns, mode, statusFilter, searchQuery]);

  const pendingActionCount = useMemo(
    () =>
      campaigns.filter(
        (c) =>
          (c.status === 'pending_review' || c.status === 'endorsed') &&
          canApproveVigyapan(actorRole, c.submittedByRole)
      ).length,
    [campaigns, actorRole]
  );

  const summary = useMemo(
    () => getVigyapanFinancialSummary(mode === 'submitter' ? myCampaigns : campaigns),
    [campaigns, myCampaigns, mode]
  );

  const myCommissionSummary = useMemo(
    () => getVigyapanFinancialSummary(myCampaigns),
    [myCampaigns]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !advertiserName.trim() || !advertiserPhone.trim()) {
      showMsg('कृपया शीर्षक, विवरण, विज्ञापनदाता का नाम व फोन नंबर भरें।');
      return;
    }

    const highlights = highlightsText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    const created = submitVigyapan({
      title,
      description,
      category,
      placement,
      adFormat,
      isFeatured,
      advertiserName,
      advertiserPhone,
      advertiserWhatsapp: advertiserWhatsapp || advertiserPhone,
      priceDisplay,
      imageUrl: adFormat === 'image_text' ? imageUrl : undefined,
      videoUrl: adFormat === 'video_text' ? videoUrl : undefined,
      videoPosterUrl: adFormat === 'video_text' ? videoPosterUrl || imageUrl : undefined,
      videoDurationLabel: adFormat === 'video_text' ? videoDurationLabel : undefined,
      ctaLabel: ctaLabel || undefined,
      highlights,
      targetUrl,
      geoScope,
      stateId: geoScope === 'national' ? undefined : stateId,
      districtName: geoScope === 'district' ? districtName : districtName || undefined,
      durationDays,
      paymentStatus,
      paymentRef,
      submittedByUid: actorUid,
      submittedByName: actorName,
      submittedByEmail: actorEmail,
      submittedByRole: actorRole,
      autoPublishIfSuperAdmin: actorRole === 'super_admin',
    });

    setTitle('');
    setDescription('');
    setAdvertiserName('');
    setAdvertiserPhone('');
    setAdvertiserWhatsapp('');
    setPriceDisplay('');
    setImageUrl('');
    setVideoUrl('');
    setVideoPosterUrl('');
    setVideoDurationLabel('');
    setCtaLabel('');
    setHighlightsText('');
    setTargetUrl('');
    setPaymentRef('');

    if (created.status === 'approved') {
      showMsg(`विज्ञापन ${created.referenceCode} सीधे लाइव प्रकाशित हो गया।`);
    } else {
      showMsg(
        `विज्ञापन ${created.referenceCode} सफलतापूर्वक दर्ज! ${getNextApproverLabel(actorRole)} की स्वीकृति मिलते ही लाइव हो जाएगा।`
      );
    }
    setSubTab('mine');
  };

  const handleApprove = (ad: VigyapanCampaign) => {
    try {
      approveAndPublishVigyapan(
        ad.id,
        { uid: actorUid, name: actorName, role: actorRole },
        noteById[ad.id]
      );
      showMsg(`"${ad.referenceCode}" स्वीकृत कर पोर्टल व क्लासीफाइड पृष्ठ पर तुरंत प्रकाशित किया गया!`);
    } catch (err: any) {
      showMsg(err?.message || 'अनुमोदन में समस्या आई।');
    }
  };

  const handleEndorse = (ad: VigyapanCampaign) => {
    endorseVigyapan(
      ad.id,
      { uid: actorUid, name: actorName, role: actorRole },
      noteById[ad.id] || 'क्षेत्रीय ब्यूरो द्वारा सत्यापित एवं अग्रेषित।'
    );
    showMsg(`"${ad.referenceCode}" ब्यूरो समर्थन सहित आगे भेजा गया।`);
  };

  const handleRevision = (ad: VigyapanCampaign) => {
    const note = (noteById[ad.id] || '').trim();
    if (!note) {
      showMsg('कृपया टिप्पणी बॉक्स में संशोधन का कारण लिखें।');
      return;
    }
    requestRevisionVigyapan(ad.id, { uid: actorUid, name: actorName, role: actorRole }, note);
    showMsg(`"${ad.referenceCode}" पर संशोधन अनुरोध भेजा गया।`);
  };

  const handleReject = (ad: VigyapanCampaign) => {
    const note = (noteById[ad.id] || '').trim();
    if (!note) {
      showMsg('कृपया टिप्पणी बॉक्स में अस्वीकृति का कारण लिखें।');
      return;
    }
    rejectVigyapan(ad.id, { uid: actorUid, name: actorName, role: actorRole }, note);
    showMsg(`"${ad.referenceCode}" अस्वीकृत किया गया।`);
  };

  const handleSaveRates = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = updateRateCard(draftRates, actorName);
    setRateCard(saved);
    showMsg('विज्ञापन दर कार्ड व फ्रीलांसर कमीशन प्रतिशत अपडेट हो गए।');
  };

  const handleExportCsv = () => {
    const csv = exportVigyapanCsv(mode === 'submitter' ? myCampaigns : campaigns);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vartenora-vigyapan-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showMsg('CSV रिपोर्ट डाउनलोड की गई।');
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-amber-800">
              विज्ञापन एवं क्लासीफाइड प्रबंधन · दर व फ्रीलांसर कमीशन
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
              {mode === 'submitter'
                ? 'विज्ञापन बुक करें और अपना कमीशन देखें'
                : mode === 'bureau'
                ? 'ब्यूरो विज्ञापन अनुमोदन व टीम कमीशन'
                : mode === 'editor'
                ? 'संपादकीय विज्ञापन सत्यापन व प्रकाशन डेस्क'
                : 'राष्ट्रीय विज्ञापन, अनुमोदन, दर कार्ड व कमीशन केंद्र'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenClassifieds && (
              <button
                type="button"
                onClick={onOpenClassifieds}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 text-red-600" />
                <span>लाइव क्लासीफाइड पेज</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-slate-600" />
              <span>CSV रिपोर्ट</span>
            </button>
          </div>
        </div>

        {/* Clean Tabular KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {mode === 'submitter' ? 'मेरे सक्रिय विज्ञापन' : 'लाइव प्रकाशित विज्ञापन'}
            </p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
              {summary.liveAds}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              कुल {summary.totalAds} · लंबित {summary.pendingAds + summary.endorsedAds}
              {(summary.pausedAds + summary.closedAds + summary.expiredAds) > 0
                ? ` · बंद/समाप्त ${summary.pausedAds + summary.closedAds + summary.expiredAds}`
                : ''}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {mode === 'submitter' ? 'मेरे विज्ञापनों का मूल्य' : 'कुल सकल राजस्व (GST सहित)'}
            </p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
              {fmtINR(summary.grossRevenue)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              मूल मूल्य {fmtINR(summary.baseRevenue)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {mode === 'submitter' ? 'मेरा फ्रीलांसर कमीशन' : 'कुल फ्रीलांसर कमीशन'}
            </p>
            <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">
              {fmtINR(summary.totalCommission)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              देय {fmtINR(summary.commissionPayable)} · भुगतान {fmtINR(summary.commissionPaid)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {mode === 'submitter' ? 'कमीशन दर (आपका पद)' : 'नेट पोर्टल आय'}
            </p>
            <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-0.5">
              {mode === 'submitter'
                ? `${rateCard.commissionPctByRole[actorRole] || 0}%`
                : fmtINR(summary.netPortalEarnings)}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {summary.totalClicks.toLocaleString('en-IN')} क्लिक · {summary.totalInquiries} पूछताछ
            </p>
          </div>
        </div>
      </div>

      {toast && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
        {canSeeApprovalQueue && (
          <button
            type="button"
            onClick={() => setSubTab('queue')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              subTab === 'queue'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>अनुमोदन कतार ({pendingActionCount})</span>
          </button>
        )}
        {canSubmit && (
          <button
            type="button"
            onClick={() => setSubTab('submit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              subTab === 'submit'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>नया विज्ञापन बुक करें</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('mine')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            subTab === 'mine'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Megaphone className="h-3.5 w-3.5" />
          <span>मेरे विज्ञापन ({myCampaigns.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('commissions')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
            subTab === 'commissions'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          <span>कमीशन लेजर</span>
        </button>
        {canManageRates && (
          <button
            type="button"
            onClick={() => {
              setDraftRates(getRateCard());
              setSubTab('rates');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              subTab === 'rates'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>दर कार्ड व कमीशन %</span>
          </button>
        )}
      </div>

      {/* TAB 1: HIERARCHICAL APPROVAL QUEUE */}
      {subTab === 'queue' && canSeeApprovalQueue && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="संदर्भ कोड, शीर्षक, जिला या विज्ञापनदाता खोजें..."
                className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 rounded-lg p-1">
              {[
                { id: 'all', label: 'सभी' },
                { id: 'pending', label: 'लंबित' },
                { id: 'approved', label: 'लाइव' },
                { id: 'stopped', label: 'रोके / बंद' },
                { id: 'expired', label: 'अवधि समाप्त' },
                { id: 'revision', label: 'संशोधन' },
                { id: 'rejected', label: 'अस्वीकृत' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id as typeof statusFilter)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {reviewQueue.map((ad) => {
              const effStatus = getEffectiveVigyapanStatus(ad);
              const st = STATUS_DISPLAY[effStatus] || STATUS_DISPLAY.pending_review;
              const remDays = getRemainingDays(ad);
              const cat = VIGYAPAN_CATEGORIES.find((c) => c.id === ad.category);
              const plc = VIGYAPAN_PLACEMENTS.find((p) => p.id === ad.placement);
              const canApprove = canApproveVigyapan(actorRole, ad.submittedByRole);
              const canEndorse = canEndorseVigyapan(actorRole, ad.submittedByRole);
              const canManage = canManageVigyapan(ad, actor);
              const isActionable = effStatus === 'pending_review' || effStatus === 'endorsed';

              return (
                <article
                  key={ad.id}
                  className="rounded-xl border border-slate-200 p-4 space-y-3 hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {ad.referenceCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{cat?.labelHi || ad.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-800">
                          {VIGYAPAN_FORMAT_MAP[ad.adFormat || 'text']?.shortTagHi || 'टेक्स्ट'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700">
                          {plc?.labelHi || ad.placement}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-bold ${st.textClass}`}>
                          {st.labelHi}
                          {effStatus === 'approved' && remDays > 0 ? ` (${remDays} दिन शेष)` : ''}
                        </span>
                      </div>
                      <h3 className="font-editorial text-base font-bold text-slate-900">
                        {ad.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {ad.description}
                      </p>
                      <p className="text-[11px] text-slate-500 pt-1">
                        विज्ञापनदाता: <strong className="text-slate-800">{ad.advertiserName}</strong> ({ad.advertiserPhone}) · स्थान: {ad.geoScope === 'national' ? 'राष्ट्रीय' : `${ad.districtName || ''} (${ad.stateId || ''})`} · सबमिटकर्ता: {ad.submittedByName} ({ROLE_LABELS[ad.submittedByRole]?.hi})
                      </p>
                      {(ad.replacedFromRef || ad.replacedByRef) && (
                        <p className="text-[11px] text-indigo-700 font-medium">
                          {ad.replacedFromRef && `प्रतिस्थापित: पुराने विज्ञापन ${ad.replacedFromRef} की जगह`}
                          {ad.replacedFromRef && ad.replacedByRef && ' · '}
                          {ad.replacedByRef && `इस जगह अब नया विज्ञापन ${ad.replacedByRef} है`}
                        </p>
                      )}
                    </div>

                    {/* Price & Commission Breakdown */}
                    <div className="lg:w-60 shrink-0 rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">विज्ञापन मूल्य:</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {fmtINR(ad.pricing.grossTotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">फ्रीलांसर कमीशन ({ad.pricing.commissionRatePct}%):</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          {fmtINR(ad.pricing.commissionAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-200 pt-1">
                        <span className="text-slate-500">नेट पोर्टल आय:</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {fmtINR(ad.pricing.netPortalRevenue)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 pt-0.5 tabular-nums">
                        {ad.durationDays} दिन · {ad.paymentRef || ad.paymentStatus}
                      </p>
                    </div>
                  </div>

                  {ad.reviewNote && (
                    <p className="text-[11px] text-slate-700 bg-amber-50/70 border border-amber-200/70 rounded-lg px-3 py-1.5">
                      समीक्षा टिप्पणी: {ad.reviewNote}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-100">
                    {isActionable && (canApprove || canEndorse) && (
                      <input
                        type="text"
                        value={noteById[ad.id] || ''}
                        onChange={(e) => setNoteById((prev) => ({ ...prev, [ad.id]: e.target.value }))}
                        placeholder="सत्यापन टिप्पणी / संशोधन कारण लिखें..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isActionable && canApprove && (
                        <button
                          type="button"
                          onClick={() => handleApprove(ad)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>स्वीकृत कर तुरंत लाइव करें</span>
                        </button>
                      )}
                      {isActionable && canEndorse && !canApprove && (
                        <button
                          type="button"
                          onClick={() => handleEndorse(ad)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span>सत्यापित कर आगे भेजें</span>
                        </button>
                      )}
                      {isActionable && (canApprove || canEndorse) && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRevision(ad)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 text-amber-800 hover:bg-amber-50 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>संशोधन</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(ad)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>अस्वीकृत</span>
                          </button>
                        </>
                      )}

                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ campaign: ad, mode: 'edit' })}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>बदलें</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ campaign: ad, mode: 'replace' })}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>उसी जगह नया डालें</span>
                          </button>
                        </>
                      )}

                      {canManage && effStatus === 'approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                setVigyapanStatus(ad.id, 'paused', actor, noteById[ad.id]);
                                showMsg('विज्ञापन अस्थायी रोका गया — अब मुख्य पेज व क्लासीफाइड में नहीं दिखेगा।');
                              } catch (err: any) {
                                showMsg(err?.message || 'रोकने में समस्या आई।');
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <PauseCircle className="h-3.5 w-3.5" />
                            <span>रोकें</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                setVigyapanStatus(ad.id, 'closed', actor, noteById[ad.id] || 'प्रबंधक द्वारा बंद किया गया।');
                                showMsg('विज्ञापन बंद कर दिया गया — सभी जगह से हट गया।');
                              } catch (err: any) {
                                showMsg(err?.message || 'बंद करने में समस्या आई।');
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <Power className="h-3.5 w-3.5" />
                            <span>बंद करें</span>
                          </button>
                        </>
                      )}

                      {canManage && (effStatus === 'paused' || effStatus === 'closed' || effStatus === 'expired') && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              if (effStatus === 'expired' || effStatus === 'closed') {
                                renewVigyapan(ad.id, ad.durationDays || 7, actor);
                                showMsg(canApprove ? `विज्ञापन ${ad.durationDays || 7} दिन के लिए नवीनीकृत एवं लाइव किया गया!` : 'नवीनीकरण अनुरोध भेजा गया।');
                              } else {
                                setVigyapanStatus(ad.id, 'approved', actor);
                                showMsg('विज्ञापन पुनः लाइव किया गया।');
                              }
                            } catch (err: any) {
                              showMsg(err?.message || 'चालू करने में समस्या आई।');
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          <span>{effStatus === 'paused' ? 'पुनः चालू करें' : 'नवीनीकरण करें'}</span>
                        </button>
                      )}

                      {(mode === 'super_admin' || mode === 'admin') && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteVigyapan(ad.id);
                            showMsg('विज्ञापन हटाया गया।');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-700 hover:border-rose-200 px-2 py-1.5 text-xs cursor-pointer"
                          title="हटाएं"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {reviewQueue.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-xs text-slate-500">
                इस फ़िल्टर में कोई विज्ञापन उपलब्ध नहीं है।
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SUBMIT NEW VIGYAPAN FORM + LIVE PRICE & COMMISSION CALCULATOR */}
      {subTab === 'submit' && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                पूर्ण विज्ञापन बुकिंग फ़ॉर्मेट
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                जमा होने के बाद {getNextApproverLabel(actorRole)} द्वारा स्वीकृत होते ही यह चुनी गई जगह व क्लासीफाइड पेज पर स्वतः लाइव हो जाएगा।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  विज्ञापन शीर्षक *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="उदा. शहर के केंद्र में 2 BHK फ्लैट बिक्री हेतु उपलब्ध"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  विज्ञापन प्रारूप (Ad Format) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {VIGYAPAN_AD_FORMATS.map((fmt) => {
                    const addon = rateCard.formatAddonDaily?.[fmt.id] ?? fmt.defaultDailyAddon;
                    const active = adFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setAdFormat(fmt.id)}
                        className={`text-left rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <p className="text-xs font-bold">{fmt.shortTagHi}</p>
                        <p
                          className={`text-[11px] font-mono tabular-nums ${
                            active ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          {addon > 0 ? `+${fmtINR(addon)} / दिन` : '+₹0 / दिन'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">श्रेणी (Category) *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ClassifiedCategory)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {VIGYAPAN_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.labelHi} ({c.labelEn})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">प्रकाशन स्थान (Placement) *</label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as VigyapanPlacement)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {VIGYAPAN_PLACEMENTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.labelHi} — {fmtINR(rateCard.dailyRates[p.id])}/दिन
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  पूर्ण विवरण (विज्ञापन सामग्री) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="विज्ञापन की मुख्य विशेषताएं, पता, समय व ऑफर स्पष्ट लिखें..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">विज्ञापनदाता / कंपनी का नाम *</label>
                <input
                  type="text"
                  required
                  value={advertiserName}
                  onChange={(e) => setAdvertiserName(e.target.value)}
                  placeholder="उदा. श्रीराम बिल्डर्स"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">संपर्क फोन नंबर *</label>
                <input
                  type="text"
                  required
                  value={advertiserPhone}
                  onChange={(e) => setAdvertiserPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">कीमत / ऑफर (पाठकों को दिखेगा)</label>
                <input
                  type="text"
                  value={priceDisplay}
                  onChange={(e) => setPriceDisplay(e.target.value)}
                  placeholder="उदा. ₹24 लाख / ₹15,000 माह"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp नंबर (वैकल्पिक)</label>
                <input
                  type="text"
                  value={advertiserWhatsapp}
                  onChange={(e) => setAdvertiserWhatsapp(e.target.value)}
                  placeholder="9198XXXXXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">लक्षित क्षेत्र स्तर</label>
                <select
                  value={geoScope}
                  onChange={(e) => setGeoScope(e.target.value as typeof geoScope)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="district">जिला स्तर</option>
                  <option value="state">राज्य स्तर</option>
                  <option value="national">राष्ट्रीय स्तर (सभी जगह)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">राज्य</label>
                <select
                  disabled={geoScope === 'national'}
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs disabled:bg-slate-100"
                >
                  {INDIAN_STATES_CONFIG.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nameHi}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">जिला / शहर</label>
                <input
                  type="text"
                  value={districtName}
                  onChange={(e) => setDistrictName(e.target.value)}
                  placeholder="उदा. भोपाल"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">अवधि (दिन)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value) || 1)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">भुगतान स्थिति</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentCollectionStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="unpaid">भुगतान लंबित (Unpaid)</option>
                  <option value="advance_paid">अग्रिम प्राप्त (Advance Paid)</option>
                  <option value="paid_verified">पूर्ण भुगतान प्राप्त (Paid)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">UPI / रसीद संदर्भ संख्या</label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="उदा. UPI-VN-448810"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>

              {adFormat === 'image_text' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    डिस्प्ले / बैनर छवि URL (खाली छोड़ने पर श्रेणी की डिफ़ॉल्ट इमेज)
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              )}

              {adFormat === 'video_text' && (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      वीडियो URL (YouTube / Vimeo / .mp4 — खाली छोड़ने पर एनिमेटेड रील चलेगी)
                    </label>
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="https://youtube.com/watch?v=..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">पोस्टर थंबनेल URL</label>
                    <input
                      type="url"
                      value={videoPosterUrl}
                      onChange={(e) => setVideoPosterUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">वीडियो अवधि लेबल</label>
                    <input
                      type="text"
                      value={videoDurationLabel}
                      onChange={(e) => setVideoDurationLabel(e.target.value)}
                      placeholder="उदा. 0:45 वीडियो टूर"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </>
              )}

              {adFormat !== 'text' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">CTA बटन टेक्स्ट</label>
                    <input
                      type="text"
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="उदा. डेमो बुक करें"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">मुख्य बिंदु (कॉमा से अलग)</label>
                    <input
                      type="text"
                      value={highlightsText}
                      onChange={(e) => setHighlightsText(e.target.value)}
                      placeholder="उदा. फ्री डेमो, आसान EMI"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </>
              )}

              <label className="sm:col-span-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>
                  फीचर्ड / प्रमुख विज्ञापन (सबसे ऊपर हाइलाइट, +{fmtINR(rateCard.featuredAddonDaily)}/दिन)
                </span>
              </label>
            </div>
          </div>

          {/* Live Price & Commission Calculator Card */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4 lg:sticky lg:top-20">
            <div className="border-b border-slate-100 pb-3">
              <p className="text-[11px] font-semibold text-slate-500">स्वचालित गणना</p>
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                विज्ञापन कीमत व कमीशन सार
              </h3>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-600">स्थान दैनिक दर</dt>
                <dd className="font-mono tabular-nums text-slate-900">{fmtINR(livePricing.dailyRate)} × {livePricing.durationDays}</dd>
              </div>
              {(livePricing.formatAddonAmount ?? 0) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-slate-600">
                    प्रारूप ({VIGYAPAN_FORMAT_MAP[adFormat].shortTagHi})
                  </dt>
                  <dd className="font-mono tabular-nums text-slate-900">
                    {fmtINR(livePricing.formatAddonAmount || 0)}
                  </dd>
                </div>
              )}
              {livePricing.categorySurchargePct > 0 && (
                <div className="flex justify-between">
                  <dt className="text-slate-600">श्रेणी अधिभार ({livePricing.categorySurchargePct}%)</dt>
                  <dd className="font-mono tabular-nums text-slate-900">
                    {fmtINR(
                      livePricing.categorySurchargeAmount ??
                        Math.round(
                          (livePricing.dailyRate *
                            livePricing.durationDays *
                            livePricing.categorySurchargePct) /
                            100
                        )
                    )}
                  </dd>
                </div>
              )}
              {livePricing.featuredAddonAmount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-slate-600">फीचर्ड हाइलाइट</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{fmtINR(livePricing.featuredAddonAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <dt className="font-semibold text-slate-800">मूल मूल्य (Base)</dt>
                <dd className="font-mono font-bold tabular-nums text-slate-900">{fmtINR(livePricing.baseAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">GST ({livePricing.gstPct}%)</dt>
                <dd className="font-mono tabular-nums text-slate-900">{fmtINR(livePricing.gstAmount)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
                <dt className="font-bold text-slate-900">ग्राहक कुल देय राशि</dt>
                <dd className="font-mono font-bold tabular-nums text-slate-950">{fmtINR(livePricing.grossTotal)}</dd>
              </div>
            </dl>

            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-900">आपका फ्रीलांसर कमीशन ({livePricing.commissionRatePct}%)</span>
                <span className="font-mono text-base font-bold text-emerald-800 tabular-nums">
                  {fmtINR(livePricing.commissionAmount)}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800/80">
                स्वीकृति व लाइव प्रकाशन के बाद स्वतः आपके कमीशन लेजर में देय हो जाएगा।
              </p>
            </div>

            <div className="text-[11px] text-slate-500 flex justify-between">
              <span>नेट पोर्टल आय</span>
              <span className="font-mono tabular-nums font-semibold text-slate-700">{fmtINR(livePricing.netPortalRevenue)}</span>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-red-700 text-white px-4 py-2.5 text-xs font-bold cursor-pointer transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {actorRole === 'super_admin'
                  ? 'तुरंत प्रकाशित करें'
                  : 'स्वीकृति हेतु विज्ञापन भेजें'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: MY SUBMITTED ADS */}
      {subTab === 'mine' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-editorial text-lg font-bold text-slate-900">
            मेरे भेजे गए विज्ञापन एवं लाइव स्थिति
          </h3>
          {myCampaigns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center space-y-2">
              <p className="text-xs text-slate-500">आपने अभी तक कोई विज्ञापन दर्ज नहीं किया है।</p>
              <button
                type="button"
                onClick={() => setSubTab('submit')}
                className="rounded-lg bg-slate-900 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                पहला विज्ञापन बुक करें
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">विज्ञापन</th>
                    <th className="py-2 pr-3 font-semibold">स्थान</th>
                    <th className="py-2 pr-3 font-semibold text-right">कीमत</th>
                    <th className="py-2 pr-3 font-semibold text-right">मेरा कमीशन</th>
                    <th className="py-2 pr-3 font-semibold">स्थिति</th>
                    <th className="py-2 font-semibold text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myCampaigns.map((ad) => {
                    const effStatus = getEffectiveVigyapanStatus(ad);
                    const remDays = getRemainingDays(ad);
                    const st = STATUS_DISPLAY[effStatus] || STATUS_DISPLAY.pending_review;
                    const pay = PAYOUT_DISPLAY[ad.commissionPayoutStatus] || PAYOUT_DISPLAY.pending_approval;
                    const plc = VIGYAPAN_PLACEMENTS.find((p) => p.id === ad.placement);
                    const canApproveThis = canApproveVigyapan(actorRole, ad.submittedByRole);
                    return (
                      <tr key={ad.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{ad.title}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {ad.referenceCode} · {ad.advertiserName}
                          </p>
                          {(ad.replacedFromRef || ad.replacedByRef) && (
                            <p className="text-[11px] text-indigo-700 mt-0.5">
                              {ad.replacedFromRef && `पुराने ${ad.replacedFromRef} की जगह`}
                              {ad.replacedByRef && `अब नया ${ad.replacedByRef} लाइव`}
                            </p>
                          )}
                          {ad.reviewNote && (
                            <p className="text-[11px] text-amber-800 mt-0.5">नोट: {ad.reviewNote}</p>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-slate-700 whitespace-nowrap">
                          <span className="block">{plc?.labelHi}</span>
                          <span className="text-[11px] font-semibold text-amber-800">
                            {VIGYAPAN_FORMAT_MAP[ad.adFormat || 'text']?.shortTagHi || 'टेक्स्ट'}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold">
                          {fmtINR(ad.pricing.grossTotal)}
                        </td>
                        <td className="py-3 pr-3 text-right whitespace-nowrap">
                          <span className="font-mono tabular-nums font-bold text-emerald-700 block">
                            {fmtINR(ad.pricing.commissionAmount)}
                          </span>
                          <span className={`text-[10px] ${pay.textClass}`}>{pay.labelHi}</span>
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className={`font-semibold ${st.textClass}`}>
                            {st.labelHi}
                            {effStatus === 'approved' && remDays > 0 ? ` (${remDays} दिन)` : ''}
                          </span>
                          {ad.approvedByName && (
                            <span className="block text-[10px] text-slate-500">{ad.approvedByName}</span>
                          )}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setModalTarget({ campaign: ad, mode: 'edit' })}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>बदलें</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalTarget({ campaign: ad, mode: 'replace' })}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>नया डालें</span>
                            </button>
                            {effStatus === 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  try {
                                    setVigyapanStatus(ad.id, 'closed', actor, 'स्वामी द्वारा विज्ञापन बंद किया गया।');
                                    showMsg('आपका विज्ञापन बंद कर दिया गया — अब कहीं भी दिखाई नहीं देगा।');
                                  } catch (err: any) {
                                    showMsg(err?.message || 'बंद करने में समस्या आई।');
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <Power className="h-3 w-3" />
                                <span>बंद करें</span>
                              </button>
                            )}
                            {(effStatus === 'expired' || effStatus === 'closed' || effStatus === 'paused') && (
                              <button
                                type="button"
                                onClick={() => {
                                  try {
                                    renewVigyapan(ad.id, ad.durationDays || 7, actor);
                                    showMsg(
                                      canApproveThis
                                        ? 'विज्ञापन नवीनीकृत कर तुरंत लाइव किया गया।'
                                        : 'नवीनीकरण अनुरोध संपादकीय स्वीकृति हेतु भेजा गया।'
                                    );
                                  } catch (err: any) {
                                    showMsg(err?.message || 'नवीनीकरण में समस्या आई।');
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <PlayCircle className="h-3 w-3" />
                                <span>नवीनीकरण</span>
                              </button>
                            )}
                            {effStatus === 'revision_requested' && (
                              <button
                                type="button"
                                onClick={() => {
                                  resubmitVigyapan(ad.id);
                                  showMsg('संशोधित विज्ञापन पुनः अनुमोदन कतार में भेजा गया।');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>पुनः भेजें</span>
                              </button>
                            )}
                            {effStatus === 'approved' && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums pl-1">
                                <Eye className="h-3 w-3" />
                                {ad.clicks}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FREELANCER COMMISSION LEDGER */}
      {subTab === 'commissions' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                फ्रीलांसर एवं संवाददाता कमीशन लेजर
              </h3>
              <p className="text-xs text-slate-500">
                हर स्वीकृत विज्ञापन की कीमत, फ्रीलांसर कमीशन प्रतिशत, देय राशि व भुगतान संदर्भ।
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-700">
              देय: <strong className="text-amber-700">{fmtINR(mode === 'submitter' ? myCommissionSummary.commissionPayable : summary.commissionPayable)}</strong> · भुगतान पूर्ण: <strong className="text-emerald-700">{fmtINR(mode === 'submitter' ? myCommissionSummary.commissionPaid : summary.commissionPaid)}</strong>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">संदर्भ व विज्ञापन</th>
                  <th className="py-2 pr-3 font-semibold">सहयोगी (Freelancer / Staff)</th>
                  <th className="py-2 pr-3 font-semibold text-right">मूल मूल्य</th>
                  <th className="py-2 pr-3 font-semibold text-right">कमीशन %</th>
                  <th className="py-2 pr-3 font-semibold text-right">कमीशन राशि</th>
                  <th className="py-2 pr-3 font-semibold">स्थिति</th>
                  {canManageRates && <th className="py-2 text-right font-semibold">भुगतान कार्रवाई</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(mode === 'submitter' ? myCampaigns : campaigns).map((ad) => {
                  const pay = PAYOUT_DISPLAY[ad.commissionPayoutStatus] || PAYOUT_DISPLAY.pending_approval;
                  return (
                    <tr key={ad.id}>
                      <td className="py-3 pr-3">
                        <p className="font-mono font-semibold text-slate-900">{ad.referenceCode}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">{ad.title}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-800">{ad.submittedByName}</p>
                        <p className="text-[10px] text-slate-500">{ROLE_LABELS[ad.submittedByRole]?.hi}</p>
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums">{fmtINR(ad.pricing.baseAmount)}</td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums">{ad.pricing.commissionRatePct}%</td>
                      <td className="py-3 pr-3 text-right font-mono font-bold tabular-nums text-emerald-700">
                        {fmtINR(ad.pricing.commissionAmount)}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span className={`font-semibold ${pay.textClass}`}>{pay.labelHi}</span>
                        {ad.commissionPaidRef && (
                          <span className="block text-[10px] font-mono text-slate-500">{ad.commissionPaidRef}</span>
                        )}
                      </td>
                      {canManageRates && (
                        <td className="py-3 text-right whitespace-nowrap">
                          {ad.commissionPayoutStatus === 'payable' && ad.pricing.commissionAmount > 0 ? (
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="text"
                                value={payoutRefById[ad.id] || ''}
                                onChange={(e) =>
                                  setPayoutRefById((p) => ({ ...p, [ad.id]: e.target.value }))
                                }
                                placeholder="NEFT/UPI Ref"
                                className="w-24 rounded border border-slate-300 px-2 py-1 text-[10px] font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  markCommissionPaid(ad.id, payoutRefById[ad.id] || '');
                                  showMsg(`${ad.referenceCode} का कमीशन भुगतान दर्ज हुआ।`);
                                }}
                                className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                भुगतान करें
                              </button>
                            </div>
                          ) : ad.commissionPayoutStatus === 'paid' ? (
                            <span className="text-[11px] text-emerald-700 font-semibold">✓ पूर्ण</span>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: RATE CARD & COMMISSION CONFIGURATOR (Admin / Super Admin) */}
      {subTab === 'rates' && canManageRates && (
        <form onSubmit={handleSaveRates} className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-amber-700" />
              <span>विज्ञापन दर कार्ड एवं फ्रीलांसर कमीशन नीति</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              अंतिम अपडेट: {draftRates.updatedBy} · बदलते ही सभी पैनलों का मूल्य कैलकुलेटर अपडेट हो जाता है।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {VIGYAPAN_PLACEMENTS.map((p) => (
              <div key={p.id}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {p.labelHi} (₹ / दिन)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draftRates.dailyRates[p.id]}
                  onChange={(e) =>
                    setDraftRates((prev) => ({
                      ...prev,
                      dailyRates: { ...prev.dailyRates, [p.id]: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <p className="text-xs font-bold text-slate-900">
              विज्ञापन प्रारूप अतिरिक्त दर (Format Addon — ₹ / दिन)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {VIGYAPAN_AD_FORMATS.map((fmt) => (
                <div key={fmt.id}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {fmt.labelHi} (+₹/दिन)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={draftRates.formatAddonDaily?.[fmt.id] ?? fmt.defaultDailyAddon}
                    onChange={(e) =>
                      setDraftRates((prev) => ({
                        ...prev,
                        formatAddonDaily: {
                          ...prev.formatAddonDaily,
                          [fmt.id]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">फीचर्ड हाइलाइट शुल्क (₹/दिन)</label>
              <input
                type="number"
                min={0}
                value={draftRates.featuredAddonDaily}
                onChange={(e) =>
                  setDraftRates((prev) => ({ ...prev, featuredAddonDaily: Number(e.target.value) || 0 }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">GST दर (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={draftRates.gstPct}
                onChange={(e) => setDraftRates((prev) => ({ ...prev, gstPct: Number(e.target.value) || 0 }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-100 pt-4">
            {(['reporter', 'correspondent', 'editor', 'user'] as UserRole[]).map((role) => (
              <div key={role}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {ROLE_LABELS[role].hi} कमीशन (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={draftRates.commissionPctByRole[role]}
                  onChange={(e) =>
                    setDraftRates((prev) => ({
                      ...prev,
                      commissionPctByRole: {
                        ...prev.commissionPctByRole,
                        [role]: Number(e.target.value) || 0,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-red-700 text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>दर कार्ड व कमीशन नियम सहेजें</span>
          </button>
        </form>
      )}

      {modalTarget && (
        <VigyapanEditModal
          campaign={modalTarget.campaign}
          mode={modalTarget.mode}
          actor={actor}
          onClose={() => setModalTarget(null)}
          onSaved={(msg) => {
            setCampaigns(getAllVigyapan());
            showMsg(msg);
          }}
        />
      )}
    </div>
  );
};
