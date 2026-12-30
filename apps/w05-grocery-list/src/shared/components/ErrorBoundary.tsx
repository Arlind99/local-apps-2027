import { AlertTriangle, Download, RefreshCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { downloadBackupJson } from '../utils/backupService';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  backupStatus: 'idle' | 'done' | 'error';
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
    backupStatus: 'idle',
  };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[SmartGroceryList] Uncaught error:', error, info);
  }

  handleDownloadBackup = async () => {
    try {
      await downloadBackupJson();
      this.setState({ backupStatus: 'done' });
    } catch {
      this.setState({ backupStatus: 'error' });
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let isSq = false;
    try {
      const stored = window.localStorage.getItem('local-apps-lang');
      isSq =
        stored === 'sq' ||
        (!stored && window.navigator.language.toLowerCase().startsWith('sq'));
    } catch {
      isSq = false;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-zinc-100">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
          <div className="mb-4 flex items-center gap-3 text-amber-400">
            <AlertTriangle className="h-7 w-7 shrink-0" />
            <h1 className="text-lg font-bold">
              {isSq ? 'Diçka shkoi gabim' : 'Something went wrong'}
            </h1>
          </div>
          <p className="mb-4 text-sm text-zinc-300">
            {isSq
              ? 'Të dhënat tuaja lokale në IndexedDB janë të sigurta. Mund ta rifreskoni aplikacionin ose të shkarkoni një kopje rezervë emergjente.'
              : 'Your local IndexedDB data is safe. You can refresh the app or download an emergency backup.'}
          </p>
          <pre className="mb-5 max-h-28 overflow-auto rounded-lg bg-zinc-950 p-3 text-xs text-rose-400">
            {this.state.errorMessage}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{isSq ? 'Rifresko' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={this.handleDownloadBackup}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-700"
            >
              <Download className="h-4 w-4" />
              <span>
                {this.state.backupStatus === 'done'
                  ? isSq
                    ? 'Backup u shkarkua'
                    : 'Backup downloaded'
                  : isSq
                    ? 'Shkarko Backup'
                    : 'Download Backup'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
