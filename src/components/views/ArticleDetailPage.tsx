import React, { useState, useEffect } from 'react';
import { Clock, Eye, Calendar, ArrowLeft, ShieldCheck, Tag } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { AudioReaderPlayer } from '../article/AudioReaderPlayer';
import { SocialShareBar } from '../article/SocialShareBar';
import { FactCheckTrustBox } from '../article/FactCheckTrustBox';
import { ReadingPreferencesBar } from '../article/ReadingPreferencesBar';
import { InteractiveReactionModule } from '../article/InteractiveReactionModule';
import { CommentsDiscussionModule } from '../article/CommentsDiscussionModule';
import { CorrectionModal } from '../article/CorrectionModal';
import { InContentAd, SidebarAd } from '../adsense/AdSlot';
import { NewsCard } from '../cards/NewsCard';

interface ArticleDetailPageProps {
  article: NewsArticle;
  allArticles: NewsArticle[];
  onBack: () => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export const ArticleDetailPage: React.FC<ArticleDetailPageProps> = ({
  article,
  allArticles,
  onBack,
  onSelectArticle,
}) => {
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg' | 'xl'>('base');
  const [isSepia, setIsSepia] = useState(false);
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);

  useEffect(() => {
    const scriptId = 'vartenora-newsarticle-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.summary,
      image: article.imageUrl ? [article.imageUrl] : undefined,
      datePublished: article.publishedAt,
      author: {
        '@type': 'Person',
        name: article.author?.name || 'Vartenora Newsroom',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Vartenora News',
      },
      inLanguage: 'hi',
    });
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [article]);

  const relatedArticles = allArticles
    .filter((a) => a.id !== article.id && (a.category === article.category || a.location?.state === article.location?.state))
    .slice(0, 3);

  const getTextClass = () => {
    switch (fontSize) {
      case 'sm':
        return 'text-sm sm:text-base leading-relaxed';
      case 'lg':
        return 'text-lg sm:text-xl leading-relaxed';
      case 'xl':
        return 'text-xl sm:text-2xl leading-loose';
      default:
        return 'text-base sm:text-lg leading-relaxed';
    }
  };

  const articleFullText = article.content.join(' ');

  return (
    <div className={`min-h-screen pb-16 ${isSepia ? 'bg-[#fcf8ed] text-amber-950' : 'bg-white text-slate-900'}`}>
      {/* Navigation Breadcrumb */}
      <div className="border-b border-slate-200 bg-slate-50/70 py-2.5 px-4 text-xs text-slate-600 no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 font-bold text-red-600 hover:text-red-700 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>मुख्य पृष्ठ पर वापस</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-700">{article.categoryLabelHi}</span>
            {article.location?.state && (
              <>
                <span className="text-slate-300">/</span>
                <span>{article.location.state}</span>
              </>
            )}
          </div>

          <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
            ID: #{article.id}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Article Content (8 cols) */}
          <main className="lg:col-span-8">
            {/* Category and location tags */}
            <div className="flex items-center gap-2 text-xs mb-3">
              <span className="rounded bg-red-600 px-2.5 py-0.5 font-bold uppercase tracking-wider text-white">
                {article.categoryLabelHi}
              </span>
              {article.location?.state && (
                <span className="font-semibold text-red-600">
                  {article.location.state}
                  {article.location.district ? ` • ${article.location.district}` : ''}
                </span>
              )}
            </div>

            {/* Headline */}
            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-black leading-tight text-slate-900 tracking-tight">
              {article.title}
            </h1>

            {/* Subtitle */}
            {article.subtitle && (
              <p className="mt-3 text-base sm:text-lg font-medium text-slate-600 leading-snug">
                {article.subtitle}
              </p>
            )}

            {/* Author Byline & Timestamps */}
            <div className="my-5 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-3 text-xs">
              <div className="flex items-center gap-3">
                <img
                  src={article.author.avatar}
                  alt={article.author.name}
                  className="h-10 w-10 rounded-full object-cover border border-slate-300"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 text-sm">{article.author.name}</span>
                    {article.author.verified && (
                      <span className="text-emerald-600 font-bold" title="सत्यापित संवाददाता">
                        ✓
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500">{article.author.role}</span>
                </div>
              </div>

              <div className="flex items-center gap-4 text-slate-500 text-[11px]">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(article.publishedAt).toLocaleDateString('hi-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {article.readTimeMinutes} मिनट पठन
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {article.viewsCount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Reading Preferences (Font sizing / Sepia) */}
            <ReadingPreferencesBar
              fontSize={fontSize}
              setFontSize={setFontSize}
              isSepia={isSepia}
              setIsSepia={setIsSepia}
            />

            {/* Audio Reader Player (TTS) */}
            <AudioReaderPlayer textToRead={articleFullText} articleTitle={article.title} />

            {/* Social Share Bar */}
            <SocialShareBar
              title={article.title}
              onOpenCorrectionModal={() => setIsCorrectionModalOpen(true)}
            />

            {/* Hero Image & Caption */}
            <div className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm">
              <img
                src={article.imageUrl}
                alt={article.title}
                className="w-full max-h-[480px] object-cover"
              />
              {(article.imageCaption || article.imagePhotographer) && (
                <div className="bg-slate-900/90 p-3 text-xs text-slate-300 flex items-center justify-between">
                  <span>{article.imageCaption}</span>
                  {article.imagePhotographer && (
                    <span className="font-mono text-[11px] text-slate-400">
                      फोटो: {article.imagePhotographer}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Fact Check Trust Box if present */}
            {article.factCheck && (
              <FactCheckTrustBox factCheck={article.factCheck} />
            )}

            {/* Article Body Paragraphs */}
            <article className={`space-y-5 font-serif text-slate-800 ${getTextClass()}`}>
              {article.content.map((para, idx) => (
                <React.Fragment key={idx}>
                  <p className="text-justify leading-relaxed">
                    {idx === 0 ? (
                      <span className="font-bold text-red-600 mr-1.5">{para.slice(0, 10)}</span>
                    ) : null}
                    {idx === 0 ? para.slice(10) : para}
                  </p>

                  {/* Middle InContent Ad Slot */}
                  {idx === 1 && <InContentAd />}
                </React.Fragment>
              ))}
            </article>

            {/* Article Tags */}
            <div className="my-8 flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-4 text-xs">
              <span className="font-bold text-slate-600 mr-1 flex items-center gap-1">
                <Tag className="h-3.5 w-3.5" />
                संबंधित विषय:
              </span>
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-slate-100 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  #{tag}
                </span>
              ))}
            </div>

            {/* Interactive Reader Reaction Module */}
            <InteractiveReactionModule articleId={article.id} initialLikes={article.likesCount} />

            {/* Reader Comments & Discussion */}
            <CommentsDiscussionModule articleId={article.id} />
          </main>

          {/* Right Sidebar (4 cols) */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Sidebar AdSense Box */}
            <SidebarAd />

            {/* Related Stories */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="font-editorial text-base font-bold text-slate-900 border-b border-slate-100 pb-2 mb-3">
                संबंधित समाचार (Related News)
              </h3>
              <div className="space-y-3">
                {relatedArticles.map((art) => (
                  <NewsCard
                    key={art.id}
                    article={art}
                    onSelect={onSelectArticle}
                    layout="horizontal"
                  />
                ))}
              </div>
            </div>

            {/* Editorial Ethics & Verification Policy */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
              <div className="flex items-center gap-1.5 text-red-600 font-bold">
                <ShieldCheck className="h-4 w-4" />
                <span>वारतेनोरा निष्पक्षता नीति</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                हम पत्रकारिता की उच्चतम नैतिक मर्यादाओं का पालन करते हैं। किसी भी दावे का प्रकाशन दोहरे सत्यापन के पश्चात ही किया जाता है।
              </p>
              <button
                type="button"
                onClick={() => setIsCorrectionModalOpen(true)}
                className="font-bold text-red-600 underline cursor-pointer"
              >
                इस समाचार में त्रुटि की रिपोर्ट करें
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Fact Correction Modal */}
      <CorrectionModal
        isOpen={isCorrectionModalOpen}
        onClose={() => setIsCorrectionModalOpen(false)}
        articleId={article.id}
        articleTitle={article.title}
      />
    </div>
  );
};
