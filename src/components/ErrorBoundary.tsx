import React, {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, message: error.message || 'Something went wrong.'};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Fimo ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'অ্যাপে একটি অপ্রত্যাশিত ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'ডাটাবেজ পারমিশন ত্রুটি হয়েছে। অনুগ্রহ করে Google দিয়ে পুনরায় লগইন করুন বা রিফ্রেশ করুন।';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly = 'আজকের Firestore ফ্রি কোটা পূর্ণ হয়েছে। আগামীকাল কোটা রিসেট হবে।';
      }

      return (
        <div className="min-h-screen bg-[#061a40] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a2858] p-6 text-center shadow-xl">
            <img
              src="/fimo-logo.png"
              alt="Fimo"
              className="w-14 h-14 mx-auto mb-4 rounded-full object-cover"
            />
            <h2 className="text-xl font-bold mb-2">Fimo Connection Notice</h2>
            <p className="text-sm text-[#c8dcf5] mb-5 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({hasError: false, message: ''});
                window.location.reload();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#1685f8] text-white font-semibold hover:bg-[#1474db] transition"
            >
              Reload Fimo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
