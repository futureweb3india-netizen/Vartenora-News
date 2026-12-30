import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check, Sparkles, Search, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../../data/languages';

interface LanguageToggleProps {
  variant?: 'compact' | 'full' | 'pill';
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  variant = 'full',
  className = '',
}) => {
  const {
    currentLanguage,
    currentLanguageItem,
    changeLanguage,
    resetLanguage,
    openLanguageModal,
    isTranslating,
  } = useLanguage();

  const [isOpen, setIsOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredLanguages = SUPPORTED_LANGUAGES.filter((lang) => {
    const q = searchFilter.toLowerCase().trim();
    if (!q) return true;
    return (
      lang.nameNative.toLowerCase().includes(q) ||
      lang.nameHi.toLowerCase().includes(q) ||
      lang.nameEn.toLowerCase().includes(q) ||
      (lang.script && lang.script.toLowerCase().includes(q))
    );
  });

  const popularLanguages = SUPPORTED_LANGUAGES.filter((l) => l.category === 'popular');

  return (
    <div ref={dropdownRef} className={`relative inline-flex items-center gap-2 ${className}`}>
      {/* Quick 1-Click Toggle for High-Frequency Languages (Hindi / English / More) */}
      {variant === 'full' && (
        <div className="hidden lg:flex items-center gap-1 rounded-full bg-slate-200/70 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => changeLanguage('hi')}
            className={`rounded-full px-2.5 py-0.5 transition-all cursor-pointer ${
              currentLanguage === 'hi'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
            title="मूल भाषा: हिन्दी"
          >
            हिन्दी
          </button>
          <button
            type="button"
            onClick={() => changeLanguage('en')}
            className={`rounded-full px-2.5 py-0.5 transition-all cursor-pointer ${
              currentLanguage === 'en'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
            title="Translate to English"
          >
            English
          </button>
        </div>
      )}

      {/* Main Language Selector Button */}
      <button
        type="button"
        id="language-selector-button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-2xs hover:border-red-500 hover:text-red-700 focus:outline-hidden cursor-pointer transition-colors"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        title="वेबसाइट की भाषा बदलें (Translate Website)"
      >
        <Globe className={`h-3.5 w-3.5 text-red-600 ${isTranslating ? 'animate-spin' : ''}`} />
        <span className="flex items-center gap-1">
          <span>{currentLanguageItem.flag}</span>
          <span className="max-w-[70px] sm:max-w-none truncate">{currentLanguageItem.nameNative}</span>
        </span>
        <ChevronDown
          className={`h-3 w-3 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* "All Languages" Modal Trigger Button */}
      {variant === 'full' && (
        <button
          type="button"
          id="all-languages-modal-btn"
          onClick={openLanguageModal}
          className="inline-flex items-center gap-1 rounded-lg bg-red-50 border border-red-200 px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 hover:text-red-800 cursor-pointer transition-colors"
          title="सभी 25+ भारतीय एवं अंतर्राष्ट्रीय भाषाओं में पढ़ें"
        >
          <Sparkles className="h-3 w-3 text-red-600" />
          <span className="hidden sm:inline">सभी भाषाएँ</span>
          <span className="sm:hidden">भाषाएँ</span>
        </button>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-1.5 w-72 sm:w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
            <div className="flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-red-600" />
              <span className="text-xs font-bold text-slate-800">
                भाषा चुनें (Select Language)
              </span>
            </div>
            {currentLanguage !== 'hi' && (
              <button
                type="button"
                onClick={() => {
                  resetLanguage();
                  setIsOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>हिन्दी (Reset)</span>
              </button>
            )}
          </div>

          {/* Search Box */}
          <div className="relative mb-2.5">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="भाषा खोजें (उदा. Bengali, தமிழ், اردو)..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder-slate-400 focus:border-red-600 focus:bg-white focus:outline-hidden"
              autoFocus
            />
          </div>

          {/* Quick Popular Chips */}
          {!searchFilter && (
            <div className="mb-2 pb-2 border-b border-slate-100">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                लोकप्रिय भाषाएँ (Popular)
              </div>
              <div className="flex flex-wrap gap-1">
                {popularLanguages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      changeLanguage(lang.code);
                      setIsOpen(false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer border ${
                      currentLanguage === lang.code
                        ? 'bg-red-600 text-white border-red-600 font-bold'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.nameNative}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Languages List */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 pr-1 text-xs">
            {filteredLanguages.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-500">
                कोई भाषा नहीं मिली
              </div>
            ) : (
              filteredLanguages.map((lang) => {
                const isSelected = currentLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      changeLanguage(lang.code);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-red-50 text-red-700 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{lang.flag}</span>
                      <div className="leading-tight">
                        <span className="font-semibold text-slate-900">
                          {lang.nameNative}
                        </span>
                        <span className="ml-1.5 text-[10px] text-slate-400">
                          ({lang.nameEn})
                        </span>
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-red-600 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer CTA: Open Full All Languages Modal */}
          <div className="mt-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                openLanguageModal();
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>सभी भाषाएँ देखें (All Languages Grid)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
