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
      message: error.message || 'Đã xảy ra lỗi ngoài ý muốn.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F8F6] p-6 text-[#16221A] dark:bg-[#0D130F] dark:text-[#E7EFE9]">
          <div className="w-full max-w-md rounded-xl border border-[#DCE5DD] bg-white p-6 dark:border-[#243228] dark:bg-[#141E17]">
            <h1 className="text-lg font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              Không thể hiển thị dữ liệu
            </h1>
            <p className="mt-2 text-sm text-[#4A5D50] dark:text-[#A3B5A8]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D] cursor-pointer dark:bg-[#22C55E] dark:text-[#09140C]"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
