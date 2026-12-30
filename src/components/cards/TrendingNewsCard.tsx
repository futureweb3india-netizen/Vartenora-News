import React from 'react';
import { Eye, TrendingUp } from 'lucide-react';
import { NewsArticle } from '../../types/news';

interface TrendingNewsCardProps {
  article: NewsArticle;
  rank: number;
  onSelect: (article: NewsArticle) => void;
}

export const TrendingNewsCard: React.FC<TrendingNewsCardProps> = ({
  article,
  rank,
  onSelect,
}) => {
  return (
    <div
      onClick={() => onSelect(article)}
      className="group flex cursor-pointer items-start gap-3.5 border-b border-slate-100 py-3 last:border-b-0 hover:bg-slate-50/80 px-2 rounded-lg transition-colors"
    >
      <span className="font-mono text-2xl font-black text-slate-300 group-hover:text-red-600 transition-colors w-6 shrink-0 text-center">
        {rank}
      </span>

      <div className="flex-1 min-w-0">
        <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">
          {article.categoryLabelHi}
        </span>
        <h4 className="font-editorial text-xs sm:text-sm font-bold leading-snug text-slate-900 group-hover:text-red-700 transition-colors line-clamp-2 mt-0.5">
          {article.title}
        </h4>
        <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
          <span>{article.location?.state || 'भारत'}</span>
          <span>•</span>
          <span className="flex items-center gap-0.5">
            <Eye className="h-3 w-3" />
            {article.viewsCount.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </div>
  );
};
