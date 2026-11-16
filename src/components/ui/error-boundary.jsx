import { Component } from 'react'
import { Button } from '@/components/ui/button'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info)
  }

  reset = () => {
    this.setState({ error: null })
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
            <div className="font-label-sm uppercase tracking-wider text-tertiary-500">
              Rendering error
            </div>
            <h2 className="font-headline-md text-on-surface mt-1">Something broke on this page.</h2>
            <p className="font-body-md text-on-surface-variant mt-2">
              This is a frontend error — your workout data is safe. Try reloading, or go back to
              Today.
            </p>
            <pre className="mt-4 bg-surface-container-low border border-outline-variant rounded p-3 font-data-sm text-[11px] text-on-surface-variant overflow-auto max-h-40 whitespace-pre-wrap break-words">
              {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
            </pre>
            <div className="mt-5 flex items-center gap-2">
              <Button variant="primary" onClick={this.reset}>
                Try again
              </Button>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Reload page
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
