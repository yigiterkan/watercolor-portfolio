import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import MuiLink from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { data, isRouteErrorResponse } from 'react-router'
import { MESSAGES, useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'
import { langFromPath } from '../i18n/paths.ts'
import { displayCode, type GuidePaint } from '../pigments/guide.ts'
import { pigmentDetail } from '../pigments/guideData.server.ts'
import PigmentChips from '../pigments/PigmentChips.tsx'
import { seoLinks } from '../pigments/seo.ts'
import type { Route } from './+types/pigment'

export function loader({ params }: Route.LoaderArgs) {
  const detail = pigmentDetail(params.slug)
  if (!detail) throw data('Pigment not found', { status: 404 })
  return detail
}

export function meta({ loaderData, location }: Route.MetaArgs) {
  const t = MESSAGES[langFromPath(location.pathname)].pigment
  if (!loaderData) return [{ title: t.notFoundTitle }]
  const { pigment, single, mixtures } = loaderData
  const brands = [...new Set([...single, ...mixtures].map((p) => p.brandName))]
  const examples = single.slice(0, 3).map((p) => `${p.brandName} ${p.name}`).join(', ')
  return [
    { title: t.metaTitle(pigment.code) },
    {
      name: 'description',
      content: t.metaDescription(pigment.code, pigment.nameEn, pigment.paintCount, brands.length, examples),
    },
    ...seoLinks(location.pathname),
  ]
}

function PaintList({ paints, code }: { paints: GuidePaint[]; code: string }) {
  const { t } = useI18n()
  return (
    <Paper variant="outlined" sx={{ px: 2 }}>
      <Stack divider={<Divider />}>
        {paints.map((p) => (
          <Stack
            key={`${p.brandSlug}-${p.code}`}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ py: 1.25, justifyContent: 'space-between' }}
          >
            <Box>
              <Typography sx={{ fontWeight: 500 }}>{p.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {[p.brandName, p.line, displayCode(p.name, p.code)].filter(Boolean).join(' · ')}
                {p.otherColorants.length > 0 && ` · ${t.pigment.also(p.otherColorants.join(', '))}`}
              </Typography>
            </Box>
            <PigmentChips codes={p.pigments} highlight={[code]} />
          </Stack>
        ))}
      </Stack>
    </Paper>
  )
}

export default function PigmentPage({ loaderData }: Route.ComponentProps) {
  const { t } = useI18n()
  const { pigment, single, mixtures, sources } = loaderData

  return (
    <Stack spacing={4}>
      <Box>
        <Button component={Link} to="/pigments" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
          {t.pigment.back}
        </Button>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.75rem' } }}>
          {pigment.code}
        </Typography>
        {pigment.nameEn && <Typography color="text.secondary">{pigment.nameEn}</Typography>}
        <Typography sx={{ mt: 2 }}>
          {t.pigment.summary(pigment.code, pigment.paintCount)}
        </Typography>
      </Box>

      {single.length > 0 && (
        <Box component="section">
          <Typography variant="h5" component="h2" gutterBottom>
            {t.pigment.single(pigment.code, single.length)}
          </Typography>
          <PaintList paints={single} code={pigment.code} />
        </Box>
      )}

      {mixtures.length > 0 && (
        <Box component="section">
          <Typography variant="h5" component="h2" gutterBottom>
            {t.pigment.mixtures(pigment.code, mixtures.length)}
          </Typography>
          <PaintList paints={mixtures} code={pigment.code} />
        </Box>
      )}

      <Box component="section">
        <Typography variant="subtitle2" component="h2" gutterBottom>
          {t.pigment.sources}
        </Typography>
        <Stack spacing={0.5}>
          {sources.map((s) => (
            <Typography key={s.sourceUrl} variant="body2" color="text.secondary">
              {s.brandName} {s.line}:{' '}
              <MuiLink href={s.sourceUrl} target="_blank" rel="noopener noreferrer">
                {t.pigment.manufacturerInfo}
              </MuiLink>{' '}
              {t.pigment.checked(s.checkedAt)}
            </Typography>
          ))}
        </Stack>
      </Box>
    </Stack>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useI18n()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Alert severity={notFound ? 'warning' : 'error'}>
        {notFound ? t.pigment.notFound : t.pigment.loadError}
      </Alert>
      <Button component={Link} to="/pigments" variant="outlined">
        {t.pigment.backToGuide}
      </Button>
    </Stack>
  )
}
