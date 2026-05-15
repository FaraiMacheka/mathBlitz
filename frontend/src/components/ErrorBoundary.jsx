import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (typeof window !== "undefined" && window.console) {
      console.error("[mathblitz] uncaught error", error, info?.componentStack);
    }
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    const message = this.state.error?.message || String(this.state.error);

    return (
      <main className="page shell">
        <section className="panel" style={{ maxWidth: 560 }}>
          <p className="eyebrow">Something broke</p>
          <h1>Math Blitz hit an unexpected error</h1>
          <p className="muted">
            The page crashed before it could render. We&apos;ve logged the error to the browser
            console. You can try reloading, or head back to the landing page.
          </p>
          <pre style={{
            background: "rgba(255, 107, 107, 0.08)",
            border: "1px solid rgba(255, 107, 107, 0.3)",
            color: "#ffd7d7",
            padding: "12px 14px",
            borderRadius: 14,
            overflow: "auto",
            fontSize: 13,
          }}>
            {message}
          </pre>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
            <button type="button" className="button" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a className="button button-secondary" href="/" onClick={this.handleReset}>
              Back to home
            </a>
          </div>
        </section>
      </main>
    );
  }
}
