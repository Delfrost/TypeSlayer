import { Component } from 'react';

export default class GameLoadBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="run-result">
      <h2>The battlefield couldn’t load</h2>
      <p role="alert">Reload to download the current game files.</p>
      <button onClick={() => window.location.reload()}>Reload TypeSlayer</button>
    </section>;
  }
}
