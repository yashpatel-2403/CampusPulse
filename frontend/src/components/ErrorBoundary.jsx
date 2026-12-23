import { Component } from 'react'
import { RefreshCw } from 'lucide-react'
import logo from '../assets/favicon.svg'
export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error) {
    console.error('Page could not render', error)
  }
  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.fallback) return this.props.fallback
    return (
      <div className="center-page" role="alert">
        <img src={logo} alt="Campus Pulse" width="50" />
        <h1>We couldn’t open this page</h1>
        <p>Reload to try again or go back to the home page.</p>
        <div className="actions">
          <button className="btn" onClick={() => location.reload()}>
            <RefreshCw />
            Reload
          </button>
          <a href="/" className="btn secondary">
            Go home
          </a>
        </div>
      </div>
    )
  }
}
