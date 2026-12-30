import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  Share2,
  Printer,
  Calendar,
  Layers,
  MapPin,
  Maximize2
} from 'lucide-react';
import { INDIAN_STATES_CONFIG } from '../../data/mockNewsData';
import { getStateName } from '../../data/indiaStates';
import { useLanguage } from '../../context/LanguageContext';
import { VartenoraLogo } from './VartenoraLogo';

interface EPaperModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EPaperModal: React.FC<EPaperModalProps> = ({ isOpen, onClose }) => {
  const { currentLanguage, t } = useLanguage();
  const [selectedEdition, setSelectedEdition] = useState('madhya-pradesh');
  const [selectedDate, setSelectedDate] = useState('13 सितंबर 2026');
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [downloadNotification, setDownloadNotification] = useState(false);

  if (!isOpen) return null;

  const totalPages = 12;

  const dates = [
    '13 सितंबर 2026 (आज)',
    '12 सितंबर 2026 (कल)',
    '11 सितंबर 2026',
    '10 सितंबर 2026',
  ];

  const pageNames: Record<number, string> = {
    1: 'मुख्य पृष्ठ (Front Page)',
    2: 'राजधानी एवं राज्य (State)',
    3: 'मेरा शहर एवं प्रादेशिक (District)',
    4: 'राष्ट्रीय समाचार (National)',
    5: 'संसद एवं नीति (Policy)',
    6: 'संपादकीय एवं विचार (Editorial)',
    7: 'देश-दुनिया (World)',
    8: 'कारोबार एवं उद्योग (Business)',
    9: 'शेयर बाजार व निवेश (Markets)',
    10: 'विज्ञान, एआई व तकनीक (Tech)',
    11: 'खेल जगत (Sports)',
    12: 'विविध व मनोरंजन (Feature)',
  };

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 20, 160));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 20, 70));
  const handleResetZoom = () => setZoomLevel(100);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
      setCopiedNotification(true);
      setTimeout(() => setCopiedNotification(false), 2500);
    }
  };

  const handleDownload = () => {
    setDownloadNotification(true);
    setTimeout(() => setDownloadNotification(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-sm text-white">
      {/* Top Controls Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        {/* Left: Branding & Editions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 whitespace-nowrap rounded bg-red-600 px-2 py-0.5 text-xs font-black tracking-widest text-white">
              {t('epaper', 'ई-पेपर')}
            </span>
            <VartenoraLogo variant="white" size="xs" showTagline={false} />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <MapPin className="h-3.5 w-3.5 text-red-500" />
            <select
              value={selectedEdition}
              onChange={(e) => setSelectedEdition(e.target.value)}
              className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-white focus:outline-hidden"
            >
              <option value="national">{t('allIndia', 'अखिल भारतीय (National)')}</option>
              {INDIAN_STATES_CONFIG.map((st) => (
                <option key={st.id} value={st.id}>
                  {getStateName(st, currentLanguage)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5 text-amber-400" />
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-white focus:outline-hidden"
            >
              {dates.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center: Page Controls */}
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage <= 1}
            className="rounded p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            title="पिछला पृष्ठ"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-1 font-mono font-bold bg-slate-800 px-3 py-1 rounded border border-slate-700">
            <span>पृष्ठ {currentPage} / {totalPages}</span>
            <span className="text-[11px] font-sans font-normal text-slate-400 hidden md:inline">
              ({pageNames[currentPage]})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage >= totalPages}
            className="rounded p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            title="अगला पृष्ठ"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Right: Zoom, Share, Download & Close */}
        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-800 rounded px-1.5 py-0.5 border border-slate-700 text-xs">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1 hover:text-red-400 cursor-pointer"
              title="ज़ूम कम करें"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              className="px-1 font-mono text-[11px] text-slate-300 cursor-pointer"
              title="रीसेट ज़ूम"
            >
              {zoomLevel}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1 hover:text-red-400 cursor-pointer"
              title="ज़ूम बढ़ाएं"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="hidden md:inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
            title="PDF डाउनलोड करें"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
            title="शेयर करें"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>शेयर</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-red-600/90 p-1.5 text-white hover:bg-red-700 cursor-pointer transition-colors ml-2"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Share & Download Toasts */}
      {copiedNotification && (
        <div className="absolute top-14 right-8 z-30 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg animate-fade-in">
          ई-पेपर लिंक कॉपी हो गया!
        </div>
      )}

      {downloadNotification && (
        <div className="absolute top-14 right-8 z-30 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg animate-fade-in">
          वारतेनोरा ई-पेपर ({selectedEdition} - पृष्ठ {currentPage}) का PDF तैयार हो रहा है...
        </div>
      )}

      {/* Main Newspaper Canvas Viewport */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start">
        <div
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
          className="transition-transform duration-200 w-full max-w-4xl bg-[#fffef9] text-slate-900 shadow-2xl rounded-sm border border-slate-300 p-6 sm:p-8 select-none"
        >
          {/* Authentic Newspaper Masthead */}
          <div className="border-b-4 border-double border-slate-900 pb-3 text-center">
            <div className="flex items-center justify-between text-[11px] font-serif border-b border-slate-300 pb-1 mb-2 text-slate-600">
              <span>वर्ष 12 • अंक 245</span>
              <span>{selectedEdition} • {selectedDate}</span>
              <span>मूल्य: ₹4.50 • 16 पृष्ठ</span>
            </div>

            <div className="my-3 flex flex-col items-center justify-center px-2">
              <VartenoraLogo variant="full" showTagline={true} className="justify-center my-2" />
              <p className="text-[11px] sm:text-xs font-serif font-bold text-red-700 tracking-widest mt-2 uppercase">
                भारत का अग्रणी राष्ट्रीय एवं प्रादेशिक दैनिक समाचार पत्र • NATIONAL EDITION
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono border-t border-slate-800 pt-1 text-slate-700">
              <span>पंजीकरण संख्या: RNI/DELHIN/2026/78219</span>
              <span className="font-bold text-red-700">पृष्ठ {currentPage}: {pageNames[currentPage]}</span>
              <span>अंतिम संस्करण • एयर मेल अनुभाग</span>
            </div>
          </div>

          {/* Newspaper Content Body Simulation for the page */}
          <div className="mt-6">
            {currentPage === 1 && (
              <div>
                {/* Lead Headline */}
                <div className="mb-6">
                  <span className="inline-block bg-red-600 text-white font-bold text-[10px] px-2 py-0.5 mb-1 uppercase">
                    विशेष राष्ट्रीय नीतिगत निर्णय
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-black text-slate-950 leading-tight">
                    भारत में सेमीकंडक्टर क्रांति: 3 नए अत्याधुनिक विनिर्माण संयंत्रों को केंद्रीय कैबिनेट की अंतिम स्वीकृति
                  </h2>
                  <p className="text-sm font-serif font-semibold text-slate-700 mt-1">
                    1.25 लाख करोड़ रुपये के निवेश से भारत वैश्विक चिप सप्लाई चेन में उभरेगा मजबूत खिलाड़ी • 20 हजार नए उच्च तकनीकी रोजगार
                  </p>
                </div>

                {/* 3-Column Newspaper Layout */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 font-serif text-xs leading-relaxed text-slate-800 text-justify">
                  <div className="border-r border-slate-200 pr-4">
                    <p className="first-letter:text-3xl first-letter:font-black first-letter:float-left first-letter:mr-1.5 first-letter:text-red-700">
                      नई दिल्ली। भारत को सेमीकंडक्टर डिजाइन और विनिर्माण का वैश्विक केंद्र बनाने के संकल्प की दिशा में केंद्र सरकार ने ऐतिहासिक निर्णय लिया है। प्रधानमंत्री की अध्यक्षता में आयोजित कैबिनेट बैठक में तीन विशाल फैब एवं पैकेजिंग संयंत्रों को अंतिम स्वीकृति दी गई।
                    </p>
                    <p className="mt-3">
                      इनमें से दो गुजरात के धोलेरा और साणंद में स्थापित होंगे, जबकि पूर्वोत्तर राज्य असम के मोरीगांव में पहला अत्याधुनिक सेमीकंडक्टर असेंबली और परीक्षण संयंत्र स्थापित किया जाएगा।
                    </p>
                  </div>

                  <div className="border-r border-slate-200 pr-4">
                    <div className="bg-slate-100 p-2.5 rounded border border-slate-200 mb-3">
                      <h4 className="font-bold text-slate-900 text-xs mb-1">विशेष आर्थिक महत्व:</h4>
                      <ul className="list-disc pl-4 text-[11px] space-y-1">
                        <li>घरेलू इलेक्ट्रॉनिक्स आयात निर्भरता में भारी कमी</li>
                        <li>ऑटोमोबाइल, टेलीकॉम व रक्षा क्षेत्रों को स्वदेशी चिप्स</li>
                        <li>वैश्विक आपूर्ति श्रृंखला में भारत का रणनीतिक कद</li>
                      </ul>
                    </div>
                    <p>
                      केंद्रीय इलेक्ट्रॉनिक्स एवं आईटी मंत्री ने पत्रकार वार्ता में बताया कि भारत में बनने वाले इन चिप्स का उपयोग ऑटोमोबाइल, दूरसंचार, रक्षा उपकरणों, पावर ग्रिड और उपभोक्ता इलेक्ट्रॉनिक्स में व्यापक रूप से किया जाएगा।
                    </p>
                  </div>

                  <div>
                    <h3 className="font-editorial text-base font-bold text-slate-900 mb-1 border-b border-slate-300 pb-1">
                      मध्य प्रदेश एवं उत्तर प्रदेश में बुनियादी ढांचा विस्तार
                    </h3>
                    <p>
                      भोपाल एवं इंदौर में मेट्रो रेल के दूसरे चरण के सफल ट्रायल और अयोध्या अंतरराष्ट्रीय हवाई अड्डे पर 24 घंटे उड़ान संचालन की अनुमति से मध्य भारत और उत्तर भारत में अभूतपूर्व विकास की लहर देखी जा रही है।
                    </p>
                    <div className="mt-4 border-t-2 border-slate-900 pt-2">
                      <span className="font-mono text-[10px] text-slate-500 block">शेयर बाजार विशेष:</span>
                      <p className="font-bold text-slate-900 text-xs">
                        सेंसेक्स 81,850 के पार, विदेशी निवेशकों की सतत लिवाली जारी
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentPage !== 1 && (
              <div className="py-12 text-center font-serif">
                <span className="rounded-full bg-slate-100 px-4 py-1 font-bold text-xs text-slate-600 border border-slate-200">
                  {pageNames[currentPage]}
                </span>
                <h2 className="font-editorial text-2xl font-bold text-slate-900 mt-4">
                  वारतेनोरा ई-पेपर: {pageNames[currentPage]}
                </h2>
                <p className="max-w-md mx-auto text-xs text-slate-500 mt-2">
                  इस पृष्ठ पर {pageNames[currentPage]} से संबंधित विस्तृत खबरें, विशेष विश्लेषण और संपादकीय रिपोर्टिंग मुद्रित हैं।
                </p>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto text-left text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="p-3 bg-white rounded border border-slate-200">
                    <h4 className="font-bold text-slate-900 mb-1">अग्रणी स्तंभ एवं आलेख</h4>
                    <p className="text-slate-600">
                      नीतिगत विमर्श, प्रादेशिक विकास और वैश्विक भू-राजनीति पर गहन अध्ययन लेख।
                    </p>
                  </div>
                  <div className="p-3 bg-white rounded border border-slate-200">
                    <h4 className="font-bold text-slate-900 mb-1">विशेष साक्षात्कार एवं रिपोर्ट</h4>
                    <p className="text-slate-600">
                      संबंधित क्षेत्र के विशेषज्ञों, नीति निर्माताओं और जमीनी प्रतिनिधियों के साथ वार्ता।
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Newspaper Footer */}
          <div className="mt-8 pt-3 border-t-2 border-slate-900 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>वारतेनोरा मीडिया प्राइवेट लिमिटेड द्वारा प्रकाशित एवं मुद्रित</span>
            <span>पृष्ठ {currentPage} / {totalPages} • वारतेनोरा ई-पेपर पोर्टल</span>
          </div>
        </div>
      </div>
    </div>
  );
};
