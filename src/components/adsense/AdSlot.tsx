import React, { useEffect, useState } from 'react';
import { ArrowUpRight, MapPin, Pencil, Phone, Power, RefreshCw } from 'lucide-react';
import { ADSENSE_CONFIG } from '../../config/adsenseConfig';
import { useUserProfile } from '../../hooks/useUserProfile';
import {
  getLiveAdsForPlacement,
  recordVigyapanClick,
  setVigyapanStatus,
  VIGYAPAN_EVENT_NAME,
} from '../../services/vigyapanService';
import {
  VigyapanCampaign,
  VigyapanPlacement,
  VIGYAPAN_CATEGORIES,
  canManageVigyapan,
} from '../../types/vigyapan';
import { VigyapanEditModal } from '../ads/VigyapanEditModal';

interface AdSlotProps {
  slotId?: string;
  format?: 'auto' | 'rectangle' | 'horizontal' | 'vertical';
  className?: string;
  label?: string;
  placement?: VigyapanPlacement;
  stateId?: string;
  onOpenClassifieds?: (campaignId?: string) => void;
}

const useLiveAd = (placement?: VigyapanPlacement, stateId?: string): VigyapanCampaign | null => {
  const [ad, setAd] = useState<VigyapanCampaign | null>(() => {
    if (!placement) return null;
    return getLiveAdsForPlacement(placement, stateId)[0] || null;
  });

  useEffect(() => {
    if (!placement) return;
    const refresh = () => {
      const list = getLiveAdsForPlacement(placement, stateId);
      setAd(list[0] || null);
    };
    refresh();
    window.addEventListener(VIGYAPAN_EVENT_NAME, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(VIGYAPAN_EVENT_NAME, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [placement, stateId]);

  return ad;
};

export const AdSlot: React.FC<AdSlotProps> = ({
  slotId = ADSENSE_CONFIG.slots.inArticle,
  format = 'horizontal',
  className = '',
  label = 'विज्ञापन · ADVERTISEMENT',
  placement,
  stateId,
  onOpenClassifieds,
}) => {
  const liveAd = useLiveAd(placement, stateId);
  const { profile } = useUserProfile();
  const [manageModal, setManageModal] = useState<'edit' | 'replace' | null>(null);

  if (liveAd) {
    const catMeta = VIGYAPAN_CATEGORIES.find((c) => c.id === liveAd.category);
    const isRect = format === 'rectangle';
    const actor = profile
      ? {
          uid: profile.uid,
          name: profile.name || profile.email,
          email: profile.email,
          role: profile.role,
        }
      : null;
    const canManage = Boolean(actor && canManageVigyapan(liveAd, actor));

    const handleClick = () => {
      recordVigyapanClick(liveAd.id);
      if (onOpenClassifieds) {
        onOpenClassifieds(liveAd.id);
      } else {
        window.dispatchEvent(
          new CustomEvent('vartenora_open_classifieds', { detail: { campaignId: liveAd.id } })
        );
      }
    };

    const handleQuickClose = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!actor) return;
      try {
        setVigyapanStatus(liveAd.id, 'closed', actor, 'मुख्य पृष्ठ स्लॉट से सीधे बंद किया गया।');
      } catch {
        // ignore unauthorized
      }
    };

    return (
      <aside
        aria-label={`Sponsored: ${liveAd.title}`}
        className={`my-4 overflow-hidden rounded-xl border border-amber-200/90 bg-white transition-shadow hover:shadow-sm ${className}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3 py-1.5 text-[10px] font-semibold text-slate-500">
          <span>
            प्रायोजित विज्ञापन · {catMeta?.labelHi || liveAd.category}
          </span>
          <div className="flex items-center gap-2">
            {canManage && actor && (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setManageModal('edit')}
                  className="inline-flex items-center gap-0.5 rounded border border-slate-300 bg-white hover:bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                  title="विज्ञापन बदलें"
                >
                  <Pencil className="h-2.5 w-2.5" />
                  <span>बदलें</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManageModal('replace')}
                  className="inline-flex items-center gap-0.5 rounded border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 cursor-pointer"
                  title="उसी जगह नया विज्ञापन डालें"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  <span>नया</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuickClose}
                  className="inline-flex items-center gap-0.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 cursor-pointer"
                  title="विज्ञापन बंद करें"
                >
                  <Power className="h-2.5 w-2.5" />
                  <span>बंद करें</span>
                </button>
              </div>
            )}
            <span className="font-mono text-slate-400 tabular-nums">
              {liveAd.referenceCode}
            </span>
          </div>
        </div>

        <div
          onClick={handleClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleClick();
            }
          }}
          className={`cursor-pointer p-3.5 sm:p-4 flex ${
            isRect
              ? 'flex-col gap-3'
              : 'flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1">
            {liveAd.imageUrl && (
              <div className={`${isRect ? 'h-32 w-full' : 'hidden'} overflow-hidden rounded-lg bg-slate-100 mb-2`}>
                <img
                  src={liveAd.imageUrl}
                  alt={liveAd.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <h4 className="font-editorial text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2">
              {liveAd.title}
            </h4>
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {liveAd.description}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-800">{liveAd.advertiserName}</span>
              {liveAd.districtName && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  {liveAd.districtName}
                </span>
              )}
              <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                <Phone className="h-3 w-3 text-slate-400" />
                {liveAd.advertiserPhone}
              </span>
            </div>
          </div>

          <div
            className={`flex shrink-0 ${
              isRect
                ? 'flex-row items-center justify-between pt-2 border-t border-slate-100'
                : 'sm:flex-col sm:items-end justify-between gap-1.5'
            }`}
          >
            {liveAd.priceDisplay && (
              <span className="font-mono text-xs font-bold text-amber-800 tabular-nums">
                {liveAd.priceDisplay}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-red-700 transition-colors whitespace-nowrap">
              <span>विवरण देखें</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
        {manageModal && actor && (
          <VigyapanEditModal
            campaign={liveAd}
            mode={manageModal}
            actor={actor}
            onClose={() => setManageModal(null)}
            onSaved={() => setManageModal(null)}
          />
        )}
      </aside>
    );
  }

  if (!ADSENSE_CONFIG.enabled) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={`my-4 flex flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-100/70 p-3 text-center transition-colors ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between w-full max-w-md text-[10px] font-semibold text-slate-500">
        <span>{label}</span>
        <span className="font-mono text-[10px] text-slate-400">#{slotId.slice(-4)}</span>
      </div>

      <div className="flex w-full items-center justify-center rounded-md border border-slate-200 bg-white/80 py-4 px-4">
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold text-slate-700">
            Google AdSense · विज्ञापन हेतु उपलब्ध स्थान
          </p>
          <p className="text-[11px] text-slate-500">
            {format === 'horizontal'
              ? 'Responsive Banner (728×90 / 320×50)'
              : 'Responsive Rectangle (300×250)'}
          </p>
        </div>
      </div>
    </aside>
  );
};

export const HeaderAd: React.FC<{ className?: string; stateId?: string }> = ({
  className = '',
  stateId,
}) => (
  <AdSlot
    slotId={ADSENSE_CONFIG.slots.headerLeaderboard}
    format="horizontal"
    placement="header_banner"
    stateId={stateId}
    className={`w-full max-w-5xl mx-auto my-2 ${className}`}
    label="प्रायोजित · SPONSORED"
  />
);

export const InContentAd: React.FC<{ className?: string; stateId?: string }> = ({
  className = '',
  stateId,
}) => (
  <AdSlot
    slotId={ADSENSE_CONFIG.slots.inArticle}
    format="horizontal"
    placement="in_article"
    stateId={stateId}
    className={`my-6 ${className}`}
  />
);

export const SidebarAd: React.FC<{ className?: string; stateId?: string }> = ({
  className = '',
  stateId,
}) => (
  <AdSlot
    slotId={ADSENSE_CONFIG.slots.sidebarMedium}
    format="rectangle"
    placement="sidebar"
    stateId={stateId}
    className={`my-4 ${className}`}
  />
);

export const FooterAd: React.FC<{ className?: string; stateId?: string }> = ({
  className = '',
  stateId,
}) => (
  <AdSlot
    slotId={ADSENSE_CONFIG.slots.footerBanner}
    format="horizontal"
    placement="footer"
    stateId={stateId}
    className={`w-full max-w-5xl mx-auto my-4 ${className}`}
  />
);
