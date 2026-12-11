import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from '../../context/contextStore'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, authLoading } = useSession()
  const location = useLocation()

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#351016] px-4 text-sm text-[#FFB29D]">
        Verifying citizen session...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <>{children}</>
}
