import React, { useState, useEffect } from 'react';
import { MapPin, ArrowRight } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { INDIAN_STATES_CONFIG } from '../../data/mockNewsData';
import { getStateName } from '../../data/indiaStates';
import { NewsCard } from '../cards/NewsCard';
import { useLanguage } from '../../context/LanguageContext';

interface StateNewsSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onNavigateState: (stateId: string) => void;
  selectedStateId?: string;
}

export const StateNewsSection: React.FC<StateNewsSectionProps> = ({
  articles,
  onSelectArticle,
  onNavigateState,
  selectedStateId = 'madhya-pradesh',
}) => {
  const { currentLanguage, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>(selectedStateId);

  useEffect(() => {
    if (selectedStateId) setActiveTab(selectedStateId);
  }, [selectedStateId]);

  const currentState = INDIAN_STATES_CONFIG.find((s) => s.id === activeTab) || INDIAN_STATES_CONFIG[0];
  const currentStateName = getStateName(currentState, currentLanguage);
  const stateArticles = articles.filter(
    (a) => a.location?.stateId === activeTab || a.category === 'state'
  );

  return (
    <section className="my-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 text-white shadow-xs">
              <MapPin className="h-4 w-4" />
            </span>
            <h2 className="font-editorial text-xl font-bold text-slate-900">
              {t('stateNewsTitle', 'प्रादेशिक हलचल: राज्य और राजधानी समाचार')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('stateNewsSubtitle', 'मध्य प्रदेश, उत्तर प्रदेश, बिहार, राजस्थान सहित राज्यों से ज़मीनी रिपोर्ट')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateState(activeTab)}
          className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
        >
          <span>{currentStateName} {t('allNewsOf', 'के सभी समाचार')}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* State Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-3 border-b border-slate-100">
        {INDIAN_STATES_CONFIG.map((st) => {
          const isSelected = activeTab === st.id;
          const stName = getStateName(st, currentLanguage);
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveTab(st.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {stName}
            </button>
          );
        })}
      </div>

      {/* Articles Grid */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stateArticles.length > 0 ? (
          stateArticles.map((art) => (
            <NewsCard key={art.id} article={art} onSelect={onSelectArticle} />
          ))
        ) : (
          <div className="col-span-full py-8 text-center text-xs text-slate-500">
            {t('updatingNews', 'इस राज्य के लिए नए समाचार अद्यतन किए जा रहे हैं...')}
          </div>
        )}
      </div>
    </section>
  );
};
