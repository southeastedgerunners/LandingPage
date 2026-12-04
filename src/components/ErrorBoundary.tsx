import { Component, type ReactNode } from 'react';

interface Props {
  /** Shown in place of the children after they fail to render. `retry` renders them again. */
  fallback: (retry: () => void) => ReactNode;
  children: ReactNode;
}

/** Catches a render error below it, so a broken part shows a way forward instead of a blank page. */
class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  retry = () => this.setState({ failed: false });

  render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
  }
}

export default ErrorBoundary;
