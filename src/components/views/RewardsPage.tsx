import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bell,
  CheckCircle2,
  ClipboardList,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  AdminRewardsOverviewPayload,
  createRewardProgrammeApi,
  disburseRewardAllocationApi,
  disqualifyRewardAllocationApi,
  fetchAdminRewardsOverviewApi,
  fetchMyRewardsApi,
  fetchRewardsMetaApi,
  fetchRewardsShowcaseApi,
  generateProgrammeNomineesApi,
  markRewardNotifReadApi,
  resolveRewardAppealApi,
  reviewRewardAllocationApi,
  RewardsMetaPayload,
  RewardsShowcasePayload,
  setMonthlyBudgetApi,
  submitRewardAppealApi,
  UserRewardsPayload,
} from '../../services/performance/rewardsApiClient';
import type {
  MonthlyRewardAllocationStatus,
  RewardCategoryId,
  RewardOptionType,
  RewardWinnerAllocation,
} from '../../types/performance';
import ceremonyHeroImg from '../../assets/images/rewards_ceremony_hero_1798477372590.jpg';
import certificateShowcaseImg from '../../assets/images/rewards_certificate_showcase_1798477373103.jpg';

interface RewardsPageProps {
  onBack: () => void;
  initialTab?: 'showcase' | 'my' | 'admin';
}

const currentMonthPeriodId = (): string => {
  const now = new Date();
  return `monthly_${now.getUTCFullYear()}_${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
};

const formatInr = (val: number): string =>
  `₹${Number(val || 0).toLocaleString('en-IN')}`;

const STATUS_META: Record<MonthlyRewardAllocationStatus, { label: string; labelHi: string; textCls: string }> = {
  nominated: { label: 'Nominated', labelHi: 'नामित', textCls: 'text-sky-800' },
  under_review: { label: 'Under Review', labelHi: 'समीक्षा में', textCls: 'text-amber-800' },
  approved: { label: 'Approved', labelHi: 'अनुमोदित', textCls: 'text-emerald-800' },
  disbursed: { label: 'Disbursed', labelHi: 'वितरित', textCls: 'text-indigo-800' },
  disqualified: { label: 'Disqualified', labelHi: 'अयोग्य', textCls: 'text-rose-800' },
  appealed: { label: 'Appealed', labelHi: 'अपील दर्ज', textCls: 'text-orange-800' },
  reinstated: { label: 'Reinstated', labelHi: 'बहाल', textCls: 'text-teal-800' },
};

const GOVERNANCE_PILLARS = [
  {
    num: '01',
    title: 'Manual Approval Only',
    titleHi: 'केवल मैन्युअल अनुमोदन',
    detail: 'No monetary award, trophy, or badge is ever released automatically. Every winner requires editorial review and signed approval.',
    detailHi: 'कोई भी नकद राशि, ट्रॉफी या प्रमाणपत्र स्वतः जारी नहीं होता। प्रत्येक विजेता की संपादकीय समीक्षा अनिवार्य है।',
  },
  {
    num: '02',
    title: 'Integrity Over Volume',
    titleHi: 'मात्रा से ऊपर विश्वसनीयता',
    detail: 'Eligibility enforces Trust Score thresholds and multi-day active consistency, preventing fake news or recruitment-only rewards.',
    detailHi: 'न्यूनतम ट्रस्ट स्कोर और निरंतर सक्रियता के नियम फर्जी खबरों या केवल संख्या बढ़ाने वाली प्रवृत्ति को रोकते हैं।',
  },
  {
    num: '03',
    title: 'Documented Appeal Right',
    titleHi: 'लिखित कारण व अपील अधिकार',
    detail: 'Disqualification is permitted solely with recorded evidence and automatically notifies the recipient with a formal right to appeal.',
    detailHi: 'अयोग्यता केवल प्रमाण सहित दर्ज की जाती है और संबंधित सदस्य को औपचारिक अपील का पूर्ण अधिकार मिलता है।',
  },
];

export const RewardsPage: React.FC<RewardsPageProps> = ({ onBack, initialTab = 'showcase' }) => {
  const { currentLanguage } = useLanguage();
  const isHi = currentLanguage === 'hi';
  const { profile } = useUserProfile();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';
  const auth = useMemo(
    () => (profile?.uid && profile?.role ? { uid: profile.uid, role: profile.role } : undefined),
    [profile?.uid, profile?.role]
  );

  const [activeTab, setActiveTab] = useState<'showcase' | 'my' | 'admin'>(
    initialTab === 'admin' && !isAdmin ? 'showcase' : initialTab
  );
  useEffect(() => {
    setActiveTab(initialTab === 'admin' && !isAdmin ? 'showcase' : initialTab);
  }, [initialTab, isAdmin]);

  const [periodId, setPeriodId] = useState<string>(currentMonthPeriodId);
  const [meta, setMeta] = useState<RewardsMetaPayload | null>(null);
  const [showcase, setShowcase] = useState<RewardsShowcasePayload | null>(null);
  const [myRewards, setMyRewards] = useState<UserRewardsPayload | null>(null);
  const [adminData, setAdminData] = useState<AdminRewardsOverviewPayload | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin: budget input
  const [budgetInput, setBudgetInput] = useState<string>('');

  // Admin: programme form
  const [progCategory, setProgCategory] = useState<RewardCategoryId>('best_reporter');
  const [progTitle, setProgTitle] = useState<string>('');
  const [progDesc, setProgDesc] = useState<string>('');
  const [progOptions, setProgOptions] = useState<RewardOptionType[]>([
    'monetary_award',
    'digital_certificate',
    'recognition_badge',
  ]);
  const [progPrize, setProgPrize] = useState<string>('10000');
  const [progBudgetCap, setProgBudgetCap] = useState<string>('10000');
  const [progWinnerCount, setProgWinnerCount] = useState<string>('1');
  const [progAnnouncementDate, setProgAnnouncementDate] = useState<string>(() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [progMinTrust, setProgMinTrust] = useState<string>('70');
  const [progMinVerified, setProgMinVerified] = useState<string>('3');
  const [progMinActiveDays, setProgMinActiveDays] = useState<string>('3');
  const [progSummary, setProgSummary] = useState<string>('');

  // Inline action panels
  const [disburseTarget, setDisburseTarget] = useState<RewardWinnerAllocation | null>(null);
  const [disburseMethod, setDisburseMethod] = useState<string>('Bank Transfer (NEFT)');
  const [disburseRef, setDisburseRef] = useState<string>('');
  const [disqualifyTarget, setDisqualifyTarget] = useState<RewardWinnerAllocation | null>(null);
  const [disqualifyReason, setDisqualifyReason] = useState<string>('');
  const [disqualifyEvidence, setDisqualifyEvidence] = useState<string>('');

  // User appeal form
  const [appealAllocId, setAppealAllocId] = useState<string | null>(null);
  const [appealReason, setAppealReason] = useState<string>('');
  const [appealEvidence, setAppealEvidence] = useState<string>('');

  // Admin appeal resolution notes
  const [appealResolutionMap, setAppealResolutionMap] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchRewardsMetaApi()
      .then((m) => setMeta(m))
      .catch(() => setError('Could not load rewards configuration.'));
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sc = await fetchRewardsShowcaseApi();
      setShowcase(sc);
      if (auth) {
        const mine = await fetchMyRewardsApi(auth);
        setMyRewards(mine);
      } else {
        setMyRewards(null);
      }
      if (auth && isAdmin && /^monthly_\d{4}_(0[1-9]|1[0-2])$/.test(periodId)) {
        const adm = await fetchAdminRewardsOverviewApi(auth, periodId);
        setAdminData(adm);
        setBudgetInput(adm.budget ? String(adm.budget.total_budget_inr) : '');
      } else if (!auth || !isAdmin) {
        setAdminData(null);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load rewards data.');
    } finally {
      setLoading(false);
    }
  }, [auth, isAdmin, periodId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const optionLabel = useCallback(
    (id: RewardOptionType): string => {
      const opt = meta?.reward_options.find((o) => o.id === id);
      if (!opt) return id;
      return isHi ? opt.labelHi : opt.label;
    },
    [meta, isHi]
  );

  const handleCategorySelect = (catId: RewardCategoryId) => {
    setProgCategory(catId);
    const cat = meta?.categories.find((c) => c.id === catId);
    if (cat) {
      setProgOptions([...cat.defaultRewardOptions]);
      setProgPrize(String(cat.defaultPrizeInr));
      setProgBudgetCap(String(cat.defaultPrizeInr * Number(progWinnerCount || 1)));
      setProgMinTrust(String(cat.defaultMinTrustScore));
      setProgMinVerified(String(cat.defaultMinVerifiedActivities));
      setProgMinActiveDays(String(cat.defaultMinActiveDays));
    }
  };

  const handleConfigureCategoryFromShowcase = (catId: RewardCategoryId) => {
    handleCategorySelect(catId);
    setActiveTab('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleOption = (optId: RewardOptionType) => {
    setProgOptions((prev) =>
      prev.includes(optId) ? prev.filter((o) => o !== optId) : [...prev, optId]
    );
  };

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    try {
      await setMonthlyBudgetApi(auth, periodId, Number(budgetInput));
      flash('ok', `Monthly reward budget saved for ${periodId}.`);
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Failed to update monthly budget.');
    }
  };

  const handleCreateProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    if (progOptions.length === 0) {
      flash('err', 'Please select at least one reward option.');
      return;
    }
    try {
      await createRewardProgrammeApi(auth, {
        period_id: periodId,
        category_id: progCategory,
        title: progTitle.trim() || undefined,
        description: progDesc.trim() || undefined,
        reward_options: progOptions,
        prize_amount_inr: Number(progPrize),
        budget_cap_inr: Number(progBudgetCap),
        winner_count: Number(progWinnerCount),
        announcement_date: progAnnouncementDate,
        min_trust_score: Number(progMinTrust),
        min_verified_activities: Number(progMinVerified),
        min_active_days: Number(progMinActiveDays),
        eligibility_summary: progSummary.trim() || undefined,
      });
      setProgTitle('');
      setProgDesc('');
      setProgSummary('');
      flash('ok', 'Reward programme created with transparent eligibility rules.');
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Could not create reward programme.');
    }
  };

  const handleNominate = async (programmeId: string) => {
    if (!auth) return;
    try {
      const res = await generateProgrammeNomineesApi(auth, programmeId);
      flash(
        'ok',
        `Pulled ${res.nominees.length} eligible nominee(s) from leaderboard (${res.skipped_ineligible_count} skipped by safeguards). Approval required before payout.`
      );
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Could not generate nominees.');
    }
  };

  const handleReviewAction = async (allocationId: string, action: 'mark_under_review' | 'approve') => {
    if (!auth) return;
    try {
      await reviewRewardAllocationApi(auth, allocationId, action);
      flash('ok', action === 'approve' ? 'Award formally approved & winner notified.' : 'Allocation marked under review.');
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Review update failed.');
    }
  };

  const handleDisburseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !disburseTarget) return;
    try {
      await disburseRewardAllocationApi(auth, disburseTarget.id, {
        disbursement_method: disburseMethod.trim(),
        disbursement_reference: disburseRef.trim(),
      });
      setDisburseTarget(null);
      setDisburseRef('');
      flash('ok', 'Disbursement recorded & recipient notified.');
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Disbursement failed.');
    }
  };

  const handleDisqualifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !disqualifyTarget) return;
    try {
      await disqualifyRewardAllocationApi(auth, disqualifyTarget.id, {
        reason: disqualifyReason.trim(),
        evidence_reference: disqualifyEvidence.trim(),
      });
      setDisqualifyTarget(null);
      setDisqualifyReason('');
      setDisqualifyEvidence('');
      flash('ok', 'Documented disqualification recorded. Recipient has been notified and may appeal.');
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Disqualification failed.');
    }
  };

  const handleAppealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !appealAllocId) return;
    try {
      await submitRewardAppealApi(auth, {
        allocation_id: appealAllocId,
        reason: appealReason.trim(),
        evidence_reference: appealEvidence.trim(),
      });
      setAppealAllocId(null);
      setAppealReason('');
      setAppealEvidence('');
      flash('ok', 'Your disqualification appeal has been submitted for administrative review.');
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Appeal submission failed.');
    }
  };

  const handleResolveAppeal = async (appealId: string, decision: 'approve_reinstate' | 'reject') => {
    if (!auth) return;
    const resolution = (appealResolutionMap[appealId] || '').trim();
    if (resolution.length < 10) {
      flash('err', 'Please enter a resolution explanation (at least 10 characters).');
      return;
    }
    try {
      await resolveRewardAppealApi(auth, appealId, { decision, resolution });
      flash('ok', decision === 'approve_reinstate' ? 'Appeal upheld; award reinstated to review queue.' : 'Appeal rejected.');
      await loadAll();
    } catch (err: any) {
      flash('err', err?.message || 'Could not resolve appeal.');
    }
  };

  const handleExportCsv = () => {
    if (!adminData) return;
    const header = ['Programme', 'Period', 'Recipient', 'Rank', 'Points', 'Trust', 'Prize_INR', 'Status', 'Certificate', 'Disbursement_Ref'];
    const rows = adminData.allocations.map((a) => [
      `"${a.programme_title.replace(/"/g, '""')}"`,
      a.period_id,
      `"${a.recipient_name.replace(/"/g, '""')}"`,
      a.rank,
      a.period_points,
      a.trust_is_provisional ? 'Provisional' : a.trust_score ?? '',
      a.prize_amount_inr,
      a.status,
      a.certificate_code || '',
      a.disbursement_reference || '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `rewards_report_${adminData.period_id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const categoryCount = meta?.categories.length ?? 10;
  const optionCount = meta?.reward_options.length ?? 9;
  const activeProgCount = showcase?.programmes.length ?? 0;
  const winnerCount = showcase?.winners.length ?? 0;

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#14161B]">
      {/* ZONE 1: HYBRID MODERN OBSIDIAN, BRASS & CRIMSON HERO MARQUEE */}
      <section className="relative overflow-hidden bg-[#0B0D11] text-[#F5F2EB] border-b border-amber-500/20">
        <div className="absolute inset-0">
          <img
            src={ceremonyHeroImg}
            alt="Obsidian crystal and brushed gold press recognition award with crimson presentation box"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right opacity-90"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0B0D11] via-[#0B0D11]/90 md:via-[#0B0D11]/72 to-[#0B0D11]/25"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B0D11] to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-7 pb-10 sm:pt-10 sm:pb-12">
          {/* Quiet Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-stone-300 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 rounded"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isHi ? 'मुख्य पृष्ठ पर लौटें' : 'Back to Portal'}</span>
            </button>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-300 hover:text-white px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-white/5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{isHi ? 'रिफ्रेश' : 'Refresh'}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-red-800 hover:bg-red-700 border border-red-600/40 px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>{isHi ? 'प्रबंधन कक्ष' : 'Manage Awards'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Monumental Title */}
          <div className="mt-10 sm:mt-14 max-w-2xl space-y-4">
            <p className="text-[11px] font-medium tracking-[0.22em] text-amber-300/90 uppercase">
              {isHi ? 'वार्टेनोरा सम्मान एवं पुरस्कार · पारदर्शी चयन प्रणाली' : 'Vartenora Honours · Rewards & Recognition'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-[1.15] tracking-tight text-white [text-wrap:balance]">
              {isHi ? 'मासिक पुरस्कार एवं सम्मान मंच' : 'Monthly Rewards & Recognition'}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-stone-300 max-w-xl tracking-[0.01em]">
              {isHi
                ? 'सत्यापित लीडरबोर्ड रैंकिंग और ट्रस्ट स्कोर सुरक्षा से जुड़ा आधिकारिक पुरस्कार मंच। प्रत्येक सम्मान संपादकीय अनुमोदन, प्रमाणित अभिलेख और पारदर्शी नियम के अधीन है।'
                : 'A hybrid modern honours platform linked directly to verified Leaderboard standings and Trust Score safeguards. Every award follows manual approval, transparent criteria, and a permanent audit record.'}
            </p>
          </div>

          {/* Unboxed Inline Metadata Strip */}
          <div className="mt-10 pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-300 tabular-nums">
            <span>
              <strong className="text-white font-semibold">{categoryCount}</strong>{' '}
              <span className="text-stone-400">{isHi ? 'सम्मान श्रेणियाँ' : 'Award Categories'}</span>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              <strong className="text-white font-semibold">{optionCount}</strong>{' '}
              <span className="text-stone-400">{isHi ? 'पुरस्कार स्वरूप' : 'Recognition Formats'}</span>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              <strong className="text-amber-300 font-semibold">{activeProgCount}</strong>{' '}
              <span className="text-stone-400">{isHi ? 'सक्रिय कार्यक्रम' : 'Active Programmes'}</span>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              <strong className="text-white font-semibold">{winnerCount}</strong>{' '}
              <span className="text-stone-400">{isHi ? 'अनुमोदित विजेता' : 'Approved Winners'}</span>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="text-stone-300">{periodId}</span>
          </div>
        </div>
      </section>

      {/* MAIN CONTAINER */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* ZONE 2: ARCHITECTURAL TAB NAVIGATION RAIL */}
        <nav
          aria-label="Rewards Sections"
          className="grid grid-cols-1 sm:grid-cols-3 border-b border-stone-300"
        >
          <button
            type="button"
            onClick={() => setActiveTab('showcase')}
            className={`group relative text-left px-4 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60 ${
              activeTab === 'showcase' ? 'bg-white' : 'hover:bg-white/60'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`font-brand text-xs tabular-nums ${activeTab === 'showcase' ? 'text-amber-700 font-bold' : 'text-stone-400'}`}>
                01.
              </span>
              <span className="font-editorial text-base sm:text-lg font-bold text-[#14161B] whitespace-nowrap">
                {isHi ? 'सम्मान एवं विजेता' : 'Honours Showcase'}
              </span>
            </div>
            <p className="mt-0.5 pl-7 text-xs text-stone-500 truncate">
              {isHi ? 'सक्रिय कार्यक्रम, 10 श्रेणियाँ व इतिहास' : 'Programmes, 10 categories & winners'}
            </p>
            <span
              className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-200 ${
                activeTab === 'showcase' ? 'bg-amber-700 opacity-100' : 'bg-stone-400 opacity-0 group-hover:opacity-40'
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('my')}
            className={`group relative text-left px-4 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60 ${
              activeTab === 'my' ? 'bg-white' : 'hover:bg-white/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className={`font-brand text-xs tabular-nums ${activeTab === 'my' ? 'text-amber-700 font-bold' : 'text-stone-400'}`}>
                  02.
                </span>
                <span className="font-editorial text-base sm:text-lg font-bold text-[#14161B] whitespace-nowrap">
                  {isHi ? 'मेरे पुरस्कार' : 'My Rewards'}
                </span>
              </div>
              {myRewards && myRewards.unread_count > 0 && (
                <span className="text-[11px] font-semibold text-red-800 tabular-nums whitespace-nowrap">
                  {myRewards.unread_count} {isHi ? 'नए' : 'new'}
                </span>
              )}
            </div>
            <p className="mt-0.5 pl-7 text-xs text-stone-500 truncate">
              {isHi ? 'बैज, प्रमाणपत्र, नामांकन व अपील' : 'Badges, certificates, nominations & appeals'}
            </p>
            <span
              className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-200 ${
                activeTab === 'my' ? 'bg-amber-700 opacity-100' : 'bg-stone-400 opacity-0 group-hover:opacity-40'
              }`}
              aria-hidden="true"
            />
          </button>

          {isAdmin ? (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`group relative text-left px-4 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700/60 ${
                activeTab === 'admin' ? 'bg-white' : 'hover:bg-white/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`font-brand text-xs tabular-nums ${activeTab === 'admin' ? 'text-red-800 font-bold' : 'text-stone-400'}`}>
                  03.
                </span>
                <span className="font-editorial text-base sm:text-lg font-bold text-[#14161B] whitespace-nowrap">
                  {isHi ? 'प्रबंधन एवं ऑडिट' : 'Admin Management'}
                </span>
              </div>
              <p className="mt-0.5 pl-7 text-xs text-stone-500 truncate">
                {isHi ? 'बजट, नामांकन, अनुमोदन व भुगतान' : 'Budgets, nominees, approvals & audit trail'}
              </p>
              <span
                className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-200 ${
                  activeTab === 'admin' ? 'bg-red-800 opacity-100' : 'bg-stone-400 opacity-0 group-hover:opacity-40'
                }`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <div className="px-4 py-4 text-left flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{isHi ? 'संपादकीय सुरक्षा सत्यापित' : 'Verified Governance'}</span>
              </div>
              <p className="mt-0.5 pl-6 text-xs text-stone-500">
                {isHi ? 'कोई स्वतः भुगतान नहीं · पूर्ण अपील अधिकार' : 'Manual approval · Documented appeal right'}
              </p>
            </div>
          )}
        </nav>

        {/* Inline Feedback Notice */}
        {notice && (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
              notice.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[11px] font-semibold underline underline-offset-2 cursor-pointer shrink-0"
            >
              {isHi ? 'बंद करें' : 'Dismiss'}
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs font-medium text-rose-900">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-stone-500">
            <Loader2 className="h-7 w-7 animate-spin text-amber-700" />
            <span className="text-xs font-medium tracking-wide">
              {isHi ? 'पुरस्कार विवरण लोड हो रहा है...' : 'Loading authoritative rewards data...'}
            </span>
          </div>
        )}

        {/* TAB 1: HONOURS SHOWCASE */}
        {!loading && activeTab === 'showcase' && (
          <div className="space-y-12">
            {/* Active Programmes Section (if published) */}
            {showcase && showcase.programmes.length > 0 && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-stone-300">
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14161B]">
                    {isHi ? 'सक्रिय मासिक पुरस्कार कार्यक्रम' : 'Active Monthly Programmes'}
                  </h2>
                  <span className="text-xs text-stone-500 tabular-nums">
                    {showcase.programmes.length} {isHi ? 'खुले कार्यक्रम' : 'published'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {showcase.programmes.map((prog) => (
                    <article
                      key={prog.id}
                      className="bg-white border border-stone-200 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-amber-800 tracking-wide capitalize tabular-nums">
                              {prog.period_id} · {prog.status.replace(/_/g, ' ')}
                            </p>
                            <h3 className="font-editorial text-xl font-bold text-[#14161B] mt-1">
                              {isHi ? prog.title_hi : prog.title}
                            </h3>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-brand text-xl font-bold text-[#14161B] tabular-nums">
                              {prog.prize_amount_inr > 0 ? formatInr(prog.prize_amount_inr) : 'Honour'}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {prog.prize_amount_inr > 0 ? (isHi ? 'प्रति विजेता' : 'per winner') : (isHi ? 'सम्मान स्वरूप' : 'recognition')}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm leading-relaxed text-stone-600">{prog.description}</p>

                        <p className="text-xs text-stone-500">
                          {prog.reward_options.map((opt) => optionLabel(opt)).join(' · ')}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-stone-200 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-stone-700 tabular-nums">
                          <span>
                            {isHi ? 'घोषणा तिथि:' : 'Announcement:'} <strong>{prog.announcement_date}</strong>
                          </span>
                          <span>
                            {isHi ? 'न्यूनतम ट्रस्ट:' : 'Min Trust:'} <strong className="text-emerald-800">{prog.eligibility_rules.min_trust_score}</strong>
                            {' · '}
                            {isHi ? 'सक्रिय दिन:' : 'Active Days:'} <strong>{prog.eligibility_rules.min_active_days}</strong>
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 leading-relaxed">
                          <strong className="text-stone-700">{isHi ? 'पात्रता नियम:' : 'Eligibility:'}</strong>{' '}
                          {prog.eligibility_rules.summary}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Official 10 Award Categories Hybrid Gallery (Always live from meta API!) */}
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-stone-300">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
                    {isHi ? 'आधिकारिक पुरस्कार संरचना' : 'Official Award Architecture'}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#14161B] mt-1">
                    {isHi ? '10 प्रतिष्ठित सम्मान श्रेणियाँ' : '10 Monthly Recognition Categories'}
                  </h2>
                </div>
                <p className="text-xs text-stone-500 max-w-sm">
                  {isHi
                    ? 'प्रत्येक श्रेणी अपने सत्यापित लीडरबोर्ड और न्यूनतम विश्वास मानक से सीधे जुड़ी है।'
                    : 'Each honour connects directly to its role-separated leaderboard and Trust Score gate.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {(meta?.categories || []).map((cat, idx) => {
                  const isChampion = idx === 0;
                  return (
                    <article
                      key={cat.id}
                      className={`rounded-2xl p-6 flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-0.5 ${
                        isChampion
                          ? 'bg-[#12151B] text-[#F5F2EB] border border-amber-400/40 shadow-lg lg:col-span-2'
                          : 'bg-white text-[#14161B] border border-stone-200 hover:shadow-md'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <span
                            className={`font-brand text-xs font-bold tracking-[0.16em] tabular-nums ${
                              isChampion ? 'text-amber-300' : 'text-amber-800'
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span
                            className={`font-brand text-lg sm:text-xl font-bold tabular-nums ${
                              isChampion ? 'text-white' : 'text-[#14161B]'
                            }`}
                          >
                            {cat.defaultPrizeInr > 0 ? formatInr(cat.defaultPrizeInr) : (isHi ? 'मानद सम्मान' : 'Honour')}
                          </span>
                        </div>

                        <div>
                          <h3 className={`font-editorial font-bold ${isChampion ? 'text-2xl text-white' : 'text-lg text-[#14161B]'}`}>
                            {isHi ? cat.titleHi : cat.title}
                          </h3>
                          <p className={`text-xs sm:text-sm leading-relaxed mt-1.5 ${isChampion ? 'text-stone-300 max-w-xl' : 'text-stone-600'}`}>
                            {cat.description}
                          </p>
                        </div>

                        <p className={`text-[11px] leading-relaxed ${isChampion ? 'text-amber-200/80' : 'text-stone-500'}`}>
                          {cat.defaultRewardOptions.map((o) => optionLabel(o)).join(' · ')}
                        </p>
                      </div>

                      <div
                        className={`pt-4 border-t flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums ${
                          isChampion ? 'border-white/15 text-stone-300' : 'border-stone-200 text-stone-600'
                        }`}
                      >
                        <span>
                          {isHi ? 'ट्रस्ट' : 'Trust'} ≥ <strong className={isChampion ? 'text-amber-300' : 'text-emerald-800'}>{cat.defaultMinTrustScore}</strong>
                          {' · '}
                          {isHi ? 'सक्रिय दिन' : 'Days'} ≥ <strong>{cat.defaultMinActiveDays}</strong>
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleConfigureCategoryFromShowcase(cat.id)}
                            className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              isChampion ? 'text-amber-300 hover:text-amber-200' : 'text-red-800 hover:text-red-900'
                            }`}
                          >
                            <span>{isHi ? 'कार्यक्रम बनाएँ' : 'Launch'}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Governance Charter */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-stone-300">
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14161B]">
                  {isHi ? 'निष्पक्ष चयन एवं पारदर्शिता नीति' : 'Safeguards & Editorial Integrity'}
                </h2>
                <span className="text-xs text-stone-500">
                  {isHi ? 'प्रत्येक पुरस्कार हेतु अनिवार्य नियम' : 'Enforced across every monthly cycle'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
                {GOVERNANCE_PILLARS.map((p) => (
                  <div key={p.num} className="space-y-2">
                    <p className="font-brand text-xs font-bold tracking-[0.16em] text-red-800 tabular-nums">
                      {p.num}.
                    </p>
                    <h3 className="font-editorial text-base font-bold text-[#14161B]">
                      {isHi ? p.titleHi : p.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-stone-600">
                      {isHi ? p.detailHi : p.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Approved Winners & Award History */}
            <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              {!showcase || showcase.winners.length === 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-5 bg-[#12151B] relative min-h-[260px] overflow-hidden">
                    <img
                      src={certificateShowcaseImg}
                      alt="Archival cotton certificate, gold medal, and matte black pen"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover lg:h-full"
                    />
                  </div>
                  <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-6">
                    <div className="space-y-3">
                      <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
                        {isHi ? 'स्थायी विजेता अभिलेख' : 'Approved Winners Registry'}
                      </p>
                      <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#14161B] [text-wrap:balance]">
                        {isHi
                          ? 'इस माह के अनुमोदित विजेता शीघ्र घोषित होंगे'
                          : 'Verified award recipients will appear here upon approval'}
                      </h2>
                      <p className="text-sm leading-relaxed text-stone-600 max-w-xl">
                        {isHi
                          ? 'लीडरबोर्ड से योग्य उम्मीदवारों के नामांकन के बाद, संपादकीय अनुमोदन होते ही उनके प्रमाणपत्र कोड और सम्मान विवरण यहाँ सार्वजनिक किए जाते हैं।'
                          : 'Once administrators pull eligible nominees from the verified Leaderboard and approve their records, official certificate codes and recognition details are published permanently here.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-200">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('admin')}
                          className="rounded-lg bg-red-800 hover:bg-red-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {isHi ? 'नया कार्यक्रम शुरू करें' : 'Create Monthly Programme'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveTab('my')}
                        className="rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-5 py-2.5 text-xs font-semibold text-[#14161B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isHi ? 'मेरे पुरस्कार देखें' : 'View My Rewards'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-stone-300">
                    <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14161B]">
                      {isHi ? 'अनुमोदित विजेता एवं पुरस्कार इतिहास' : 'Approved Winners & Award History'}
                    </h2>
                    <span className="text-xs text-stone-500 tabular-nums">
                      {showcase.winners.length} {isHi ? 'सम्मानित विजेता' : 'verified awards'}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 text-stone-500 font-medium">
                          <th className="py-3 pr-4">{isHi ? 'पुरस्कार' : 'Award'}</th>
                          <th className="py-3 pr-4">{isHi ? 'विजेता' : 'Recipient'}</th>
                          <th className="py-3 pr-4">{isHi ? 'क्षेत्र' : 'Location'}</th>
                          <th className="py-3 pr-4 text-right">{isHi ? 'अंक' : 'Points'}</th>
                          <th className="py-3 pr-4 text-right">{isHi ? 'ट्रस्ट' : 'Trust'}</th>
                          <th className="py-3 pr-4 text-right">{isHi ? 'राशि' : 'Prize'}</th>
                          <th className="py-3 pr-4">{isHi ? 'प्रमाणपत्र' : 'Certificate'}</th>
                          <th className="py-3">{isHi ? 'स्थिति' : 'Status'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 tabular-nums">
                        {showcase.winners.map((w) => {
                          const st = STATUS_META[w.status as MonthlyRewardAllocationStatus];
                          return (
                            <tr key={w.id} className="hover:bg-stone-50/80 transition-colors">
                              <td className="py-3.5 pr-4">
                                <p className="font-semibold text-[#14161B]">{w.programme_title}</p>
                                <p className="text-[11px] text-stone-500">{w.period_id} · #{w.rank}</p>
                              </td>
                              <td className="py-3.5 pr-4">
                                <p className="font-medium text-[#14161B]">{w.recipient_name}</p>
                                <p className="text-[11px] text-stone-500">{w.recipient_designation}</p>
                              </td>
                              <td className="py-3.5 pr-4 text-stone-600">{w.recipient_location}</td>
                              <td className="py-3.5 pr-4 text-right font-brand font-bold text-[#14161B]">{w.period_points}</td>
                              <td className="py-3.5 pr-4 text-right font-medium text-emerald-800">
                                {w.trust_is_provisional ? 'Provisional' : `${w.trust_score}/100`}
                              </td>
                              <td className="py-3.5 pr-4 text-right font-semibold text-[#14161B]">
                                {w.prize_amount_inr > 0 ? formatInr(w.prize_amount_inr) : 'Honour'}
                              </td>
                              <td className="py-3.5 pr-4 font-mono text-[11px] text-amber-800">{w.certificate_code || '—'}</td>
                              <td className={`py-3.5 font-semibold whitespace-nowrap ${st?.textCls || 'text-stone-700'}`}>
                                {isHi ? st?.labelHi || w.status : st?.label || w.status}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: MY REWARDS */}
        {!loading && activeTab === 'my' && (
          <div className="space-y-8">
            {!auth ? (
              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
                <div className="md:col-span-5 bg-[#12151B] min-h-[220px]">
                  <img
                    src={certificateShowcaseImg}
                    alt="Press honour certificate and brass medal"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover md:h-full"
                  />
                </div>
                <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center gap-3">
                  <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
                    {isHi ? 'व्यक्तिगत सम्मान डैशबोर्ड' : 'Personal Recognition Ledger'}
                  </p>
                  <h2 className="font-editorial text-2xl font-bold text-[#14161B]">
                    {isHi ? 'अपने पुरस्कार देखने के लिए लॉगिन करें' : 'Sign in to view your honours and certificates'}
                  </h2>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {isHi
                      ? 'यहाँ आपके अर्जित बैज, डिजिटल प्रमाणपत्र, नामांकन इतिहास, अधिसूचनाएँ और अपील स्थिति दिखाई देंगी।'
                      : 'Access your earned recognition badges, issued digital certificates, nomination status, notifications, and appeal submissions.'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Badges & Digital Certificates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                      <h3 className="font-editorial text-lg font-bold text-[#14161B] flex items-center gap-2">
                        <Award className="h-4 w-4 text-amber-700" />
                        <span>{isHi ? 'अर्जित सम्मान बैज' : 'Earned Recognition Badges'}</span>
                      </h3>
                      <span className="text-xs text-stone-500 tabular-nums">{myRewards?.earned_badges.length ?? 0}</span>
                    </div>
                    {!myRewards || myRewards.earned_badges.length === 0 ? (
                      <p className="text-xs text-stone-500 py-4">
                        {isHi ? 'अभी कोई सम्मान बैज अर्जित नहीं हुआ है।' : 'No earned recognition badges recorded yet.'}
                      </p>
                    ) : (
                      <ul className="divide-y divide-stone-100">
                        {myRewards.earned_badges.map((b) => (
                          <li key={b.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#14161B]">{b.title}</span>
                            <span className="text-stone-500 tabular-nums">{b.period_id}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                      <h3 className="font-editorial text-lg font-bold text-[#14161B] flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-red-800" />
                        <span>{isHi ? 'डिजिटल प्रमाणपत्र' : 'Digital Certificates'}</span>
                      </h3>
                      <span className="text-xs text-stone-500 tabular-nums">{myRewards?.certificates.length ?? 0}</span>
                    </div>
                    {!myRewards || myRewards.certificates.length === 0 ? (
                      <p className="text-xs text-stone-500 py-4">
                        {isHi ? 'अभी कोई डिजिटल प्रमाणपत्र जारी नहीं हुआ है।' : 'No issued digital certificates yet.'}
                      </p>
                    ) : (
                      <ul className="divide-y divide-stone-100">
                        {myRewards.certificates.map((c) => (
                          <li key={c.code} className="py-3 flex items-center justify-between gap-3 text-xs">
                            <span className="font-semibold text-[#14161B]">
                              {c.title} <span className="text-stone-500 font-normal">· {c.period_id}</span>
                            </span>
                            <span className="font-mono text-[11px] text-amber-800 shrink-0">{c.code}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {/* My Reward History & Nominations */}
                <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                  <h3 className="font-editorial text-lg font-bold text-[#14161B] pb-3 border-b border-stone-200">
                    {isHi ? 'मेरा पुरस्कार इतिहास एवं नामांकन' : 'My Reward History & Nominations'}
                  </h3>
                  {!myRewards || myRewards.allocations.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4">
                      {isHi ? 'अभी आपका कोई पुरस्कार नामांकन दर्ज नहीं है।' : 'You have no reward nominations recorded yet.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-200">
                      {myRewards.allocations.map((a) => {
                        const st = STATUS_META[a.status];
                        return (
                          <div key={a.id} className="py-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-[#14161B]">
                                  {a.programme_title} <span className="text-stone-500 font-normal">· {a.period_id}</span>
                                </p>
                                <p className="text-stone-500 mt-0.5 tabular-nums">
                                  Rank #{a.rank} · {a.period_points} pts · {formatInr(a.prize_amount_inr)}
                                </p>
                              </div>
                              <span className={`font-semibold whitespace-nowrap ${st.textCls}`}>
                                {isHi ? st.labelHi : st.label}
                              </span>
                            </div>
                            {a.status === 'disqualified' && (
                              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-2.5">
                                <p className="text-rose-900 font-medium">
                                  <strong>{isHi ? 'अयोग्यता कारण:' : 'Disqualification Reason:'}</strong> {a.disqualification_reason}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setAppealAllocId(a.id)}
                                  className="rounded-lg bg-red-800 hover:bg-red-900 text-white px-3.5 py-1.5 font-semibold cursor-pointer"
                                >
                                  {isHi ? 'अपील दर्ज करें' : 'Submit Appeal'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {appealAllocId && (
                    <form onSubmit={handleAppealSubmit} className="mt-4 rounded-xl border border-amber-300 bg-amber-50/70 p-5 space-y-3 text-xs">
                      <h4 className="font-editorial text-base font-bold text-[#14161B]">
                        {isHi ? 'अयोग्यता अपील दर्ज करें' : 'File Disqualification Appeal'}
                      </h4>
                      <textarea
                        required
                        minLength={10}
                        placeholder={isHi ? 'कारण लिखें (कम से कम 10 अक्षर)' : 'Explain why this disqualification should be reviewed (min 10 characters)'}
                        value={appealReason}
                        onChange={(e) => setAppealReason(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white p-3"
                        rows={2}
                      />
                      <input
                        required
                        minLength={4}
                        placeholder={isHi ? 'सहायक प्रमाण संदर्भ (जैसे स्टोरी आईडी)' : 'Supporting Evidence Reference (e.g. story ID, verification doc)'}
                        value={appealEvidence}
                        onChange={(e) => setAppealEvidence(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
                      />
                      <div className="flex items-center gap-2">
                        <button type="submit" className="rounded-lg bg-[#14161B] hover:bg-stone-800 text-white px-4 py-2 font-semibold cursor-pointer">
                          {isHi ? 'अपील जमा करें' : 'Submit Appeal'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAppealAllocId(null)}
                          className="rounded-lg border border-stone-300 bg-white px-4 py-2 font-semibold text-stone-700 cursor-pointer"
                        >
                          {isHi ? 'रद्द करें' : 'Cancel'}
                        </button>
                      </div>
                    </form>
                  )}
                </section>

                {/* Reward Notifications */}
                <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
                  <h3 className="font-editorial text-lg font-bold text-[#14161B] flex items-center gap-2 pb-3 border-b border-stone-200">
                    <Bell className="h-4 w-4 text-amber-700" />
                    <span>{isHi ? 'पुरस्कार अधिसूचनाएँ' : 'Reward Notifications'}</span>
                  </h3>
                  {!myRewards || myRewards.notifications.length === 0 ? (
                    <p className="text-xs text-stone-500 py-2">
                      {isHi ? 'अभी कोई अधिसूचना नहीं है।' : 'No notifications yet.'}
                    </p>
                  ) : (
                    <ul className="divide-y divide-stone-200">
                      {myRewards.notifications.map((n) => (
                        <li key={n.id} className="py-3.5 flex items-start justify-between gap-4 text-xs">
                          <div className="space-y-0.5">
                            <p className={`font-semibold ${n.read ? 'text-stone-700' : 'text-[#14161B]'}`}>{n.title}</p>
                            <p className="text-stone-600">{n.message}</p>
                          </div>
                          {!n.read && (
                            <button
                              type="button"
                              onClick={async () => {
                                await markRewardNotifReadApi(auth, n.id);
                                await loadAll();
                              }}
                              className="shrink-0 text-[11px] font-semibold text-red-800 hover:text-red-900 underline underline-offset-2 cursor-pointer"
                            >
                              {isHi ? 'पढ़ा हुआ' : 'Mark Read'}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* TAB 3: ADMIN MANAGEMENT */}
        {!loading && activeTab === 'admin' && isAdmin && adminData && (
          <div className="space-y-8">
            {/* Monthly Budget & KPI Summary */}
            <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
                    {isHi ? 'वित्तीय नियंत्रण' : 'Budget Governance'}
                  </p>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14161B] mt-0.5">
                    {isHi ? `मासिक बजट एवं रिपोर्ट (${adminData.period_id})` : `Monthly Budget & Report (${adminData.period_id})`}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <input
                    type="month"
                    value={periodId.replace('monthly_', '').replace('_', '-')}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(val)) {
                        setPeriodId(`monthly_${val.replace('-', '_')}`);
                      }
                    }}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs"
                    aria-label="Select reward month"
                  />
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14161B] hover:bg-stone-800 text-white px-4 py-2 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isHi ? 'CSV रिपोर्ट डाउनलोड' : 'Export CSV'}</span>
                  </button>
                </div>
              </div>

              <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 tabular-nums">
                <div>
                  <dt className="text-xs text-stone-500">{isHi ? 'कुल मासिक बजट' : 'Monthly Budget'}</dt>
                  <dd className="font-brand text-2xl sm:text-3xl font-bold text-[#14161B] mt-1">
                    {formatInr(adminData.report.total_budget_inr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">{isHi ? 'आवंटित सीमा' : 'Committed Caps'}</dt>
                  <dd className="font-brand text-2xl sm:text-3xl font-bold text-amber-800 mt-1">
                    {formatInr(adminData.report.total_committed_budget_inr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">{isHi ? 'अनुमोदित राशि' : 'Approved Amount'}</dt>
                  <dd className="font-brand text-2xl sm:text-3xl font-bold text-emerald-800 mt-1">
                    {formatInr(adminData.report.total_approved_inr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-stone-500">{isHi ? 'वितरित राशि' : 'Disbursed'}</dt>
                  <dd className="font-brand text-2xl sm:text-3xl font-bold text-red-800 mt-1">
                    {formatInr(adminData.report.total_disbursed_inr)}
                  </dd>
                </div>
              </dl>

              <form onSubmit={handleSaveBudget} className="flex flex-wrap items-center gap-3 pt-4 border-t border-stone-200 text-xs">
                <input
                  type="number"
                  min={0}
                  required
                  placeholder={isHi ? 'मासिक बजट दर्ज करें (₹)' : 'Set Monthly Budget (INR)'}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 w-60 tabular-nums"
                />
                <button type="submit" className="rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white px-5 py-2 font-semibold transition-colors cursor-pointer whitespace-nowrap">
                  {isHi ? 'बजट सुरक्षित करें' : 'Save Monthly Budget'}
                </button>
              </form>
            </section>

            {/* Create Reward Programme */}
            <form onSubmit={handleCreateProgramme} className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5 text-xs">
              <div className="pb-3 border-b border-stone-200">
                <h2 className="font-editorial text-xl font-bold text-[#14161B]">
                  {isHi ? 'नया पुरस्कार कार्यक्रम बनाएँ (10 श्रेणियाँ)' : 'Create Reward Programme (10 Categories)'}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'पुरस्कार श्रेणी' : 'Reward Category'}</label>
                  <select
                    value={progCategory}
                    onChange={(e) => handleCategorySelect(e.target.value as RewardCategoryId)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-[#14161B]"
                  >
                    {(meta?.categories || []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {isHi ? c.titleHi : c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'कस्टम शीर्षक (वैकल्पिक)' : 'Custom Title (optional)'}</label>
                  <input
                    type="text"
                    value={progTitle}
                    onChange={(e) => setProgTitle(e.target.value)}
                    placeholder={isHi ? 'श्रेणी नाम स्वतः प्रयुक्त होगा' : 'Defaults to category title'}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'घोषणा तिथि' : 'Announcement Date'}</label>
                  <input
                    type="date"
                    required
                    value={progAnnouncementDate}
                    onChange={(e) => setProgAnnouncementDate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'पुरस्कार राशि / विजेता (₹)' : 'Prize Amount / Winner (INR)'}</label>
                  <input type="number" min={0} value={progPrize} onChange={(e) => setProgPrize(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'बजट सीमा (₹)' : 'Budget Cap (INR)'}</label>
                  <input type="number" min={0} value={progBudgetCap} onChange={(e) => setProgBudgetCap(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'अधिकतम विजेता' : 'Max Winners'}</label>
                  <input type="number" min={1} max={10} value={progWinnerCount} onChange={(e) => setProgWinnerCount(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'न्यूनतम ट्रस्ट स्कोर (60–100)' : 'Min Trust Score (60–100)'}</label>
                  <input type="number" min={60} max={100} value={progMinTrust} onChange={(e) => setProgMinTrust(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'न्यूनतम सत्यापित योगदान' : 'Min Verified Contributions'}</label>
                  <input type="number" min={1} value={progMinVerified} onChange={(e) => setProgMinVerified(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" />
                </div>
                <div>
                  <label className="block font-medium text-stone-600 mb-1.5">{isHi ? 'न्यूनतम सक्रिय दिन' : 'Min Active Days'}</label>
                  <input type="number" min={1} value={progMinActiveDays} onChange={(e) => setProgMinActiveDays(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums" />
                </div>
              </div>

              <div>
                <p className="font-medium text-stone-600 mb-2">{isHi ? 'पुरस्कार स्वरूप चुनें (9 विकल्प)' : 'Reward Formats (9 Available)'}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(meta?.reward_options || []).map((opt) => {
                    const checked = progOptions.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                          checked
                            ? 'border-amber-700 bg-amber-50 text-[#14161B] font-medium'
                            : 'border-stone-200 bg-stone-50/60 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOption(opt.id)}
                          className="accent-amber-700"
                        />
                        <span className="truncate">{isHi ? opt.labelHi : opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder={isHi ? 'कार्यक्रम विवरण (वैकल्पिक)' : 'Programme description (optional)'}
                  value={progDesc}
                  onChange={(e) => setProgDesc(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2"
                />
                <input
                  type="text"
                  placeholder={isHi ? 'पात्रता नियम सारांश (वैकल्पिक)' : 'Transparent eligibility summary (optional)'}
                  value={progSummary}
                  onChange={(e) => setProgSummary(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2"
                />
              </div>

              <button
                type="submit"
                className="rounded-lg bg-red-800 hover:bg-red-900 text-white px-5 py-2.5 font-semibold transition-colors cursor-pointer"
              >
                {isHi ? 'पुरस्कार कार्यक्रम जारी करें' : 'Create Reward Programme'}
              </button>
            </form>

            {/* Programmes & Leaderboard Nomination */}
            <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-xs">
              <h2 className="font-editorial text-lg font-bold text-[#14161B] flex items-center gap-2 pb-3 border-b border-stone-200">
                <Users className="h-4 w-4 text-amber-700" />
                <span>{isHi ? 'कार्यक्रम एवं लीडरबोर्ड नामांकन' : 'Programmes & Leaderboard Nomination'}</span>
              </h2>
              {adminData.programmes.length === 0 ? (
                <p className="text-stone-500">{isHi ? 'अभी कोई कार्यक्रम नहीं बनाया गया है।' : 'No programmes created yet.'}</p>
              ) : (
                <div className="divide-y divide-stone-200">
                  {adminData.programmes.map((p) => (
                    <div key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#14161B] text-sm">
                          {p.title} <span className="text-stone-500 font-normal text-xs">· {p.period_id}</span>
                        </p>
                        <p className="text-stone-500 mt-0.5 tabular-nums">
                          Cap {formatInr(p.budget_cap_inr)} · Winners {p.winner_count} · Announce {p.announcement_date} · Status <strong className="text-stone-700">{p.status}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={p.status === 'cancelled' || p.status === 'completed'}
                        onClick={() => handleNominate(p.id)}
                        className="rounded-lg bg-[#14161B] hover:bg-stone-800 disabled:opacity-40 text-white px-4 py-2 font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {isHi ? 'लीडरबोर्ड से नाम लाएँ' : 'Pull Nominees'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Winner Review, Approval & Disbursement Queue */}
            <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-xs">
              <h2 className="font-editorial text-lg font-bold text-[#14161B] pb-3 border-b border-stone-200">
                {isHi ? 'विजेता समीक्षा, अनुमोदन एवं वितरण सूची' : 'Winner Review, Approval & Disbursement Queue'}
              </h2>
              {adminData.allocations.length === 0 ? (
                <p className="text-stone-500">
                  {isHi ? 'अभी कोई नामांकन नहीं है। ऊपर से लीडरबोर्ड उम्मीदवार लाएँ।' : 'No nominees yet. Pull eligible nominees from the leaderboard above.'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500 font-medium">
                        <th className="py-2.5 pr-3">{isHi ? 'कार्यक्रम' : 'Programme'}</th>
                        <th className="py-2.5 pr-3">{isHi ? 'उम्मीदवार' : 'Recipient'}</th>
                        <th className="py-2.5 pr-3 text-right">{isHi ? 'अंक / ट्रस्ट' : 'Pts / Trust'}</th>
                        <th className="py-2.5 pr-3 text-right">{isHi ? 'राशि' : 'Prize'}</th>
                        <th className="py-2.5 pr-3">{isHi ? 'स्थिति' : 'Status'}</th>
                        <th className="py-2.5">{isHi ? 'कार्रवाई' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 tabular-nums">
                      {adminData.allocations.map((a) => {
                        const st = STATUS_META[a.status];
                        return (
                          <tr key={a.id}>
                            <td className="py-3 pr-3 font-semibold text-[#14161B]">{a.programme_title}</td>
                            <td className="py-3 pr-3">
                              <p className="font-medium text-[#14161B]">{a.recipient_name}</p>
                              <p className="text-[11px] text-stone-500">#{a.rank} · {a.recipient_location}</p>
                            </td>
                            <td className="py-3 pr-3 text-right">{a.period_points} / {a.trust_is_provisional ? 'Prov.' : a.trust_score}</td>
                            <td className="py-3 pr-3 text-right font-semibold">{formatInr(a.prize_amount_inr)}</td>
                            <td className={`py-3 pr-3 font-semibold whitespace-nowrap ${st.textCls}`}>
                              {isHi ? st.labelHi : st.label}
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap gap-1.5">
                                {(a.status === 'nominated' || a.status === 'under_review') && (
                                  <button
                                    type="button"
                                    onClick={() => handleReviewAction(a.id, 'approve')}
                                    className="rounded-md bg-emerald-800 hover:bg-emerald-900 text-white px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    {isHi ? 'अनुमोदन' : 'Approve'}
                                  </button>
                                )}
                                {a.status === 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => setDisburseTarget(a)}
                                    className="rounded-md bg-[#14161B] hover:bg-stone-800 text-white px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    {isHi ? 'वितरण दर्ज' : 'Disburse'}
                                  </button>
                                )}
                                {['nominated', 'under_review', 'approved'].includes(a.status) && (
                                  <button
                                    type="button"
                                    onClick={() => setDisqualifyTarget(a)}
                                    className="rounded-md border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    {isHi ? 'अयोग्य' : 'Disqualify'}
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
              )}

              {disburseTarget && (
                <form onSubmit={handleDisburseSubmit} className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-3">
                  <p className="font-semibold text-[#14161B]">
                    {isHi ? 'वितरण दर्ज करें' : 'Record Disbursement'} — {disburseTarget.recipient_name} ({formatInr(disburseTarget.prize_amount_inr)})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      required
                      value={disburseMethod}
                      onChange={(e) => setDisburseMethod(e.target.value)}
                      placeholder="Method (e.g. NEFT / UPI / Trophy Courier)"
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                    />
                    <input
                      required
                      minLength={4}
                      value={disburseRef}
                      onChange={(e) => setDisburseRef(e.target.value)}
                      placeholder="UTR / Reference Code"
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-lg bg-[#14161B] text-white px-4 py-2 font-semibold cursor-pointer">
                      {isHi ? 'वितरण पक्का करें' : 'Confirm Disbursement'}
                    </button>
                    <button type="button" onClick={() => setDisburseTarget(null)} className="rounded-lg border border-stone-300 bg-white px-4 py-2 font-semibold cursor-pointer">
                      {isHi ? 'रद्द करें' : 'Cancel'}
                    </button>
                  </div>
                </form>
              )}

              {disqualifyTarget && (
                <form onSubmit={handleDisqualifySubmit} className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-3">
                  <p className="font-semibold text-rose-900">
                    {isHi ? 'प्रमाणित अयोग्यता दर्ज करें' : 'Documented Disqualification'} — {disqualifyTarget.recipient_name}
                  </p>
                  <textarea
                    required
                    minLength={10}
                    value={disqualifyReason}
                    onChange={(e) => setDisqualifyReason(e.target.value)}
                    placeholder="Documented reason (min 10 characters)"
                    className="w-full rounded-lg border border-rose-300 bg-white p-2.5"
                    rows={2}
                  />
                  <input
                    required
                    minLength={4}
                    value={disqualifyEvidence}
                    onChange={(e) => setDisqualifyEvidence(e.target.value)}
                    placeholder="Verified evidence reference"
                    className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-lg bg-red-800 text-white px-4 py-2 font-semibold cursor-pointer">
                      {isHi ? 'अयोग्यता दर्ज करें' : 'Confirm Disqualification'}
                    </button>
                    <button type="button" onClick={() => setDisqualifyTarget(null)} className="rounded-lg border border-stone-300 bg-white px-4 py-2 font-semibold cursor-pointer">
                      {isHi ? 'रद्द करें' : 'Cancel'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Disqualification Appeals & Audit Trail */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-xs">
                <h2 className="font-editorial text-lg font-bold text-[#14161B] pb-3 border-b border-stone-200">
                  {isHi ? 'अयोग्यता अपील समीक्षा' : 'Disqualification Appeals'}
                </h2>
                {adminData.appeals.length === 0 ? (
                  <p className="text-stone-500">{isHi ? 'कोई अपील दर्ज नहीं है।' : 'No appeals filed.'}</p>
                ) : (
                  <div className="divide-y divide-stone-200">
                    {adminData.appeals.map((ap) => (
                      <div key={ap.id} className="py-3.5 space-y-2.5">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-[#14161B]">{ap.id} · {ap.user_id}</span>
                          <span className="font-semibold text-amber-800 capitalize">{ap.status}</span>
                        </div>
                        <p className="text-stone-600">
                          <strong>Reason:</strong> {ap.reason} · <strong>Evidence:</strong> {ap.evidence_reference}
                        </p>
                        {ap.status === 'open' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              placeholder="Resolution explanation (min 10 chars)"
                              value={appealResolutionMap[ap.id] || ''}
                              onChange={(e) => setAppealResolutionMap((m) => ({ ...m, [ap.id]: e.target.value }))}
                              className="flex-1 min-w-[180px] rounded-lg border border-stone-300 bg-white px-2.5 py-1.5"
                            />
                            <button
                              type="button"
                              onClick={() => handleResolveAppeal(ap.id, 'approve_reinstate')}
                              className="rounded-md bg-emerald-800 text-white px-3 py-1.5 font-semibold cursor-pointer"
                            >
                              {isHi ? 'बहाल करें' : 'Reinstate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveAppeal(ap.id, 'reject')}
                              className="rounded-md border border-rose-300 bg-rose-50 text-rose-800 px-3 py-1.5 font-semibold cursor-pointer"
                            >
                              {isHi ? 'अस्वीकार' : 'Reject'}
                            </button>
                          </div>
                        )}
                        {ap.resolution && (
                          <p className="text-stone-500"><strong>Resolution:</strong> {ap.resolution}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-xs">
                <h2 className="font-editorial text-lg font-bold text-[#14161B] pb-3 border-b border-stone-200">
                  {isHi ? 'स्थायी ऑडिट रिकॉर्ड' : 'Immutable Reward Audit Trail'}
                </h2>
                {adminData.audit_logs.length === 0 ? (
                  <p className="text-stone-500">{isHi ? 'अभी कोई ऑडिट प्रविष्टि नहीं है।' : 'No audit entries recorded yet.'}</p>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-stone-100">
                    {adminData.audit_logs.map((log) => (
                      <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-[#14161B]">{log.action}</span>{' '}
                          <span className="text-stone-500">by {log.actor_id} ({log.actor_role}) · {log.reference_id}</span>
                          {log.reason && <p className="text-stone-600 mt-0.5">{log.reason}</p>}
                        </div>
                        <span className="text-[11px] text-stone-400 tabular-nums">{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RewardsPage;
