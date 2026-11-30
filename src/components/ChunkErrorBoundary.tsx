import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/**
 * Catches errors from lazily loaded code, most often a chunk that failed to download
 * (offline, or a tab left open across a deploy so the old file names are gone).
 */
export class ChunkErrorBoundary extends Component<{ children: ReactNode; resetKey?: unknown }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: { resetKey?: unknown }) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="panel" role="alert">
        <p>Something went wrong while loading this part of the app. Check your connection, or reload to get the latest version.</p>
        <button className="btn primary" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
