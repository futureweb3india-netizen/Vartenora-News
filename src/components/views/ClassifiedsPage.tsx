import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { INDIAN_STATES_CONFIG } from '../../data/indiaStates';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  ClassifiedCategory,
  VIGYAPAN_AD_FORMATS,
  VIGYAPAN_CATEGORIES,
  VIGYAPAN_FORMAT_MAP,
  VIGYAPAN_PLACEMENTS,
  VigyapanAdFormat,
  VigyapanCampaign,
  VigyapanPlacement,
  canManageVigyapan,
  getNextApproverLabel,
  sanitizeMediaUrl,
} from '../../types/vigyapan';
import {
  VIGYAPAN_EVENT_NAME,
  calculateVigyapanPricing,
  getPublishedClassifieds,
  getRateCard,
  recordVigyapanClick,
  recordVigyapanInquiry,
  setVigyapanStatus,
  submitVigyapan,
} from '../../services/vigyapanService';
import { VigyapanAdCard, VigyapanMediaViewer } from '../ads/VigyapanAdCard';
import { VigyapanEditModal } from '../ads/VigyapanEditModal';

interface ClassifiedsPageProps {
  onBack: () => void;
  initialCampaignId?: string;
  initialCategory?: ClassifiedCategory | 'all';
}

const fmtINR = (val: number) => `₹${Math.round(Number.isFinite(val) ? val : 0).toLocaleString('en-IN')}`;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const FORMAT_ICONS: Record<VigyapanAdFormat, React.ReactNode> = {
  text: <FileText className="h-4 w-4" />,
  image_text: <ImageIcon className="h-4 w-4" />,
  video_text: <Video className="h-4 w-4" />,
};

export const ClassifiedsPage: React.FC<ClassifiedsPageProps> = ({
  onBack,
  initialCampaignId,
  initialCategory = 'all',
}) => {
  const { profile } = useUserProfile();
  const [ads, setAds] = useState<VigyapanCampaign[]>(() => getPublishedClassifieds());
  const [selectedCategory, setSelectedCategory] = useState<'all' | ClassifiedCategory>(initialCategory);
  const [selectedFormat, setSelectedFormat] = useState<'all' | VigyapanAdFormat>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [activeAd, setActiveAd] = useState<VigyapanCampaign | null>(null);
  const [manageModal, setManageModal] = useState<{ campaign: VigyapanCampaign; mode: 'edit' | 'replace' } | null>(null);
  const [isPostOpen, setIsPostOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const actor = useMemo(
    () =>
      profile
        ? {
            uid: profile.uid,
            name: profile.name || profile.email,
            email: profile.email,
            role: profile.role,
          }
        : null,
    [profile]
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const rateCard = useMemo(() => getRateCard(), [ads]);

  // Public booking form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ClassifiedCategory>('jobs');
  const [placement, setPlacement] = useState<VigyapanPlacement>('classified_only');
  const [adFormat, setAdFormat] = useState<VigyapanAdFormat>('image_text');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoPosterUrl, setVideoPosterUrl] = useState('');
  const [videoDurationLabel, setVideoDurationLabel] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [advertiserName, setAdvertiserName] = useState('');
  const [advertiserPhone, setAdvertiserPhone] = useState('');
  const [priceDisplay, setPriceDisplay] = useState('');
  const [stateId, setStateId] = useState('madhya-pradesh');
  const [districtName, setDistrictName] = useState('');
  const [durationDays, setDurationDays] = useState(7);
  const [paymentRef, setPaymentRef] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  useEffect(() => {
    const refresh = () => setAds(getPublishedClassifieds());
    window.addEventListener(VIGYAPAN_EVENT_NAME, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(VIGYAPAN_EVENT_NAME, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useEffect(() => {
    if (initialCampaignId) {
      const found = ads.find((a) => a.id === initialCampaignId);
      if (found) setActiveAd(found);
    }
  }, [initialCampaignId, ads]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: ads.length };
    ads.forEach((a) => {
      map[a.category] = (map[a.category] || 0) + 1;
    });
    return map;
  }, [ads]);

  const baseFilteredAds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ads.filter((a) => {
      const matchesCat = selectedCategory === 'all' || a.category === selectedCategory;
      const matchesState =
        selectedState === 'all' || a.geoScope === 'national' || a.stateId === selectedState;
      const matchesText =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.advertiserName.toLowerCase().includes(q) ||
        (a.districtName || '').toLowerCase().includes(q);
      return matchesCat && matchesState && matchesText;
    });
  }, [ads, selectedCategory, selectedState, query]);

  const formatCounts = useMemo(() => {
    const counts: Record<'all' | VigyapanAdFormat, number> = {
      all: baseFilteredAds.length,
      text: 0,
      image_text: 0,
      video_text: 0,
    };
    baseFilteredAds.forEach((a) => {
      const fmt: VigyapanAdFormat = a.adFormat || 'text';
      counts[fmt] += 1;
    });
    return counts;
  }, [baseFilteredAds]);

  const filteredAds = useMemo(() => {
    if (selectedFormat === 'all') return baseFilteredAds;
    return baseFilteredAds.filter((a) => (a.adFormat || 'text') === selectedFormat);
  }, [baseFilteredAds, selectedFormat]);

  const videoAds = useMemo(
    () => filteredAds.filter((a) => a.adFormat === 'video_text'),
    [filteredAds]
  );
  const imageAds = useMemo(
    () => filteredAds.filter((a) => a.adFormat === 'image_text'),
    [filteredAds]
  );
  const textAds = useMemo(
    () => filteredAds.filter((a) => (a.adFormat || 'text') === 'text'),
    [filteredAds]
  );

  const previewPricing = useMemo(
    () =>
      calculateVigyapanPricing(
        placement,
        category,
        durationDays,
        profile?.role || 'user',
        rateCard,
        isFeatured,
        adFormat
      ),
    [placement, category, durationDays, profile?.role, rateCard, isFeatured, adFormat]
  );

  const openPostWithFormat = (fmt: VigyapanAdFormat) => {
    setAdFormat(fmt);
    if (selectedCategory !== 'all') setCategory(selectedCategory);
    setFormError(null);
    setIsPostOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFormError('कृपया केवल PNG, JPEG या WebP इमेज फ़ाइल चुनें।');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFormError('इमेज फ़ाइल का आकार 2 MB से अधिक नहीं होना चाहिए।');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (adFormat === 'video_text') setVideoPosterUrl(reader.result);
        else setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePostAd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !description.trim() || !advertiserName.trim() || !advertiserPhone.trim()) {
      setFormError('कृपया सभी आवश्यक (*) फ़ील्ड भरें।');
      return;
    }
    if (adFormat === 'image_text' && imageUrl.trim() && !sanitizeMediaUrl(imageUrl, true)) {
      setFormError('कृपया मान्य इमेज URL (https://...) दर्ज करें या फ़ाइल अपलोड करें।');
      return;
    }
    const role = profile?.role || 'user';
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
      imageUrl: adFormat === 'image_text' ? imageUrl : undefined,
      videoUrl: adFormat === 'video_text' ? videoUrl : undefined,
      videoPosterUrl: adFormat === 'video_text' ? videoPosterUrl || imageUrl : undefined,
      videoDurationLabel: adFormat === 'video_text' ? videoDurationLabel : undefined,
      ctaLabel: ctaLabel || undefined,
      highlights,
      advertiserName,
      advertiserPhone,
      advertiserWhatsapp: advertiserPhone,
      priceDisplay,
      geoScope: stateId === 'national' ? 'national' : 'state',
      stateId: stateId === 'national' ? undefined : stateId,
      districtName,
      durationDays,
      paymentStatus: paymentRef.trim() ? 'advance_paid' : 'unpaid',
      paymentRef,
      submittedByUid: profile?.uid || 'public-advertiser',
      submittedByName: profile?.name || advertiserName.trim(),
      submittedByEmail: profile?.email || 'advertiser@public.local',
      submittedByRole: role,
    });
    setIsPostOpen(false);
    setTitle('');
    setDescription('');
    setImageUrl('');
    setVideoUrl('');
    setVideoPosterUrl('');
    setVideoDurationLabel('');
    setCtaLabel('');
    setHighlightsText('');
    setAdvertiserName('');
    setAdvertiserPhone('');
    setPriceDisplay('');
    setDistrictName('');
    setPaymentRef('');
    setIsFeatured(false);
    setNotice(
      `आपका ${VIGYAPAN_FORMAT_MAP[adFormat].labelHi} विज्ञापन ${created.referenceCode} सफलतापूर्वक दर्ज हो गया है। ${getNextApproverLabel(role)} की स्वीकृति मिलते ही यह यहाँ लाइव प्रकाशित हो जाएगा।`
    );
    setTimeout(() => setNotice(null), 6500);
  };

  const openListing = (ad: VigyapanCampaign) => {
    recordVigyapanClick(ad.id);
    setActiveAd(ad);
  };

  const activeCategoryMeta =
    selectedCategory === 'all'
      ? null
      : VIGYAPAN_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Top Editorial Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>होमपेज पर लौटें</span>
            </button>
            <h1 className="font-editorial text-2xl sm:text-4xl font-bold text-slate-900 text-balance">
              वारतेनोरा डायनेमिक विज्ञापन एवं क्लासीफाइड बाजार
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              हर श्रेणी में 3 प्रभावशाली विज्ञापन प्रारूप — टेक्स्ट क्लासीफाइड, बड़ा इमेज + टेक्स्ट डिस्प्ले और चलने वाला वीडियो + टेक्स्ट स्पॉटलाइट।
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-slate-500 tabular-nums">
              <span>{ads.length} सत्यापित विज्ञापन लाइव</span>
              <span aria-hidden="true">·</span>
              <span>{VIGYAPAN_CATEGORIES.length} प्रमुख श्रेणियां</span>
              <span aria-hidden="true">·</span>
              <span>3 विज्ञापन प्रारूप (टेक्स्ट · इमेज · वीडियो)</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPostWithFormat('image_text')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-red-700 text-white px-5 py-2.5 text-xs font-bold cursor-pointer transition-colors shrink-0 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>अपना विज्ञापन दें</span>
          </button>
        </div>

        {/* Search, Format Filter & State Filter */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="नौकरी, व्यापार, कोचिंग, वाहन, स्वास्थ्य, प्रॉपर्टी या शहर खोजें..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm focus:border-slate-900 focus:outline-hidden"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm min-w-[180px]"
            >
              <option value="all">सभी राज्य व राष्ट्रीय</option>
              {INDIAN_STATES_CONFIG.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nameHi}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Category Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors border tabular-nums ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
            }`}
          >
            सभी ({categoryCounts.all || 0})
          </button>
          {VIGYAPAN_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors border tabular-nums ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {cat.labelHi} ({categoryCounts[cat.id] || 0})
            </button>
          ))}
        </div>

        {/* Format Segmented Control */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="विज्ञापन प्रारूप फ़िल्टर"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            {(
              [
                { id: 'all', label: 'सभी प्रारूप', count: formatCounts.all },
                { id: 'video_text', label: 'वीडियो + टेक्स्ट', count: formatCounts.video_text },
                { id: 'image_text', label: 'इमेज + टेक्स्ट', count: formatCounts.image_text },
                { id: 'text', label: 'टेक्स्ट क्लासीफाइड', count: formatCounts.text },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                role="tab"
                type="button"
                aria-selected={selectedFormat === opt.id}
                onClick={() => setSelectedFormat(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors tabular-nums ${
                  selectedFormat === opt.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{opt.label}</span>
                <span className="text-[11px] font-mono text-slate-400">{opt.count}</span>
              </button>
            ))}
          </div>

          {activeCategoryMeta && (
            <p className="text-xs text-slate-500">
              श्रेणी: <strong className="text-slate-800">{activeCategoryMeta.labelHi}</strong> · {activeCategoryMeta.shortDesc}
            </p>
          )}
        </div>
      </div>

      {/* 3-Tier Ad Format & Pricing Showcase */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-900">
              3 विज्ञापन प्रारूप और पारदर्शी दैनिक दरें
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              क्लासीफाइड पृष्ठ मूल दर ({fmtINR(rateCard.dailyRates.classified_only)}/दिन) सहित · GST ({rateCard.gstPct}%) अतिरिक्त · हर श्रेणी में उपलब्ध।
            </p>
          </div>
          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
            तुरंत प्रारूप चुनकर बुक करें
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VIGYAPAN_AD_FORMATS.map((fmt) => {
            const addon = rateCard.formatAddonDaily?.[fmt.id] ?? fmt.defaultDailyAddon;
            const totalDaily = (rateCard.dailyRates.classified_only ?? 150) + addon;
            const isVideo = fmt.id === 'video_text';
            const isImage = fmt.id === 'image_text';
            return (
              <div
                key={fmt.id}
                className={`rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isVideo
                    ? 'border-slate-900 bg-slate-950 text-white'
                    : isImage
                    ? 'border-amber-300 bg-amber-50/35 text-slate-900'
                    : 'border-slate-200 bg-slate-50/60 text-slate-900'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          isVideo
                            ? 'bg-amber-400/20 text-amber-300'
                            : isImage
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {FORMAT_ICONS[fmt.id]}
                      </span>
                      <div>
                        <h3 className="font-editorial text-base font-bold leading-tight">
                          {fmt.labelHi}
                        </h3>
                        <p className={`text-[11px] ${isVideo ? 'text-slate-400' : 'text-slate-500'}`}>
                          {fmt.aspectHint}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-bold tabular-nums">
                      {fmtINR(totalDaily)}
                    </span>
                    <span className={`text-xs ${isVideo ? 'text-slate-400' : 'text-slate-500'}`}>
                      / दिन {addon > 0 ? `(प्रारूप +${fmtINR(addon)})` : '(मूल दर)'}
                    </span>
                  </div>

                  <p className={`text-xs leading-relaxed ${isVideo ? 'text-slate-300' : 'text-slate-600'}`}>
                    {fmt.descriptionHi}
                  </p>

                  <ul className="space-y-1.5 pt-1">
                    {fmt.featuresHi.map((feat, idx) => (
                      <li
                        key={idx}
                        className={`text-xs flex items-start gap-2 ${
                          isVideo ? 'text-slate-200' : 'text-slate-700'
                        }`}
                      >
                        <Check
                          className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                            isVideo ? 'text-amber-300' : 'text-emerald-700'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => openPostWithFormat(fmt.id)}
                  className={`w-full rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    isVideo
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : isImage
                      ? 'bg-slate-900 hover:bg-red-700 text-white'
                      : 'bg-white hover:bg-slate-900 hover:text-white text-slate-900 border border-slate-300'
                  }`}
                >
                  इस प्रारूप में बुक करें
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dynamic Tiered Listings */}
      {filteredAds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">
            इस श्रेणी या प्रारूप में अभी कोई विज्ञापन लाइव नहीं है।
          </p>
          <button
            type="button"
            onClick={() => openPostWithFormat(selectedFormat === 'all' ? 'image_text' : selectedFormat)}
            className="rounded-lg bg-slate-900 text-white px-4 py-2 text-xs font-bold cursor-pointer"
          >
            इस श्रेणी में पहला विज्ञापन दें
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Tier 1: Video + Text Spotlight */}
          {videoAds.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                <h2 className="font-editorial text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Video className="h-5 w-5 text-red-700" />
                  <span>वीडियो + टेक्स्ट स्पॉटलाइट</span>
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">{videoAds.length} वीडियो विज्ञापन</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {videoAds.map((ad) => (
                  <VigyapanAdCard key={ad.id} ad={ad} onOpen={openListing} />
                ))}
              </div>
            </section>
          )}

          {/* Tier 2: Image + Text Display */}
          {imageAds.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                <h2 className="font-editorial text-xl font-bold text-slate-900 flex items-center gap-2">
                  <ImageIcon className="h-5 w-5 text-amber-700" />
                  <span>इमेज + टेक्स्ट डिस्प्ले विज्ञापन</span>
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">{imageAds.length} डिस्प्ले विज्ञापन</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {imageAds.map((ad) => (
                  <VigyapanAdCard key={ad.id} ad={ad} onOpen={openListing} />
                ))}
              </div>
            </section>
          )}

          {/* Tier 3: Compact Text Classifieds */}
          {textAds.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                <h2 className="font-editorial text-xl font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-slate-600" />
                  <span>टेक्स्ट क्लासीफाइड सूची</span>
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">{textAds.length} टेक्स्ट विज्ञापन</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {textAds.map((ad) => (
                  <VigyapanAdCard key={ad.id} ad={ad} onOpen={openListing} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Placement Rate Card Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-editorial text-xl font-bold text-slate-900">
              प्रकाशन स्थान दर तालिका (Placement Rate Card)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              टेक्स्ट के लिए अतिरिक्त ₹0 · इमेज + टेक्स्ट +{fmtINR(rateCard.formatAddonDaily.image_text)}/दिन · वीडियो + टेक्स्ट +{fmtINR(rateCard.formatAddonDaily.video_text)}/दिन · GST ({rateCard.gstPct}%) अतिरिक्त।
            </p>
          </div>
          <button
            type="button"
            onClick={() => openPostWithFormat('video_text')}
            className="text-xs font-bold text-red-700 hover:underline cursor-pointer whitespace-nowrap"
          >
            वीडियो विज्ञापन बुक करें →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {VIGYAPAN_PLACEMENTS.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-200 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">{p.labelHi}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{p.dimensions}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {fmtINR(rateCard.dailyRates[p.id])}
                </p>
                <p className="text-[10px] text-slate-500">मूल दर / दिन</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Listing Detail Modal */}
      {activeAd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveAd(null);
          }}
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <button
              type="button"
              onClick={() => setActiveAd(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="बंद करें"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-1 pr-8">
              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5">
                <span className="font-mono">{activeAd.referenceCode}</span>
                <span aria-hidden="true">·</span>
                <span>{VIGYAPAN_CATEGORIES.find((c) => c.id === activeAd.category)?.labelHi}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-800">
                  {VIGYAPAN_FORMAT_MAP[activeAd.adFormat || 'text'].labelHi}
                </span>
              </p>
              <h3 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900">
                {activeAd.title}
              </h3>
            </div>

            {activeAd.adFormat !== 'text' && (
              <VigyapanMediaViewer ad={activeAd} interactive autoPlayReel={false} />
            )}

            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {activeAd.description}
            </p>

            {activeAd.highlights && activeAd.highlights.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
                <p className="text-xs font-bold text-slate-900">मुख्य बिंदु व विशेषताएं</p>
                <ul className="space-y-1">
                  {activeAd.highlights.map((h, i) => (
                    <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">विज्ञापनदाता</span>
                <span className="font-bold text-slate-900">{activeAd.advertiserName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">स्थान</span>
                <span className="font-semibold text-slate-800">{activeAd.districtName || 'अखिल भारतीय'}</span>
              </div>
              {activeAd.priceDisplay && (
                <div className="flex justify-between">
                  <span className="text-slate-500">मूल्य / ऑफर</span>
                  <span className="font-mono font-bold text-amber-800 tabular-nums">{activeAd.priceDisplay}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  स्वीकृतकर्ता अधिकारी
                </span>
                <span className="font-semibold text-emerald-800">
                  {activeAd.approvedByName || 'संपादकीय विभाग'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${activeAd.advertiserPhone.replace(/[^\d+]/g, '')}`}
                onClick={() => recordVigyapanInquiry(activeAd.id)}
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 text-xs font-bold"
              >
                <Phone className="h-4 w-4" />
                <span>कॉल करें ({activeAd.advertiserPhone})</span>
              </a>
              <a
                href={`https://wa.me/${(activeAd.advertiserWhatsapp || activeAd.advertiserPhone).replace(/[^\d]/g, '')}?text=${encodeURIComponent(`नमस्ते, मैंने वारतेनोरा न्यूज़ पर आपका विज्ञापन "${activeAd.title}" (${activeAd.referenceCode}) देखा।`)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordVigyapanInquiry(activeAd.id)}
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs font-bold"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp संपर्क</span>
              </a>
            </div>

            {actor && canManageVigyapan(activeAd, actor) && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 mr-auto">
                  प्रबंधन विकल्प (स्वामी / एडमिन):
                </span>
                <button
                  type="button"
                  onClick={() => setManageModal({ campaign: activeAd, mode: 'edit' })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>विज्ञापन बदलें</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManageModal({ campaign: activeAd, mode: 'replace' })}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-800 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>उसी जगह नया डालें</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      setVigyapanStatus(activeAd.id, 'closed', actor, 'क्लासीफाइड पृष्ठ से बंद किया गया।');
                      setActiveAd(null);
                      setNotice('विज्ञापन बंद कर दिया गया — अब यह पोर्टल पर कहीं नहीं दिखेगा।');
                      setTimeout(() => setNotice(null), 5000);
                    } catch (err: any) {
                      setNotice(err?.message || 'विज्ञापन बंद करने में समस्या आई।');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-700 cursor-pointer"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>विज्ञापन बंद करें</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {manageModal && actor && (
        <VigyapanEditModal
          campaign={manageModal.campaign}
          mode={manageModal.mode}
          actor={actor}
          onClose={() => setManageModal(null)}
          onSaved={(msg) => {
            setAds(getPublishedClassifieds());
            setActiveAd(null);
            setNotice(msg);
            setTimeout(() => setNotice(null), 6000);
          }}
        />
      )}

      {/* Post Ad Modal (3-Tier Format Selector + Media Upload + Video Preview + Itemized Pricing) */}
      {isPostOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPostOpen(false);
          }}
        >
          <form
            onSubmit={handlePostAd}
            className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <button
              type="button"
              onClick={() => setIsPostOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="बंद करें"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="pr-8">
              <h3 className="font-editorial text-xl font-bold text-slate-900">
                नया डायनेमिक विज्ञापन बुक करें
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                टेक्स्ट, इमेज + टेक्स्ट या वीडियो + टेक्स्ट प्रारूप चुनें। अनुमोदन होते ही यह लाइव हो जाएगा।
              </p>
            </div>

            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                {formError}
              </div>
            )}

            {/* Format Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {VIGYAPAN_AD_FORMATS.map((fmt) => {
                const addon = rateCard.formatAddonDaily?.[fmt.id] ?? fmt.defaultDailyAddon;
                const selected = adFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setAdFormat(fmt.id)}
                    className={`text-left rounded-xl border p-3 cursor-pointer transition-colors ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        {FORMAT_ICONS[fmt.id]}
                        <span>{fmt.shortTagHi}</span>
                      </span>
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums ${
                          selected ? 'text-amber-300' : 'text-slate-600'
                        }`}
                      >
                        {addon > 0 ? `+${fmtINR(addon)}/दिन` : '+₹0'}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-1 leading-snug ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                      {fmt.aspectHint}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Media Preview for Image / Video formats */}
            {adFormat !== 'text' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-slate-600">लाइव पूर्वावलोकन (Preview)</p>
                <div className="max-w-md">
                  <VigyapanMediaViewer
                    ad={{
                      title: title || 'आपके विज्ञापन का शीर्षक यहाँ दिखेगा',
                      description: description || 'विज्ञापन का मुख्य संदेश यहाँ दिखाई देगा।',
                      category,
                      adFormat,
                      imageUrl,
                      videoUrl,
                      videoPosterUrl,
                      videoDurationLabel,
                      advertiserName: advertiserName || 'आपकी कंपनी का नाम',
                      priceDisplay,
                      highlights: highlightsText
                        .split(/\n|,/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                      ctaLabel,
                    }}
                    compact
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">शीर्षक *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  placeholder="विज्ञापन का स्पष्ट व आकर्षक शीर्षक"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">श्रेणी *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ClassifiedCategory)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {VIGYAPAN_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.labelHi}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">प्रकाशन स्थान *</label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as VigyapanPlacement)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {VIGYAPAN_PLACEMENTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.labelHi} ({fmtINR(rateCard.dailyRates[p.id])}/दिन)
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">विवरण (टेक्स्ट) *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  placeholder="पूरा विवरण, पता, शर्तें, वेतन/कीमत व संपर्क समय"
                />
              </div>

              {/* Media Fields for Image + Text / Video + Text */}
              {adFormat === 'image_text' && (
                <div className="sm:col-span-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-800">
                      विज्ञापन इमेज / पोस्टर (URL या फ़ाइल अपलोड)
                    </label>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>इमेज अपलोड करें (max 2MB)</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </div>
                  <input
                    value={imageUrl.startsWith('data:') ? '' : imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    placeholder="https://... (या खाली छोड़ने पर श्रेणी की डिफ़ॉल्ट संपादकीय इमेज दिखेगी)"
                  />
                  {imageUrl.startsWith('data:') && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-700">
                      <span>✓ स्थानीय इमेज अपलोड हो गई</span>
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-rose-700 underline cursor-pointer"
                      >
                        हटाएं
                      </button>
                    </div>
                  )}
                </div>
              )}

              {adFormat === 'video_text' && (
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      वीडियो URL (YouTube / Vimeo / डायरेक्ट .mp4 लिंक — वैकल्पिक)
                    </label>
                    <input
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      placeholder="https://youtube.com/watch?v=... (खाली छोड़ने पर एनिमेटेड रील चलेगी)"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">पोस्टर थंबनेल</label>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                      >
                        अपलोड
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </div>
                    <input
                      value={videoPosterUrl.startsWith('data:') ? '' : videoPosterUrl}
                      onChange={(e) => setVideoPosterUrl(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      placeholder="https://... (वैकल्पिक)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      वीडियो लेबल / अवधि
                    </label>
                    <input
                      value={videoDurationLabel}
                      onChange={(e) => setVideoDurationLabel(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      placeholder="उदा. 0:45 शोरूम टूर"
                    />
                  </div>
                </div>
              )}

              {adFormat !== 'text' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      बटन टेक्स्ट (CTA)
                    </label>
                    <input
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      placeholder="उदा. डेमो बुक करें / ऑफर देखें"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      मुख्य हाइलाइट्स (कॉमा से अलग लिखें)
                    </label>
                    <input
                      value={highlightsText}
                      onChange={(e) => setHighlightsText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      placeholder="उदा. फ्री डेमो, आसान EMI, 24×7 सहायता"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">विज्ञापनदाता नाम *</label>
                <input
                  required
                  value={advertiserName}
                  onChange={(e) => setAdvertiserName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">फोन नंबर *</label>
                <input
                  required
                  value={advertiserPhone}
                  onChange={(e) => setAdvertiserPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">कीमत / ऑफर (वैकल्पिक)</label>
                <input
                  value={priceDisplay}
                  onChange={(e) => setPriceDisplay(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  placeholder="₹25 लाख / ₹1,999 माह EMI"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">राज्य</label>
                <select
                  value={stateId}
                  onChange={(e) => setStateId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="national">राष्ट्रीय (सभी राज्य)</option>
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
                  value={districtName}
                  onChange={(e) => setDistrictName(e.target.value)}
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
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  UPI / भुगतान संदर्भ (यदि भुगतान कर दिया हो)
                </label>
                <input
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                  placeholder="UPI Transaction ID"
                />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>
                  प्रमुख / फ़ीचर्ड स्पॉटलाइट हाइलाइट (+{fmtINR(rateCard.featuredAddonDaily)}/दिन)
                </span>
              </label>
            </div>

            {/* Itemized Pricing Breakdown */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">
                  स्थान दर ({fmtINR(previewPricing.dailyRate)} × {previewPricing.durationDays} दिन)
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {fmtINR(previewPricing.dailyRate * previewPricing.durationDays)}
                </span>
              </div>
              {(previewPricing.formatAddonAmount ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    प्रारूप शुल्क: {VIGYAPAN_FORMAT_MAP[adFormat].shortTagHi} ({fmtINR(previewPricing.formatDailyAddon || 0)} × {previewPricing.durationDays})
                  </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {fmtINR(previewPricing.formatAddonAmount || 0)}
                  </span>
                </div>
              )}
              {previewPricing.categorySurchargePct > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    श्रेणी अधिभार ({previewPricing.categorySurchargePct}%)
                  </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {fmtINR(
                      previewPricing.categorySurchargeAmount ??
                        Math.round(
                          (previewPricing.dailyRate *
                            previewPricing.durationDays *
                            previewPricing.categorySurchargePct) /
                            100
                        )
                    )}
                  </span>
                </div>
              )}
              {previewPricing.featuredAddonAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">फ़ीचर्ड हाइलाइट शुल्क</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {fmtINR(previewPricing.featuredAddonAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">GST ({previewPricing.gstPct}%)</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {fmtINR(previewPricing.gstAmount)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="font-bold text-slate-900">कुल अनुमानित देय राशि</span>
                <span className="font-mono font-bold text-slate-950 tabular-nums">
                  {fmtINR(previewPricing.grossTotal)}
                </span>
              </div>
              {previewPricing.commissionAmount > 0 && (
                <p className="text-[11px] font-semibold text-emerald-700 tabular-nums pt-0.5">
                  आपका अनुमानित कमीशन ({previewPricing.commissionRatePct}%): {fmtINR(previewPricing.commissionAmount)}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-red-700 text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>स्वीकृति हेतु विज्ञापन जमा करें</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ClassifiedsPage;
