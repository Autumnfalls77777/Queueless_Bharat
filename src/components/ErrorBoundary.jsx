import React from 'react';
import OperationalState from './ui/OperationalState';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <OperationalState
          status="error"
          code="500"
          title="Operational Exception"
          description="An unexpected error occurred and has halted application rendering. Don't worry, the system state has been preserved."
          adminNote={this.state.error ? this.state.error.toString() : 'Check console logs for details.'}
          adminTitle="Exception Details"
          actionLabel="Reload Application"
          onAction={() => window.location.reload()}
          theme="light"
        />
      );
    }

    return this.props.children; 
  }
}

export default ErrorBoundary;

