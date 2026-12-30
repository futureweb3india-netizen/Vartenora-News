import React, { useState } from 'react';
import { Building2, Navigation2, Filter } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { INDIAN_STATES_CONFIG } from '../../data/mockNewsData';
import { getStateName } from '../../data/indiaStates';
import { NewsCard } from '../cards/NewsCard';
import { useLanguage } from '../../context/LanguageContext';

interface DistrictLocalSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onNavigateDistrict?: (stateId: string, districtName: string) => void;
}

export const DistrictLocalSection: React.FC<DistrictLocalSectionProps> = ({
  articles,
  onSelectArticle,
  onNavigateDistrict,
}) => {
  const { currentLanguage, t } = useLanguage();
  const [selectedStateId, setSelectedStateId] = useState('madhya-pradesh');
  const currentState = INDIAN_STATES_CONFIG.find((s) => s.id === selectedStateId) || INDIAN_STATES_CONFIG[0];
  const [selectedDistrict, setSelectedDistrict] = useState(currentState.districts[0]);

  // Handle state change
  const handleStateChange = (stId: string) => {
    setSelectedStateId(stId);
    const target = INDIAN_STATES_CONFIG.find((s) => s.id === stId) || INDIAN_STATES_CONFIG[0];
    setSelectedDistrict(target.districts[0]);
  };

  const localArticles = articles.filter(
    (a) => a.location?.district === selectedDistrict || a.category === 'district' || a.category === 'state'
  ).slice(0, 3);

  return (
    <section className="my-10 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 text-white shadow-xs">
              <Building2 className="h-4 w-4" />
            </span>
            <h2 className="font-editorial text-xl font-bold text-slate-900">
              {t('myCityDesk', 'मेरा शहर • मेरा कस्बा (Hyper-Local District Desk)')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('myCitySubtitle', 'सीधे आपके जिले और तहसील से सटीक, प्रमाणिक एवं निष्पक्ष स्थानीय रिपोर्टिंग')}
          </p>
        </div>

        {/* State & District Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-xs">
            <span className="font-semibold text-slate-600">{t('stateLabel', 'राज्य:')}</span>
            <select
              value={selectedStateId}
              onChange={(e) => handleStateChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs focus:border-red-600 focus:outline-hidden"
            >
              {INDIAN_STATES_CONFIG.map((st) => (
                <option key={st.id} value={st.id}>
                  {getStateName(st, currentLanguage)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 text-xs">
            <span className="font-semibold text-slate-600">{t('districtLabel', 'जिला:')}</span>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs focus:border-red-600 focus:outline-hidden"
            >
              {currentState.districts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* District Highlights Grid */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {localArticles.map((art) => (
          <NewsCard key={art.id} article={art} onSelect={onSelectArticle} />
        ))}
      </div>
    </section>
  );
};
