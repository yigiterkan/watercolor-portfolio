import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'

function ShowcaseHero() {
  const { t } = useI18n()
  return (
    <Box component="section" aria-label={t.showcase.label} sx={{ mb: 4 }}>
      <Box
        component="img"
        src="/images/showcase/headdress-portrait.jpg"
        alt={t.showcase.alt}
        fetchPriority="high"
        sx={{
          display: 'block',
          width: '100%',
          aspectRatio: { xs: '4 / 3', md: '16 / 8' },
          objectFit: 'cover',
          objectPosition: 'center 35%',
          bgcolor: 'action.hover',
        }}
      />
      <Stack
        direction="row"
        spacing={2}
        sx={{
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          px: 1.5,
          py: 0.5,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography sx={{ fontSize: { xs: '0.85rem', sm: '1rem' }, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {t.showcase.fromStudio}
        </Typography>
        <Button component={Link} to="/?type=Print" color="inherit" endIcon={<ArrowForwardIcon />}>
          {t.showcase.browsePrints}
        </Button>
      </Stack>
    </Box>
  )
}

export default ShowcaseHero
