import React from 'react';
import { TrendingUp } from 'lucide-react';
import { LeadHeroCard } from '../cards/LeadHeroCard';
import { NewsCard } from '../cards/NewsCard';
import { TrendingNewsCard } from '../cards/TrendingNewsCard';
import { SidebarAd } from '../adsense/AdSlot';
import { NewsArticle } from '../../types/news';
import { useLanguage } from '../../context/LanguageContext';

interface HeroNewsSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onNavigateTrending?: () => void;
}

export const HeroNewsSection: React.FC<HeroNewsSectionProps> = ({
  articles,
  onSelectArticle,
  onNavigateTrending,
}) => {
  const { t } = useLanguage();
  const leadArticle = articles.find((a) => a.isLead) || articles[0];
  const secondaryArticles = articles.filter((a) => a.id !== leadArticle.id).slice(0, 3);
  const trendingArticles = [...articles].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 5);

  return (
    <section className="mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: Lead Hero Story & Secondary Grid */}
        <div className="lg:col-span-8 space-y-6">
          {leadArticle && (
            <LeadHeroCard article={leadArticle} onSelect={onSelectArticle} />
          )}

          {/* Secondary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {secondaryArticles.map((art) => (
              <NewsCard
                key={art.id}
                article={art}
                onSelect={onSelectArticle}
                layout="vertical"
              />
            ))}
          </div>
        </div>

        {/* Right 4 Cols: Trending List & Ad Slot */}
        <div className="lg:col-span-4 space-y-6">
          {/* Trending Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-100 text-red-600">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <h3 className="font-editorial text-base font-bold text-slate-900">
                  {t('trendingTitle', 'ट्रेंडिंग समाचार (Trending)')}
                </h3>
              </div>
              <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                {t('mostRead', 'सर्वाधिक पढ़े गए')}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {trendingArticles.map((art, idx) => (
                <TrendingNewsCard
                  key={art.id}
                  article={art}
                  rank={idx + 1}
                  onSelect={onSelectArticle}
                />
              ))}
            </div>
          </div>

          {/* Google AdSense Sidebar Medium Rectangle */}
          <SidebarAd />
        </div>
      </div>
    </section>
  );
};
