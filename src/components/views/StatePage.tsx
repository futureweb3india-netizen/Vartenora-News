import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Building2 } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { INDIAN_STATES_CONFIG } from '../../data/mockNewsData';
import { getStateName } from '../../data/indiaStates';
import { useLanguage } from '../../context/LanguageContext';
import { NewsCard } from '../cards/NewsCard';
import { SidebarAd, InContentAd } from '../adsense/AdSlot';

interface StatePageProps {
  stateId: string;
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onBack: () => void;
}

export const StatePage: React.FC<StatePageProps> = ({
  stateId,
  articles,
  onSelectArticle,
  onBack,
}) => {
  const { currentLanguage, t } = useLanguage();
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');

  useEffect(() => {
    setSelectedDistrict('all');
  }, [stateId]);

  const stateConfig = INDIAN_STATES_CONFIG.find((s) => s.id === stateId) || INDIAN_STATES_CONFIG[0];
  const localizedStateName = getStateName(stateConfig, currentLanguage);

  const stateArticles = articles.filter(
    (a) =>
      (a.location?.stateId === stateConfig.id || a.category === 'state') &&
      (selectedDistrict === 'all' || a.location?.district === selectedDistrict)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      {/* State Masthead */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('backToHome', 'मुख्य पृष्ठ पर वापस')}</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
                <MapPin className="h-5 w-5" />
              </span>
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
                {localizedStateName} {t('specialNews', 'विशेष समाचार')}
              </h1>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              {t('capital', 'राजधानी')} {stateConfig.capital} {t('stateCoverageSubtitle', 'सहित सभी प्रमुख जिलों का निष्पक्ष दैनिक कवरेज')}
            </p>
          </div>

          <span className="font-mono text-xs font-bold text-red-600 rounded-lg bg-red-50 px-3 py-1.5 border border-red-200 self-start sm:self-auto">
            {stateArticles.length} {t('articlesAvailable', 'समाचार उपलब्ध')}
          </span>
        </div>

        {/* District Filter Chips */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-500 block mb-2">
            {t('districtFilterLabel', 'जिलेवार समाचार चुनें:')}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDistrict('all')}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                selectedDistrict === 'all'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t('allDistricts', 'सभी जिले')}
            </button>
            {stateConfig.districts.map((dist) => (
              <button
                key={dist}
                type="button"
                onClick={() => setSelectedDistrict(dist)}
                className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                  selectedDistrict === dist
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {dist}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {stateArticles.length > 0 ? (
              stateArticles.map((art) => (
                <NewsCard key={art.id} article={art} onSelect={onSelectArticle} />
              ))
            ) : (
              <div className="col-span-full py-12 text-center text-xs text-slate-500">
                {t('noNewsForDistrict', 'चयनित जिले के लिए इस समय कोई नया समाचार नहीं है।')}
              </div>
            )}
          </div>

          <InContentAd />
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <SidebarAd />
        </aside>
      </div>
    </div>
  );
};
