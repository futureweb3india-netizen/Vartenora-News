import React, { useState } from 'react';
import { X, Send, Camera, CheckCircle2, ShieldAlert } from 'lucide-react';

interface NewsTipModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewsTipModal: React.FC<NewsTipModalProps> = ({ isOpen, onClose }) => {
  const [headline, setHeadline] = useState('');
  const [city, setCity] = useState('');
  const [details, setDetails] = useState('');
  const [contact, setContact] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !details.trim()) return;

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
      setHeadline('');
      setCity('');
      setDetails('');
      setContact('');
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-red-600">
          <ShieldAlert className="h-6 w-6" />
          <h2 className="font-editorial text-lg font-bold text-slate-900">
            समाचार टिप / खबर भेजें (Submit News Tip)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          अपने शहर, कस्बे या गांव की कोई महत्वपूर्ण खबर, घटना या जनसमस्या हमारे न्यूजरूम तक सीधे पहुंचाएं। आपकी पहचान पूरी तरह गोपनीय रखी जा सकती है।
        </p>

        {submitted ? (
          <div className="my-8 flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mb-2" />
            <h3 className="font-bold text-slate-900">आपकी खबर न्यूजरूम को प्राप्त हुई!</h3>
            <p className="text-xs text-slate-600 mt-1 max-w-sm">
              हमारी सम्पादकीय टीम तथ्यों की जांच कर इस खबर को प्राथमिकता से प्रकाशित करेगी।
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                घटना या खबर का मुख्य विषय (Headline) *
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="उदा. भारी बारिश से हाईवे जलमग्न, आवागमन बाधित"
                className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">स्थान / शहर / जिला *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="उदा. उज्जैन, मध्य प्रदेश"
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">आपका फोन / ईमेल (गोपनीय)</label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="संपर्क सूत्र"
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">खबर का पूर्ण विवरण *</label>
              <textarea
                required
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="घटना कब, कहां और कैसे हुई? क्या प्रशासन मौके पर पहुंचा? विस्तार से बताएं..."
                className="w-full rounded-lg border border-slate-300 p-2.5 text-slate-800 focus:border-red-600 focus:outline-hidden"
              />
            </div>

            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-center">
              <Camera className="mx-auto h-5 w-5 text-slate-400 mb-1" />
              <span className="text-[11px] text-slate-600 font-medium">फोटो / वीडियो संलग्न करें (वैकल्पिक)</span>
              <p className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, MP4 (अधिकतम 25MB)</p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-slate-600 hover:bg-slate-100 font-medium"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700 cursor-pointer shadow-xs"
              >
                <Send className="h-3.5 w-3.5" />
                न्यूजरूम को भेजें
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
