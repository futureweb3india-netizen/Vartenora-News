import React, { useState } from 'react';
import { Newspaper, ChevronDown } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { NewsCard } from '../cards/NewsCard';
import { InContentAd } from '../adsense/AdSlot';
import { useLanguage } from '../../context/LanguageContext';

interface LatestNewsFeedProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export const LatestNewsFeed: React.FC<LatestNewsFeedProps> = ({ articles, onSelectArticle }) => {
  const { t } = useLanguage();
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [displayCount, setDisplayCount] = useState<number>(6);

  const filteredArticles = filterCategory === 'all'
    ? articles
    : articles.filter((a) => a.category === filterCategory);

  const visibleArticles = filteredArticles.slice(0, displayCount);

  const categories = [
    { id: 'all', label: t('all', 'सभी') },
    { id: 'national', label: t('national', 'राष्ट्रीय') },
    { id: 'business', label: t('business', 'कारोबार') },
    { id: 'technology', label: t('technology', 'तकनीक') },
    { id: 'sports', label: t('sports', 'खेल') },
  ];

  return (
    <section className="my-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-slate-900 pb-3 mb-6">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 text-white shadow-xs">
            <Newspaper className="h-4 w-4" />
          </span>
          <h2 className="font-editorial text-xl font-bold text-slate-900">
            {t('latestNewsTitle', 'ताज़ा तरीन समाचार (Latest Headlines)')}
          </h2>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setFilterCategory(cat.id);
                setDisplayCount(6);
              }}
              className={`rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer ${
                filterCategory === cat.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of latest cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleArticles.map((art, idx) => (
          <React.Fragment key={art.id}>
            <NewsCard article={art} onSelect={onSelectArticle} />
            {idx === 2 && (
              <div className="col-span-full">
                <InContentAd />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {displayCount < filteredArticles.length && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setDisplayCount((prev) => prev + 3)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50 cursor-pointer"
          >
            <span>{t('loadMore', 'और अधिक समाचार लोड करें')}</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
};
