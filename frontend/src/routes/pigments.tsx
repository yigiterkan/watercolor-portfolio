import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Link, useNavigate } from 'react-router'
import { FAMILY_ORDER, normalizePigmentCode, pigmentFamily, pigmentSlug } from '../pigments/guide.ts'
import { loadGuide } from '../pigments/guideData.server.ts'
import PaintMatcherTool from '../pigments/PaintMatcherTool.tsx'
import { canonical } from '../pigments/seo.ts'
import type { Route } from './+types/pigments'

// Build sırasında çalışır (ön-render); sayfa HTML'i API'ye gitmeden üretilir.
export function loader() {
  const { brands, pigments } = loadGuide()
  return { brands, pigments }
}

export function meta() {
  return [
    { title: 'Pigment Rehberi: suluboya karşılıkları | Suluboya Galerisi' },
    {
      name: 'description',
      content:
        'Eğitmeninizin kullandığı suluboyanın kendi markanızdaki karşılığını pigment kodlarıyla bulun. Daniel Smith, Schmincke, Winsor & Newton, Mission Gold, White Nights ve QoR.',
    },
    ...canonical('/pigments'),
  ]
}

function CodeSearch({ known }: { known: Set<string> }) {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const code = normalizePigmentCode(value)
    if (!code) return setMessage('Geçerli bir pigment kodu yazın, örneğin PR254 ya da PB15:3.')
    if (!known.has(code)) return setMessage(`${code} kodu rehberdeki boyalarda geçmiyor.`)
    navigate(`/pigments/${pigmentSlug(code)}`)
  }

  return (
    <Stack component="form" onSubmit={submit} spacing={1}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <TextField
          size="small"
          label="Pigment kodu"
          placeholder="Örn. PV19"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setMessage(null)
          }}
          slotProps={{ htmlInput: { maxLength: 20, autoCapitalize: 'characters' } }}
        />
        <Button type="submit" variant="outlined">
          Kodu ara
        </Button>
      </Stack>
      {message && <Alert severity="info">{message}</Alert>}
    </Stack>
  )
}

export default function PigmentGuidePage({ loaderData }: Route.ComponentProps) {
  const { brands, pigments } = loaderData
  const families = FAMILY_ORDER.map((family) => ({
    family,
    items: pigments.filter((p) => pigmentFamily(p.code) === family),
  })).filter((g) => g.items.length > 0)

  return (
    <Stack spacing={5}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, mb: 1.5 }}>
          Pigment Rehberi
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 720, mx: 'auto' }}>
          Eğitmeniniz bir rengi markası ve adıyla söylediğinde, o boyanın pigment kodlarını bulup kendi
          markanızdaki karşılığını gösterir. Aynı pigment kodu, farklı markalarda aynı boyar maddeyi ifade eder.
        </Typography>
      </Box>

      <Box component="section">
        <Typography variant="h5" component="h2" gutterBottom>
          Boya karşılığı bul
        </Typography>
        <PaintMatcherTool brands={brands} />
      </Box>

      <Box component="section">
        <Typography variant="h5" component="h2" gutterBottom>
          Markası listede yok mu?
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Tüpün ya da tabletin üzerinde pigment kodu yazar (örneğin PR254, PB15:3). Kodu girerek o pigmenti
          içeren boyaları görebilirsiniz.
        </Typography>
        <CodeSearch known={new Set(pigments.map((p) => p.code))} />
      </Box>

      <Box component="section">
        <Typography variant="h5" component="h2" gutterBottom>
          Tüm pigmentler
        </Typography>
        <Stack spacing={2}>
          {families.map(({ family, items }) => (
            <Box key={family}>
              <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 500, mb: 1 }}>
                {family}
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
