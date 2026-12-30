import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Download, Lock, RefreshCw } from 'lucide-react';
import {
  intelligenceApi,
  type IntelligenceGeoLevel,
  type OpportunityActor,
} from '../../services/opportunityApiClient';
import { INDIA_GEOGRAPHY_DATA } from '../../data/indiaGeography';

interface OpportunityIntelligenceDashboardProps {
  actor: OpportunityActor | null;
  onNavigate: (view: string, payload?: any) => void;
  onSelectEcoTab: (tab: 'businesses' | 'skills' | 'farmers' | 'matches' | 'search') => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
}

const LEVELS: Array<{ id: IntelligenceGeoLevel; labelHi: string }> = [
  { id: 'national', labelHi: 'राष्ट्रीय' },
  { id: 'state', labelHi: 'राज्य' },
  { id: 'district', labelHi: 'ज़िला' },
  { id: 'block', labelHi: 'ब्लॉक' },
  { id: 'village_ward', labelHi: 'गाँव / वार्ड' },
];

type ScenarioKey =
  | 'freelance_jobs'
  | 'digital_marketing'
  | 'media_deficits'
  | 'farmer_services'
  | 'skill_courses'
  | 'underserved_locations';

const SCENARIO_TABS: Array<{ key: ScenarioKey; labelHi: string }> = [
  { key: 'freelance_jobs', labelHi: 'फ्रीलांस कार्य' },
  { key: 'digital_marketing', labelHi: 'डिजिटल मार्केटिंग' },
  { key: 'media_deficits', labelHi: 'फ़ोटो / वीडियो मांग' },
  { key: 'farmer_services', labelHi: 'किसान सेवाएँ' },
  { key: 'skill_courses', labelHi: 'कौशल कोर्स' },
  { key: 'underserved_locations', labelHi: 'कम सेवा वाले क्षेत्र' },
];

const PROVENANCE_LABEL_HI: Record<string, string> = {
  verified_actual: 'वास्तविक सत्यापित डेटा',
  estimated: 'अनुमानित विश्लेषण',
  ai_prediction: 'AI अनुमानित सुझाव',
};

const GAP_STATUS_HI: Record<string, string> = {
  underserved: 'मांग अधिक (कम सेवा)',
  balanced: 'संतुलित',
  surplus: 'आपूर्ति पर्याप्त',
  insufficient_data: 'डेटा गोपनीय (<5)',
};

const RATING_BAND_HI: Record<string, string> = {
  high_4_plus: '4.0+ (उत्कृष्ट)',
  good_3_to_4: '3.0–3.9 (अच्छा)',
  developing: 'विकासशील (<3.0)',
  no_reviews: 'अभी कोई समीक्षा नहीं',
};

const toStateSlug = (stateEn: string): string =>
  stateEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const OpportunityIntelligenceDashboard: React.FC<OpportunityIntelligenceDashboardProps> = ({
  actor,
  onNavigate,
  onSelectEcoTab,
  onOpenAuth,
}) => {
  const [level, setLevel] = useState<IntelligenceGeoLevel>('national');
  const [stateId, setStateId] = useState('');
  const [districtName, setDistrictName] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [activeScenario, setActiveScenario] = useState<ScenarioKey>('freelance_jobs');
  const [searchRow, setSearchRow] = useState('');

  const [dashboard, setDashboard] = useState<any>(null);
  const [scenarios, setScenarios] = useState<any>(null);
  const [growth, setGrowth] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = Boolean(
    actor && ['admin', 'super_admin', 'national_admin'].includes(actor.role)
  );

  const selectedStateEntry = useMemo(
    () => INDIA_GEOGRAPHY_DATA.find((st) => toStateSlug(st.stateEn) === stateId) || null,
    [stateId]
  );

  const districtsForState = useMemo(() => {
    if (!selectedStateEntry) return [] as string[];
    const all: string[] = [];
    for (const districtList of Object.values(selectedStateEntry.divisions || {})) {
      for (const dist of districtList || []) {
        if (dist && !all.includes(dist)) all.push(dist);
      }
    }
    return all.sort((a, b) => a.localeCompare(b));
  }, [selectedStateEntry]);

  const loadAll = useCallback(async (bypassCache = false) => {
    setLoading(true);
    setError(null);
    try {
      const dashRes = await intelligenceApi.getDashboard(
        {
          level,
          stateId: stateId || undefined,
          districtName: districtName || undefined,
          periodId: periodId || undefined,
          include: 'scenarios,growth',
        },
        actor,
        bypassCache
      );
      setDashboard(dashRes);
      if (dashRes.scenariosBundle) setScenarios(dashRes.scenariosBundle);
      if (dashRes.growthBundle) setGrowth(dashRes.growthBundle);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'अवसर इंटेलिजेंस डेटा लोड नहीं हो सका। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setLoading(false);
    }
  }, [level, stateId, districtName, periodId, actor?.uid, actor?.role]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRecompute = async () => {
    if (!actor || !isAdmin) return;
    setRecomputing(true);
    setNotice(null);
    setError(null);
    try {
      const res = await intelligenceApi.recomputeSnapshot(actor, periodId || undefined);
      setNotice(`स्नैपशॉट अपडेट हो गया (${res.snapshot?.periodId || 'current'})।`);
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'स्नैपशॉट अपडेट असफल।');
    } finally {
      setRecomputing(false);
    }
  };

  const filteredRegionalRows = useMemo(() => {
    const rows = (dashboard?.regionalRows || []) as any[];
    const q = searchRow.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        String(r.label || '').toLowerCase().includes(q) ||
        String(r.stateId || '').toLowerCase().includes(q) ||
        String(r.districtName || '').toLowerCase().includes(q)
    );
  }, [dashboard, searchRow]);

  const activeScenarioItems = (scenarios?.scenarios?.[activeScenario] || []) as any[];
  const ov = dashboard?.overview;
  const biz = dashboard?.businessActivity;

  return (
    <div className="space-y-8">
      {/* Header & Provenance Line */}
      <div className="border-b border-slate-200 pb-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              राष्ट्रीय अवसर इंटेलिजेंस डैशबोर्ड
            </h2>
            <p className="text-xs text-slate-600">
              {PROVENANCE_LABEL_HI[dashboard?.provenance?.provenanceTier || 'verified_actual']}
              <span aria-hidden="true" className="mx-1.5">·</span>
              न्यूनतम गोपनीयता सीमा: 5+ रिकॉर्ड
              <span aria-hidden="true" className="mx-1.5">·</span>
              कोई अनुमानित या नकली संख्या नहीं
              {dashboard?.provenance?.computedAt && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="tabular-nums">
                    अपडेट: {new Date(dashboard.provenance.computedAt).toLocaleDateString('hi-IN')}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={intelligenceApi.getGrowthReportCsvUrl(stateId || undefined)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV रिपोर्ट</span>
            </a>
            {isAdmin && (
              <button
                type="button"
                disabled={recomputing}
                onClick={() => void handleRecompute()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-900 bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${recomputing ? 'animate-spin' : ''}`} />
                <span>स्नैपशॉट अपडेट</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadAll(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>ताज़ा करें</span>
            </button>
          </div>
        </div>

        {/* 5-Level Drill-Down Bar & Regional Filters */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto"
            role="tablist"
            aria-label="क्षेत्रीय स्तर चुनें"
          >
            {LEVELS.map((lv) => (
              <button
                key={lv.id}
                type="button"
                role="tab"
                aria-selected={level === lv.id}
                onClick={() => {
                  setLevel(lv.id);
                  if (lv.id === 'national') {
                    setStateId('');
                    setDistrictName('');
                  }
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  level === lv.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lv.labelHi}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stateId}
              onChange={(e) => {
                setStateId(e.target.value);
                setDistrictName('');
                if (e.target.value && level === 'national') setLevel('state');
              }}
              aria-label="राज्य चुनें"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
            >
              <option value="">पूरा भारत (All States)</option>
              {INDIA_GEOGRAPHY_DATA.map((st) => {
                const sid = toStateSlug(st.stateEn);
                return (
                  <option key={sid} value={sid}>
                    {st.stateHi}
                  </option>
                );
              })}
            </select>

            {stateId && districtsForState.length > 0 && (
              <select
                value={districtName}
                onChange={(e) => {
                  setDistrictName(e.target.value);
                  if (e.target.value && (level === 'national' || level === 'state')) {
                    setLevel('district');
                  }
                }}
                aria-label="ज़िला चुनें"
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
              >
                <option value="">सभी ज़िले</option>
                {districtsForState.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}

            {(dashboard?.availablePeriods || []).length > 0 && (
              <select
                value={periodId || dashboard?.filters?.periodId || ''}
                onChange={(e) => setPeriodId(e.target.value)}
                aria-label="अवधि चुनें"
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-mono tabular-nums text-slate-800"
              >
                {(dashboard.availablePeriods as string[]).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          {error}
        </div>
      )}

      {/* Privileged Geo Access Guard Notice */}
      {dashboard?.accessRestricted && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-5 py-5">
          <div className="flex items-start gap-3">
            <Lock className="h-4 w-4 text-slate-700 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">क्षेत्रीय अनुमति आवश्यक</p>
              <p className="text-xs text-slate-600">{dashboard.accessNoticeHi}</p>
            </div>
          </div>
          {!actor && onOpenAuth && (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              लॉगिन करें
            </button>
          )}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !dashboard ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
          ))}
        </div>
      ) : ov ? (
        <>
          {/* Section 1: Verified Actual Overview KPI Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-slate-800">मुख्य आँकड़े</span>
              <span>{PROVENANCE_LABEL_HI.verified_actual}</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-slate-200 bg-white">
              {[
                { label: 'सक्रिय व्यवसाय', value: ov.activeBusinesses },
                { label: 'सत्यापित व्यवसाय', value: ov.verifiedBusinesses },
                { label: 'सक्रिय किसान उत्पाद', value: ov.activeFarmerListings },
                { label: 'खुले कृषि सेवा अनुरोध', value: ov.openAgriRequests },
                { label: 'खुले फ्रीलांस कार्य', value: ov.openWorks },
                { label: 'पूर्ण कार्य', value: ov.completedWorks },
                {
                  label: 'कार्य पूर्णता दर',
                  value: ov.completionRatePercent !== null ? `${ov.completionRatePercent}%` : '—',
                },
                { label: 'जारी कौशल प्रमाण-पत्र', value: ov.issuedCertificates },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="border-r border-b border-slate-200 px-4 py-4 space-y-1"
                >
                  <div className="text-xs text-slate-500">{kpi.label}</div>
                  <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              रिमोट खुले कार्य: {ov.remoteOpenWorks}
              <span aria-hidden="true" className="mx-1.5">·</span>
              स्थानीय / फ़ील्ड खुले कार्य: {ov.localOpenWorks}
              <span aria-hidden="true" className="mx-1.5">·</span>
              कुल प्रकाशित कोर्स: {ov.publishedCourses}
              <span aria-hidden="true" className="mx-1.5">·</span>
              कुल नमूना आकार: {ov.totalSampleSize}
            </p>
          </div>

          {/* Section 2: Regional Drill-Down Table */}
          {!dashboard.accessRestricted && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    क्षेत्रीय मांग बनाम आपूर्ति तालिका
                  </h3>
                  <p className="text-xs text-slate-500">
                    {PROVENANCE_LABEL_HI.verified_actual} · 5 से कम रिकॉर्ड वाले क्षेत्र गोपनीयता सुरक्षा के कारण छिपाए जाते हैं
                    {dashboard.suppressedCellCount > 0 &&
                      ` (${dashboard.suppressedCellCount} क्षेत्र छिपाए गए)`}
                  </p>
                </div>
                <input
                  type="text"
                  value={searchRow}
                  onChange={(e) => setSearchRow(e.target.value)}
                  placeholder="क्षेत्र खोजें..."
                  className="w-full sm:w-56 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800"
                />
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">क्षेत्र</th>
                      <th className="px-4 py-3 font-semibold text-right">खुले कार्य</th>
                      <th className="px-4 py-3 font-semibold text-right">पूर्ण कार्य</th>
                      <th className="px-4 py-3 font-semibold text-right">व्यवसाय</th>
                      <th className="px-4 py-3 font-semibold text-right">किसान / कृषि</th>
                      <th className="px-4 py-3 font-semibold text-right">मांग:आपूर्ति</th>
                      <th className="px-4 py-3 font-semibold">स्थिति</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredRegionalRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                          इस फ़िल्टर के लिए अभी पर्याप्त क्षेत्रीय डेटा उपलब्ध नहीं है।
                        </td>
                      </tr>
                    ) : (
                      filteredRegionalRows.map((row) => (
                        <tr key={row.geoKey} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {row.label}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                            {row.suppressed || !row.metrics ? '—' : row.metrics.openWorks}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                            {row.suppressed || !row.metrics ? '—' : row.metrics.completedWorks}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                            {row.suppressed || !row.metrics ? '—' : row.metrics.activeBusinesses}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                            {row.suppressed || !row.metrics
                              ? '—'
                              : row.metrics.activeFarmerListings + row.metrics.openAgriRequests}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                            {row.suppressed || !row.metrics || row.metrics.demandSupplyRatio === null
                              ? '—'
                              : `${row.metrics.demandSupplyRatio}×`}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {row.status === 'suppressed'
                              ? row.suppressionReason === 'complementary_privacy'
                                ? 'गोपनीयता सुरक्षा (संपूरक)'
                                : `डेटा छिपाया गया (n=${row.sampleSize})`
                              : row.status === 'no_data'
                                ? 'अभी कोई रिकॉर्ड नहीं'
                                : GAP_STATUS_HI[row.metrics?.gapStatus] || '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 3: Sector Intelligence (3 Clean Hairline Panels) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 border-t border-l border-slate-200 bg-white">
            {/* Business Activity */}
            <div className="border-r border-b border-slate-200 p-5 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">सत्यापित व्यवसाय गतिविधि</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {PROVENANCE_LABEL_HI.verified_actual} · {PROVENANCE_LABEL_HI.estimated}
                </p>
              </div>
              {biz && (
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-600">सत्यापन दर</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {biz.verificationRatePercent !== null ? `${biz.verificationRatePercent}%` : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-600">कुल कैटलॉग उत्पाद</dt>
                    <dd className="font-mono tabular-nums text-slate-900">{biz.totalCatalogProducts}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-600">डिजिटल पूछताछ</dt>
                    <dd className="font-mono tabular-nums text-slate-900">{biz.totalInquiries}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-600">औसत समीक्षा स्तर</dt>
                    <dd className="text-slate-900">{RATING_BAND_HI[biz.averageRatingBand]}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-slate-600">डिजिटल प्रचार आवश्यकता (अनुमानित)</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {biz.estimatedNeedingDigitalPromotion}
                    </dd>
                  </div>
                </dl>
              )}
            </div>

            {/* Freelance Category Demand */}
            <div className="border-r border-b border-slate-200 p-5 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">फ्रीलांस श्रेणी मांग</h3>
                <p className="text-xs text-slate-500 mt-0.5">{PROVENANCE_LABEL_HI.verified_actual}</p>
              </div>
              {(dashboard.freelanceDemand || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">अभी कोई कार्य श्रेणी डेटा उपलब्ध नहीं।</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {(dashboard.freelanceDemand as any[]).slice(0, 6).map((c) => (
                    <div key={c.category} className="flex items-center justify-between py-2 gap-2">
                      <span className="text-slate-700 truncate">{c.category}</span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {c.suppressed ? `गोपनीय (n=${c.sampleSize})` : `${c.openCount} खुले · ${c.completedCount} पूर्ण`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Skill & Agri Gaps */}
            <div className="border-r border-b border-slate-200 p-5 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">कौशल अंतर व कृषि सेवा मांग</h3>
                <p className="text-xs text-slate-500 mt-0.5">{PROVENANCE_LABEL_HI.verified_actual}</p>
              </div>
              {(dashboard.skillGaps || []).length === 0 && (dashboard.agriDemand || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">अभी पर्याप्त कौशल/कृषि अनुरोध डेटा नहीं है।</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {(dashboard.skillGaps as any[]).slice(0, 4).map((s) => (
                    <div key={s.skill} className="flex items-center justify-between py-2 gap-2">
                      <span className="text-slate-700 truncate">{s.skill}</span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {s.suppressed ? `गोपनीय (n=${s.sampleSize})` : `मांग ${s.demandCount} / आपूर्ति ${s.supplyCount}`}
                      </span>
                    </div>
                  ))}
                  {(dashboard.agriDemand as any[]).slice(0, 3).map((a) => (
                    <div key={a.serviceType} className="flex items-center justify-between py-2 gap-2">
                      <span className="text-slate-700 truncate">कृषि: {a.serviceType}</span>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {a.suppressed ? `गोपनीय (n=${a.sampleSize})` : `${a.openRequests} खुले`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Period-over-Period Growth Report */}
          {growth && (
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">अवसर वृद्धि रिपोर्ट (मासिक तुलना)</h3>
                <p className="text-xs text-slate-500">
                  {PROVENANCE_LABEL_HI.verified_actual} · प्रतिशत वृद्धि केवल तभी दिखाई जाती है जब पिछली अवधि में कम से कम 10 रिकॉर्ड हों
                </p>
              </div>
              {growth.singlePeriodNoticeHi && (
                <p className="text-xs text-slate-600 border border-slate-200 bg-slate-50 rounded-md px-4 py-3">
                  {growth.singlePeriodNoticeHi}
                </p>
              )}
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">अवधि</th>
                      <th className="px-4 py-3 font-semibold text-right">खुले कार्य</th>
                      <th className="px-4 py-3 font-semibold text-right">पूर्ण कार्य</th>
                      <th className="px-4 py-3 font-semibold text-right">सक्रिय व्यवसाय</th>
                      <th className="px-4 py-3 font-semibold text-right">सत्यापित व्यवसाय</th>
                      <th className="px-4 py-3 font-semibold text-right">किसान उत्पाद</th>
                      <th className="px-4 py-3 font-semibold text-right">कुल नमूना</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(growth.series || []).map((s: any) => (
                      <tr key={s.periodId}>
                        <td className="px-4 py-3 font-mono tabular-nums font-medium text-slate-900">
                          {s.periodId}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {s.openWorks}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {s.completedWorks}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {s.activeBusinesses}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {s.verifiedBusinesses}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {s.activeFarmerListings}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                          {s.totalSampleSize}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 5: 6-Scenario Intelligent Recommendations */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                स्मार्ट अवसर सुझाव (6 श्रेणियाँ)
              </h3>
              <p className="text-xs text-slate-500">
                केवल वास्तविक प्लेटफ़ॉर्म रिकॉर्ड पर आधारित · रोज़गार या आय की कोई गारंटी नहीं
              </p>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200">
              {SCENARIO_TABS.map((st) => {
                const count = (scenarios?.scenarios?.[st.key] || []).length;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setActiveScenario(st.key)}
                    className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      activeScenario === st.key
                        ? 'border-slate-900 text-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {st.labelHi} ({count})
                  </button>
                );
              })}
            </div>

            {activeScenarioItems.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white px-6 py-8 text-center text-xs text-slate-500">
                इस श्रेणी और क्षेत्र के लिए अभी कोई सक्रिय सुझाव उपलब्ध नहीं है।
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {activeScenarioItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 px-5 py-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{PROVENANCE_LABEL_HI[item.provenanceTier] || item.provenanceTier}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.regionLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-800">
                          मिलान {item.matchScore}%
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900">{item.titleHi}</h4>
                      <p className="text-xs text-slate-600">{item.subtitleHi}</p>
                      <p className="text-xs text-slate-500">{item.reasonHi}</p>
                      {item.consentNoticeHi && (
                        <p className="text-xs font-medium text-amber-800">{item.consentNoticeHi}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.navigateView === 'ecosystem' && item.navigateTab) {
                          onSelectEcoTab(item.navigateTab);
                        } else {
                          onNavigate(item.navigateView);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>देखें</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 6: Transparent AI Layer Notice */}
          <div className="border-t border-slate-200 pt-4 text-xs text-slate-500 space-y-1">
            <p className="font-medium text-slate-700">{PROVENANCE_LABEL_HI.ai_prediction}</p>
            <p>{dashboard?.aiSummary?.noteHi}</p>
          </div>
        </>
      ) : null}
    </div>
  );
};
