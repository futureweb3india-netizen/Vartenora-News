import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Image as ImageIcon,
  MapPin,
  Pause,
  Play,
  Video,
} from 'lucide-react';
import {
  VIGYAPAN_CATEGORIES,
  VIGYAPAN_FORMAT_MAP,
  VigyapanCampaign,
  parseVideoSource,
  sanitizeMediaUrl,
} from '../../types/vigyapan';
import {
  VIGYAPAN_CATEGORY_FALLBACK_THEME,
  VIGYAPAN_CATEGORY_MEDIA,
} from '../../data/vigyapanMedia';

interface VigyapanMediaViewerProps {
  ad: Pick<
    VigyapanCampaign,
    | 'title'
    | 'description'
    | 'category'
    | 'adFormat'
    | 'imageUrl'
    | 'videoUrl'
    | 'videoPosterUrl'
    | 'videoDurationLabel'
    | 'advertiserName'
    | 'priceDisplay'
    | 'highlights'
    | 'ctaLabel'
  >;
  interactive?: boolean;
  autoPlayReel?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Safe, zero-broken-media renderer for Image + Text and Video + Text ads.
 * Supports YouTube/Vimeo embeds, direct MP4/WebM streams, and a built-in
 * animated editorial storyboard reel when no external video URL is supplied.
 */
export const VigyapanMediaViewer: React.FC<VigyapanMediaViewerProps> = ({
  ad,
  interactive = true,
  autoPlayReel = false,
  compact = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(autoPlayReel);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [progress, setProgress] = useState(0);

  const posterSrc = useMemo(() => {
    const safePoster = sanitizeMediaUrl(ad.videoPosterUrl, true);
    const safeImg = sanitizeMediaUrl(ad.imageUrl, true);
    if (ad.adFormat === 'video_text') {
      return safePoster || safeImg || VIGYAPAN_CATEGORY_MEDIA[ad.category];
    }
    return safeImg || safePoster || VIGYAPAN_CATEGORY_MEDIA[ad.category];
  }, [ad.adFormat, ad.category, ad.imageUrl, ad.videoPosterUrl]);

  const theme = VIGYAPAN_CATEGORY_FALLBACK_THEME[ad.category];
  const videoSource = useMemo(() => parseVideoSource(ad.videoUrl), [ad.videoUrl]);

  const reelScenes = useMemo(() => {
    const h = (ad.highlights || []).filter(Boolean);
    const scenes = [
      {
        label: theme.labelShort,
        headline: ad.title,
        sub: ad.priceDisplay || ad.advertiserName,
      },
      {
        label: 'मुख्य आकर्षण',
        headline: h[0] || ad.description.slice(0, 88),
        sub: h[1] || ad.advertiserName,
      },
      {
        label: 'सीधा संपर्क',
        headline: ad.advertiserName,
        sub: ad.ctaLabel || 'अभी कॉल या WhatsApp करें',
      },
    ];
    return scenes;
  }, [ad.title, ad.description, ad.priceDisplay, ad.advertiserName, ad.highlights, ad.ctaLabel, theme.labelShort]);

  useEffect(() => {
    setImgFailed(false);
  }, [posterSrc]);

  useEffect(() => {
    if (!isPlaying || ad.adFormat !== 'video_text' || videoSource.kind !== 'reel') return;
    const stepMs = 100;
    const sceneMs = 2800;
    const totalMs = sceneMs * reelScenes.length;
    let elapsed = sceneIdx * sceneMs;

    const timer = window.setInterval(() => {
      elapsed = (elapsed + stepMs) % totalMs;
      setSceneIdx(Math.floor(elapsed / sceneMs));
      setProgress((elapsed / totalMs) * 100);
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, ad.adFormat, videoSource.kind, reelScenes.length]);

  const renderPosterBackdrop = () => {
    if (posterSrc && !imgFailed) {
      return (
        <img
          src={posterSrc}
          alt={ad.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-700 ${
            isPlaying ? 'scale-105' : 'group-hover:scale-[1.03]'
          }`}
        />
      );
    }
    return (
      <div
        className={`h-full w-full bg-gradient-to-br ${theme.gradient} flex flex-col justify-between p-4 text-white`}
      >
        <p className={`text-[11px] font-semibold ${theme.accentText}`}>{theme.labelShort}</p>
        <p className="font-editorial text-sm sm:text-base font-bold leading-snug line-clamp-2 text-white/95">
          {ad.advertiserName || ad.title}
        </p>
      </div>
    );
  };

  // IMAGE + TEXT DISPLAY FRAME
  if (ad.adFormat === 'image_text') {
    return (
      <div className={`relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900 ${className}`}>
        {renderPosterBackdrop()}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-white/95">
          <span className="inline-flex items-center gap-1 font-medium drop-shadow">
            <ImageIcon className="h-3 w-3" />
            <span>इमेज डिस्प्ले</span>
          </span>
          {ad.priceDisplay && (
            <span className="font-mono font-bold tabular-nums drop-shadow">
              {ad.priceDisplay}
            </span>
          )}
        </div>
      </div>
    );
  }

  // VIDEO + TEXT SPOTLIGHT PLAYER
  if (isPlaying && interactive) {
    if (videoSource.kind === 'youtube' || videoSource.kind === 'vimeo') {
      return (
        <div className={`relative aspect-video w-full overflow-hidden rounded-lg bg-black ${className}`}>
          <iframe
            src={videoSource.embedUrl}
            title={ad.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      );
    }
    if (videoSource.kind === 'direct') {
      return (
        <div className={`relative aspect-video w-full overflow-hidden rounded-lg bg-black ${className}`}>
          <video
            src={videoSource.src}
            poster={posterSrc && !imgFailed ? posterSrc : undefined}
            controls
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
        </div>
      );
    }
  }

  const activeScene = reelScenes[sceneIdx] || reelScenes[0];

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-lg bg-slate-950 select-none ${className}`}
    >
      {renderPosterBackdrop()}
      <div
        className={`absolute inset-0 transition-colors duration-300 ${
          isPlaying ? 'bg-slate-950/65' : 'bg-gradient-to-t from-black/80 via-black/30 to-black/15'
        }`}
      />

      {/* Top metadata line (unboxed) */}
      <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-white/90">
        <span className="inline-flex items-center gap-1.5 drop-shadow">
          <Video className="h-3.5 w-3.5 text-amber-300" />
          <span>{ad.videoDurationLabel || 'वीडियो स्पॉटलाइट'}</span>
        </span>
        {ad.priceDisplay && !isPlaying && (
          <span className="font-mono font-bold text-amber-200 tabular-nums drop-shadow">
            {ad.priceDisplay}
          </span>
        )}
      </div>

      {/* Center Play Control OR Active Storyboard Reel Overlay */}
      {isPlaying ? (
        <div
          onClick={(e) => {
            if (interactive) {
              e.stopPropagation();
              setIsPlaying(false);
            }
          }}
          className="absolute inset-0 flex flex-col justify-between p-4 pt-9 cursor-pointer"
        >
          <div className="my-auto space-y-1.5 text-center px-2">
            <p className={`text-[11px] font-semibold tracking-wide ${theme.accentText}`}>
              {activeScene.label}
            </p>
            <p
              className={`font-editorial font-bold text-white leading-snug text-balance ${
                compact ? 'text-base' : 'text-lg sm:text-xl'
              }`}
            >
              {activeScene.headline}
            </p>
            <p className="text-xs font-mono text-white/85 tabular-nums">{activeScene.sub}</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPlaying(false);
              }}
              aria-label="वीडियो रोकें"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-slate-900 hover:bg-white cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(4, progress)}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-white/80 tabular-nums shrink-0">
              {sceneIdx + 1}/{reelScenes.length}
            </span>
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              setSceneIdx(0);
              setProgress(0);
              setIsPlaying(true);
            }}
            aria-label={`वीडियो चलाएं: ${ad.title}`}
            className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg hover:scale-105 hover:bg-amber-300 transition-transform cursor-pointer"
          >
            <Play className="h-5 w-5 sm:h-6 sm:w-6 ml-0.5 fill-current" />
          </button>
        </div>
      )}

      {/* Bottom caption when paused */}
      {!isPlaying && (
        <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-white/90">
          <span className="truncate font-medium drop-shadow">{ad.advertiserName}</span>
          <span className="shrink-0 text-amber-200 font-semibold drop-shadow">
            {videoSource.kind === 'reel' ? 'रील चलाएं' : 'वीडियो देखें'}
          </span>
        </div>
      )}
    </div>
  );
};

interface VigyapanAdCardProps {
  ad: VigyapanCampaign;
  onOpen: (ad: VigyapanCampaign) => void;
  variant?: 'auto' | 'compact';
}

/**
 * Three-tier dynamic Vigyapan card:
 * - video_text: prominent video player + editorial copy + highlights + CTA
 * - image_text: 16:9 image display + headline + copy + CTA
 * - text: crisp compact classified text listing
 */
export const VigyapanAdCard: React.FC<VigyapanAdCardProps> = ({
  ad,
  onOpen,
  variant = 'auto',
}) => {
  const cat = VIGYAPAN_CATEGORIES.find((c) => c.id === ad.category);
  const fmt = VIGYAPAN_FORMAT_MAP[ad.adFormat] || VIGYAPAN_FORMAT_MAP.text;
  const format = variant === 'compact' ? 'text' : ad.adFormat;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(ad);
    }
  };

  if (format === 'video_text') {
    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => onOpen(ad)}
        onKeyDown={handleKeyDown}
        className="group rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-slate-400 transition-colors cursor-pointer flex flex-col"
      >
        <div className="p-2 pb-0">
          <VigyapanMediaViewer ad={ad} compact />
        </div>
        <div className="p-4 flex flex-col justify-between flex-1 gap-3">
          <div className="space-y-1.5">
            <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5">
              <span className="font-semibold text-amber-800">{fmt.shortTagHi}</span>
              <span aria-hidden="true">·</span>
              <span>{cat?.labelHi || ad.category}</span>
              <span aria-hidden="true">·</span>
              <span>{ad.districtName || 'अखिल भारतीय'}</span>
              {ad.isFeatured && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-red-700">प्रमुख</span>
                </>
              )}
            </p>
            <h3 className="font-editorial text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-red-800 transition-colors">
              {ad.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
              {ad.description}
            </p>
            {ad.highlights && ad.highlights.length > 0 && (
              <ul className="pt-1 space-y-1">
                {ad.highlights.slice(0, 2).map((point, idx) => (
                  <li key={idx} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                    <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
            <div className="min-w-0 pr-2">
              <p className="font-semibold text-slate-800 truncate">{ad.advertiserName}</p>
              <p className="text-[11px] font-mono text-slate-900 font-bold tabular-nums">
                {ad.priceDisplay || 'संपर्क करें'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 group-hover:bg-red-700 text-white px-3 py-1.5 text-[11px] font-bold transition-colors shrink-0 whitespace-nowrap">
              <span>{ad.ctaLabel || 'विवरण देखें'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </article>
    );
  }

  if (format === 'image_text') {
    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => onOpen(ad)}
        onKeyDown={handleKeyDown}
        className="group rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-slate-400 transition-colors cursor-pointer flex flex-col"
      >
        <div className="p-2 pb-0">
          <VigyapanMediaViewer ad={ad} interactive={false} />
        </div>
        <div className="p-4 flex flex-col justify-between flex-1 gap-2.5">
          <div className="space-y-1.5">
            <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5">
              <span className="font-semibold text-slate-800">{fmt.shortTagHi}</span>
              <span aria-hidden="true">·</span>
              <span>{cat?.labelHi || ad.category}</span>
              <span aria-hidden="true">·</span>
              <span>{ad.districtName || 'राष्ट्रीय'}</span>
            </p>
            <h3 className="font-editorial text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-red-800 transition-colors">
              {ad.title}
            </h3>
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {ad.description}
            </p>
          </div>
          <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs">
            <span className="font-medium text-slate-700 truncate pr-2">
              {ad.advertiserName}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-red-700 whitespace-nowrap shrink-0">
              <span>{ad.ctaLabel || 'देखें'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </article>
    );
  }

  // TEXT CLASSIFIED (compact, scannable, crisp typographic hierarchy)
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(ad)}
      onKeyDown={handleKeyDown}
      className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400 transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
    >
      <div className="space-y-1">
        <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5">
          <span>{cat?.labelHi || ad.category}</span>
          <span aria-hidden="true">·</span>
          <span>{fmt.shortTagHi}</span>
          {ad.isFeatured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-800">प्रमुख</span>
            </>
          )}
        </p>
        <h3 className="font-editorial text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-red-800 transition-colors">
          {ad.title}
        </h3>
        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {ad.description}
        </p>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
        <span className="text-slate-500 inline-flex items-center gap-1 truncate pr-2">
          <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
          <span>{ad.districtName || 'अखिल भारतीय'}</span>
        </span>
        <span className="font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
          {ad.priceDisplay || 'संपर्क करें'}
        </span>
      </div>
    </article>
  );
};
