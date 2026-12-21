import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || '알 수 없는 오류가 발생했습니다.' };
  }

  componentDidCatch(error: Error) {
    console.error('[WalkKing ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
          <div className="text-4xl mb-3">🐾</div>
          <h1 className="text-xl font-bold mb-2">잠시 산책길이 엉켰어요</h1>
          <p className="text-sm text-slate-400 mb-6 max-w-xs break-keep">
            일시적인 화면 오류입니다. 아래 버튼을 눌러 새로고침하면 바로 복구됩니다.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-3 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm"
          >
            앱 다시 불러오기
          </button>
          <p className="mt-4 text-xs text-slate-600 max-w-xs truncate">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}
