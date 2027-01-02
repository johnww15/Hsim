import { Body1, Button, Title3 } from '@fluentui/react-components';
import { Component, type ReactNode } from 'react';

/** Shows a way back in place of a blank page, if drawing the game fails. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <main
        className="crashed"
        role="alert"
      >
        <Title3 as="h1">Something went wrong</Title3>
        <Body1 as="p">Reload the page to start again</Body1>
        <Button
          appearance="primary"
          onClick={() => window.location.reload()}
        >
          Reload
        </Button>
      </main>
    );
  }
}
