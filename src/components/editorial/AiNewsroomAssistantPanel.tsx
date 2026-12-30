import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, FileSearch, ShieldCheck } from 'lucide-react';
import { ecosystemApi } from '../../services/ecosystemApiClient';
import type { UserRole } from '../../types/user';

interface AiNewsroomAssistantPanelProps {
  uid: string;
  role: UserRole;
  displayName?: string;
  title: string;
  body: string;
  existingTitles?: string[];
  onApplyHeadline?: (headline: string) => void;
}

export const AiNewsroomAssistantPanel: React.FC<AiNewsroomAssistantPanelProps> = ({
  uid,
  role,
  displayName,
  title,
  body,
  existingTitles = [],
  onApplyHeadline,
}) => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAssist = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ecosystemApi.newsroomAssist(
        { uid, role, displayName },
        title,
        body,
        existingTitles
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run editorial check.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>संपादकीय सहायक (Newsroom Assist)</span>
          </h4>
          <p className="text-[11px] text-slate-600">
            AI सुझाव केवल सहायता हेतु हैं — मानव संपादक की स्वीकृति अनिवार्य है।
          </p>
        </div>
        <button
          type="button"
          onClick={() => void runAssist()}
          disabled={loading || (!title.trim() && !body.trim())}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50"
        >
          <FileSearch className="w-3.5 h-3.5" />
          <span>{loading ? 'जांच जारी...' : 'सुझाव व तथ्य-जांच चलाएँ'}</span>
        </button>
      </div>

      {error && (
        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded px-3 py-2">{error}</div>
      )}

      {result && (
        <div className="space-y-3 text-xs">
          <div className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded text-amber-900">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{result.warning}</span>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 font-mono">
            <span>Words: {result.wordCount}</span>
            <span>Read time: ~{result.estimatedReadMinutes} min</span>
          </div>

          {result.suggestedHeadlines?.length > 0 && (
            <div className="space-y-1.5">
              <div className="font-semibold text-slate-800">सुझाई गई हेडलाइन्स (AI Suggestion)</div>
              {result.suggestedHeadlines.map((hl: string, idx: number) => (
                <div key={idx} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded px-2.5 py-1.5">
                  <span className="text-slate-800">{hl}</span>
                  {onApplyHeadline && (
                    <button
                      type="button"
                      onClick={() => onApplyHeadline(hl)}
                      className="text-[11px] font-semibold text-blue-700 hover:underline shrink-0"
                    >
                      उपयोग करें
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {result.duplicateAlerts?.length > 0 && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded space-y-1">
              <div className="font-semibold text-rose-800 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>संभावित डुप्लिकेट समाचार चेतावनी</span>
              </div>
              {result.duplicateAlerts.map((d: any, i: number) => (
                <div key={i} className="text-rose-700">
                  {d.overlapScore}% मिलान: {d.existingTitle}
                </div>
              ))}
            </div>
          )}

          {result.factCheckFlags?.length > 0 && (
            <div className="p-2.5 bg-white border border-slate-200 rounded space-y-1">
              <div className="font-semibold text-slate-800">तथ्य-जांच चेकलिस्ट</div>
              {result.factCheckFlags.map((flag: string, i: number) => (
                <div key={i} className="flex items-start gap-1.5 text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AiNewsroomAssistantPanel;
