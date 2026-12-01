import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '애플리케이션 처리 중 예기치 않은 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6F2] text-[#1A1D1A] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DEDAD0] p-6 sm:p-8">
            <p className="text-xs font-medium text-[#9A3412]">시스템 알림</p>
            <h1 className="mt-2 font-serif text-xl font-bold">화면을 불러오는 중 문제가 발생했습니다</h1>
            <p className="mt-3 text-sm text-[#4B504A] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-5 px-4 py-2 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer"
            >
              다시 시도하기
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
