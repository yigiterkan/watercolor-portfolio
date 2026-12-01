import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import { Outlet } from 'react-router'
import { useAuth } from './auth/AuthContext.ts'
import AdminNotifications from './components/AdminNotifications.tsx'
import Footer from './components/Footer.tsx'
import Header from './components/Header.tsx'

export default function SiteLayout() {
  const { isAdmin } = useAuth()

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <Container component="main" maxWidth={false} sx={{ maxWidth: 1040, py: 4, flexGrow: 1 }}>
        <Outlet />
      </Container>
      <Footer />
      {isAdmin && <AdminNotifications />}
    </Box>
  )
}
