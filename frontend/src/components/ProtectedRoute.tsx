import Alert from '@mui/material/Alert'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.ts'
import type { Role } from '../auth/types.ts'
import Loading from './Loading.tsx'

function ProtectedRoute({ role }: { role?: Role }) {
  const { ready, signedOutByUser, user } = useAuth()
  const location = useLocation()

  // Oturum okunmadan yönlendirme yapılırsa sayfayı yenileyen kullanıcı girişe atılır.
  if (!ready) return <Loading />

  if (!user) {
    if (signedOutByUser) return <Navigate to="/" replace />
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (role && !user.roles.includes(role)) {
    return <Alert severity="error">Bu sayfayı görüntüleme yetkiniz yok.</Alert>
  }

  return <Outlet />
}

export default ProtectedRoute
