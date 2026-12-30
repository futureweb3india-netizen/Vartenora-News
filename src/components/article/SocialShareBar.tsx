import React, { useState } from 'react';
import { Share2, MessageCircle, Send, Link2, Check, Printer } from 'lucide-react';

interface SocialShareBarProps {
  title: string;
  url?: string;
  onOpenCorrectionModal?: () => void;
}

export const SocialShareBar: React.FC<SocialShareBarProps> = ({
  title,
  url = typeof window !== 'undefined' ? window.location.href : '',
  onOpenCorrectionModal,
}) => {
  const [copied, setCopied] = useState(false);

  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  const openShareWindow = (shareUrl: string) => {
    try {
      const win = window.open(shareUrl, '_blank', 'noopener,noreferrer');
      if (!win && navigator.clipboard) {
        navigator.clipboard.writeText(url).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const shareWhatsApp = () => {
    openShareWindow(`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`);
  };

  const shareTwitter = () => {
    openShareWindow(`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`);
  };

  const shareFacebook = () => {
    openShareWindow(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`);
  };

  const shareTelegram = () => {
    openShareWindow(`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`);
  };

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-2.5 my-5 text-xs text-slate-600 no-print">
      {/* Share Buttons */}
      <div className="flex items-center gap-1.5">
        <span className="font-bold text-slate-800 mr-1 flex items-center gap-1">
          <Share2 className="h-3.5 w-3.5 text-red-600" />
          शेयर:
        </span>

        {/* WhatsApp */}
        <button
          type="button"
          onClick={shareWhatsApp}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-2xs hover:bg-emerald-600 cursor-pointer"
          title="WhatsApp पर शेयर करें"
          aria-label="Share on WhatsApp"
        >
          <MessageCircle className="h-4 w-4" />
        </button>

        {/* Twitter / X */}
        <button
          type="button"
          onClick={shareTwitter}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white shadow-2xs hover:bg-black cursor-pointer"
          title="X (Twitter) पर शेयर करें"
          aria-label="Share on Twitter"
        >
          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </button>

        {/* Facebook */}
        <button
          type="button"
          onClick={shareFacebook}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white shadow-2xs hover:bg-blue-700 cursor-pointer"
          title="Facebook पर शेयर करें"
          aria-label="Share on Facebook"
        >
          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        </button>

        {/* Telegram */}
        <button
          type="button"
          onClick={shareTelegram}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-white shadow-2xs hover:bg-sky-600 cursor-pointer"
          title="Telegram पर शेयर करें"
          aria-label="Share on Telegram"
        >
          <Send className="h-3.5 w-3.5" />
        </button>

        {/* Copy Link */}
        <button
          type="button"
          onClick={handleCopyLink}
          className="flex h-8 items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 text-slate-700 hover:bg-slate-50 cursor-pointer"
          title="लिंक कॉपी करें"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Link2 className="h-3.5 w-3.5" />}
          <span className="text-[11px] font-medium">{copied ? 'कॉपी हुआ!' : 'कॉपी'}</span>
        </button>
      </div>

      {/* Utilities: Print & Report error */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
          title="प्रिंट करें"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>प्रिंट</span>
        </button>

        {onOpenCorrectionModal && (
          <button
            type="button"
            onClick={onOpenCorrectionModal}
            className="rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-900 border border-amber-200 hover:bg-amber-100 cursor-pointer"
          >
            त्रुटि सुधार सुझाव दें
          </button>
        )}
      </div>
    </div>
  );
};
