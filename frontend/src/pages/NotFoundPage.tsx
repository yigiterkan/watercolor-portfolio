import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'

function NotFoundPage() {
  const { t } = useI18n()
  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="h4" component="h1">
        {t.notFound.title}
      </Typography>
      <Typography color="text.secondary">{t.notFound.text}</Typography>
      <Button component={Link} to="/" variant="contained">
        {t.common.backToGallery}
      </Button>
    </Stack>
  )
}

export default NotFoundPage
