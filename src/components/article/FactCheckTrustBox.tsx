import React from 'react';
import { ShieldCheck, CheckCircle, ExternalLink } from 'lucide-react';
import { ArticleFactCheck } from '../../types/news';

interface FactCheckTrustBoxProps {
  factCheck: ArticleFactCheck;
}

export const FactCheckTrustBox: React.FC<FactCheckTrustBoxProps> = ({ factCheck }) => {
  return (
    <div className="my-6 rounded-2xl border-2 border-emerald-500/40 bg-emerald-50/50 p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-emerald-200/80 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
              वारतेनोरा सत्यता प्रमाणन (Editorial Trust Badge)
            </h4>
            <span className="text-[10px] text-emerald-800">
              आईएफसीएन (IFCN) मानकों और स्वतंत्र पत्रकारिता संहिता के अंतर्गत सत्यापित
            </span>
          </div>
        </div>

        <span className="rounded-full bg-emerald-600 px-3 py-1 font-mono text-xs font-black text-white uppercase shadow-xs">
          {factCheck.verdict}
        </span>
      </div>

      <div className="space-y-2 text-xs text-slate-800">
        <div>
          <span className="font-semibold text-emerald-900">जांचा गया दावा:</span>
          <p className="font-medium text-slate-900 bg-white/70 p-2 rounded-lg border border-emerald-100 mt-1">
            "{factCheck.claim}"
          </p>
        </div>

        <div>
          <span className="font-semibold text-emerald-900">दावेदार / स्रोत:</span>
          <span className="ml-1 text-slate-700">{factCheck.claimant}</span>
        </div>

        <div>
          <span className="font-semibold text-emerald-900">तथ्य सत्यापन निष्कर्ष:</span>
          <p className="mt-0.5 text-slate-700 leading-relaxed">
            {factCheck.explanation}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200 text-[11px] text-emerald-900">
          <span>सत्यापनकर्ता: <strong>{factCheck.verifiedBy}</strong></span>
          <span>प्रमाणित स्रोत: <strong>{factCheck.verificationSource}</strong></span>
        </div>
      </div>
    </div>
  );
};
