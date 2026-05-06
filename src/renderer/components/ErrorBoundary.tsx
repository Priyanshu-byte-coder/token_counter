import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex items-center justify-center h-screen bg-slate-950 p-8">
          <div className="max-w-lg w-full bg-red-950/40 border border-red-800/50 rounded-xl p-6 space-y-3">
            <h1 className="text-red-400 font-bold text-lg">TokenScope crashed</h1>
            <p className="text-red-300/80 text-sm font-mono break-all">
              {this.state.error.message}
            </p>
            <pre className="text-red-400/50 text-xs overflow-auto max-h-48">
              {this.state.error.stack}
            </pre>
            <button
              onClick={() => this.setState({ error: null })}
              className="text-sm px-4 py-2 bg-red-900/50 hover:bg-red-900 border border-red-700 text-red-300 rounded-lg transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
