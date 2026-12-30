import React from 'react';
import { Clock, Eye, MessageSquare, Volume2, ShieldCheck } from 'lucide-react';
import { NewsArticle } from '../../types/news';

interface LeadHeroCardProps {
  article: NewsArticle;
  onSelect: (article: NewsArticle) => void;
}

export const LeadHeroCard: React.FC<LeadHeroCardProps> = ({ article, onSelect }) => {
  return (
    <article
      onClick={() => onSelect(article)}
      className="group relative cursor-pointer overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm transition-all duration-300 hover:shadow-lg"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Image Container */}
        <div className="relative lg:col-span-7 h-64 sm:h-80 lg:h-full min-h-[320px] overflow-hidden bg-slate-900">
          <img
            src={article.imageUrl}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent lg:hidden" />

          {/* Badges */}
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <span className="rounded-md bg-red-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-md">
              {article.categoryLabelHi}
            </span>
            {article.isBreaking && (
              <span className="animate-pulse rounded-md bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950 shadow-md">
                प्रमुख समाचार
              </span>
            )}
            {article.audioDurationSeconds && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-900/80 backdrop-blur-xs px-2 py-1 text-[11px] font-semibold text-white shadow-md">
                <Volume2 className="h-3 w-3 text-amber-400" />
                ऑडियो
              </span>
            )}
          </div>
        </div>

        {/* Text Content */}
        <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 lg:p-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-red-600 mb-2">
              <span>{article.location?.state || 'भारत'}</span>
              <span>•</span>
              <span className="text-slate-500 flex items-center gap-1 font-normal">
                <Clock className="h-3.5 w-3.5" />
                {article.readTimeMinutes} मिनट पठन
              </span>
            </div>

            <h2 className="font-editorial text-xl sm:text-2xl font-bold leading-tight text-slate-900 group-hover:text-red-700 transition-colors">
              {article.title}
            </h2>

            {article.subtitle && (
              <p className="mt-2 text-xs sm:text-sm font-medium text-slate-600 line-clamp-2">
                {article.subtitle}
              </p>
            )}

            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
              {article.summary}
            </p>

            {article.factCheck && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/80 p-2 text-[11px] text-amber-900">
                <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
                <span className="font-semibold">फैक्ट चेक उपलब्ध:</span>
                <span className="font-mono font-bold uppercase">{article.factCheck.verdict}</span>
              </div>
            )}
          </div>

          {/* Author & Metrics */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center gap-2.5">
              <img
                src={article.author.avatar}
                alt={article.author.name}
                className="h-8 w-8 rounded-full object-cover border border-slate-200"
              />
              <div>
                <span className="font-bold text-slate-800 block">{article.author.name}</span>
                <span className="text-[10px] text-slate-500">{article.author.role}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                {article.viewsCount.toLocaleString('en-IN')}
              </span>
              <span className="flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5" />
                {article.commentsCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
