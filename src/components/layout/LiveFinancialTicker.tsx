import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { MOCK_MARKETS } from '../../data/mockNewsData';
import { MarketTickerItem } from '../../types/markets';
import { useLanguage } from '../../context/LanguageContext';

interface LiveFinancialTickerProps {
  quotes?: MarketTickerItem[];
  onSelectMarket?: () => void;
}

export const LiveFinancialTicker: React.FC<LiveFinancialTickerProps> = ({ quotes = MOCK_MARKETS, onSelectMarket }) => {
  const { t, currentLanguage } = useLanguage();
  const quoteList = quotes.length > 0 ? quotes : MOCK_MARKETS;
  return (
    <div className="border-b border-slate-200 bg-slate-900 text-white text-[11px]">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-1.5 overflow-hidden">
        {/* Market Label */}
        <button
          type="button"
          onClick={onSelectMarket}
          className="flex shrink-0 items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400 hover:text-amber-300 pr-3 border-r border-slate-700 cursor-pointer"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          {t('marketsLive', 'बाजार LIVE')}
        </button>

        {/* Scrollable Market Ticker */}
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar pl-3 whitespace-nowrap">
          {quoteList.map((item) => (
            <button
              key={item.symbol}
              type="button"
              onClick={onSelectMarket}
              className="flex items-center gap-1.5 hover:text-amber-200 transition-colors cursor-pointer"
            >
              <span className="font-semibold text-slate-200">
                {currentLanguage === 'hi' ? item.nameHi : item.name}
              </span>
              <span className="font-mono text-slate-300 font-medium">
                {item.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
              <span
                className={`flex items-center font-mono text-[10px] font-bold ${
                  item.isPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {item.isPositive ? (
                  <TrendingUp className="h-3 w-3 mr-0.5" />
                ) : (
                  <TrendingDown className="h-3 w-3 mr-0.5" />
                )}
                {item.isPositive ? '+' : ''}
                {item.changePercent}%
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
