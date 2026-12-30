import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, FileText, Image as ImageIcon, Megaphone, Video } from 'lucide-react';
import { getPublishedClassifieds, VIGYAPAN_EVENT_NAME } from '../../services/vigyapanService';
import { ClassifiedCategory, VigyapanCampaign } from '../../types/vigyapan';
import { VigyapanAdCard } from '../ads/VigyapanAdCard';

interface ClassifiedsSpotlightSectionProps {
  onOpenClassifieds: (payload?: { campaignId?: string; category?: ClassifiedCategory | 'all' }) => void;
}

export const ClassifiedsSpotlightSection: React.FC<ClassifiedsSpotlightSectionProps> = ({
  onOpenClassifieds,
}) => {
  const [ads, setAds] = useState<VigyapanCampaign[]>(() => getPublishedClassifieds());

  useEffect(() => {
    const refresh = () => setAds(getPublishedClassifieds());
    window.addEventListener(VIGYAPAN_EVENT_NAME, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(VIGYAPAN_EVENT_NAME, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const showcase = useMemo(() => {
    const video = ads.find((a) => a.adFormat === 'video_text') || null;
    const images = ads.filter((a) => a.adFormat === 'image_text' && a.id !== video?.id).slice(0, 2);
    const texts = ads.filter((a) => (a.adFormat || 'text') === 'text').slice(0, 3);
    return { video, images, texts };
  }, [ads]);

  if (ads.length === 0) return null;

  const openAd = (ad: VigyapanCampaign) => onOpenClassifieds({ campaignId: ad.id });

  return (
    <section className="my-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <p className="text-[11px] font-semibold text-amber-800 inline-flex items-center gap-1.5">
            <Megaphone className="h-3.5 w-3.5" />
            <span>डायनेमिक विज्ञापन व क्लासीफाइड · टेक्स्ट · इमेज · वीडियो</span>
          </p>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            नौकरी, व्यापार, शिक्षा, वाहन, स्वास्थ्य व प्रॉपर्टी विज्ञापन
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onOpenClassifieds()}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>सभी क्लासीफाइड व दरें देखें</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Top Row: Dominant Video+Text Spotlight + 2 Image+Text Display Cards */}
      {(showcase.video || showcase.images.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {showcase.video && (
            <div className={showcase.images.length > 0 ? 'lg:col-span-6 flex flex-col gap-2' : 'lg:col-span-12'}>
              <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1.5">
                <Video className="h-3.5 w-3.5 text-red-700" />
                <span>वीडियो + टेक्स्ट स्पॉटलाइट</span>
              </p>
              <VigyapanAdCard ad={showcase.video} onOpen={openAd} />
            </div>
          )}

          {showcase.images.length > 0 && (
            <div className={showcase.video ? 'lg:col-span-6 flex flex-col gap-2' : 'lg:col-span-12 flex flex-col gap-2'}>
              <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-amber-700" />
                <span>इमेज + टेक्स्ट डिस्प्ले</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                {showcase.images.map((ad) => (
                  <VigyapanAdCard key={ad.id} ad={ad} onOpen={openAd} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Row: Compact Text Classifieds Strip */}
      {showcase.texts.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              <span>त्वरित टेक्स्ट क्लासीफाइड</span>
            </p>
            <button
              type="button"
              onClick={() => onOpenClassifieds({ category: 'jobs' })}
              className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              नौकरी व भर्ती देखें →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {showcase.texts.map((ad) => (
              <VigyapanAdCard key={ad.id} ad={ad} onOpen={openAd} variant="compact" />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
