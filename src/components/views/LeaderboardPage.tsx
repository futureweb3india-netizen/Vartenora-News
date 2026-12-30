import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  MapPin,
  Award,
  AlertCircle,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Lock,
  UserPlus,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { ALL_INDIAN_STATES, getStateName } from '../../data/indiaStates';
import { useLanguage } from '../../context/LanguageContext';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  fetchLeaderboardMetaApi,
  fetchLeaderboardRankingsApi,
  finalizeMonthlyPeriodApi,
  LeaderboardMetaPayload,
  upsertLeaderboardProfileApi,
} from '../../services/performance/leaderboardApiClient';
import {
  fetchPublicLeaderboardProfileApi,
  type PublicLeaderboardProfilePayload,
} from '../../services/performance/analyticsApiClient';
import type {
  LeaderboardCategoryId,
  LeaderboardDisplayRow,
  LeaderboardGeoFilterLevel,
  LeaderboardQueryResult,
  LeaderboardRoleBucket,
  LeaderboardTimeframe,
} from '../../types/performance';
import crestHeroImg from '../../assets/images/leaderboard_crest_hero_1798469595643.jpg';
import medalLaureateImg from '../../assets/images/leaderboard_medal_laureate_1798469600521.jpg';
import archiveBannerImg from '../../assets/images/leaderboard_archive_banner_1798469598447.jpg';

interface LeaderboardPageProps {
  onBack: () => void;
  onNavigate?: (view: string) => void;
}

const TIMEFRAME_LABELS: Record<LeaderboardTimeframe, { en: string; hi: string }> = {
  weekly: { en: 'Weekly', hi: 'साप्ताहिक' },
  monthly: { en: 'Monthly', hi: 'मासिक' },
  quarterly: { en: 'Quarterly', hi: 'त्रैमासिक' },
  annual: { en: 'Annual', hi: 'वार्षिक' },
  lifetime: { en: 'Lifetime', hi: 'सर्वकालिक' },
};

const GEO_LABELS: Record<LeaderboardGeoFilterLevel, { en: string; hi: string }> = {
  national: { en: 'National', hi: 'राष्ट्रीय' },
  state: { en: 'State', hi: 'राज्य' },
  division: { en: 'Division', hi: 'संभाग' },
  district: { en: 'District', hi: 'जिला' },
  block: { en: 'Block', hi: 'ब्लॉक' },
  village: { en: 'Village / Ward', hi: 'ग्राम / वार्ड' },
};

const ROLE_BUCKET_LABELS: Record<LeaderboardRoleBucket, string> = {
  reporter: 'Reporter',
  freelancer: 'Freelancer',
  franchise_owner: 'Franchise Owner',
  state_partner: 'State Partner',
  media_partner: 'Media Partner',
  advertiser: 'Advertiser',
  team_leader: 'Team Leader',
  management: 'Management',
};

const QUICK_CATEGORY_OPTIONS: Array<{
  id: LeaderboardCategoryId;
  index: string;
  label: string;
  labelHi: string;
  subtitle: string;
  subtitleHi: string;
}> = [
  {
    id: 'national_top_reporters',
    index: '01',
    label: 'Reporters',
    labelHi: 'रिपोर्टर्स',
    subtitle: 'Editorial & Ground Reporting',
    subtitleHi: 'संपादकीय एवं ग्राउंड रिपोर्टिंग',
  },
  {
    id: 'national_top_freelancers',
    index: '02',
    label: 'Freelancers',
    labelHi: 'फ्रीलांसर्स',
    subtitle: 'Independent Contributors',
    subtitleHi: 'स्वतंत्र पत्रकार एवं योगदानकर्ता',
  },
  {
    id: 'national_top_franchise_owners',
    index: '03',
    label: 'Franchise Owners',
    labelHi: 'फ्रेंचाइज़ी',
    subtitle: 'District & State Media Units',
    subtitleHi: 'जिला एवं राज्य मीडिया इकाइयाँ',
  },
];

const RANKING_METHODOLOGY = [
  {
    num: '01',
    title: 'Eligible Period Points',
    titleHi: 'सत्यापित अवधि अंक',
    detail: 'Primary ranking driven strictly by editorially verified contributions inside the selected timeframe.',
    detailHi: 'केवल संपादकीय रूप से सत्यापित योगदानों से अर्जित अंकों पर मुख्य रैंकिंग।',
  },
  {
    num: '02',
    title: 'Trust Score Gate',
    titleHi: 'विश्वसनीयता स्कोर सुरक्षा',
    detail: 'Minimum credibility threshold and first tie-breaker protecting editorial integrity.',
    detailHi: 'न्यूनतम विश्वसनीयता मानक एवं प्रथम टाई-ब्रेकर जो गुणवत्ता सुनिश्चित करता है।',
  },
  {
    num: '03',
    title: 'Verified Quality Score',
    titleHi: 'सत्यापित गुणवत्ता अंक',
    detail: 'Second tie-breaker measuring factual accuracy, depth, and editorial review strength.',
    detailHi: 'तथ्यात्मक सटीकता, गहराई और संपादकीय समीक्षा पर आधारित द्वितीय टाई-ब्रेकर।',
  },
  {
    num: '04',
    title: 'Monthly Consistency',
    titleHi: 'मासिक निरंतरता',
    detail: 'Third tie-breaker rewarding steady, responsible journalism over burst volume.',
    detailHi: 'अचानक संख्या बढ़ाने के बजाय निरंतर और जिम्मेदार पत्रकारिता को प्राथमिकता।',
  },
];

/** Bespoke geometric laureate crest exclusively for the Top 3 podium */
const LaureateCrest: React.FC<{ rank: 1 | 2 | 3 }> = ({ rank }) => {
  const palette =
    rank === 1
      ? { ring: '#D97706', inner: '#F59E0B', text: '#FEF3C7', bg: 'rgba(217, 119, 6, 0.14)' }
      : rank === 2
      ? { ring: '#64748B', inner: '#94A3B8', text: '#1E293B', bg: 'rgba(100, 116, 139, 0.10)' }
      : { ring: '#9A3412', inner: '#C2410C', text: '#431407', bg: 'rgba(154, 52, 18, 0.10)' };

  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill={palette.bg} stroke={palette.ring} strokeWidth="1.2" />
      <circle cx="22" cy="22" r="16" fill="none" stroke={palette.inner} strokeWidth="0.7" strokeDasharray="2 2.4" />
      <path
        d="M14 29c-2.5-3.2-3.2-7.8-1.6-11.8M30 29c2.5-3.2 3.2-7.8 1.6-11.8"
        fill="none"
        stroke={palette.ring}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <text
        x="22"
        y="26.5"
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
        fontFamily="Cinzel, Georgia, serif"
        fill={palette.text}
      >
        {rank}
      </text>
    </svg>
  );
};

const renderRankMovement = (row: LeaderboardDisplayRow) => {
  if (row.is_new_entry) {
    return (
      <span className="text-[11px] font-semibold tracking-wide text-amber-800 whitespace-nowrap">
        New
      </span>
    );
  }
  if (row.rank_movement === null || row.rank_movement === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-stone-400 text-xs font-medium tabular-nums">
        <Minus className="h-3 w-3" />0
      </span>
    );
  }
  if (row.rank_movement > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-emerald-700 text-xs font-semibold tabular-nums">
        <TrendingUp className="h-3.5 w-3.5" />+{row.rank_movement}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-rose-700 text-xs font-semibold tabular-nums">
      <TrendingDown className="h-3.5 w-3.5" />
      {row.rank_movement}
    </span>
  );
};

const PortraitAvatar: React.FC<{
  name: string;
  photoUrl: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'dark' | 'light' | 'gold';
}> = ({ name, photoUrl, size = 'md', tone = 'light' }) => {
  const [imgError, setImgError] = useState(false);
  const initials = (name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const sizeClass =
    size === 'xl'
      ? 'h-20 w-20 text-xl'
      : size === 'lg'
      ? 'h-16 w-16 text-lg'
      : size === 'sm'
      ? 'h-10 w-10 text-xs'
      : 'h-12 w-12 text-sm';

  const frameClass =
    tone === 'gold'
      ? 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-[#12151B]'
      : tone === 'dark'
      ? 'ring-1 ring-white/20'
      : 'ring-1 ring-stone-300';

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} ${frameClass} rounded-full object-cover bg-stone-200 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} ${frameClass} rounded-full font-brand font-semibold flex items-center justify-center shrink-0 ${
        tone === 'gold'
          ? 'bg-gradient-to-br from-amber-500/30 to-stone-900 text-amber-200'
          : tone === 'dark'
          ? 'bg-stone-800 text-stone-100'
          : 'bg-[#17191E] text-amber-100'
      }`}
    >
      {initials || 'VN'}
    </div>
  );
};

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ onBack, onNavigate }) => {
  const { currentLanguage } = useLanguage();
  const isHi = currentLanguage === 'hi';
  const { profile } = useUserProfile();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';
  const auth = useMemo(
    () => (profile?.uid && profile?.role ? { uid: profile.uid, role: profile.role } : undefined),
    [profile?.uid, profile?.role]
  );

  const [meta, setMeta] = useState<LeaderboardMetaPayload | null>(null);
  const [categoryId, setCategoryId] = useState<LeaderboardCategoryId>('national_top_reporters');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showDeepFilters, setShowDeepFilters] = useState(false);
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('monthly');
  const [periodId, setPeriodId] = useState<string>('');
  const [geoLevel, setGeoLevel] = useState<LeaderboardGeoFilterLevel>('national');
  const [stateFilter, setStateFilter] = useState<string>('');
  const [divisionFilter, setDivisionFilter] = useState<string>('');
  const [districtFilter, setDistrictFilter] = useState<string>('');
  const [blockFilter, setBlockFilter] = useState<string>('');
  const [villageFilter, setVillageFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  const [data, setData] = useState<LeaderboardQueryResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Public Profile Dossier Modal (PII-free)
  const [selectedProfile, setSelectedProfile] = useState<PublicLeaderboardProfilePayload | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Admin Controls
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [pfUid, setPfUid] = useState('');
  const [pfName, setPfName] = useState('');
  const [pfDesignation, setPfDesignation] = useState('Field Reporter');
  const [pfRole, setPfRole] = useState<LeaderboardRoleBucket>('reporter');
  const [pfState, setPfState] = useState('Madhya Pradesh');
  const [pfDistrict, setPfDistrict] = useState('');
  const [pfBlock, setPfBlock] = useState('');
  const [pfVillage, setPfVillage] = useState('');
  const [pfFranchiseLevel, setPfFranchiseLevel] = useState('');
  const [pfVerified, setPfVerified] = useState(true);

  useEffect(() => {
    fetchLeaderboardMetaApi()
      .then((m) => {
        setMeta(m);
        if (m.periods.length > 0 && !periodId) {
          setPeriodId(m.periods[0].id);
        }
      })
      .catch(() => {
        setError('Unable to load leaderboard configuration from backend.');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRankings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchLeaderboardRankingsApi({
        category: categoryId,
        timeframe,
        period_id: timeframe === 'monthly' && periodId ? periodId : undefined,
        geo_level: geoLevel,
        state: geoLevel !== 'national' ? stateFilter : undefined,
        division:
          geoLevel === 'division' || geoLevel === 'district' || geoLevel === 'block' || geoLevel === 'village'
            ? divisionFilter
            : undefined,
        district:
          geoLevel === 'district' || geoLevel === 'block' || geoLevel === 'village' ? districtFilter : undefined,
        block: geoLevel === 'block' || geoLevel === 'village' ? blockFilter : undefined,
        village: geoLevel === 'village' ? villageFilter : undefined,
        role: roleFilter,
      });
      setData(result);
    } catch (err: any) {
      setError(err?.message || 'Could not fetch leaderboard rankings.');
    } finally {
      setLoading(false);
    }
  }, [categoryId, timeframe, periodId, geoLevel, stateFilter, divisionFilter, districtFilter, blockFilter, villageFilter, roleFilter]);

  useEffect(() => {
    loadRankings();
  }, [loadRankings]);

  const handleOpenProfile = async (userId: string) => {
    setProfileModalOpen(true);
    setProfileLoading(true);
    setProfileError(null);
    setSelectedProfile(null);
    try {
      const detail = await fetchPublicLeaderboardProfileApi(userId);
      setSelectedProfile(detail);
    } catch (err: any) {
      setProfileError(err?.message || 'Unable to load public profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleCategoryChange = (nextId: LeaderboardCategoryId) => {
    setCategoryId(nextId);
    setRoleFilter('all');
    const cfg = meta?.categories.find((c) => c.id === nextId);
    if (cfg) {
      setGeoLevel(cfg.defaultGeoLevel);
      if (cfg.defaultGeoLevel !== 'national') {
        setShowDeepFilters(true);
      }
    }
  };

  const handleGeoChange = (nextLevel: LeaderboardGeoFilterLevel) => {
    setGeoLevel(nextLevel);
    if (nextLevel !== 'national') {
      setShowDeepFilters(true);
    }
  };

  const handleFinalizePeriod = async () => {
    if (!auth || !periodId) return;
    setAdminNotice(null);
    try {
      const res = await finalizeMonthlyPeriodApi(auth, periodId);
      setAdminNotice({
        type: 'ok',
        text: `Finalized ${res.period.id} with ${res.snapshots_created} immutable historical snapshots.`,
      });
      const updatedMeta = await fetchLeaderboardMetaApi();
      setMeta(updatedMeta);
      await loadRankings();
    } catch (err: any) {
      setAdminNotice({ type: 'err', text: err?.message || 'Failed to finalize period.' });
    }
  };

  const handleSaveParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setAdminNotice(null);
    try {
      await upsertLeaderboardProfileApi(auth, {
        user_id: pfUid.trim(),
        name: pfName.trim(),
        designation: pfDesignation.trim(),
        role_bucket: pfRole,
        state: pfState,
        district: pfDistrict.trim() || undefined,
        block: pfBlock.trim() || undefined,
        village: pfVillage.trim() || undefined,
        franchise_level: pfFranchiseLevel.trim() || undefined,
        verified_badge: pfVerified,
      });
      setPfUid('');
      setPfName('');
      setAdminNotice({ type: 'ok', text: 'Public leaderboard profile saved (no private PII stored).' });
      await loadRankings();
    } catch (err: any) {
      setAdminNotice({ type: 'err', text: err?.message || 'Could not save participant profile.' });
    }
  };

  const activeCategory = meta?.categories.find((c) => c.id === categoryId) || data?.category;
  const topThree = data?.entries.slice(0, 3) || [];
  const restEntries = data?.entries.slice(3, 10) || [];
  const leaderPoints = Math.max(1, topThree[0]?.period_points || 1);
  const first = topThree[0];
  const second = topThree[1];
  const third = topThree[2];

  const activePeriodLabel = data?.period_id || periodId || 'Current Month';
  const activeCategoryTitle = isHi ? activeCategory?.titleHi || activeCategory?.title : activeCategory?.title;

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#14161B]">
      {/* ZONE 1: OBSIDIAN & BURNISHED BRASS CEREMONIAL MARQUEE */}
      <section className="relative overflow-hidden bg-[#0B0D11] text-[#F5F2EB] border-b border-amber-500/20">
        {/* Bespoke Sculptural Brass Trophy Visual */}
        <div className="absolute inset-0">
          <img
            src={crestHeroImg}
            alt="Vartenora Press Honours brass trophy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right opacity-85"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0B0D11] via-[#0B0D11]/90 md:via-[#0B0D11]/75 to-[#0B0D11]/30"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B0D11] to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-7 pb-10 sm:pt-10 sm:pb-12">
          {/* Quiet Top Utility Line */}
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
                onClick={loadRankings}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-300 hover:text-white px-3 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-white/5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{isHi ? 'रिफ्रेश' : 'Refresh'}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowAdminPanel((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-amber-100 px-3 py-2 rounded-lg border border-amber-400/35 hover:border-amber-300/60 bg-amber-500/10 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{isHi ? 'एडमिन नियंत्रण' : 'Admin Desk'}</span>
                </button>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('rewards')}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#111317] bg-amber-400 hover:bg-amber-300 px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>{isHi ? 'सम्मान एवं पुरस्कार' : 'Rewards Archive'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Monumental Title Block */}
          <div className="mt-10 sm:mt-14 max-w-2xl space-y-4">
            <p className="text-[11px] font-medium tracking-[0.22em] text-amber-300/90 uppercase">
              {isHi ? 'वार्टेनोरा प्रेस सम्मान · सत्यापित राष्ट्रीय रैंकिंग' : 'Vartenora Press Honours · Verified Rankings'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-[1.15] tracking-tight text-white [text-wrap:balance]">
              {isHi ? 'राष्ट्रीय मीडिया उत्कृष्टता सम्मान सूची' : 'Hall of Media Excellence'}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-stone-300 max-w-xl tracking-[0.01em]">
              {isHi
                ? 'तथ्य-सत्यापित पत्रकारिता, ज़मीनी रिपोर्टिंग और संपादकीय विश्वसनीयता का आधिकारिक मंच। प्रत्येक भूमिका के लिए पृथक रैंकिंग प्रणाली और पूर्ण पारदर्शिता।'
                : 'An official honour roll recognising verified reporting, field impact, and editorial credibility across India — with role-separated boards and full scoring transparency.'}
            </p>
          </div>

          {/* Unboxed Inline Edition Metadata Strip */}
          <div className="mt-10 pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-300 tabular-nums">
            <span>
              <span className="text-stone-400">{isHi ? 'श्रेणी:' : 'Board:'}</span>{' '}
              <strong className="text-white font-semibold">{activeCategoryTitle || 'National Top 10 Reporters'}</strong>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              <span className="text-stone-400">{isHi ? 'अवधि:' : 'Period:'}</span>{' '}
              <strong className="text-white font-semibold">{activePeriodLabel}</strong>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              <span className="text-stone-400">{isHi ? 'न्यूनतम विश्वास:' : 'Trust Gate:'}</span>{' '}
              <strong className="text-amber-300 font-semibold">{activeCategory?.minTrustScore ?? 60}/100</strong>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              <span className="text-stone-400">{isHi ? 'पात्र उम्मीदवार:' : 'Eligible:'}</span>{' '}
              <strong className="text-white font-semibold">{data?.total_eligible_candidates ?? 0}</strong>
            </span>
            {data?.from_snapshot && (
              <>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-amber-200 font-medium">
                  <Lock className="h-3.5 w-3.5" />
                  <span>{isHi ? 'अंतिम एवं लॉक स्नैपशॉट' : 'Finalized Snapshot'}</span>
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* MAIN ARCHIVAL CONTENT CONTAINER */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        {/* ZONE 2: FLAGSHIP BOARD TABS & OPERATIONAL UTILITY BAR */}
        <section className="space-y-6">
          {/* 3 Flagship Boards — Hairline Architectural Tabs */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-b border-stone-300">
            {QUICK_CATEGORY_OPTIONS.map((opt) => {
              const active = categoryId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleCategoryChange(opt.id)}
                  className={`group relative text-left px-4 py-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60 ${
                    active ? 'bg-white' : 'hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span
                        className={`font-brand text-xs tabular-nums ${
                          active ? 'text-amber-700 font-bold' : 'text-stone-400'
                        }`}
                      >
                        {opt.index}.
                      </span>
                      <span className="font-editorial text-lg sm:text-xl font-bold text-[#14161B] truncate">
                        {isHi ? opt.labelHi : opt.label}
                      </span>
                    </div>
                    {active && (
                      <span className="text-[11px] font-medium text-amber-700 whitespace-nowrap shrink-0">
                        {isHi ? 'सक्रिय' : 'Selected'}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 pl-7 text-xs text-stone-500">
                    {isHi ? opt.subtitleHi : opt.subtitle}
                  </p>
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-200 ${
                      active ? 'bg-amber-700 opacity-100' : 'bg-stone-400 opacity-0 group-hover:opacity-40'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Control Ribbon: Timeframe · Geo Scope · Period · All 13 Boards */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-stone-200">
            <div className="flex flex-wrap items-center gap-1 bg-stone-200/70 p-1 rounded-lg w-fit">
              {(['weekly', 'monthly', 'quarterly', 'annual', 'lifetime'] as LeaderboardTimeframe[]).map((tf) => {
                const active = timeframe === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60 ${
                      active
                        ? 'bg-[#14161B] text-amber-100 shadow-xs'
                        : 'text-stone-700 hover:text-[#14161B] hover:bg-white/60'
                    }`}
                  >
                    {isHi ? TIMEFRAME_LABELS[tf].hi : TIMEFRAME_LABELS[tf].en}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Quick Geo Scope Toggle */}
              <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white p-0.5 text-xs">
                {(['national', 'state', 'district'] as LeaderboardGeoFilterLevel[]).map((lvl) => {
                  const active = geoLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleGeoChange(lvl)}
                      className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active ? 'bg-amber-700 text-white' : 'text-stone-700 hover:text-[#14161B]'
                      }`}
                    >
                      {isHi ? GEO_LABELS[lvl].hi : GEO_LABELS[lvl].en}
                    </button>
                  );
                })}
              </div>

              {timeframe === 'monthly' && meta && meta.periods.length > 0 && (
                <select
                  value={periodId}
                  onChange={(e) => setPeriodId(e.target.value)}
                  aria-label="Select monthly ranking period"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-[#14161B] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60"
                >
                  {meta.periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.status === 'finalized' ? 'Finalized' : 'Open'}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setShowDeepFilters((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-stone-500" />
                <span>{isHi ? 'क्षेत्र फ़िल्टर' : 'Filters'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAllCategories((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-medium text-[#14161B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {showAllCategories ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>{isHi ? 'सभी 13 श्रेणियाँ' : 'All 13 Boards'}</span>
              </button>
            </div>
          </div>

          {/* Expandable Full 13 Role-Separated Honours Directory */}
          {showAllCategories && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-stone-200">
                <h2 className="font-editorial text-lg font-bold text-[#14161B]">
                  {isHi ? '13 पृथक भूमिका-आधारित सम्मान सूचियाँ' : '13 Role-Separated Honours Boards'}
                </h2>
                <span className="text-xs text-stone-500">
                  {isHi
                    ? 'असंबंधित भूमिकाओं की कभी समान मानदंड से तुलना नहीं की जाती'
                    : 'Unrelated roles are never compared with identical scoring rules'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-1 divide-y sm:divide-y-0 divide-stone-100">
                {(meta?.categories || []).map((cat, idx) => {
                  const active = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        handleCategoryChange(cat.id);
                        setShowAllCategories(false);
                      }}
                      className={`group flex items-baseline justify-between gap-3 py-3 border-b border-stone-100 text-left transition-colors cursor-pointer ${
                        active ? 'text-amber-800' : 'text-stone-800 hover:text-[#14161B]'
                      }`}
                    >
                      <span className="flex items-baseline gap-2.5 min-w-0">
                        <span className="font-brand text-[11px] tabular-nums text-stone-400 shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className={`text-sm truncate ${active ? 'font-bold' : 'font-medium group-hover:underline'}`}>
                          {isHi ? cat.titleHi : cat.title}
                        </span>
                      </span>
                      <span className="text-[11px] text-stone-500 tabular-nums shrink-0">
                        ≥{cat.minTrustScore}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Expandable Deep Geographic & Role Filter Drawer */}
          {showDeepFilters && (
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 text-xs">
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-medium text-stone-500 mb-1.5">
                    <MapPin className="h-3 w-3" /> {isHi ? 'भौगोलिक स्तर' : 'Region Scope'}
                  </label>
                  <select
                    value={geoLevel}
                    onChange={(e) => setGeoLevel(e.target.value as LeaderboardGeoFilterLevel)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-[#14161B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60"
                  >
                    {(['national', 'state', 'division', 'district', 'block', 'village'] as LeaderboardGeoFilterLevel[]).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {isHi ? GEO_LABELS[lvl].hi : GEO_LABELS[lvl].en}
                      </option>
                    ))}
                  </select>
                </div>

                {geoLevel !== 'national' && (
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                      {isHi ? 'राज्य / केंद्र शासित प्रदेश' : 'State / UT (36)'}
                    </label>
                    <select
                      value={stateFilter}
                      onChange={(e) => setStateFilter(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-[#14161B]"
                    >
                      <option value="">{isHi ? 'सभी राज्य' : 'All States'}</option>
                      {ALL_INDIAN_STATES.map((st) => (
                        <option key={st.id} value={st.nameEn}>
                          {getStateName(st.id, currentLanguage)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {(geoLevel === 'division' || geoLevel === 'district' || geoLevel === 'block' || geoLevel === 'village') && (
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                      {isHi ? 'संभाग' : 'Division'}
                    </label>
                    <input
                      type="text"
                      value={divisionFilter}
                      onChange={(e) => setDivisionFilter(e.target.value)}
                      placeholder={isHi ? 'उदा. भोपाल' : 'e.g. Bhopal'}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]"
                    />
                  </div>
                )}

                {(geoLevel === 'district' || geoLevel === 'block' || geoLevel === 'village') && (
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                      {isHi ? 'जिला' : 'District'}
                    </label>
                    <input
                      type="text"
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                      placeholder={isHi ? 'जिले का नाम' : 'District name'}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]"
                    />
                  </div>
                )}

                {(geoLevel === 'block' || geoLevel === 'village') && (
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                      {isHi ? 'ब्लॉक' : 'Block'}
                    </label>
                    <input
                      type="text"
                      value={blockFilter}
                      onChange={(e) => setBlockFilter(e.target.value)}
                      placeholder={isHi ? 'ब्लॉक का नाम' : 'Block name'}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]"
                    />
                  </div>
                )}

                {geoLevel === 'village' && (
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                      {isHi ? 'ग्राम / वार्ड' : 'Village / Ward'}
                    </label>
                    <input
                      type="text"
                      value={villageFilter}
                      onChange={(e) => setVillageFilter(e.target.value)}
                      placeholder={isHi ? 'ग्राम या वार्ड' : 'Village or Ward'}
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1.5">
                    {isHi ? 'भूमिका फ़िल्टर' : 'Role Filter'}
                  </label>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-[#14161B]"
                  >
                    <option value="all">{isHi ? 'सभी पात्र भूमिकाएँ' : 'All Allowed Roles'}</option>
                    {(activeCategory?.allowedRoles || []).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_BUCKET_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Admin Desk Panel (collapsible) */}
          {isAdmin && showAdminPanel && (
            <div className="bg-white border border-stone-300 rounded-xl p-6 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-editorial text-lg font-bold text-[#14161B]">
                    {isHi ? 'एडमिन अवधि एवं सार्वजनिक प्रोफ़ाइल डेस्क' : 'Admin Period & Public Profile Desk'}
                  </h2>
                  <p className="text-stone-500 mt-0.5">
                    {isHi
                      ? 'केवल सार्वजनिक प्रदर्शन विवरण सहेजे जाते हैं। निजी ईमेल, फ़ोन और समीक्षा टिप्पणियाँ कभी प्रकाशित नहीं होतीं।'
                      : 'Only public display fields are stored. Private emails, phones, and disciplinary notes are never published.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFinalizePeriod}
                  className="rounded-lg bg-amber-700 hover:bg-amber-800 px-4 py-2 font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isHi ? `महीना फ़ाइनल करें (${periodId || 'चालू'})` : `Finalize Month (${periodId || 'Current'})`}
                </button>
              </div>

              {adminNotice && (
                <div
                  className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 font-medium ${
                    adminNotice.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  {adminNotice.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  <span>{adminNotice.text}</span>
                </div>
              )}

              <form onSubmit={handleSaveParticipant} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input type="text" required placeholder="User UID" value={pfUid} onChange={(e) => setPfUid(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <input type="text" required placeholder="Display Name" value={pfName} onChange={(e) => setPfName(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <input type="text" required placeholder="Designation" value={pfDesignation} onChange={(e) => setPfDesignation(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <select value={pfRole} onChange={(e) => setPfRole(e.target.value as LeaderboardRoleBucket)} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-[#14161B]">
                  {Object.entries(ROLE_BUCKET_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <select value={pfState} onChange={(e) => setPfState(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-[#14161B]">
                  {ALL_INDIAN_STATES.map((st) => (
                    <option key={st.id} value={st.nameEn}>{getStateName(st.id, currentLanguage)}</option>
                  ))}
                </select>
                <input type="text" placeholder="District" value={pfDistrict} onChange={(e) => setPfDistrict(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <input type="text" placeholder="Block (optional)" value={pfBlock} onChange={(e) => setPfBlock(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <input type="text" placeholder="Village / Ward (optional)" value={pfVillage} onChange={(e) => setPfVillage(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <input type="text" placeholder="Franchise Level (optional)" value={pfFranchiseLevel} onChange={(e) => setPfFranchiseLevel(e.target.value)} className="rounded-lg border border-stone-300 px-3 py-2 text-[#14161B]" />
                <label className="inline-flex items-center gap-2 font-medium text-stone-700 lg:col-span-2">
                  <input type="checkbox" checked={pfVerified} onChange={(e) => setPfVerified(e.target.checked)} className="accent-amber-700" />
                  <span>{isHi ? 'सत्यापित योगदानकर्ता बैज' : 'Verified contributor badge'}</span>
                </label>
                <button type="submit" className="rounded-lg bg-[#14161B] hover:bg-stone-800 px-4 py-2 font-semibold text-white transition-colors cursor-pointer whitespace-nowrap">
                  {isHi ? 'प्रोफ़ाइल सहेजें' : 'Save Public Profile'}
                </button>
              </form>
            </div>
          )}
        </section>

        {/* LOADING STATE */}
        {loading && (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-stone-500">
            <Loader2 className="h-7 w-7 animate-spin text-amber-700" />
            <span className="text-xs font-medium tracking-wide">
              {isHi ? 'सत्यापित रैंकिंग की गणना की जा रही है...' : 'Calculating verified standings...'}
            </span>
          </div>
        )}

        {/* ERROR STATE */}
        {!loading && error && (
          <div className="bg-white border border-rose-200 rounded-xl p-10 text-center space-y-4">
            <AlertCircle className="h-8 w-8 text-rose-700 mx-auto" />
            <p className="font-editorial text-lg font-bold text-[#14161B]">{error}</p>
            <button
              type="button"
              onClick={loadRankings}
              className="rounded-lg bg-[#14161B] hover:bg-stone-800 px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {isHi ? 'पुनः प्रयास करें' : 'Retry'}
            </button>
          </div>
        )}

        {/* ZONE 3: PRESTIGE EMPTY-STATE MUSEUM PEDESTAL (When no live verified candidates exist yet) */}
        {!loading && !error && data && data.entries.length === 0 && (
          <section className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Museum Laureate Medal Showcase */}
              <div className="lg:col-span-5 relative bg-[#111317] flex items-center justify-center overflow-hidden min-h-[300px]">
                <img
                  src={medalLaureateImg}
                  alt="Laureate medal crafted in satin brushed gold"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover lg:h-full"
                />
                <div
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0D11]/90 via-[#0B0D11]/40 to-transparent p-6"
                  aria-hidden="true"
                >
                  <p className="text-[11px] font-medium tracking-[0.18em] text-amber-300/90 uppercase">
                    {isHi ? 'स्थायी सम्मान प्रतीक' : 'Vartenora Press Medal'}
                  </p>
                  <p className="font-serif text-xs italic text-stone-300 mt-1">
                    {isHi ? 'सत्यापित एवं उच्च विश्वसनीयता वाले शीर्ष पत्रकारों हेतु आरक्षित' : 'Reserved exclusively for editorially verified leading contributors.'}
                  </p>
                </div>
              </div>

              {/* Archival Editorial Notice & Live Eligibility Rules */}
              <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
                <div className="space-y-4">
                  <p className="text-xs font-medium tracking-wide text-amber-800">
                    {activeCategoryTitle} · {data.geo_label} · {activePeriodLabel}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#14161B] leading-snug [text-wrap:balance]">
                    {isHi
                      ? 'इस श्रेणी की सत्यापित रैंकिंग शीघ्र प्रकाशित होगी'
                      : 'Verified standings for this honour roll are awaiting nominations'}
                  </h2>
                  <p className="text-sm leading-relaxed text-stone-600 max-w-xl">
                    {isHi
                      ? 'यह सार्वजनिक सम्मान मंच केवल संपादकीय रूप से अनुमोदित Performance Points और Trust Score जाँच से सत्यापित नामों को ही प्रदर्शित करता है। यहाँ किसी भी प्रकार की काल्पनिक या नकली रैंकिंग नहीं दिखाई जाती।'
                      : 'This public honour roll displays only live backend rankings validated by editorially approved Performance Points and Trust Score safeguards. Placeholder or fabricated entries are never shown as live records.'}
                  </p>
                </div>

                {/* Live Category Eligibility Metadata (Hairline DL) */}
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-stone-200 text-xs">
                  <div>
                    <dt className="text-stone-500">{isHi ? 'न्यूनतम विश्वास स्कोर' : 'Minimum Trust Gate'}</dt>
                    <dd className="font-brand text-xl font-bold text-[#14161B] tabular-nums mt-1">
                      {activeCategory?.minTrustScore ?? 60}
                      <span className="text-xs font-sans font-normal text-stone-500"> / 100</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">{isHi ? 'अवधि स्थिति' : 'Period Status'}</dt>
                    <dd className="font-editorial text-lg font-bold text-[#14161B] capitalize mt-1">
                      {data.period_status}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">{isHi ? 'शीर्ष स्थान सीमा' : 'Honour Roll Size'}</dt>
                    <dd className="font-brand text-xl font-bold text-[#14161B] tabular-nums mt-1">
                      Top {activeCategory?.limit ?? 10}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAllCategories(true)}
                    className="rounded-lg bg-[#14161B] hover:bg-stone-800 px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isHi ? 'सभी 13 सूचियाँ देखें' : 'Explore All 13 Boards'}
                  </button>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('rewards')}
                      className="rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-5 py-2.5 text-xs font-semibold text-[#14161B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isHi ? 'पुरस्कार एवं सम्मान' : 'Open Rewards Showcase'}
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowAdminPanel(true)}
                      className="text-xs font-semibold text-amber-800 hover:text-amber-900 underline underline-offset-4 px-2 py-2 cursor-pointer whitespace-nowrap"
                    >
                      {isHi ? 'प्रतिभागी पंजीकृत करें' : 'Register Contributor'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ZONE 4: PRESTIGE TOP 3 PODIUM STAGE (When live rankings exist) */}
        {!loading && !error && data && topThree.length > 0 && (
          <section aria-label="Top 3 Podium" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
                  {isHi ? 'शीर्ष तीन सम्मान विजेता' : 'Laureate Podium'}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#14161B] mt-1">
                  {activeCategoryTitle}
                </h2>
              </div>
              <p className="text-xs text-stone-500 tabular-nums">
                {data.geo_label} · {data.period_id} · {data.period_status}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              {/* Rank #2 — Architectural Silver Plinth */}
              {second && (
                <button
                  type="button"
                  onClick={() => handleOpenProfile(second.user_id)}
                  className="order-2 md:order-1 text-left bg-white border border-stone-300 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg cursor-pointer flex flex-col justify-between min-h-[290px]"
                >
                  <div className="flex items-center justify-between">
                    <LaureateCrest rank={2} />
                    <span className="text-[11px] font-semibold tracking-[0.14em] text-stone-500 uppercase">
                      {isHi ? 'द्वितीय स्थान' : 'Silver Laureate'}
                    </span>
                  </div>

                  <div className="mt-6 flex items-center gap-4">
                    <PortraitAvatar name={second.name} photoUrl={second.photo_url} size="md" tone="light" />
                    <div className="min-w-0">
                      <p className="font-editorial text-xl font-bold text-[#14161B] truncate flex items-center gap-1.5">
                        <span className="truncate">{second.name}</span>
                        {second.verified_badge && <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />}
                      </p>
                      <p className="text-xs text-stone-600 truncate mt-0.5">{second.designation}</p>
                      <p className="text-xs text-stone-500 truncate">{second.location_label}</p>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-stone-200 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-stone-500">{isHi ? 'अवधि अंक' : 'Period Points'}</p>
                      <p className="font-brand text-3xl font-bold text-[#14161B] tabular-nums leading-none mt-1">
                        {second.period_points}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-xs font-medium text-stone-600 tabular-nums">
                        {second.trust_is_provisional ? 'Provisional' : `Trust ${second.trust_score}/100`}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                        {isHi ? 'प्रोफ़ाइल देखें' : 'View Dossier'}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              )}

              {/* Rank #1 — Elevated Obsidian & Burnished Gold Champion Plinth */}
              {first && (
                <button
                  type="button"
                  onClick={() => handleOpenProfile(first.user_id)}
                  className="order-1 md:order-2 text-left bg-[#12151B] text-[#F5F2EB] border border-amber-400/50 rounded-2xl p-7 sm:p-8 shadow-xl transition-transform duration-200 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between min-h-[340px]"
                >
                  <div className="flex items-center justify-between">
                    <LaureateCrest rank={1} />
                    <span className="text-[11px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
                      {isHi ? 'सर्वोच्च विजेता' : 'Champion Laureate'}
                    </span>
                  </div>

                  <div className="mt-7 flex items-center gap-4">
                    <PortraitAvatar name={first.name} photoUrl={first.photo_url} size="xl" tone="gold" />
                    <div className="min-w-0">
                      <p className="font-editorial text-2xl font-bold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{first.name}</span>
                        {first.verified_badge && <ShieldCheck className="h-5 w-5 text-amber-300 shrink-0" />}
                      </p>
                      <p className="text-xs text-stone-300 truncate mt-1">{first.designation}</p>
                      <p className="text-xs text-stone-400 truncate">{first.location_label}</p>
                    </div>
                  </div>

                  <div className="mt-7 pt-5 border-t border-white/15 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] tracking-wide text-amber-300/90">{isHi ? 'अग्रणी स्कोर' : 'Leading Score'}</p>
                      <p className="font-brand text-4xl sm:text-5xl font-bold text-white tabular-nums leading-none mt-1.5">
                        {first.period_points}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-xs font-medium text-emerald-300 tabular-nums">
                        {first.trust_is_provisional ? 'Provisional' : `Trust ${first.trust_score}/100`}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                        {isHi ? 'प्रोफ़ाइल देखें' : 'View Dossier'}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              )}

              {/* Rank #3 — Antique Bronze Plinth */}
              {third && (
                <button
                  type="button"
                  onClick={() => handleOpenProfile(third.user_id)}
                  className="order-3 text-left bg-[#FBF9F4] border border-orange-900/20 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg cursor-pointer flex flex-col justify-between min-h-[275px]"
                >
                  <div className="flex items-center justify-between">
                    <LaureateCrest rank={3} />
                    <span className="text-[11px] font-semibold tracking-[0.14em] text-orange-900/80 uppercase">
                      {isHi ? 'तृतीय स्थान' : 'Bronze Laureate'}
                    </span>
                  </div>

                  <div className="mt-6 flex items-center gap-4">
                    <PortraitAvatar name={third.name} photoUrl={third.photo_url} size="md" tone="light" />
                    <div className="min-w-0">
                      <p className="font-editorial text-xl font-bold text-[#14161B] truncate flex items-center gap-1.5">
                        <span className="truncate">{third.name}</span>
                        {third.verified_badge && <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />}
                      </p>
                      <p className="text-xs text-stone-600 truncate mt-0.5">{third.designation}</p>
                      <p className="text-xs text-stone-500 truncate">{third.location_label}</p>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-stone-200 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-stone-500">{isHi ? 'अवधि अंक' : 'Period Points'}</p>
                      <p className="font-brand text-3xl font-bold text-[#14161B] tabular-nums leading-none mt-1">
                        {third.period_points}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-xs font-medium text-stone-600 tabular-nums">
                        {third.trust_is_provisional ? 'Provisional' : `Trust ${third.trust_score}/100`}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                        {isHi ? 'प्रोफ़ाइल देखें' : 'View Dossier'}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              )}
            </div>
          </section>
        )}

        {/* ZONE 5: BROADSHEET STANDINGS LEDGER (#4 to #10) */}
        {!loading && !error && data && restEntries.length > 0 && (
          <section aria-label="Top 10 Standings Ledger" className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-stone-300">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14161B]">
                {isHi ? 'शीर्ष 10 आधिकारिक सूची' : 'Official Standings Ledger'}
              </h2>
              <span className="text-xs text-stone-500 tabular-nums">
                {isHi ? 'स्थान 04 – 10 · सत्यापित योगदान' : 'Positions 04 – 10 · Verified output'}
              </span>
            </div>

            <div className="divide-y divide-stone-200">
              {restEntries.map((row) => {
                const barWidth = Math.min(100, Math.max(4, Math.round(((Number.isFinite(row.period_points) ? row.period_points : 0) / leaderPoints) * 100)));
                return (
                  <button
                    key={row.user_id}
                    type="button"
                    onClick={() => handleOpenProfile(row.user_id)}
                    className="group w-full text-left py-4 sm:py-5 hover:bg-stone-50/80 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center gap-4 px-2 -mx-2 rounded-lg"
                  >
                    <div className="flex items-center gap-4 min-w-0 sm:w-[42%]">
                      <span className="w-8 font-brand text-xl font-bold text-stone-400 group-hover:text-amber-700 transition-colors tabular-nums shrink-0">
                        {String(row.rank).padStart(2, '0')}
                      </span>
                      <PortraitAvatar name={row.name} photoUrl={row.photo_url} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#14161B] truncate flex items-center gap-1.5">
                          <span className="truncate">{row.name}</span>
                          {row.verified_badge && <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />}
                        </p>
                        <p className="text-xs text-stone-500 truncate mt-0.5">
                          {row.designation} · {row.location_label}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 tabular-nums">
                        <span>
                          {row.published_contributions} {isHi ? 'सत्यापित योगदान' : 'verified contributions'}
                          {data.category.showFranchiseLevel && row.franchise_level
                            ? ` · ${row.franchise_level}`
                            : ''}
                        </span>
                        <span className="font-medium text-emerald-800">
                          {row.trust_is_provisional ? 'Provisional' : `Trust ${row.trust_score}/100`}
                        </span>
                      </div>
                      <div className="w-full h-1 bg-stone-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#14161B] to-amber-700 rounded-full transition-all duration-300"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-44 shrink-0">
                      <div className="text-right">
                        <p className="font-brand text-xl font-bold text-[#14161B] tabular-nums leading-none">
                          {row.period_points}
                        </p>
                        <p className="text-[11px] font-medium text-emerald-700 tabular-nums mt-1">
                          {row.points_gained >= 0 ? `+${row.points_gained}` : row.points_gained} pts
                        </p>
                      </div>
                      <div className="w-11 text-center">{renderRankMovement(row)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ZONE 6: TRANSPARENT METHODOLOGY & EDITORIAL CHARTER */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-stone-300">
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#14161B]">
              {isHi ? 'मूल्यांकन एवं विश्वसनीयता मानक' : 'How Standings Are Verified'}
            </h2>
            <span className="text-xs text-stone-500">
              {isHi ? 'चार-स्तरीय पारदर्शी टाई-ब्रेकर प्रणाली' : 'Four-tier transparent ranking hierarchy'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-2">
            {RANKING_METHODOLOGY.map((item) => (
              <div key={item.num} className="space-y-2">
                <p className="font-brand text-xs font-bold tracking-[0.16em] text-amber-800 tabular-nums">
                  {item.num}.
                </p>
                <h3 className="font-editorial text-base font-bold text-[#14161B]">
                  {isHi ? item.titleHi : item.title}
                </h3>
                <p className="text-xs leading-relaxed text-stone-600">
                  {isHi ? item.detailHi : item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ZONE 7: ARCHIVAL MONTHLY WINNERS HALL OF FAME */}
        <section className="bg-[#12151B] text-[#F5F2EB] rounded-2xl overflow-hidden border border-amber-500/20">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[240px] bg-stone-900 overflow-hidden">
              <img
                src={archiveBannerImg}
                alt="Archival press certificates and antique brass seal"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover lg:h-full"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#12151B]/80 via-[#12151B]/20 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#12151B]/95"
                aria-hidden="true"
              />
            </div>

            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-medium tracking-[0.18em] text-amber-300/90 uppercase">
                    {isHi ? 'मासिक विजेता अभिलेखागार' : 'Permanent Honour Archive'}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                    {isHi ? 'पिछले माह के अंतिम विजेता' : 'Monthly Winners Archive'}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-300 max-w-lg leading-relaxed">
                    {isHi
                      ? 'महीना समाप्त और अनुमोदित होने के बाद प्रत्येक स्नैपशॉट स्थायी रूप से सुरक्षित रखा जाता है।'
                      : 'Once finalized by editorial leadership, every monthly ranking snapshot is locked permanently for historical record.'}
                  </p>
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('rewards')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{isHi ? 'पुरस्कार विवरण' : 'View Rewards Showcase'}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {!data || data.previous_month_winners.length === 0 ? (
                <div className="pt-5 border-t border-white/10 text-xs text-stone-400">
                  {isHi
                    ? 'पिछले माह के लिए अभी कोई अंतिम लॉक विजेता रिकॉर्ड नहीं किया गया है।'
                    : 'No finalized archive winners have been sealed for the previous month yet.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-white/10">
                  {data.previous_month_winners.slice(0, 3).map((w) => (
                    <button
                      key={w.user_id}
                      type="button"
                      onClick={() => handleOpenProfile(w.user_id)}
                      className="text-left group rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 p-4 transition-colors cursor-pointer space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-brand text-sm font-bold text-amber-300 tabular-nums">
                          #{w.rank}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-stone-400 group-hover:text-amber-300 transition-colors" />
                      </div>
                      <div className="flex items-center gap-3 min-w-0">
                        <PortraitAvatar name={w.name} photoUrl={w.photo_url} size="sm" tone="dark" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate flex items-center gap-1">
                            <span className="truncate">{w.name}</span>
                            {w.verified_badge && <ShieldCheck className="h-3.5 w-3.5 text-amber-300 shrink-0" />}
                          </p>
                          <p className="text-[11px] text-stone-400 truncate tabular-nums">
                            {w.location_label} · {w.period_points} pts
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* ZONE 8: PUBLIC PII-FREE CONTRIBUTOR DOSSIER MODAL */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D11]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Contributor Public Profile"
          onClick={() => setProfileModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#FAF8F4] shadow-2xl border border-stone-300 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#12151B] text-white border-b border-amber-500/25">
              <div>
                <p className="text-[10px] tracking-[0.18em] text-amber-300 uppercase">
                  {isHi ? 'सार्वजनिक सम्मान अभिलेख' : 'Public Honour Dossier'}
                </p>
                <h3 className="font-editorial text-lg font-bold text-white mt-0.5">
                  {isHi ? 'योगदानकर्ता प्रोफ़ाइल' : 'Contributor Profile'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                aria-label="Close profile modal"
                className="p-2 rounded-lg text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {profileLoading && (
                <div className="py-12 flex flex-col items-center gap-2.5 text-xs text-stone-500">
                  <Loader2 className="h-6 w-6 animate-spin text-amber-700" />
                  <span>{isHi ? 'सत्यापित प्रोफ़ाइल लोड हो रही है...' : 'Loading verified public dossier...'}</span>
                </div>
              )}

              {!profileLoading && profileError && (
                <div className="py-8 text-center text-xs text-rose-700 font-medium">
                  {profileError}
                </div>
              )}

              {!profileLoading && selectedProfile && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <PortraitAvatar
                      name={selectedProfile.profile.name}
                      photoUrl={selectedProfile.profile.photo_url}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h4 className="font-editorial text-2xl font-bold text-[#14161B] flex items-center gap-1.5">
                        <span className="truncate">{selectedProfile.profile.name}</span>
                        {selectedProfile.profile.verified_badge && (
                          <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                        )}
                      </h4>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {selectedProfile.profile.designation} · {selectedProfile.profile.state}
                        {selectedProfile.profile.district ? ` (${selectedProfile.profile.district})` : ''}
                      </p>
                      <p className="text-xs font-semibold text-amber-800 mt-1">
                        {selectedProfile.trust_badge.display_label}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-6 border-y border-stone-200 py-4">
                    <div>
                      <dt className="text-[11px] text-stone-500">{isHi ? 'कुल सर्वकालिक अंक' : 'Lifetime Points'}</dt>
                      <dd className="font-brand text-3xl font-bold text-[#14161B] tabular-nums mt-1">
                        {selectedProfile.lifetime_points}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-stone-500">{isHi ? 'सत्यापित योगदान' : 'Verified Contributions'}</dt>
                      <dd className="font-brand text-3xl font-bold text-[#14161B] tabular-nums mt-1">
                        {selectedProfile.published_contributions}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <h5 className="text-xs font-semibold text-stone-500 mb-2">
                      {isHi ? 'स्वीकृत सम्मान एवं पुरस्कार' : 'Verified Achievement Awards'}
                    </h5>
                    {selectedProfile.awards.length === 0 ? (
                      <p className="text-xs text-stone-500">
                        {isHi ? 'अभी कोई अनुमोदित मासिक पुरस्कार दर्ज नहीं है।' : 'No approved monthly awards recorded yet.'}
                      </p>
                    ) : (
                      <ul className="divide-y divide-stone-200">
                        {selectedProfile.awards.map((award) => (
                          <li key={award.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <p className="font-semibold text-[#14161B]">{award.title}</p>
                              <p className="text-[11px] text-stone-500 tabular-nums">
                                {award.period_id} · Rank #{award.rank}
                              </p>
                            </div>
                            {award.certificate_code && (
                              <span className="text-[11px] font-mono text-amber-800 shrink-0">
                                {award.certificate_code}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <p className="text-[11px] leading-relaxed text-stone-500 pt-2 border-t border-stone-200">
                    {isHi
                      ? 'गोपनीयता सूचना: ईमेल, फ़ोन नंबर, आवासीय पता और आंतरिक संपादकीय समीक्षा टिप्पणियाँ सार्वजनिक लीडरबोर्ड पर कभी प्रकाशित नहीं की जातीं।'
                      : 'Privacy notice: emails, phone numbers, residential addresses, and internal editorial review notes are never published on public leaderboards.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
