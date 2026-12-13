import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from '../../context/contextStore'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, authLoading, authCallbackStatus } = useSession()
  const location = useLocation()

  if (authLoading || authCallbackStatus === 'processing') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F8FAFC] px-4 text-sm font-medium text-[#0B1528]">
        Verifying citizen session...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <>{children}</>
}
