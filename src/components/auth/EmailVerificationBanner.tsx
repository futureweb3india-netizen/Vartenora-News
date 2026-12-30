import React, { useState } from 'react';
import { Mail, CheckCircle, RefreshCw, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const EmailVerificationBanner: React.FC = () => {
  const { currentUser, isAuthenticated, resendVerificationEmail, refreshUser } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  // If user is not authenticated or email is already verified or banner dismissed, don't show
  if (!isAuthenticated || !currentUser || currentUser.emailVerified || dismissed) {
    return null;
  }

  const handleResend = async () => {
    setIsResending(true);
    setFeedback(null);
    try {
      await resendVerificationEmail();
      setFeedback({
        message: 'सत्यापन लिंक आपके ईमेल पर पुनः भेज दिया गया है। कृपया इनबॉक्स और स्पैम जांचें।',
        type: 'success',
      });
    } catch (err: any) {
      setFeedback({
        message: err.message || 'सत्यापन लिंक भेजने में त्रुटि हुई।',
        type: 'error',
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setFeedback(null);
    try {
      await refreshUser();
      if (currentUser.emailVerified) {
        setFeedback({
          message: 'बधाई! आपका ईमेल सफलतापूर्वक सत्यापित हो चुका है।',
          type: 'success',
        });
      } else {
        setFeedback({
          message: 'ईमेल अभी भी असत्यापित है। कृपया ईमेल में दिए गए लिंक पर क्लिक करें।',
          type: 'error',
        });
      }
    } catch (err) {
      setFeedback({
        message: 'स्थिति जांचने में असमर्थ।',
        type: 'error',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="bg-amber-50 border-y border-amber-200 px-4 py-2.5 text-xs text-amber-900 transition-all">
      <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <div>
            <span className="font-bold">ईमेल सत्यापन आवश्यक (Action Required):</span>{' '}
            <span>
              आपका ईमेल <span className="font-semibold text-amber-950 underline">{currentUser.email}</span> अभी तक सत्यापित नहीं हुआ है।
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="inline-flex items-center gap-1 rounded bg-amber-600 px-2.5 py-1 font-bold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer text-[11px]"
          >
            <Mail className="h-3 w-3" />
            <span>{isResending ? 'भेजा जा रहा है...' : 'पुनः लिंक भेजें'}</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1 rounded border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer text-[11px]"
            title="सत्यापन स्थिति पुनः जांचें"
          >
            <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>जांचें (Check)</span>
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded p-1 text-amber-700 hover:bg-amber-200 cursor-pointer ml-1"
            title="छुपाएं"
            aria-label="Dismiss banner"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Feedback */}
      {feedback && (
        <div className="mx-auto max-w-7xl mt-1.5 pt-1.5 border-t border-amber-200/60 flex items-center gap-1.5 text-[11px]">
          {feedback.type === 'success' ? (
            <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 text-red-600 shrink-0" />
          )}
          <span className={feedback.type === 'success' ? 'text-emerald-800 font-medium' : 'text-red-700 font-medium'}>
            {feedback.message}
          </span>
        </div>
      )}
    </div>
  );
};

export default EmailVerificationBanner;
