import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'अज्ञात तकनीकी त्रुटि हुई।',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Vartenora UI ErrorBoundary caught error:', error, info?.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleSafeReset = () => {
    try {
      localStorage.removeItem('vartenora_auth_user');
      localStorage.removeItem('vartenora_cached_user_profiles');
      localStorage.removeItem('vartenora_vigyapan_campaigns_v1');
      localStorage.removeItem('vartenora_vigyapan_rate_card_v1');
      localStorage.removeItem('vartenora_force_logged_out');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-lg space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="font-editorial text-xl font-bold text-slate-900">
                पेज लोड करने में तकनीकी समस्या आई
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                कृपया पेज पुनः लोड करें। यदि समस्या बनी रहे तो सुरक्षित रीसेट का उपयोग करें।
              </p>
            </div>
            {this.state.errorMessage && (
              <p className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-[11px] font-mono text-slate-700 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>पुनः लोड करें</span>
              </button>
              <button
                type="button"
                onClick={this.handleSafeReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>कैश रीसेट करें</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
