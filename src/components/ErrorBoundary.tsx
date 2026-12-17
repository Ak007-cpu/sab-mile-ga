import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SAB MILE GA ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading this view.';
      let detail = this.state.message;
      if (detail.startsWith('{') && detail.includes('"error"')) {
        try {
          const parsed = JSON.parse(detail) as { error?: string };
          if (parsed.error) detail = parsed.error;
        } catch {
          // keep raw message
        }
      }
      if (detail.includes('Missing or insufficient permissions')) {
        friendly = 'You do not have permission to perform this action or view this record.';
      }
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 mb-2">Unable to Complete Request</h2>
            <p className="text-sm text-slate-600 mb-4">{friendly}</p>
            {detail && (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 mb-6 break-words">
                {detail}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  try {
                    window.history.replaceState({}, '', '/');
                  } catch {
                    // ignore history restriction
                  }
                  window.location.assign('/');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Return to Marketplace
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
