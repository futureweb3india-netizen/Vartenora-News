import React from 'react';
import { Clock, Eye, Volume2, ShieldCheck } from 'lucide-react';
import { NewsArticle } from '../../types/news';

interface NewsCardProps {
  article: NewsArticle;
  onSelect: (article: NewsArticle) => void;
  layout?: 'vertical' | 'horizontal';
}

export const NewsCard: React.FC<NewsCardProps> = ({
  article,
  onSelect,
  layout = 'vertical',
}) => {
  if (layout === 'horizontal') {
    return (
      <article
        onClick={() => onSelect(article)}
        className="group flex cursor-pointer gap-4 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:shadow-md transition-all"
      >
        <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-slate-100">
          <img
            src={article.imageUrl}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <span className="absolute bottom-1 left-1 rounded bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
            {article.categoryLabelHi}
          </span>
        </div>

        <div className="flex flex-col justify-between flex-1 min-w-0">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mb-1">
              {article.location && <span className="font-semibold text-red-600">{article.location.state}</span>}
              <span>•</span>
              <span className="flex items-center gap-0.5">
                <Clock className="h-3 w-3" />
                {article.readTimeMinutes} मिनट
              </span>
            </div>

            <h3 className="font-editorial text-sm font-bold leading-snug text-slate-900 group-hover:text-red-700 transition-colors line-clamp-2">
              {article.title}
            </h3>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
            <span className="text-slate-600 font-medium truncate max-w-[120px]">
              {article.author.name}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {article.viewsCount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onSelect(article)}
      className="group flex flex-col justify-between cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs hover:shadow-md transition-all duration-300"
    >
      <div>
        <div className="relative h-48 w-full overflow-hidden bg-slate-100">
          <img
            src={article.imageUrl}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute top-2.5 left-2.5 flex gap-1.5">
            <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
              {article.categoryLabelHi}
            </span>
            {article.isFactCheckReport && (
              <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 shadow-xs">
                सत्यता जांच
              </span>
            )}
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1.5">
            <span className="font-semibold text-red-600">{article.location?.state || 'भारत'}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {article.readTimeMinutes} मिनट पठन
            </span>
          </div>

          <h3 className="font-editorial text-base font-bold leading-snug text-slate-900 group-hover:text-red-700 transition-colors line-clamp-2">
            {article.title}
          </h3>

          <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-2">
            {article.summary}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
        <span className="text-slate-700 font-medium text-[11px] truncate max-w-[140px]">
          {article.author.name}
        </span>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {article.viewsCount.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </article>
  );
};
