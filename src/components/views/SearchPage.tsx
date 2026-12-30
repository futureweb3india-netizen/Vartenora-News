import React, { useMemo, useState } from 'react';
import { ArrowLeft, MapPin, RotateCcw, Search, X } from 'lucide-react';
import { NewsArticle } from '../../types/news';
import { ALL_INDIAN_STATES } from '../../data/indiaStates';
import { NewsCard } from '../cards/NewsCard';

interface SearchPageProps {
  initialQuery?: string;
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
  onBack: () => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  initialQuery = '',
  articles,
  onSelectArticle,
  onBack,
}) => {
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [selectedStateId, setSelectedStateId] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [regionQuery, setRegionQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const selectedStateMeta = useMemo(
    () => ALL_INDIAN_STATES.find((s) => s.id === selectedStateId) || null,
    [selectedStateId]
  );

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    articles.forEach((a) => {
      if (a.category && !map.has(a.category)) {
        map.set(a.category, a.categoryLabelHi || a.category);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [articles]);

  const districtOptions = useMemo(() => {
    const set = new Set<string>();
    if (selectedStateMeta) {
      selectedStateMeta.districts.forEach((d) => set.add(d));
    }
    articles.forEach((a) => {
      if (!a.location?.district) return;
      if (selectedStateId === 'all') {
        set.add(a.location.district);
      } else if (selectedStateMeta) {
        const st = (a.location.state || '').toLowerCase();
        const match =
          a.location.stateId === selectedStateId ||
          st.includes(selectedStateMeta.nameHi.toLowerCase()) ||
          st.includes(selectedStateMeta.nameEn.toLowerCase());
        if (match) set.add(a.location.district);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'hi'));
  }, [articles, selectedStateId, selectedStateMeta]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedStateId !== 'all' ||
    selectedDistrict !== 'all' ||
    regionQuery.trim() !== '' ||
    selectedCategory !== 'all';

  const handleStateChange = (nextStateId: string) => {
    setSelectedStateId(nextStateId);
    setSelectedDistrict('all');
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedStateId('all');
    setSelectedDistrict('all');
    setRegionQuery('');
    setSelectedCategory('all');
  };

  const results = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const reg = regionQuery.trim().toLowerCase();
    const dist = selectedDistrict === 'all' ? '' : selectedDistrict.toLowerCase();

    return articles.filter((a) => {
      // State filter
      if (selectedStateId !== 'all' && selectedStateMeta) {
        const artState = (a.location?.state || '').toLowerCase();
        const stateMatch =
          a.location?.stateId === selectedStateId ||
          artState.includes(selectedStateMeta.nameHi.toLowerCase()) ||
          artState.includes(selectedStateMeta.nameEn.toLowerCase());
        if (!stateMatch) return false;
      }

      // District / City filter
      if (dist) {
        const haystack = [
          a.location?.district || '',
          a.location?.taluka || '',
          a.title,
          a.summary,
          ...a.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(dist)) return false;
      }

      // Region / Division / Taluka / Block / Village filter
      if (reg) {
        const regHaystack = [
          a.location?.state || '',
          a.location?.district || '',
          a.location?.taluka || '',
          a.title,
          a.summary,
          ...a.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!regHaystack.includes(reg)) return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && a.category !== selectedCategory) {
        return false;
      }

      // Keyword search
      if (q) {
        const kwHaystack = [
          a.title,
          a.subtitle || '',
          a.summary,
          a.categoryLabelHi,
          a.location?.state || '',
          a.location?.district || '',
          a.location?.taluka || '',
          ...a.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!kwHaystack.includes(q)) return false;
      }

      return true;
    });
  }, [articles, searchTerm, selectedStateId, selectedStateMeta, selectedDistrict, regionQuery, selectedCategory]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>मुख्य पृष्ठ पर वापस</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>फ़िल्टर रीसेट करें</span>
            </button>
          )}
        </div>

        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900">
            समाचार एवं स्थान-वार पुरालेख खोज
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            राज्य, शहर/जिला, संभाग/ब्लॉक/तहसील/गांव और श्रेणी के अनुसार सटीक समाचार खोजें।
          </p>
        </div>

        {/* Main keyword input */}
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="कीवर्ड, नेता का नाम, विषय, शहर या गांव टाइप करें..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3 pl-10 pr-10 text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Hierarchical Location & Category Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <MapPin className="h-3 w-3 text-red-600" />
              <span>राज्य / केंद्र शासित प्रदेश (State)</span>
            </label>
            <select
              value={selectedStateId}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
            >
              <option value="all">सभी 36 राज्य व केंद्र शासित प्रदेश</option>
              {ALL_INDIAN_STATES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nameHi} ({st.nameEn})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 block">
              शहर / जिला (City / District)
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
            >
              <option value="all">
                {selectedStateMeta ? `${selectedStateMeta.nameHi} के सभी जिले/शहर` : 'सभी जिले व शहर'}
              </option>
              {districtOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 block">
              संभाग / तहसील / ब्लॉक / गांव
            </label>
            <input
              type="text"
              value={regionQuery}
              onChange={(e) => setRegionQuery(e.target.value)}
              placeholder="उदा. भोपाल संभाग, तहसील, गांव..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 block">
              समाचार श्रेणी (Category)
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-red-600 focus:outline-hidden"
            >
              <option value="all">सभी श्रेणियां</option>
              {categoryOptions.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary & Active Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-600">
            खोज परिणाम: <strong className="text-slate-900 font-mono tabular-nums">{results.length}</strong> समाचार मिले
            {selectedStateMeta && (
              <span className="ml-1.5 text-slate-500">· {selectedStateMeta.nameHi}</span>
            )}
            {selectedDistrict !== 'all' && (
              <span className="ml-1 text-slate-500">› {selectedDistrict}</span>
            )}
            {regionQuery.trim() && (
              <span className="ml-1 text-slate-500">› “{regionQuery.trim()}”</span>
            )}
          </p>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {selectedStateMeta && (
                <button
                  type="button"
                  onClick={() => handleStateChange('all')}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <span>{selectedStateMeta.nameHi}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {selectedDistrict !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedDistrict('all')}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <span>{selectedDistrict}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {regionQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setRegionQuery('')}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <span>{regionQuery.trim()}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <span>{categoryOptions.find((c) => c.value === selectedCategory)?.label || selectedCategory}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <MapPin className="h-8 w-8 text-slate-300 mx-auto mb-3" />
          <h2 className="font-editorial text-xl font-bold text-slate-800">
            इस फ़िल्टर के अनुसार कोई समाचार नहीं मिला
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
            अन्य राज्य, जिला, संभाग/ब्लॉक या कीवर्ड आज़माएं, अथवा सभी फ़िल्टर रीसेट करके पूरा संग्रह देखें।
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>सभी समाचार दिखाएं</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((art) => (
            <NewsCard key={art.id} article={art} onSelect={onSelectArticle} />
          ))}
        </div>
      )}
    </div>
  );
};

