import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { Outlet } from 'react-router'
import { useI18n, usePagePath } from '../../i18n/index.ts'
import { Link } from '../../i18n/navigation.tsx'

function AdminLayout() {
  const { t } = useI18n()
  const pathname = usePagePath()
  const tab = pathname.startsWith('/admin/artworks') ? 'artworks' : 'orders'

  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        {t.admin.title}
      </Typography>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tab} aria-label={t.admin.sections}>
          <Tab label={t.admin.orders} value="orders" component={Link} to="/admin/orders" />
          <Tab label={t.admin.artworks} value="artworks" component={Link} to="/admin/artworks" />
        </Tabs>
      </Box>
      <Outlet />
    </>
  )
}

export default AdminLayout
