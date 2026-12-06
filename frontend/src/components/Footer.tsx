import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useI18n } from '../i18n/index.ts'
import { SERIF_FONT } from '../theme.ts'

const YEAR = new Date().getFullYear()

function Footer() {
  const { t } = useI18n()
  return (
    <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 4, px: 2, textAlign: 'center' }}>
      <Typography sx={{ fontFamily: SERIF_FONT, color: 'primary.main', mb: 0.5 }}>{t.site.name}</Typography>
      <Typography variant="body2" color="text.secondary">
        © {YEAR} {t.site.name}. {t.site.rights}
      </Typography>
    </Box>
  )
}

export default Footer
