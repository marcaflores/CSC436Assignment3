import { Component } from 'react'
import { FetchError } from './FetchStatus'

// Safety net around each page. If anything throws while rendering, React would otherwise unmount
// the whole app and leave a blank screen; this shows the page's error card instead, and the
// header stays usable to switch pages. Error boundaries still have to be class components.
class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('A page crashed while rendering:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="page">
        <div className="page__body">
          <FetchError
            title="Something went wrong on this page"
            error={this.state.error}
            onRetry={() => this.setState({ error: null })}
          />
        </div>
      </main>
    )
  }
}

export default ErrorBoundary
