import { Component, type ReactNode } from 'react';
import { log } from '../utils/logger';

interface ErrorBoundaryProps {
  area: string;
  children: ReactNode;
  fallback: ReactNode;
}

/** Keeps a crash in one part of the page from blanking the whole app. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  declare readonly props: Readonly<ErrorBoundaryProps>;
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    log('error', 'ui.crash', { area: this.props.area, error });
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
