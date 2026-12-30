import React from 'react';
import { ShieldCheck, BookOpen, ArrowRight } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { FactCheckCard } from '../cards/FactCheckCard';
import { NewsCard } from '../cards/NewsCard';

interface SpecialSpotlightSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onNavigateCategory: (category: string) => void;
}

export const SpecialSpotlightSection: React.FC<SpecialSpotlightSectionProps> = ({
  articles,
  onSelectArticle,
  onNavigateCategory,
}) => {
  const factCheckArticle = articles.find((a) => a.category === 'fact-check' || a.factCheck);
  const editorialArticle = articles.find((a) => a.category === 'editorial');

  return (
    <section className="my-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Fact Check Spotlight (6 cols) */}
      <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/40 p-5 sm:p-6 shadow-2xs">
        <div>
          <div className="flex items-center justify-between border-b border-amber-200 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-bold">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                वारतेनोरा सत्यता जांच ब्यूरो (Fact Check)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateCategory('fact-check')}
              className="text-xs font-bold text-amber-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              सभी पड़ताल
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <p className="text-xs text-slate-600 mb-4">
            सोशल मीडिया और इंटरनेट पर वायरल भ्रामक दावों, डीपफेक और फर्जी खबरों की वैज्ञानिक तथ्यात्मक जांच
          </p>

          {factCheckArticle && (
            <FactCheckCard article={factCheckArticle} onSelect={onSelectArticle} />
          )}
        </div>
      </div>

      {/* Editorial Spotlight (6 cols) */}
      <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white font-bold">
                <BookOpen className="h-4 w-4" />
              </span>
              <h3 className="font-editorial text-lg font-bold text-slate-900">
                संपादकीय एवं विचार (Opinions & Editorials)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateCategory('editorial')}
              className="text-xs font-bold text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              सभी विचार
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <p className="text-xs text-slate-500 mb-4">
            नीति, समाज और अंतरराष्ट्रीय मामलों पर देश के प्रख्यात विचारकों और संपादकों के गंभीर दृष्टिकोण
          </p>

          {editorialArticle && (
            <div
              onClick={() => onSelectArticle(editorialArticle)}
              className="group cursor-pointer rounded-xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-slate-100/60 transition-colors"
            >
              <div className="flex items-center gap-3 mb-3">
                <img
                  src={editorialArticle.author.avatar}
                  alt={editorialArticle.author.name}
                  className="h-12 w-12 rounded-full object-cover border-2 border-slate-300"
                />
                <div>
                  <span className="font-bold text-sm text-slate-900 block">{editorialArticle.author.name}</span>
                  <span className="text-[11px] text-red-600 font-semibold">{editorialArticle.author.role}</span>
                </div>
              </div>

              <h4 className="font-editorial text-base font-bold text-slate-900 group-hover:text-red-700 transition-colors line-clamp-2">
                {editorialArticle.title}
              </h4>
              <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {editorialArticle.summary}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
