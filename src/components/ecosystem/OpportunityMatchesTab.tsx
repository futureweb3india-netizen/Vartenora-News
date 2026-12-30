import React, { useCallback, useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, EyeOff, RefreshCw, ArrowUpRight } from 'lucide-react';
import { opportunityApi, OpportunityActor } from '../../services/opportunityApiClient';
import { INDIA_GEOGRAPHY_DATA } from '../../data/indiaGeography';

interface OpportunityMatchesTabProps {
  actor: OpportunityActor | null;
  onNavigate: (view: string, payload?: any) => void;
  onSelectEcoTab: (tab: 'businesses' | 'skills' | 'farmers' | 'search') => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
}

const TYPE_LABEL_HI: Record<string, string> = {
  work: 'फ्रीलांस कार्य',
  course: 'कौशल कोर्स',
  business: 'स्थानीय व्यापार',
  service_request: 'कृषि सेवा अनुरोध',
};

export const OpportunityMatchesTab: React.FC<OpportunityMatchesTabProps> = ({
  actor,
  onNavigate,
  onSelectEcoTab,
  onOpenAuth,
}) => {
  const [stateFilter, setStateFilter] = useState('');
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [gaps, setGaps] = useState<any[]>([]);
  const [meta, setMeta] = useState<{ generatedAt?: string; totalMatched?: number; disclaimer?: string }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [includeDismissed, setIncludeDismissed] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const gapRes = await opportunityApi.getRegionalGaps(stateFilter || undefined);
      setGaps(gapRes.gaps || []);

      if (actor) {
        const recRes = await opportunityApi.getRecommendations(
          actor,
          stateFilter || undefined,
          includeDismissed
        );
        setRecommendations(recRes.recommendations || []);
        setMeta({
          generatedAt: recRes.generatedAt,
          totalMatched: recRes.totalMatched,
          disclaimer: recRes.disclaimer,
        });
      } else {
        setRecommendations([]);
        setMeta({
          generatedAt: gapRes.generatedAt,
          disclaimer: gapRes.disclaimer,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'अवसर डेटा लोड नहीं हो सका।');
    } finally {
      setLoading(false);
    }
  }, [actor?.uid, actor?.role, stateFilter, includeDismissed]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleFeedback = async (itemKey: string, action: 'save' | 'unsave' | 'dismiss' | 'restore') => {
    if (!actor) {
      onOpenAuth?.('login');
      return;
    }
    try {
      await opportunityApi.sendFeedback(actor, itemKey, action);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'अपडेट असफल');
    }
  };

  return (
    <div className="space-y-8">
      {/* Filter & Provenance Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900">
            व्यक्तिगत अवसर मिलान और क्षेत्रीय अंतर विश्लेषण
          </h2>
          <p className="text-xs text-slate-600">
            केवल सत्यापित प्लेटफ़ॉर्म डेटा पर आधारित · कोई गारंटीड रोज़गार या आय का दावा नहीं
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="राज्य चुनें"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="">पूरा भारत (All States)</option>
            {INDIA_GEOGRAPHY_DATA.map((st) => {
              const sid = st.stateEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
              return (
                <option key={sid} value={sid}>
                  {st.stateHi}
                </option>
              );
            })}
          </select>
          {actor && (
            <button
              type="button"
              onClick={() => setIncludeDismissed((v) => !v)}
              className={`rounded-md border px-3 py-2 text-xs font-medium cursor-pointer ${
                includeDismissed
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {includeDismissed ? 'हटाए गए दिख रहे हैं' : 'हटाए गए दिखाएँ'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>ताज़ा करें</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Personalized Matches Section */}
      {!actor ? (
        <div className="border border-slate-200 bg-slate-50 rounded-lg px-6 py-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            अपने कौशल और ज़िले के अनुसार सुझाव देखने के लिए लॉगिन करें
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            नीचे सार्वजनिक क्षेत्रीय अवसर अंतर (न्यूनतम 5+ रिकॉर्ड गोपनीयता नियम सहित) बिना लॉगिन के उपलब्ध हैं।
          </p>
          {onOpenAuth && (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              लॉगिन करें
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              वास्तविक डेटा · कुल {meta.totalMatched ?? recommendations.length} उपयुक्त अवसर
            </span>
            {meta.generatedAt && (
              <span className="tabular-nums">
                अपडेट: {new Date(meta.generatedAt).toLocaleDateString('hi-IN')}
              </span>
            )}
          </div>

          {loading && recommendations.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">मिलान खोजा जा रहा है...</div>
          ) : recommendations.length === 0 ? (
            <div className="border border-slate-200 rounded-lg px-6 py-8 text-center text-xs text-slate-500">
              इस फ़िल्टर के लिए अभी कोई सक्रिय सुझाव उपलब्ध नहीं है।
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
              {recommendations.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {TYPE_LABEL_HI[item.itemType] || item.itemType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.districtName || item.stateId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        मिलान {item.matchScore}%
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600">{item.subtitle}</p>
                    <p className="text-xs text-slate-500">
                      {(item.reasonsHi || []).join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleFeedback(item.id, item.saved ? 'unsave' : 'save')
                      }
                      aria-label={item.saved ? 'सहेजे गए से हटाएँ' : 'सहेजें'}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                        item.saved
                          ? 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.saved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                      <span>{item.saved ? 'सहेजा गया' : 'सहेजें'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFeedback(item.id, 'dismiss')}
                      aria-label="छिपाएँ"
                      className="rounded-md border border-slate-300 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.navigateView === 'ecosystem' && item.navigateTab) {
                          onSelectEcoTab(item.navigateTab);
                        } else {
                          onNavigate(item.navigateView);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <span>देखें</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Regional Opportunity Gap Table */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            क्षेत्रीय मांग बनाम आपूर्ति अंतर (Privacy-Safe)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            5 से कम रिकॉर्ड वाले समूह गोपनीयता सुरक्षा के कारण छिपाए जाते हैं।
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">राज्य</th>
                <th className="px-4 py-3 font-semibold">श्रेणी</th>
                <th className="px-4 py-3 font-semibold text-right">मांग</th>
                <th className="px-4 py-3 font-semibold text-right">आपूर्ति</th>
                <th className="px-4 py-3 font-semibold">निष्कर्ष / सुझाव</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {gaps.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    अभी पर्याप्त क्षेत्रीय डेटा एकत्र नहीं हुआ है।
                  </td>
                </tr>
              ) : (
                gaps.map((g, idx) => (
                  <tr key={`${g.stateId}_${g.category}_${idx}`}>
                    <td className="px-4 py-3 font-medium text-slate-900">{g.stateId}</td>
                    <td className="px-4 py-3 text-slate-700">{g.category}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {g.suppressed ? '—' : g.demandCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {g.suppressed ? '—' : g.supplyCount}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {g.suppressed ? `${g.recommendedActionHi} (n=${g.sampleSize})` : g.recommendedActionHi}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
