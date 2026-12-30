import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  GraduationCap,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { ecosystemApi, type EcosystemActor } from '../../services/ecosystemApiClient';
import { INDIA_GEOGRAPHY_DATA } from '../../data/indiaGeography';
import { OpportunityMatchesTab } from '../ecosystem/OpportunityMatchesTab';
import { OpportunityIntelligenceDashboard } from '../ecosystem/OpportunityIntelligenceDashboard';

export type EcosystemTab =
  | 'search'
  | 'matches'
  | 'businesses'
  | 'farmers'
  | 'skills'
  | 'intelligence'
  | 'passport'
  | 'disputes';

interface EcosystemHubPageProps {
  initialTab?: EcosystemTab;
  onBack: () => void;
  onNavigate: (view: string, payload?: any) => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
}

export const EcosystemHubPage: React.FC<EcosystemHubPageProps> = ({
  initialTab = 'search',
  onBack,
  onNavigate,
  onOpenAuth,
}) => {
  const { currentUser, isAuthenticated } = useAuth();
  const { profile } = useUserProfile();
  const [activeTab, setActiveTab] = useState<EcosystemTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const actor: EcosystemActor | null =
    isAuthenticated && (currentUser?.uid || profile?.uid)
      ? {
          uid: currentUser?.uid || profile!.uid,
          role: profile?.role || 'user',
          displayName: profile?.name || currentUser?.displayName || 'Member',
        }
      : null;

  const isAdmin = Boolean(actor && (actor.role === 'admin' || actor.role === 'super_admin'));

  // Search state
  const [searchQ, setSearchQ] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [searchState, setSearchState] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Business state
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [bizName, setBizName] = useState('');
  const [bizCategory, setBizCategory] = useState('Digital Services');
  const [bizState, setBizState] = useState('madhya-pradesh');
  const [bizDistrict, setBizDistrict] = useState('Bhopal');
  const [bizDesc, setBizDesc] = useState('');
  const [inqText, setInqText] = useState<Record<string, string>>({});

  // Farmer state
  const [farmProducts, setFarmProducts] = useState<any[]>([]);
  const [marketPrices, setMarketPrices] = useState<any[]>([]);
  const [cropName, setCropName] = useState('');
  const [cropQty, setCropQty] = useState('10');
  const [cropDistrict, setCropDistrict] = useState('Sehore');
  const [cropState, setCropState] = useState('madhya-pradesh');
  const [svcType, setSvcType] = useState('transport');
  const [svcDetails, setSvcDetails] = useState('');

  // Skills state
  const [courses, setCourses] = useState<any[]>([]);
  const [certVerifyInput, setCertVerifyInput] = useState('');
  const [certVerifyResult, setCertVerifyResult] = useState<any>(null);

  // Intelligence state
  const [intel, setIntel] = useState<any>(null);

  // Passport state
  const [passport, setPassport] = useState<any>(null);
  const [myCerts, setMyCerts] = useState<any[]>([]);
  const [ppHeadline, setPpHeadline] = useState('');
  const [ppSkills, setPpSkills] = useState('');
  const [ppDistrict, setPpDistrict] = useState('');
  const [ppVisibility, setPpVisibility] = useState<'public' | 'network' | 'private'>('public');

  // Disputes state
  const [disputes, setDisputes] = useState<any[]>([]);
  const [dspCategory, setDspCategory] = useState('non_payment');
  const [dspSummary, setDspSummary] = useState('');

  const flash = (msg: string) => {
    setError(null);
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const requireActor = (): EcosystemActor | null => {
    if (!actor) {
      setError('इस कार्य के लिए कृपया पहले लॉगिन करें।');
      onOpenAuth?.('login');
      return null;
    }
    return actor;
  };

  const loadTabData = useCallback(
    async (tab: EcosystemTab) => {
      setError(null);
      try {
        if (tab === 'search') {
          const res = await ecosystemApi.search({ q: searchQ, type: searchType, stateId: searchState });
          setSearchResults(res.items || []);
        } else if (tab === 'businesses') {
          const res = await ecosystemApi.listBusinesses({ q: searchQ, stateId: searchState });
          setBusinesses(res.items || []);
        } else if (tab === 'farmers') {
          const [prodRes, mpRes] = await Promise.all([
            ecosystemApi.listFarmerProducts({ q: searchQ, stateId: searchState }),
            ecosystemApi.getMarketPrices(),
          ]);
          setFarmProducts(prodRes.items || []);
          setMarketPrices(mpRes.items || []);
        } else if (tab === 'skills') {
          const res = await ecosystemApi.listCourses(actor);
          setCourses(res.items || []);
        } else if (tab === 'intelligence') {
          // Handled directly inside OpportunityIntelligenceDashboard via single bundled v2 request
          void 0;
        } else if (tab === 'passport' && actor) {
          const res = await ecosystemApi.getMyPassport(actor);
          setPassport(res.passport);
          setMyCerts(res.certificates || []);
          if (res.passport) {
            setPpHeadline(res.passport.headline || '');
            setPpSkills((res.passport.skills || []).join(', '));
            setPpDistrict(res.passport.districtName || '');
            setPpVisibility(res.passport.visibility || 'public');
          }
        } else if (tab === 'disputes' && actor) {
          const res = await ecosystemApi.listDisputes(actor);
          setDisputes(res.items || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'डेटा लोड करने में त्रुटि हुई।');
      }
    },
    [searchQ, searchType, searchState, actor?.uid, actor?.role]
  );

  useEffect(() => {
    void loadTabData(activeTab);
  }, [activeTab, loadTabData]);

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = requireActor();
    if (!a) return;
    setBusy(true);
    try {
      await ecosystemApi.createBusiness(a, {
        businessName: bizName,
        category: bizCategory,
        stateId: bizState,
        districtName: bizDistrict,
        description: bizDesc,
      });
      setBizName('');
      setBizDesc('');
      flash('व्यवसाय प्रोफ़ाइल जुड़ गई है (सत्यापन प्रतीक्षित)।');
      await loadTabData('businesses');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating business');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = requireActor();
    if (!a) return;
    setBusy(true);
    try {
      await ecosystemApi.createFarmerProduct(a, {
        cropName,
        quantityValue: Number(cropQty),
        quantityUnit: 'quintal',
        stateId: cropState,
        districtName: cropDistrict,
        category: 'grains',
      });
      setCropName('');
      flash('कृषि उत्पाद सफलतापूर्वक सूचीबद्ध किया गया।');
      await loadTabData('farmers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error listing crop');
    } finally {
      setBusy(false);
    }
  };

  const handleAgriService = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = requireActor();
    if (!a) return;
    setBusy(true);
    try {
      await ecosystemApi.createAgriServiceRequest(a, {
        serviceType: svcType,
        details: svcDetails,
        stateId: cropState,
        districtName: cropDistrict,
      });
      setSvcDetails('');
      flash('कृषि सेवा अनुरोध स्थानीय नेटवर्क को भेजा गया।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating service request');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePassport = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = requireActor();
    if (!a) return;
    setBusy(true);
    try {
      const res = await ecosystemApi.saveMyPassport(a, {
        displayName: a.displayName,
        headline: ppHeadline,
        skills: ppSkills.split(',').map((s) => s.trim()).filter(Boolean),
        districtName: ppDistrict,
        visibility: ppVisibility,
      });
      setPassport(res.passport);
      flash('आपका सत्यापित वर्क पासपोर्ट सहेजा गया।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error saving passport');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = requireActor();
    if (!a) return;
    setBusy(true);
    try {
      await ecosystemApi.openDispute(a, { category: dspCategory, summary: dspSummary });
      setDspSummary('');
      flash('विवाद टिकट दर्ज किया गया।');
      await loadTabData('disputes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error filing dispute');
    } finally {
      setBusy(false);
    }
  };

  const tabs: { id: EcosystemTab; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'search', label: 'स्मार्ट खोज', icon: Search },
    { id: 'matches', label: 'अवसर मैच', icon: Compass },
    { id: 'businesses', label: 'स्थानीय व्यापार', icon: Store },
    { id: 'farmers', label: 'किसान बाज़ार', icon: Sprout },
    { id: 'skills', label: 'कौशल व कोर्स', icon: GraduationCap },
    { id: 'intelligence', label: 'अवसर इंटेलिजेंस', icon: BarChart3 },
    { id: 'passport', label: 'वर्क पासपोर्ट', icon: UserCheck },
    { id: 'disputes', label: 'सहायता व विवाद', icon: AlertTriangle },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>होम पर लौटें</span>
          </button>
          <h1 className="text-2xl font-bold text-slate-900">
            राष्ट्रीय अवसर, व्यापार, कृषि व कौशल पारिस्थितिकी तंत्र
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            कोई गारंटीड आय या भर्ती-आधारित कमीशन नहीं • सत्यापित कार्य, पारदर्शी सेवाएँ व निष्पक्ष समीक्षा
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 shrink-0"
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>फ्रीलांस काम बाज़ार</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded-md">
          {error}
        </div>
      )}

      {/* TAB: OPPORTUNITY MATCHES (OPPORTUNITY GRAPH) */}
      {activeTab === 'matches' && (
        <OpportunityMatchesTab
          actor={actor}
          onNavigate={onNavigate}
          onSelectEcoTab={(tab) => setActiveTab(tab)}
          onOpenAuth={onOpenAuth}
        />
      )}

      {/* TAB 1: SMART SEARCH */}
      {activeTab === 'search' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="व्यापार, फसल, कोर्स या शहर खोजें..."
              className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="all">सभी श्रेणियां</option>
              <option value="business">स्थानीय व्यापार</option>
              <option value="farm_product">कृषि उत्पाद</option>
              <option value="course">कौशल कोर्स</option>
              <option value="passport">पेशेवर पासपोर्ट</option>
            </select>
            <select
              value={searchState}
              onChange={(e) => setSearchState(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="">सभी राज्य (All India)</option>
              {INDIA_GEOGRAPHY_DATA.map((s) => {
                const sid = s.stateEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                return (
                  <option key={sid} value={sid}>
                    {s.stateHi}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResults.map((item) => (
              <div key={`${item.type}-${item.id}`} className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="uppercase font-semibold">{item.type.replace('_', ' ')}</span>
                  {item.verified && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                </div>
                <div className="font-bold text-slate-900 text-sm">{item.title}</div>
                <div className="text-xs text-slate-600">{item.subtitle}</div>
              </div>
            ))}
            {searchResults.length === 0 && (
              <div className="col-span-full text-center text-xs text-slate-500 py-8 bg-white border border-slate-200 rounded-lg">
                कोई परिणाम नहीं मिला।
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LOCAL BUSINESS GROWTH ENGINE */}
      {activeTab === 'businesses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {businesses.map((biz) => (
              <div key={biz.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <span>{biz.businessName}</span>
                      {biz.verificationStatus === 'verified' && (
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      )}
                    </h3>
                    <div className="text-xs text-slate-500">
                      {biz.category} • {biz.districtName} ({biz.verificationStatus})
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('marketplace')}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded"
                    >
                      फ्रीलांसर हायर करें
                    </button>
                    {isAdmin && biz.verificationStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() =>
                          void ecosystemApi
                            .verifyBusiness(actor!, biz.id, 'verified')
                            .then(() => {
                              flash('व्यवसाय सत्यापित किया गया।');
                              return loadTabData('businesses');
                            })
                            .catch((e) => setError(e.message))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-700 text-white rounded"
                      >
                        सत्यापित करें
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-700">{biz.description}</p>
                {biz.products?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    {biz.products.map((prod: any) => (
                      <div key={prod.id} className="p-2.5 bg-slate-50 rounded border border-slate-200 text-xs">
                        <div className="font-semibold text-slate-900">{prod.name}</div>
                        <div className="text-emerald-700 font-mono">₹{prod.priceInr} / {prod.unit}</div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    value={inqText[biz.id] || ''}
                    onChange={(e) => setInqText((prev) => ({ ...prev, [biz.id]: e.target.value }))}
                    placeholder="पूछताछ संदेश लिखें..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const a = requireActor();
                      if (!a || !(inqText[biz.id] || '').trim()) return;
                      void ecosystemApi
                        .sendInquiry(a, 'business', biz.id, inqText[biz.id])
                        .then(() => {
                          setInqText((p) => ({ ...p, [biz.id]: '' }));
                          flash('पूछताछ भेजी गई।');
                        })
                        .catch((e) => setError(e.message));
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded"
                  >
                    पूछताछ भेजें
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateBusiness} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 h-fit">
            <h3 className="font-bold text-slate-900 text-sm">नया व्यवसाय जोड़ें</h3>
            <input type="text" required value={bizName} onChange={(e) => setBizName(e.target.value)} placeholder="व्यवसाय का नाम" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <input type="text" required value={bizCategory} onChange={(e) => setBizCategory(e.target.value)} placeholder="श्रेणी" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <select value={bizState} onChange={(e) => setBizState(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white">
              {INDIA_GEOGRAPHY_DATA.map((s) => {
                const sid = s.stateEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                return <option key={sid} value={sid}>{s.stateHi}</option>;
              })}
            </select>
            <input type="text" required value={bizDistrict} onChange={(e) => setBizDistrict(e.target.value)} placeholder="जिला" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <textarea rows={3} value={bizDesc} onChange={(e) => setBizDesc(e.target.value)} placeholder="सेवाओं और उत्पादों का विवरण" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <button type="submit" disabled={busy} className="w-full py-2 text-xs font-semibold bg-emerald-700 text-white rounded hover:bg-emerald-800 disabled:opacity-50">
              व्यवसाय पंजीकृत करें
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: FARMER DIGITAL MARKET */}
      {activeTab === 'farmers' && (
        <div className="space-y-6">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
            सूचनात्मक डिस्क्लेमर: सभी मंडी भाव दिनांक व स्रोत के साथ केवल जानकारी हेतु हैं। किसी भी खरीदार, मूल्य या लाभ की गारंटी नहीं दी जाती।
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {marketPrices.map((mp) => (
              <div key={mp.id} className="bg-white border border-slate-200 rounded-lg p-4 text-xs space-y-1">
                <div className="font-bold text-slate-900">{mp.commodity} • {mp.mandiName}</div>
                <div className="font-mono text-emerald-700">₹{mp.minPriceInr} – ₹{mp.maxPriceInr} ({mp.unit}) | Modal: ₹{mp.modalPriceInr}</div>
                <div className="text-[11px] text-slate-500">स्रोत: {mp.sourceName} • दिनांक: {mp.sourceDate}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
              {farmProducts.map((p) => (
                <div key={p.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 text-sm">{p.cropName}</div>
                  <div className="text-slate-600">{p.farmerName} • {p.districtName}</div>
                  <div className="font-mono text-emerald-700">
                    {p.quantityValue} {p.quantityUnit}
                    {p.indicativePriceMinInr ? ` • ₹${p.indicativePriceMinInr}–${p.indicativePriceMaxInr}` : ''}
                  </div>
                  <div className="text-[11px] text-slate-500">समय: {p.harvestWindow}</div>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <form onSubmit={handleAddCrop} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900">फसल / उत्पाद जोड़ें</h3>
                <input type="text" required value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="फसल का नाम" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
                <div className="flex gap-2">
                  <input type="number" required min="1" value={cropQty} onChange={(e) => setCropQty(e.target.value)} placeholder="मात्रा (क्विंटल)" className="w-1/2 px-3 py-2 text-xs border border-slate-300 rounded" />
                  <input type="text" required value={cropDistrict} onChange={(e) => setCropDistrict(e.target.value)} placeholder="जिला" className="w-1/2 px-3 py-2 text-xs border border-slate-300 rounded" />
                </div>
                <select value={cropState} onChange={(e) => setCropState(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white">
                  {INDIA_GEOGRAPHY_DATA.map((s) => {
                    const sid = s.stateEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                    return <option key={sid} value={sid}>{s.stateHi}</option>;
                  })}
                </select>
                <button type="submit" disabled={busy} className="w-full py-2 text-xs font-semibold bg-emerald-700 text-white rounded">सूचीबद्ध करें</button>
              </form>

              <form onSubmit={handleAgriService} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900">कृषि सेवा अनुरोध</h3>
                <select value={svcType} onChange={(e) => setSvcType(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white">
                  <option value="transport">परिवहन / लॉजिस्टिक्स</option>
                  <option value="packaging">पैकेजिंग सेवा</option>
                  <option value="equipment">कृषि उपकरण</option>
                  <option value="storage">कोल्ड स्टोरेज</option>
                  <option value="marketing">डिजिटल मार्केटिंग</option>
                </select>
                <textarea rows={2} required value={svcDetails} onChange={(e) => setSvcDetails(e.target.value)} placeholder="आवश्यकता लिखें..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
                <button type="submit" disabled={busy} className="w-full py-2 text-xs font-semibold bg-slate-900 text-white rounded">अनुरोध भेजें</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SKILLS & CERTIFICATES */}
      {activeTab === 'skills' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              value={certVerifyInput}
              onChange={(e) => setCertVerifyInput(e.target.value)}
              placeholder="सर्टिफिकेट कोड जांचें (e.g. VRT-SKL-...)"
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded font-mono"
            />
            <button
              type="button"
              onClick={() =>
                void ecosystemApi
                  .verifyCertificate(certVerifyInput)
                  .then((r) => setCertVerifyResult(r))
                  .catch((e) => setError(e.message))
              }
              className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded"
            >
              सत्यापित करें
            </button>
          </div>
          {certVerifyResult && (
            <div className={`p-3 rounded border text-xs ${certVerifyResult.valid ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
              {certVerifyResult.valid
                ? `सत्यापित प्रमाणपत्र: ${certVerifyResult.holderDisplayName} — ${certVerifyResult.courseTitle} (${certVerifyResult.code})`
                : 'यह प्रमाणपत्र कोड अमान्य है।'}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {courses.map((c) => {
              const enr = c.enrollment;
              return (
                <div key={c.id} className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{c.category}</span>
                      <span>{c.durationMinutes} min</span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900">{c.titleHi}</h3>
                    <p className="text-xs text-slate-600">{c.summary}</p>
                    <div className="space-y-1.5 pt-2">
                      {c.modules?.map((m: any) => {
                        const done = enr?.completedModuleIds?.includes(m.id);
                        return (
                          <div key={m.id} className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 px-2 py-1.5 rounded border border-slate-100">
                            <span className={done ? 'text-emerald-700 line-through' : 'text-slate-700'}>{m.title}</span>
                            {enr && !done && (
                              <button
                                type="button"
                                onClick={() => {
                                  const a = requireActor();
                                  if (!a) return;
                                  void ecosystemApi
                                    .completeModule(a, c.id, m.id)
                                    .then((res) => {
                                      flash(res.certificate ? `सर्टिफिकेट जारी: ${res.certificate.code}` : 'मॉड्यूल पूर्ण!');
                                      return loadTabData('skills');
                                    })
                                    .catch((e) => setError(e.message));
                                }}
                                className="text-blue-700 font-semibold shrink-0"
                              >
                                पूर्ण
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    {!enr ? (
                      <button
                        type="button"
                        onClick={() => {
                          const a = requireActor();
                          if (!a) return;
                          void ecosystemApi
                            .enrollCourse(a, c.id)
                            .then(() => {
                              flash('कोर्स में नामांकन पूर्ण।');
                              return loadTabData('skills');
                            })
                            .catch((e) => setError(e.message));
                        }}
                        className="w-full py-2 text-xs font-semibold bg-emerald-700 text-white rounded flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> नामांकन करें
                      </button>
                    ) : enr.certificateCode ? (
                      <div className="text-[11px] font-mono bg-emerald-50 border border-emerald-200 text-emerald-800 rounded p-2 flex items-center gap-1.5">
                        <Award className="w-4 h-4 shrink-0" />
                        <span>{enr.certificateCode}</span>
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-slate-600">प्रगति: {enr.progressPercent}%</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: NATIONAL OPPORTUNITY INTELLIGENCE (Phase 2 v2) */}
      {activeTab === 'intelligence' && (
        <OpportunityIntelligenceDashboard
          actor={actor}
          onNavigate={onNavigate}
          onSelectEcoTab={(t) => setActiveTab(t)}
          onOpenAuth={onOpenAuth}
        />
      )}

      {/* TAB 6: VERIFIED REPUTATION PASSPORT */}
      {activeTab === 'passport' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSavePassport} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900">मेरा सत्यापित वर्क पासपोर्ट</h3>
            <p className="text-[11px] text-slate-500">KYC, फोन, ईमेल और आय रिकॉर्ड सार्वजनिक प्रोफ़ाइल में कभी प्रदर्शित नहीं किए जाते।</p>
            <input type="text" value={ppHeadline} onChange={(e) => setPpHeadline(e.target.value)} placeholder="पेशेवर शीर्षक (उदा: Video Editor & District Reporter)" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <input type="text" value={ppSkills} onChange={(e) => setPpSkills(e.target.value)} placeholder="कौशल (कॉमा से अलग लिखें)" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <input type="text" value={ppDistrict} onChange={(e) => setPpDistrict(e.target.value)} placeholder="जिला / सेवा क्षेत्र" className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <select value={ppVisibility} onChange={(e) => setPpVisibility(e.target.value as any)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white">
              <option value="public">सार्वजनिक (Public Portfolio)</option>
              <option value="network">केवल नेटवर्क (Network Only)</option>
              <option value="private">निजी (Private)</option>
            </select>
            <button type="submit" disabled={busy} className="w-full py-2 text-xs font-semibold bg-slate-900 text-white rounded">पासपोर्ट सहेजें</button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-slate-900">वर्तमान स्थिति व प्रमाणपत्र</h3>
            {passport ? (
              <div className="space-y-1">
                <div className="font-mono text-emerald-700">Handle: @{passport.handle}</div>
                <div className="font-semibold text-slate-900">{passport.headline || '—'}</div>
                <div className="text-slate-600">Visibility: {passport.visibility}</div>
              </div>
            ) : (
              <div className="text-slate-500">लॉगिन कर अपना पासपोर्ट सक्रिय करें।</div>
            )}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="font-semibold text-slate-800">सत्यापित कौशल प्रमाणपत्र ({myCerts.length})</div>
              {myCerts.map((c) => (
                <div key={c.code} className="p-2 bg-emerald-50 border border-emerald-200 rounded font-mono text-[11px] text-emerald-800">
                  {c.code} — {c.courseTitle}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: UNIFIED DISPUTE DESK */}
      {activeTab === 'disputes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {disputes.map((d) => (
              <div key={d.id} className="bg-white border border-slate-200 rounded-lg p-4 text-xs space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="font-mono font-semibold text-slate-800">{d.id} • {d.category}</span>
                  <span className="px-2 py-0.5 bg-slate-100 rounded font-semibold">{d.status}</span>
                </div>
                <div className="text-slate-700">{d.summary}</div>
                {d.decisionNote && <div className="text-emerald-800 bg-emerald-50 p-2 rounded">निर्णय: {d.decisionNote}</div>}
                {isAdmin && d.status !== 'CLOSED' && (
                  <button
                    type="button"
                    onClick={() =>
                      void ecosystemApi
                        .decideDispute(actor!, d.id, 'DECISION_ISSUED', 'मानव समीक्षक द्वारा जांच कर निर्णय दर्ज किया गया।')
                        .then(() => {
                          flash('विवाद निर्णय दर्ज।');
                          return loadTabData('disputes');
                        })
                        .catch((e) => setError(e.message))
                    }
                    className="px-3 py-1 bg-slate-900 text-white rounded text-[11px] font-semibold"
                  >
                    निर्णय दर्ज करें
                  </button>
                )}
              </div>
            ))}
            {disputes.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
                कोई सक्रिय विवाद टिकट नहीं है।
              </div>
            )}
          </div>

          <form onSubmit={handleOpenDispute} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 h-fit">
            <h3 className="font-bold text-sm text-slate-900">नई शिकायत / विवाद दर्ज करें</h3>
            <select value={dspCategory} onChange={(e) => setDspCategory(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white">
              <option value="non_payment">भुगतान संबंधी</option>
              <option value="incomplete_work">अधूरा कार्य</option>
              <option value="poor_quality_delivery">गुणवत्ता समस्या</option>
              <option value="misleading_business_listing">भ्रामक व्यापार लिस्टिंग</option>
              <option value="fake_review">फर्जी समीक्षा</option>
              <option value="news_correction_request">समाचार सुधार अनुरोध</option>
              <option value="copyright_complaint">कॉपीराइट शिकायत</option>
              <option value="regional_partner_complaint">क्षेत्रीय भागीदार शिकायत</option>
            </select>
            <textarea rows={3} required value={dspSummary} onChange={(e) => setDspSummary(e.target.value)} placeholder="स्पष्ट विवरण लिखें (न्यूनतम 10 अक्षर)..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded" />
            <button type="submit" disabled={busy} className="w-full py-2 text-xs font-semibold bg-rose-700 text-white rounded hover:bg-rose-800">
              टिकट दर्ज करें
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default EcosystemHubPage;
