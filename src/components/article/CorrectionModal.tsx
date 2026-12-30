import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2, ShieldCheck, Send } from 'lucide-react';

export interface ReportedCorrection {
  id: string;
  articleId: string;
  articleTitle: string;
  issueType: 'attribution' | 'fact' | 'spelling' | 'date' | 'legal' | 'other';
  description: string;
  sourceReference?: string;
  submitterEmail?: string;
  submittedAt: string;
  status: 'pending' | 'reviewed' | 'resolved';
}

interface CorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  articleId: string;
  articleTitle: string;
}

export const CorrectionModal: React.FC<CorrectionModalProps> = ({
  isOpen,
  onClose,
  articleId,
  articleTitle,
}) => {
  const [issueType, setIssueType] = useState<ReportedCorrection['issueType']>('fact');
  const [description, setDescription] = useState('');
  const [sourceReference, setSourceReference] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    const newReport: ReportedCorrection = {
      id: `corr-${Date.now()}`,
      articleId,
      articleTitle,
      issueType,
      description: description.trim(),
      sourceReference: sourceReference.trim() || undefined,
      submitterEmail: submitterEmail.trim() || undefined,
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };

    try {
      const existing = localStorage.getItem('vartenora_reported_corrections');
      const parsed: ReportedCorrection[] = existing ? JSON.parse(existing) : [];
      parsed.unshift(newReport);
      localStorage.setItem('vartenora_reported_corrections', JSON.stringify(parsed));
    } catch {
      // ignore
    }

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
      setDescription('');
      setSourceReference('');
      setSubmitterEmail('');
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
          <ShieldCheck className="h-6 w-6" />
          <h2 className="font-editorial text-lg font-bold text-slate-900">
            त्रुटि सुधार एवं तथ्य रिपोर्ट (Fact Correction)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          वारतेनोरा निष्पक्ष, प्रमाणिक और पारदर्शी पत्रकारिता के लिए प्रतिबद्ध है। यदि आपको किसी जानकारी में तथ्यात्मक विसंगति मिले, तो हमें सूचित करें।
        </p>

        {submitted ? (
          <div className="my-8 flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mb-2" />
            <h3 className="font-bold text-slate-900">आपकी रिपोर्ट दर्ज कर ली गई है!</h3>
            <p className="text-xs text-slate-600 mt-1 max-w-sm">
              हमारी सम्पादकीय टीम 24 घंटे के भीतर इस तथ्य की पुष्टि कर आवश्यक संशोधन प्रकाशित करेगी।
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500">समाचार शीर्षक:</span>
              <p className="font-medium text-slate-800 line-clamp-1">{articleTitle}</p>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                त्रुटि का प्रकार (Category) *
              </label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value as ReportedCorrection['issueType'])}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
              >
                <option value="fact">तथ्यात्मक त्रुटि (Factual error / inaccurate numbers)</option>
                <option value="attribution">गलत उद्धरण या स्रोत (Attribution / quote misrepresentation)</option>
                <option value="spelling">नाम या वर्तनी की गलती (Name, title, or spelling)</option>
                <option value="date">तारीख या समय संबंधी भूल (Date or timeline inaccuracy)</option>
                <option value="legal">कानूनी या नीतिगत स्पष्टीकरण (Legal / privacy clarification)</option>
                <option value="other">अन्य सुझाव (Other)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                त्रुटि का विवरण (Description) *
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="कृपया स्पष्ट करें कि क्या गलत है और सही तथ्य क्या होना चाहिए..."
                className="w-full rounded-lg border border-slate-300 p-2.5 text-slate-800 focus:border-red-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                प्रमाणित संदर्भ लिंक या स्रोत (Source URL / Proof)
              </label>
              <input
                type="url"
                value={sourceReference}
                onChange={(e) => setSourceReference(e.target.value)}
                placeholder="उदा. सरकारी अधिसूचना, आधिकारिक प्रेस विज्ञप्ति या संदर्भ URL"
                className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                आपका संपर्क ईमेल (वैकल्पिक, अपडेट प्राप्त करने हेतु)
              </label>
              <input
                type="email"
                value={submitterEmail}
                onChange={(e) => setSubmitterEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 focus:border-red-600 focus:outline-hidden"
              />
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
                सुधार रिपोर्ट भेजें
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
