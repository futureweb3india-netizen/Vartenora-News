import React, { useState } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, DollarSign, Activity, BarChart3 } from 'lucide-react';
import { MOCK_MARKETS, MOCK_ARTICLES } from '../../data/mockNewsData';
import { NewsArticle } from '../../types/news';
import { NewsCard } from '../cards/NewsCard';
import { InContentAd, SidebarAd } from '../adsense/AdSlot';
import { useLanguage } from '../../context/LanguageContext';

interface FinancialMarketsPageProps {
  onBack: () => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export const FinancialMarketsPage: React.FC<FinancialMarketsPageProps> = ({
  onBack,
  onSelectArticle,
}) => {
  const { currentLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'all' | 'indices' | 'commodities' | 'forex' | 'crypto'>('all');

  const filteredQuotes = activeTab === 'all'
    ? MOCK_MARKETS
    : MOCK_MARKETS.filter((m) => m.category === activeTab);

  const businessArticles = MOCK_ARTICLES.filter(
    (a) => a.category === 'business' || a.category === 'markets'
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white shadow-md">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('backToHome', 'मुख्य पृष्ठ पर वापस')}</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 font-bold">
                <Activity className="h-5 w-5" />
              </span>
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                वारतेनोरा वित्तीय बाजार एवं निवेश डेस्क
              </h1>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              बीएसई सेंसेक्स, एनएसई निफ्टी, कमोडिटी, विदेशी मुद्रा एवं लाइव वित्तीय आंकड़े
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto rounded-lg bg-slate-800 px-3 py-1.5 border border-slate-700 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-bold text-emerald-400">बाजार खुला है (Live)</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'all', label: 'सभी दरें' },
          { id: 'indices', label: 'प्रमुख सूचकांक' },
          { id: 'commodities', label: 'कमोडिटीज (सोना-चांदी)' },
          { id: 'forex', label: 'विदेशी मुद्रा (Forex)' },
          { id: 'crypto', label: 'क्रिप्टोकरेंसी' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-red-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quotes Cards Grid */}
      <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredQuotes.map((quote) => (
          <div
            key={quote.symbol}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span className="font-bold text-slate-900">
                {currentLanguage === 'hi' ? quote.nameHi : quote.name}
              </span>
              <span className="font-mono text-[10px] text-slate-400">{quote.symbol}</span>
            </div>

            <div className="my-2">
              <span className="font-mono text-xl sm:text-2xl font-black text-slate-900">
                {quote.unit ? `${quote.unit} ` : ''}
                {quote.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
              <span
                className={`flex items-center font-mono font-bold ${
                  quote.isPositive ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {quote.isPositive ? <TrendingUp className="h-3.5 w-3.5 mr-1" /> : <TrendingDown className="h-3.5 w-3.5 mr-1" />}
                {quote.isPositive ? '+' : ''}
                {quote.change} ({quote.changePercent}%)
              </span>
              <span className="text-[10px] text-slate-400">दैनिक बदलाव</span>
            </div>
          </div>
        ))}
      </div>

      <InContentAd />

      {/* Market News Section */}
      <div className="my-8">
        <h2 className="font-editorial text-xl font-bold text-slate-900 mb-4 border-b border-slate-200 pb-2">
          बाजार एवं अर्थव्यवस्था की प्रमुख खबरें
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {businessArticles.map((art) => (
            <NewsCard key={art.id} article={art} onSelect={onSelectArticle} />
          ))}
        </div>
      </div>
    </div>
  );
};
