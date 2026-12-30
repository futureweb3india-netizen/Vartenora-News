import React, { useState } from 'react';
import { VartenoraLogo } from '../common/VartenoraLogo';
import { FooterAd } from '../adsense/AdSlot';
import { ShieldCheck, Mail, MapPin, Scale, ChevronDown, ChevronUp } from 'lucide-react';
import { INDIAN_STATES_CONFIG } from '../../data/mockNewsData';
import { getStateName } from '../../data/indiaStates';
import { useLanguage } from '../../context/LanguageContext';

interface FooterProps {
  onNavigate: (view: string, payload?: any) => void;
  onOpenLegal: (tab: 'about' | 'editorial' | 'privacy' | 'terms' | 'contact') => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenLegal }) => {
  const { currentLanguage, t } = useLanguage();
  const [showAllStates, setShowAllStates] = useState(false);
  return (
    <footer className="w-full border-t border-slate-200 bg-slate-900 text-white text-xs no-print">
      {/* Footer Banner Ad */}
      <div className="bg-slate-950 py-4 px-4 border-b border-slate-800">
        <FooterAd />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Col 1 & 2: Branding & Manifesto */}
          <div className="lg:col-span-2 space-y-4">
            <VartenoraLogo variant="white" size="md" />
            <p className="text-slate-400 leading-relaxed max-w-sm">
              Vartenora News (वारतेनोरा) भारत का एक स्वतंत्र, निष्पक्ष और अत्याधुनिक डिजिटल समाचार नेटवर्क है। हमारा ध्येय सत्ता से सवाल पूछना, जनसरोकार की आवाज बनना और सत्य को बिना किसी लाग-लपेट के प्रस्तुत करना है।
            </p>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <ShieldCheck className="h-4 w-4" />
                <span>डिजिटल मीडिया आचार संहिता 2021 अनुपालन</span>
              </div>
              <p>
                शिकायत निवारण अधिकारी: <strong>श्री आलोक कुमार त्रिपाठी</strong> (प्रधान संपादक)
              </p>
              <p>ईमेल: grievance@vartenora.news</p>
            </div>
          </div>

          {/* Col 3: Sections */}
          <div>
            <h4 className="font-editorial text-sm font-bold text-white uppercase tracking-wider mb-3">
              प्रमुख खंड
            </h4>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('category', { category: 'national' })}
                  className="hover:text-white cursor-pointer"
                >
                  राष्ट्रीय समाचार
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('category', { category: 'business' })}
                  className="hover:text-white cursor-pointer"
                >
                  कारोबार एवं उद्योग
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('markets')}
                  className="hover:text-white cursor-pointer"
                >
                  शेयर बाजार एवं निवेश
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('category', { category: 'technology' })}
                  className="hover:text-white cursor-pointer"
                >
                  विज्ञान एवं तकनीक
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('category', { category: 'sports' })}
                  className="hover:text-white cursor-pointer"
                >
                  खेल जगत
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('fact-check')}
                  className="hover:text-white cursor-pointer"
                >
                  फैक्ट चेक डेस्क
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('entrepreneur', { tab: 'overview' })}
                  className="hover:text-white cursor-pointer text-amber-300 font-semibold"
                >
                  स्व-रोज़गार एवं ग्राम-उद्यमी
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('entrepreneur', { tab: 'issues' })}
                  className="hover:text-white cursor-pointer"
                >
                  ग्राम पंचायत जनसमस्या मंच
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('entrepreneur', { tab: 'wishes' })}
                  className="hover:text-white cursor-pointer"
                >
                  शुभकामना व लोकल विज्ञापन
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('leaderboards')}
                  className="hover:text-white cursor-pointer"
                >
                  मीडिया प्रदर्शन लीडरबोर्ड
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('rewards')}
                  className="hover:text-white cursor-pointer"
                >
                  मासिक पुरस्कार एवं सम्मान
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('future-with-us')}
                  className="hover:text-white cursor-pointer text-amber-300 font-bold"
                >
                  Future With Us (करियर व भर्ती)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="hover:text-white cursor-pointer"
                >
                  Freelance Work Marketplace (काम बाज़ार)
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: States */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-editorial text-sm font-bold text-white uppercase tracking-wider">
                {t('stateNewsTitle', 'प्रादेशिक डेस्क')}
              </h4>
              <button
                type="button"
                onClick={() => setShowAllStates(!showAllStates)}
                className="text-[11px] font-semibold text-red-400 hover:text-red-300 flex items-center gap-0.5 cursor-pointer"
              >
                <span>{showAllStates ? t('less', 'कम देखें') : t('all36States', 'सभी 36 राज्य')}</span>
                {showAllStates ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>
            <ul className="space-y-2 text-slate-400">
              {INDIAN_STATES_CONFIG.slice(0, 7).map((st) => (
                <li key={st.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('state', { stateId: st.id })}
                    className="hover:text-white cursor-pointer transition-colors"
                  >
                    {getStateName(st, currentLanguage)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 5: Legal & Institutional */}
          <div>
            <h4 className="font-editorial text-sm font-bold text-white uppercase tracking-wider mb-3">
              नीति एवं संपर्क
            </h4>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('about')}
                  className="hover:text-white cursor-pointer"
                >
                  हमारे बारे में (About Us)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('editorial')}
                  className="hover:text-white cursor-pointer"
                >
                  संपादकीय व सुधार नीति
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-white cursor-pointer"
                >
                  गोपनीयता नीति (Privacy)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-white cursor-pointer"
                >
                  उपयोग की शर्तें (Terms)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('contact')}
                  className="hover:text-white cursor-pointer"
                >
                  शिकायत निवारण अधिकारी
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Expanded 36 States & UTs Directory */}
        {showAllStates && (
          <div className="mt-8 pt-6 border-t border-slate-800 rounded-2xl bg-slate-950/60 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h4 className="font-editorial text-base font-bold text-white flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-500" />
                  <span>{t('all36StatesTitle', 'भारत के सभी 28 राज्य एवं 8 केंद्र शासित प्रदेश')}</span>
                </h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  {t('all36StatesDesc', 'किसी भी राज्य के समाचार पढ़ने हेतु चयन करें (चयनित भाषा में अद्यतन)')}
                </p>
              </div>
              <span className="font-mono text-[11px] font-bold text-red-400 bg-red-950/80 px-2.5 py-1 rounded border border-red-800/60 self-start sm:self-auto">
                36 States &amp; UTs
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {INDIAN_STATES_CONFIG.map((st) => {
                const localizedName = getStateName(st, currentLanguage);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onNavigate('state', { stateId: st.id });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex flex-col items-start p-2 rounded-lg bg-slate-900/90 hover:bg-red-950/60 border border-slate-800/80 hover:border-red-600/60 text-left transition-all group cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-slate-200 group-hover:text-red-300">
                      {localizedName}
                    </span>
                    <span className="text-[10px] text-slate-500 group-hover:text-slate-400">
                      {st.type === 'ut' ? t('ut', 'के.शा. प्रदेश') : t('capital', 'राजधानी') + ': ' + st.capital}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Network Coverage Strip from Official Brand Logo */}
        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center justify-center gap-2 sm:gap-4 w-full max-w-2xl">
            <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-amber-500/50 to-amber-500/80"></span>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-[10px] sm:text-xs font-black tracking-widest text-amber-400 uppercase">
              <span>INDIA</span>
              <span className="text-slate-600 font-normal">|</span>
              <span>STATES</span>
              <span className="text-slate-600 font-normal">|</span>
              <span>DISTRICTS</span>
              <span className="text-slate-600 font-normal">|</span>
              <span>BLOCKS</span>
              <span className="text-slate-600 font-normal">|</span>
              <span>LOCAL</span>
            </div>
            <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-amber-500/50 to-amber-500/80"></span>
          </div>
          <p translate="no" className="notranslate text-xs font-bold text-amber-400 tracking-wide">
            हर खबर, हर आवाज़, हर जगह
          </p>
        </div>

        <div className="mt-6 border-t border-slate-900 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-500 text-[11px]">
          <p>© 2026 Vartenora News &amp; Media Network Private Limited. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenLegal('editorial')}
              className="hover:text-slate-300 cursor-pointer"
            >
              तथ्य सत्यापन मानक
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-slate-300 cursor-pointer"
            >
              कुकी सेटिंग्स
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-slate-300 cursor-pointer text-red-400 font-bold"
            >
              संपादकीय कंसोल
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
