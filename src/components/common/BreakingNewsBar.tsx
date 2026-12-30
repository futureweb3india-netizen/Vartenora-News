import React, { useState, useEffect } from 'react';
import { Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import { MOCK_BREAKING_NEWS } from '../../data/mockNewsData';
import { useLanguage } from '../../context/LanguageContext';

interface BreakingNewsBarProps {
  items?: Array<{ id: string; title: string; category?: string; timestamp: string; slug?: string }>;
  onSelectArticle?: (id: string) => void;
}

export const BreakingNewsBar: React.FC<BreakingNewsBarProps> = ({ items = MOCK_BREAKING_NEWS, onSelectArticle }) => {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const newsList = items.length > 0 ? items : MOCK_BREAKING_NEWS;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % newsList.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [newsList.length]);

  const current = newsList[currentIndex] || newsList[0];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + newsList.length) % newsList.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % newsList.length);
  };

  if (!current) return null;

  return (
    <div className="border-b border-red-200 bg-red-50 text-slate-900">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-xs">
        <div className="flex items-center gap-3 overflow-hidden">
          {/* Breaking Badge */}
          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 font-bold uppercase tracking-wider text-white text-[10px] shadow-2xs">
            <Flame className="h-3.5 w-3.5 animate-pulse text-amber-300" />
            <span>{t('breaking', 'ब्रेकिंग')}</span>
          </div>

          {/* Current Headline */}
          <button
            type="button"
            onClick={() => onSelectArticle?.(current.id)}
            className="truncate text-left font-medium text-slate-900 hover:text-red-700 transition-colors cursor-pointer"
          >
            <span className="font-semibold text-red-700 mr-2">[{current.timestamp}]</span>
            {current.title}
          </button>
        </div>

        {/* Carousel controls */}
        <div className="hidden sm:flex items-center gap-1 pl-2 text-slate-400">
          <span className="text-[10px] font-mono text-slate-500 mr-1">
            {currentIndex + 1}/{newsList.length}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Breaking News"
            className="rounded p-1 hover:bg-red-100 hover:text-red-600 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Breaking News"
            className="rounded p-1 hover:bg-red-100 hover:text-red-600 cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
