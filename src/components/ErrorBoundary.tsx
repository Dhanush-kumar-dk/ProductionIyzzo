import { Component, ErrorInfo, ReactNode } from "react";
import { ExclamationTriangleIcon, ArrowPathIcon, HomeIcon } from "@heroicons/react/24/outline";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an unhandled application error:", error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[500px] flex items-center justify-center p-4 sm:p-8 font-sans">
          <div className="max-w-md w-full bg-surface rounded-2xl shadow-xl border border-border p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 bg-brand-tint text-action rounded-xl flex items-center justify-center mx-auto">
              <ExclamationTriangleIcon className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-h2 font-bold text-ink tracking-tight">
                Something went wrong
              </h2>
              <p className="text-body text-ink-muted leading-relaxed">
                An unexpected interface issue occurred. You can reload the section or navigate back to the store safely.
              </p>
            </div>

            {this.state.error && (
              <div className="p-3 bg-surface-sunken rounded-xl text-left border border-border">
                <p className="text-caption font-mono text-ink-muted break-words line-clamp-3">
                  {this.state.error.message}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                onClick={this.handleReset}
                className="flex-1 yn-btn yn-btn--action"
              >
                <ArrowPathIcon className="w-4 h-4" />
                <span>Try again</span>
              </button>

              <a
                href="/"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] bg-surface-sunken hover:bg-border text-ink font-semibold text-label rounded-lg border border-border-control transition no-underline"
              >
                <HomeIcon className="w-4 h-4" />
                <span>Home page</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
