import React, { useState, useEffect } from 'react';
import { Shield, Check, X } from 'lucide-react';

export const CookieConsentBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      const consent = localStorage.getItem('vartenora_cookie_consent');
      if (!consent) {
        // Show after brief delay
        const timer = setTimeout(() => setIsVisible(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem('vartenora_cookie_consent', 'accepted');
    } catch {
      // ignore
    }
    setIsVisible(false);
  };

  const handleDecline = () => {
    try {
      localStorage.setItem('vartenora_cookie_consent', 'essential_only');
    } catch {
      // ignore
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-red-100 p-2 text-red-600 shrink-0">
            <Shield className="h-5 w-5" />
          </div>
          <div className="text-xs text-slate-600">
            <strong className="block text-slate-900 font-semibold mb-0.5">
              कुकीज़ और गोपनीयता प्राथमिकताएं (Cookies & Privacy Notice)
            </strong>
            हम पाठकीय अनुभव को बेहतर बनाने, प्रासंगिक समाचार सामग्री एवं डिजिटल विज्ञापनों को अनुकूलित करने के लिए कुकीज़ का उपयोग करते हैं। हमारी{' '}
            <a href="#privacy" className="text-red-600 font-medium underline">
              गोपनीयता नीति
            </a>{' '}
            देखें।
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto text-xs">
          <button
            type="button"
            onClick={handleDecline}
            className="rounded-lg border border-slate-300 px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            केवल आवश्यक
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-1.5 font-bold text-white shadow-xs hover:bg-red-700 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            स्वीकार करें
          </button>
        </div>
      </div>
    </div>
  );
};
