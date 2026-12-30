import React, { useState } from 'react';
import { X, Globe, Search, Check, Sparkles, RotateCcw, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../../data/languages';
import { LanguageItem } from '../../types/language';

export const LanguageModal: React.FC = () => {
  const {
    isLanguageModalOpen,
    closeLanguageModal,
    currentLanguage,
    changeLanguage,
    resetLanguage,
    isTranslating,
  } = useLanguage();

  const [activeTab, setActiveTab] = useState<'all' | 'popular' | 'indian' | 'international'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isLanguageModalOpen) return null;

  const filteredLanguages = SUPPORTED_LANGUAGES.filter((lang) => {
    // Tab filter
    if (activeTab === 'popular' && lang.category !== 'popular') return false;
    if (activeTab === 'indian' && lang.category === 'international') return false;
    if (activeTab === 'international' && lang.category !== 'international') return false;

    // Search query filter
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      lang.nameNative.toLowerCase().includes(q) ||
      lang.nameHi.toLowerCase().includes(q) ||
      lang.nameEn.toLowerCase().includes(q) ||
      (lang.script && lang.script.toLowerCase().includes(q))
    );
  });

  const handleSelectLanguage = (lang: LanguageItem) => {
    changeLanguage(lang.code);
    closeLanguageModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-white p-5 sm:p-6 shadow-2xl ring-1 ring-slate-900/10 flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-modal-title"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={closeLanguageModal}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer transition-colors"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3 mb-4 pr-10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <Globe className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 id="language-modal-title" className="font-editorial text-xl font-bold text-slate-900">
                वेबसाइट की भाषा बदलें (Select Language)
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-extrabold text-red-700 uppercase">
                <Sparkles className="h-3 w-3 text-red-600" />
                25+ भाषाएँ
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              वारतेनोरा की सभी खबरें, विश्लेषण, शेयर बाजार और लेख अब आपकी मातृभाषा में उपलब्ध हैं।
            </p>
          </div>
        </div>

        {/* Search Bar & Reset */}
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="अपनी भाषा खोजें (उदा. বাংলা, தமிழ், Marathi, Urdu, Gujarati, English)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:bg-white focus:outline-hidden"
              autoFocus
            />
          </div>

          {currentLanguage !== 'hi' && (
            <button
              type="button"
              onClick={() => {
                resetLanguage();
                closeLanguageModal();
              }}
              className="inline-flex items-center gap-1.5 shrink-0 rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer transition-colors"
              title="मूल हिन्दी संस्करण पर लौटें"
            >
              <RotateCcw className="h-3.5 w-3.5 text-red-600" />
              <span className="hidden sm:inline">मूल हिन्दी (Reset)</span>
            </button>
          )}
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 mb-4 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            सभी भाषाएँ ({SUPPORTED_LANGUAGES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('popular')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'popular'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            लोकप्रिय भाषाएँ
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('indian')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'indian'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            भारतीय भाषाएँ (Indian Languages)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('international')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'international'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            अंतर्राष्ट्रीय भाषाएँ (World)
          </button>
        </div>

        {/* Language Cards Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredLanguages.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <Globe className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold">कोई भाषा नहीं मिली</p>
              <p className="text-xs text-slate-400 mt-1">
                कृपया अन्य नाम या वर्तनी (spelling) से प्रयास करें।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filteredLanguages.map((lang) => {
                const isSelected = currentLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelectLanguage(lang)}
                    className={`group flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-red-600 bg-red-50/70 shadow-xs ring-1 ring-red-600'
                        : 'border-slate-200 bg-white hover:border-red-300 hover:bg-slate-50/80 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl shrink-0">{lang.flag}</span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {lang.nameNative}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {lang.nameEn}
                        </div>
                      </div>
                    </div>

                    {isSelected ? (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-2xs">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-red-600 transition-opacity shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info note */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <span>
            * भाषा बदलते ही पूरा वेब पोर्टल (समाचार, ई-पेपर, शेयर बाजार) स्वचालित रूप से अनुवादित हो जाएगा।
          </span>
          <button
            type="button"
            onClick={closeLanguageModal}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            बंद करें (Close)
          </button>
        </div>
      </div>
    </div>
  );
};
