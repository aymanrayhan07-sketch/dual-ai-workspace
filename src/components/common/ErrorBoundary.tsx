import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error inside ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center p-6 bg-[#0d1117] text-[#c9d1d9] select-none text-center">
          <div className="w-12 h-12 rounded-xl bg-rose-950/70 border border-rose-800/80 flex items-center justify-center mb-3">
            <AlertOctagon className="w-6 h-6 text-rose-400" />
          </div>

          <h3 className="text-sm font-semibold text-white mb-1">
            {this.props.fallbackTitle || 'A Workspace Component Error Occurred'}
          </h3>

          <p className="text-xs text-[#8b949e] max-w-sm mb-4 leading-relaxed">
            The workspace encountered an unexpected rendering error. Your project files and session history remain safe.
          </p>

          {this.state.error && (
            <pre className="p-2.5 bg-[#161b22] border border-[#30363d] rounded text-[11px] font-mono text-rose-300 max-w-md overflow-x-auto text-left mb-4">
              {this.state.error.message}
            </pre>
          )}

          <button
            onClick={this.handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-medium transition-colors shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reload Component</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
