import React from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import { NewsArticle } from '../../types/news';

interface FactCheckCardProps {
  article: NewsArticle;
  onSelect: (article: NewsArticle) => void;
}

export const FactCheckCard: React.FC<FactCheckCardProps> = ({ article, onSelect }) => {
  const fact = article.factCheck;
  if (!fact) return null;

  const getVerdictStyle = (verdict: string) => {
    switch (verdict) {
      case 'FALSE':
        return {
          bg: 'bg-rose-100 text-rose-800 border-rose-200',
          badge: 'bg-rose-600 text-white',
          label: 'झूठा दावा (FALSE)',
          icon: ShieldAlert,
        };
      case 'MISLEADING':
        return {
          bg: 'bg-amber-100 text-amber-900 border-amber-200',
          badge: 'bg-amber-500 text-slate-950',
          label: 'भ्रामक (MISLEADING)',
          icon: AlertTriangle,
        };
      default:
        return {
          bg: 'bg-emerald-100 text-emerald-900 border-emerald-200',
          badge: 'bg-emerald-600 text-white',
          label: 'सत्यापित (VERIFIED)',
          icon: CheckCircle2,
        };
    }
  };

  const style = getVerdictStyle(fact.verdict);
  const Icon = style.icon;

  return (
    <div
      onClick={() => onSelect(article)}
      className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md transition-all space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-red-600 flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          वारतेनोरा फैक्ट चेक
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${style.badge}`}>
          <Icon className="h-3 w-3" />
          {style.label}
        </span>
      </div>

      <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">दावा (Claim):</span>
        <p className="text-xs font-semibold text-slate-800 line-clamp-2">
          "{fact.claim}"
        </p>
      </div>

      <div>
        <span className="text-[10px] uppercase font-bold text-emerald-700 block mb-0.5">पड़ताल का निष्कर्ष:</span>
        <h4 className="font-editorial text-sm font-bold text-slate-900 group-hover:text-red-700 transition-colors line-clamp-2">
          {article.title}
        </h4>
        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
          {fact.explanation}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span className="font-medium text-slate-600">स्रोत: {fact.verificationSource}</span>
        <span className="inline-flex items-center gap-1 font-bold text-red-600 group-hover:translate-x-0.5 transition-transform">
          पूरी पड़ताल पढ़ें
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </div>
  );
};
