import React from 'react';
import { Type, Moon, Sun, BookOpen } from 'lucide-react';

interface ReadingPreferencesBarProps {
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  setFontSize: (size: 'sm' | 'base' | 'lg' | 'xl') => void;
  isSepia: boolean;
  setIsSepia: (val: boolean) => void;
}

export const ReadingPreferencesBar: React.FC<ReadingPreferencesBarProps> = ({
  fontSize,
  setFontSize,
  isSepia,
  setIsSepia,
}) => {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs text-slate-700 my-4 no-print">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-500 flex items-center gap-1">
          <Type className="h-3.5 w-3.5" />
          फॉन्ट आकार:
        </span>
        <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200 p-0.5">
          <button
            type="button"
            onClick={() => setFontSize('sm')}
            className={`px-2 py-0.5 rounded text-xs font-bold ${
              fontSize === 'sm' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => setFontSize('base')}
            className={`px-2 py-0.5 rounded text-xs font-bold ${
              fontSize === 'base' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            A
          </button>
          <button
            type="button"
            onClick={() => setFontSize('lg')}
            className={`px-2 py-0.5 rounded text-xs font-bold ${
              fontSize === 'lg' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            A+
          </button>
          <button
            type="button"
            onClick={() => setFontSize('xl')}
            className={`px-2 py-0.5 rounded text-xs font-bold ${
              fontSize === 'xl' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            A++
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setIsSepia(!isSepia)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors cursor-pointer ${
          isSepia
            ? 'bg-amber-100 border-amber-300 text-amber-900 font-bold'
            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span>किताबी मोड (Warm Reading)</span>
      </button>
    </div>
  );
};
