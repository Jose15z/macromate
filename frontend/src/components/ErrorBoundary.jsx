import { Component } from "react";
import { translate } from "../i18n";
import { reportError } from "../report";

/* Keeps one broken screen from taking the whole app down. */
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    reportError(error, { always: true });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="card stack center" role="alert">
        <h1>{translate("crash.title")}</h1>
        <p className="muted">{translate("crash.text")}</p>
        <div><button type="button" className="btn primary" onClick={() => window.location.reload()}>{translate("crash.reload")}</button></div>
      </div>
    );
  }
}
