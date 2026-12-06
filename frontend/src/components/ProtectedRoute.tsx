import Alert from '@mui/material/Alert'
import { Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.ts'
import type { Role } from '../auth/types.ts'
import { useI18n } from '../i18n/index.ts'
import { Navigate } from '../i18n/navigation.tsx'
import Loading from './Loading.tsx'

function ProtectedRoute({ role }: { role?: Role }) {
  const { t } = useI18n()
  const { ready, signedOutByUser, user } = useAuth()
  const location = useLocation()

  // Oturum okunmadan yönlendirme yapılırsa sayfayı yenileyen kullanıcı girişe atılır.
  if (!ready) return <Loading />

  if (!user) {
    if (signedOutByUser) return <Navigate to="/" replace />
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (role && !user.roles.includes(role)) {
    return <Alert severity="error">{t.auth.forbidden}</Alert>
  }

  return <Outlet />
}

export default ProtectedRoute
