import React from 'react';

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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'An unexpected rendering error occurred.',
    };
  }

  override componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
          <p className="font-editorial text-sm font-bold tracking-[0.06em] text-ember">
            SUPERCARS.NG
          </p>
          <h1 className="mt-3 text-3xl font-bold">Unable to render this view</h1>
          <p className="mt-2 max-w-md text-sm text-muted">
            {this.state.errorMessage || 'Please reload the page to restore your session.'}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-10 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.assign('/');
              }}
              className="inline-flex h-10 items-center rounded-sm border border-muted/30 px-5 text-xs font-medium text-ink hover:border-ember"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
