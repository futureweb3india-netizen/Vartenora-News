import React from 'react';
import { Globe, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const FloatingLanguageWidget: React.FC = () => {
  const { currentLanguageItem, openLanguageModal, isTranslating } = useLanguage();

  return (
    <div className="fixed bottom-4 right-4 z-40 no-print">
      <button
        type="button"
        id="floating-language-widget"
        onClick={openLanguageModal}
        className="group flex items-center gap-2 rounded-full bg-slate-900/90 hover:bg-slate-950 text-white pl-3 pr-3.5 py-2 text-xs font-bold shadow-lg shadow-black/20 hover:shadow-xl border border-slate-700/60 backdrop-blur-md transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95"
        title="वेबसाइट को किसी भी भाषा में बदलें (Translate Website to Any Language)"
        aria-label="Change Website Language"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white">
          <Globe className={`h-3.5 w-3.5 ${isTranslating ? 'animate-spin' : ''}`} />
        </span>
        <span className="flex items-center gap-1.5">
          <span>{currentLanguageItem.flag}</span>
          <span className="font-semibold">{currentLanguageItem.nameNative}</span>
        </span>
        <span className="hidden sm:inline-block border-l border-slate-700 pl-1.5 text-[11px] text-amber-400 font-medium">
          भाषा बदलें
        </span>
        <Sparkles className="h-3 w-3 text-amber-400 opacity-80 group-hover:opacity-100" />
      </button>
    </div>
  );
};
