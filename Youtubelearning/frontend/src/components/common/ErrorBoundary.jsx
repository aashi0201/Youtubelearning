import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("UI boundary error:", error, info);
    // If a new build was deployed on Vercel, old asset chunks no longer exist.
    // Automatically perform a one-time reload to fetch the new HTML and assets.
    if (
      error?.message?.includes("Failed to fetch dynamically imported module") ||
      error?.message?.includes("Importing a module script failed")
    ) {
      const alreadyReloaded = sessionStorage.getItem("chunk_reload_attempted");
      if (!alreadyReloaded) {
        sessionStorage.setItem("chunk_reload_attempted", "true");
        window.location.reload();
      }
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="grid min-h-[360px] place-items-center p-6">
        <div className="max-w-md rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
            <AlertTriangle size={22} />
          </div>
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="mt-2 text-sm text-muted">
            This section failed to render. Refreshing usually restores the workspace state.
          </p>
          {this.state.error?.message ? (
            <p className="mt-3 rounded-lg border border-rose-500/20 bg-rose-950/40 p-2 font-mono text-[11px] text-rose-300">
              {this.state.error.message}
            </p>
          ) : null}
          <button
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>
    );
  }
}
