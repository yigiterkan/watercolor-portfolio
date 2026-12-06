import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { MESSAGES, useI18n, useNavigate } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'
import { langFromPath } from '../i18n/paths.ts'
import { FAMILY_ORDER, normalizePigmentCode, pigmentFamily, pigmentSlug } from '../pigments/guide.ts'
import { loadGuide } from '../pigments/guideData.server.ts'
import PaintMatcherTool from '../pigments/PaintMatcherTool.tsx'
import { seoLinks } from '../pigments/seo.ts'
import type { Route } from './+types/pigments'

// Build sırasında çalışır (ön-render); sayfa HTML'i API'ye gitmeden üretilir.
export function loader() {
  const { brands, pigments } = loadGuide()
  return { brands, pigments }
}

export function meta({ location }: Route.MetaArgs) {
  const { pigments } = MESSAGES[langFromPath(location.pathname)]
  return [
    { title: pigments.metaTitle },
    { name: 'description', content: pigments.metaDescription },
    ...seoLinks(location.pathname),
  ]
}

function CodeSearch({ known }: { known: Set<string> }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const code = normalizePigmentCode(value)
    if (!code) return setMessage(t.pigments.codeInvalid)
    if (!known.has(code)) return setMessage(t.pigments.codeUnknown(code))
    navigate(`/pigments/${pigmentSlug(code)}`)
  }

  return (
    <Stack component="form" onSubmit={submit} spacing={1}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <TextField
          size="small"
          label={t.pigments.codeLabel}
          placeholder={t.pigments.codePlaceholder}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setMessage(null)
          }}
          slotProps={{ htmlInput: { maxLength: 20, autoCapitalize: 'characters' } }}
        />
        <Button type="submit" variant="outlined">
          {t.pigments.codeSearch}
        </Button>
      </Stack>
      {message && <Alert severity="info">{message}</Alert>}
    </Stack>
  )
}

export default function PigmentGuidePage({ loaderData }: Route.ComponentProps) {
  const { t } = useI18n()
  const { brands, pigments } = loaderData
  const families = FAMILY_ORDER.map((family) => ({
    family,
    items: pigments.filter((p) => pigmentFamily(p.code) === family),
  })).filter((g) => g.items.length > 0)

  return (
    <Stack spacing={5}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, mb: 1.5 }}>
          {t.pigments.title}
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 720, mx: 'auto' }}>
          {t.pigments.intro}
        </Typography>
      </Box>

      <Box component="section">
        <Typography variant="h5" component="h2" gutterBottom>
          {t.pigments.findMatch}
        </Typography>
        <PaintMatcherTool brands={brands} />
      </Box>

      <Box component="section">
        <Typography variant="h5" component="h2" gutterBottom>
          {t.pigments.brandMissing}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {t.pigments.brandMissingText}
        </Typography>
        <CodeSearch known={new Set(pigments.map((p) => p.code))} />
      </Box>

      <Box component="section">
        <Typography variant="h5" component="h2" gutterBottom>
          {t.pigments.allPigments}
        </Typography>
        <Stack spacing={2}>
          {families.map(({ family, items }) => (
            <Box key={family}>
              <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 500, mb: 1 }}>
                {t.pigments.families[family]}
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {items.map((p) => (
                  <Chip
                    key={p.code}
                    label={`${p.code} · ${p.paintCount}`}
                    title={p.nameEn ?? undefined}
                    component={Link}
                    to={`/pigments/${p.slug}`}
                    clickable
                    variant="outlined"
                  />
                ))}
              </Stack>
            </Box>
          ))}
        </Stack>
      </Box>
    </Stack>
  )
}
