import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { EntrepreneurTab } from '../../types/entrepreneur';
import {
  ENTREPRENEUR_STORAGE_KEYS,
  INITIAL_CIVIC_ISSUES,
  INITIAL_LOCAL_JOBS,
  INITIAL_WISHES_AND_ADS,
  WISH_AD_PACKAGES,
  formatINR,
  loadFromStorage,
} from '../../data/entrepreneurData';
import { useLanguage } from '../../context/LanguageContext';
import { getStateName } from '../../data/indiaStates';
import gramPanchayatImg from '../../assets/images/gram_panchayat_report_1797863598979.jpg';

interface EntrepreneurSpotlightSectionProps {
  onOpenHub: (tab?: EntrepreneurTab) => void;
}

export const EntrepreneurSpotlightSection: React.FC<EntrepreneurSpotlightSectionProps> = ({
  onOpenHub,
}) => {
  const { currentLanguage } = useLanguage();
  const [imgError, setImgError] = useState(false);

  const issues = loadFromStorage(ENTREPRENEUR_STORAGE_KEYS.civicIssues, INITIAL_CIVIC_ISSUES);
  const wishes = loadFromStorage(ENTREPRENEUR_STORAGE_KEYS.wishesAndAds, INITIAL_WISHES_AND_ADS);
  const jobs = loadFromStorage(ENTREPRENEUR_STORAGE_KEYS.localJobs, INITIAL_LOCAL_JOBS);

  const topIssue = issues[0];
  const topWish = wishes[0];
  const topJob = jobs[0];

  return (
    <section className="my-12 rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Top Split Feature */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <p className="text-xs font-semibold text-red-700">
            स्व-रोज़गार एवं ग्राम-उद्यमी नेटवर्क
          </p>
          <h2
            className="mt-2 font-editorial text-2xl sm:text-3xl font-bold leading-snug text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            अपने गांव और जिले की आवाज़ बनकर स्वतंत्र मीडिया बिज़नेस शुरू करें
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-xl">
            जनसमस्या रिपोर्टिंग, स्थानीय दुकान विज्ञापन (40% हिस्सेदारी), शुभकामना व त्योहार बधाई
            संदेश (50% हिस्सेदारी) और लोकल रोज़गार बोर्ड के साथ हर सक्रिय नागरिक एक उद्यमी बन सकता
            है।
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenHub('overview')}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>स्व-रोज़गार केंद्र खोलें</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenHub('territory')}
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              अपनी ग्राम पंचायत क्लेम करें
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[220px] bg-slate-900 relative overflow-hidden">
          {!imgError ? (
            <img
              src={gramPanchayatImg}
              alt="ग्राम पंचायत में स्थानीय नागरिकों से बात करती युवा रिपोर्टर"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-6 text-center text-white">
              <p className="font-editorial text-lg font-bold">ग्राम पंचायत से जिला तक</p>
            </div>
          )}
        </div>
      </div>

      {/* 3-Column Live Ecosystem Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-t border-slate-200 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {topIssue && (
          <div className="p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                जनसमस्या मंच · {topIssue.gramPanchayat}, {topIssue.district}
              </p>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                {topIssue.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {topIssue.supportCount} नागरिकों का समर्थन
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenHub('issues')}
              className="mt-3 text-xs font-bold text-red-700 hover:underline self-start cursor-pointer"
            >
              समस्या दर्ज करें / देखें →
            </button>
          </div>
        )}

        {topWish && (
          <div className="p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {WISH_AD_PACKAGES[topWish.type].shortLabel} · {topWish.district},{' '}
                {getStateName(topWish.stateId, currentLanguage)}
              </p>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                {topWish.title}
              </h3>
              <p className="mt-1 text-xs text-emerald-700 font-mono tabular-nums font-semibold">
                पार्टनर कमीशन {formatINR(topWish.partnerCommissionAmount)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenHub('wishes')}
              className="mt-3 text-xs font-bold text-red-700 hover:underline self-start cursor-pointer"
            >
              शुभकामना / विज्ञापन बुक करें →
            </button>
          </div>
        )}

        {topJob && (
          <div className="p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                स्थानीय रोज़गार · {topJob.district}
              </p>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                {topJob.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                {topJob.compensation}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenHub('jobs')}
              className="mt-3 text-xs font-bold text-red-700 hover:underline self-start cursor-pointer"
            >
              सभी रोज़गार अवसर देखें →
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
