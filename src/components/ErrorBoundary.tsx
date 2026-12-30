import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = 'Something went wrong while loading this view.';
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
      if (parsed?.error) {
        friendly = `Archive access error${parsed.path ? ` (${parsed.path})` : ''}: ${parsed.error}`;
      }
    } catch {
      if (this.state.message.length < 220) {
        friendly = this.state.message;
      }
    }

    return (
      <div className="min-h-screen bg-[#F9F7F3] dark:bg-[#0E1116] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white dark:bg-[#161B22] border border-[#E4DFD5] dark:border-[#2B323D] p-8 rounded-lg">
          <h1 className="font-display text-2xl font-semibold text-[#191715] dark:text-[#F1EFEA]">Unable to load page</h1>
          <p className="mt-3 text-sm text-[#5A554E] dark:text-[#A9A49B] leading-relaxed">{friendly}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 px-5 py-2.5 text-sm font-medium bg-[#1D3B6E] dark:bg-[#2A5298] text-white rounded-md hover:bg-[#152D55] dark:hover:bg-[#3563B3] transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
}
