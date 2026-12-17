import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected rendering issue occurred.' }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Kept clean without exposing sensitive session details in production logs
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }
    return (
      <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden bg-[#F8FAFC] px-4 py-12 text-[#0B1528]">
        <EngravedIrisSpecimen
          surface="porcelain"
          accentOpacity={0.08}
          className="h-96 w-96"
        />
        <div className="relative z-10 max-w-md space-y-4 rounded-2xl border border-[#0B1528]/14 bg-[#F8FAFC] p-7 text-center shadow-sm">
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#991B1B]/25 bg-[#B91C1C]/[0.06] text-[#991B1B]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#0B1528]">
            Workspace View Interrupted
          </h1>
          <p className="text-xs leading-relaxed text-[#0B1528]/70">
            {this.state.message}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return Home</span>
            </button>
          </div>
        </div>
      </div>
    )
  }
}
