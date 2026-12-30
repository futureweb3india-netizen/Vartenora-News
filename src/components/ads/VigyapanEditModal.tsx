import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Save,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { INDIAN_STATES_CONFIG } from '../../data/indiaStates';
import { UserRole } from '../../types/user';
import {
  ClassifiedCategory,
  PaymentCollectionStatus,
  VIGYAPAN_AD_FORMATS,
  VIGYAPAN_CATEGORIES,
  VIGYAPAN_FORMAT_MAP,
  VIGYAPAN_PLACEMENTS,
  VigyapanAdFormat,
  VigyapanCampaign,
  VigyapanPlacement,
  sanitizeMediaUrl,
} from '../../types/vigyapan';
import {
  VigyapanActor,
  calculateVigyapanPricing,
  getRateCard,
  replaceVigyapanInSlot,
  updateVigyapan,
} from '../../services/vigyapanService';
import { VigyapanMediaViewer } from './VigyapanAdCard';

interface VigyapanEditModalProps {
  campaign: VigyapanCampaign;
  mode: 'edit' | 'replace';
  actor: VigyapanActor;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const fmtINR = (val: number) => `₹${Math.round(Number.isFinite(val) ? val : 0).toLocaleString('en-IN')}`;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const FORMAT_ICONS: Record<VigyapanAdFormat, React.ReactNode> = {
  text: <FileText className="h-3.5 w-3.5" />,
  image_text: <ImageIcon className="h-3.5 w-3.5" />,
  video_text: <Video className="h-3.5 w-3.5" />,
};

export const VigyapanEditModal: React.FC<VigyapanEditModalProps> = ({
  campaign,
  mode,
  actor,
  onClose,
  onSaved,
}) => {
  const isReplace = mode === 'replace';
  const rateCard = useMemo(() => getRateCard(), []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPrivileged =
    actor.role === 'super_admin' ||
    (actor.role === 'admin' && campaign.submittedByRole !== 'super_admin');

  const [title, setTitle] = useState(isReplace ? '' : campaign.title);
  const [description, setDescription] = useState(isReplace ? '' : campaign.description);
  const [category, setCategory] = useState<ClassifiedCategory>(campaign.category);
  const [placement, setPlacement] = useState<VigyapanPlacement>(campaign.placement);
  const [adFormat, setAdFormat] = useState<VigyapanAdFormat>(campaign.adFormat || 'text');
  const [isFeatured, setIsFeatured] = useState(isReplace ? campaign.isFeatured : campaign.isFeatured);
  const [advertiserName, setAdvertiserName] = useState(isReplace ? '' : campaign.advertiserName);
  const [advertiserPhone, setAdvertiserPhone] = useState(isReplace ? '' : campaign.advertiserPhone);
  const [advertiserWhatsapp, setAdvertiserWhatsapp] = useState(
    isReplace ? '' : campaign.advertiserWhatsapp || ''
  );
  const [priceDisplay, setPriceDisplay] = useState(isReplace ? '' : campaign.priceDisplay || '');
  const [imageUrl, setImageUrl] = useState(isReplace ? '' : campaign.imageUrl || '');
  const [videoUrl, setVideoUrl] = useState(
    isReplace ? '' : campaign.videoUrl === 'editorial_reel' ? '' : campaign.videoUrl || ''
  );
  const [videoPosterUrl, setVideoPosterUrl] = useState(
    isReplace ? '' : campaign.videoPosterUrl || ''
  );
  const [videoDurationLabel, setVideoDurationLabel] = useState(
    isReplace ? '' : campaign.videoDurationLabel || ''
  );
  const [ctaLabel, setCtaLabel] = useState(isReplace ? '' : campaign.ctaLabel || '');
  const [highlightsText, setHighlightsText] = useState(
    isReplace ? '' : (campaign.highlights || []).join(', ')
  );
  const [targetUrl, setTargetUrl] = useState(isReplace ? '' : campaign.targetUrl || '');
  const [geoScope, setGeoScope] = useState<'national' | 'state' | 'district'>(campaign.geoScope);
  const [stateId, setStateId] = useState(campaign.stateId || 'madhya-pradesh');
  const [districtName, setDistrictName] = useState(campaign.districtName || '');
  const [durationDays, setDurationDays] = useState(campaign.durationDays || 7);
  const [restartSchedule, setRestartSchedule] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<PaymentCollectionStatus>(
    isReplace ? 'advance_paid' : campaign.paymentStatus
  );
  const [paymentRef, setPaymentRef] = useState(isReplace ? '' : campaign.paymentRef || '');
  const [error, setError] = useState<string | null>(null);

  const placementMeta = VIGYAPAN_PLACEMENTS.find((p) => p.id === campaign.placement);
  const effectiveRoleForPricing: UserRole = isReplace ? actor.role : campaign.submittedByRole;

  const livePricing = useMemo(
    () =>
      calculateVigyapanPricing(
        placement,
        category,
        durationDays,
        effectiveRoleForPricing,
        rateCard,
        isFeatured,
        adFormat
      ),
    [placement, category, durationDays, effectiveRoleForPricing, rateCard, isFeatured, adFormat]
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('कृपया केवल PNG, JPEG या WebP इमेज फ़ाइल चुनें।');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('इमेज फ़ाइल का आकार 2 MB से अधिक नहीं होना चाहिए।');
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !description.trim() || !advertiserName.trim() || !advertiserPhone.trim()) {
      setError('कृपया शीर्षक, विवरण, विज्ञापनदाता का नाम और फोन नंबर भरें।');
      return;
    }
    if (adFormat === 'image_text' && imageUrl.trim() && !sanitizeMediaUrl(imageUrl, true)) {
      setError('कृपया मान्य इमेज URL (https://...) दर्ज करें या फ़ाइल अपलोड करें।');
      return;
    }

    const highlights = highlightsText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    try {
      if (isReplace) {
        const { createdNew } = replaceVigyapanInSlot(
          campaign.id,
          {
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
            districtName: geoScope === 'national' ? undefined : districtName,
            durationDays,
            paymentStatus,
            paymentRef,
            submittedByUid: actor.uid,
            submittedByName: actor.name,
            submittedByEmail: actor.email || `${actor.role}@vartenora.com`,
            submittedByRole: actor.role,
          },
          actor
        );
        onSaved(
          createdNew.status === 'approved'
            ? `पुराना विज्ञापन (${campaign.referenceCode}) बंद कर दिया गया और उसी स्थान पर नया विज्ञापन (${createdNew.referenceCode}) तुरंत लाइव हो गया!`
            : `पुराना विज्ञापन (${campaign.referenceCode}) बंद कर दिया गया और नया विज्ञापन (${createdNew.referenceCode}) स्वीकृति हेतु भेजा गया।`
        );
      } else {
        const updated = updateVigyapan(
          campaign.id,
          {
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
            videoPosterUrl: adFormat === 'video_text' ? videoPosterUrl : undefined,
            videoDurationLabel: adFormat === 'video_text' ? videoDurationLabel : undefined,
            ctaLabel: ctaLabel || undefined,
            highlights,
            targetUrl,
            geoScope,
            stateId: geoScope === 'national' ? undefined : stateId,
            districtName: geoScope === 'national' ? undefined : districtName,
            durationDays,
            restartSchedule,
            paymentStatus,
            paymentRef,
          },
          actor
        );
        onSaved(
          !isPrivileged && campaign.status === 'approved' && updated.status === 'pending_review'
            ? `विज्ञापन (${updated.referenceCode}) में बदलाव सहेजे गए और पुनः संपादकीय स्वीकृति हेतु भेजे गए।`
            : `विज्ञापन (${updated.referenceCode}) के बदलाव सफलतापूर्वक सहेजे गए।`
        );
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'विज्ञापन सहेजने में समस्या आई।');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          aria-label="बंद करें"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="pr-8 border-b border-slate-100 pb-3">
          <p className="text-[11px] font-semibold text-amber-800">
            {isReplace ? 'स्लॉट प्रतिस्थापन (Slot Replace)' : 'विज्ञापन संपादन (Edit Vigyapan)'} ·{' '}
            <span className="font-mono">{campaign.referenceCode}</span>
          </p>
          <h3 className="font-editorial text-xl font-bold text-slate-900 mt-0.5">
            {isReplace
              ? `"${placementMeta?.labelHi || campaign.placement}" में नया विज्ञापन डालें`
              : 'विज्ञापन की जानकारी, मीडिया या अवधि बदलें'}
          </h3>
          {isReplace && (
            <p className="text-xs text-slate-600 mt-1">
              पुराना विज्ञापन <strong>{campaign.title}</strong> स्वतः बंद कर दिया जाएगा और नया विज्ञापन उसी स्थान पर लगेगा।
            </p>
          )}
          {!isReplace && !isPrivileged && campaign.status === 'approved' && (
            <p className="text-xs text-amber-800 mt-1 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
              लाइव विज्ञापन की सामग्री बदलने पर यह पुनः सत्यापन हेतु संपादकीय कतार में जाएगा।
            </p>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        {/* Format Selector */}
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
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    {FORMAT_ICONS[fmt.id]}
                    <span>{fmt.shortTagHi}</span>
                  </span>
                  <span className={`font-mono text-[10px] ${active ? 'text-amber-300' : 'text-slate-500'}`}>
                    {addon > 0 ? `+${fmtINR(addon)}/दिन` : '+₹0'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Preview for Image / Video */}
        {adFormat !== 'text' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600">पूर्वावलोकन (Live Preview)</p>
            <div className="max-w-sm">
              <VigyapanMediaViewer
                ad={{
                  title: title || 'नए विज्ञापन का शीर्षक',
                  description: description || 'विज्ञापन का मुख्य विवरण यहाँ दिखेगा।',
                  category,
                  adFormat,
                  imageUrl,
                  videoUrl,
                  videoPosterUrl,
                  videoDurationLabel,
                  advertiserName: advertiserName || 'विज्ञापनदाता',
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">विज्ञापन शीर्षक *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="नया स्पष्ट विज्ञापन शीर्षक लिखें"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              प्रकाशन स्थान (Placement) *
            </label>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">पूर्ण विवरण *</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          {adFormat === 'image_text' && (
            <div className="sm:col-span-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-800">इमेज / पोस्टर (URL या अपलोड)</label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>इमेज चुनें (max 2MB)</span>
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
                placeholder="https://... (खाली छोड़ने पर श्रेणी की डिफ़ॉल्ट इमेज)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          )}

          {adFormat === 'video_text' && (
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  वीडियो URL (YouTube / Vimeo / .mp4)
                </label>
                <input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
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
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">वीडियो अवधि लेबल</label>
                <input
                  value={videoDurationLabel}
                  onChange={(e) => setVideoDurationLabel(e.target.value)}
                  placeholder="उदा. 0:45 वीडियो टूर"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
          )}

          {adFormat !== 'text' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">CTA बटन टेक्स्ट</label>
                <input
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">मुख्य बिंदु (कॉमा से अलग)</label>
                <input
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">संपर्क फोन *</label>
            <input
              required
              value={advertiserPhone}
              onChange={(e) => setAdvertiserPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp नंबर</label>
            <input
              value={advertiserWhatsapp}
              onChange={(e) => setAdvertiserWhatsapp(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">कीमत / ऑफर</label>
            <input
              value={priceDisplay}
              onChange={(e) => setPriceDisplay(e.target.value)}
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
              <option value="national">राष्ट्रीय स्तर</option>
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">भुगतान स्थिति</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentCollectionStatus)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="unpaid">भुगतान लंबित</option>
              <option value="advance_paid">अग्रिम प्राप्त</option>
              <option value="paid_verified">पूर्ण भुगतान प्राप्त</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">UPI / भुगतान संदर्भ</label>
            <input
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
          </div>

          <label className="sm:col-span-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            <span>फीचर्ड / प्रमुख विज्ञापन (+{fmtINR(rateCard.featuredAddonDaily)}/दिन)</span>
          </label>

          {!isReplace && (
            <label className="sm:col-span-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950 cursor-pointer">
              <input
                type="checkbox"
                checked={restartSchedule}
                onChange={(e) => setRestartSchedule(e.target.checked)}
              />
              <span>आज से नई अवधि ({durationDays} दिन) शुरू करें / नवीनीकरण करें</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
          <div className="space-y-0.5">
            <p className="text-slate-600">
              अपडेटेड मूल्य ({VIGYAPAN_FORMAT_MAP[adFormat].shortTagHi} · {livePricing.durationDays} दिन · GST {livePricing.gstPct}%)
            </p>
            <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {fmtINR(livePricing.grossTotal)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-red-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {isReplace ? <RefreshCw className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              <span>
                {isReplace
                  ? isPrivileged
                    ? 'पुराना बंद कर नया लाइव करें'
                    : 'पुराना बंद कर नया भेजें'
                  : 'बदलाव सहेजें'}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
