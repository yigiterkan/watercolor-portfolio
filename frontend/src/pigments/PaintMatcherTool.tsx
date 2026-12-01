import { useEffect, useMemo, useState } from 'react'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useSearchParams } from 'react-router'
import {
  getPaintMatches,
  searchPaints,
  type GuideApiPaint,
  type MatchLevel,
  type PaintMatch,
  type PaintMatches,
} from '../api/pigments.ts'
import { useHydrated } from '../utils/useHydrated.ts'
import { displayCode, type GuideBrand } from './guide.ts'
import PigmentChips from './PigmentChips.tsx'

const LEVELS: { level: MatchLevel; title: string; text: string }[] = [
  { level: 'SamePigment', title: 'Aynı pigment', text: 'Aynı pigmentten yapılmış; ton farkı olabilir.' },
  { level: 'SameComposition', title: 'Aynı bileşim', text: 'Aynı pigment karışımı; oranlar farklı olabilir.' },
  { level: 'Partial', title: 'Benzer olabilir', text: 'En az bir ortak pigment var.' },
]

const PARTIAL_LIMIT = 8

const paintLabel = (p: GuideApiPaint) => {
  const code = displayCode(p.name, p.code)
  return code ? `${p.name} (${code})` : p.name
}

function MatchRow({ match }: { match: PaintMatch }) {
  const { paint } = match
  return (
    <Stack spacing={0.75} sx={{ py: 1.5 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontWeight: 500 }}>{paint.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {[paint.brand.name, paint.lineName, displayCode(paint.name, paint.code)].filter(Boolean).join(' · ')}
          </Typography>
        </Box>
        <PigmentChips codes={paint.pigments} highlight={match.sharedPigments} />
      </Stack>
      {match.level === 'Partial' && (match.extraPigments.length > 0 || match.missingPigments.length > 0) && (
        <Typography variant="body2" color="text.secondary">
          {match.extraPigments.length > 0 && `Fazladan: ${match.extraPigments.join(', ')}. `}
          {match.missingPigments.length > 0 && `Bu boyada olmayan: ${match.missingPigments.join(', ')}.`}
        </Typography>
      )}
      {paint.otherColorants && (
        <Typography variant="body2" color="text.secondary">
          Kodu olmayan bileşen: {paint.otherColorants}
        </Typography>
      )}
    </Stack>
  )
}

function Results({ data, targetBrandName }: { data: PaintMatches; targetBrandName: string | null }) {
  const [showAllPartial, setShowAllPartial] = useState(false)

  if (!data.canMatch) {
    return <Alert severity="info">Bu boyanın pigment kodu kaynakta verilmemiş; karşılığı aranamıyor.</Alert>
  }
  if (data.matches.length === 0) {
    return (
      <Alert severity="info">
        {targetBrandName
          ? `${targetBrandName} serisinde bu pigmentleri içeren bir boya bulunamadı. "Tüm markalar"ı seçerek diğer markalara bakabilirsiniz.`
          : 'Bu pigmentleri içeren başka bir boya bulunamadı.'}
      </Alert>
    )
  }

  return (
    <Stack spacing={3}>
      {LEVELS.map(({ level, title, text }) => {
        const all = data.matches.filter((m) => m.level === level)
        if (all.length === 0) return null
        const shown = level === 'Partial' && !showAllPartial ? all.slice(0, PARTIAL_LIMIT) : all
        return (
          <Box key={level} component="section">
            <Typography variant="h6" component="h3">
              {title} ({all.length})
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {text}
            </Typography>
            <Paper variant="outlined" sx={{ px: 2 }}>
              <Stack divider={<Divider />}>
                {shown.map((m) => (
                  <MatchRow key={m.paint.id} match={m} />
                ))}
              </Stack>
            </Paper>
            {shown.length < all.length && (
              <Button onClick={() => setShowAllPartial(true)} sx={{ mt: 1 }}>
                Tümünü göster ({all.length})
              </Button>
            )}
          </Box>
        )
      })}
    </Stack>
  )
}

// Eğitmenin söylediği boyayı (marka + ad) seçip kullanıcının markasındaki karşılığını gösterir.
// Seçim adres çubuğunda tutulur (?paint=…&brand=…) ve paylaşılabilir.
function PaintMatcherTool({ brands }: { brands: GuideBrand[] }) {
  const hydrated = useHydrated()
  const [searchParams, setSearchParams] = useSearchParams()
  // Ön-render HTML'inde adres parametreleri yok; hydration uyuşsun diye parametreler ancak sonra okunur.
  const paintId = hydrated ? Number(searchParams.get('paint')) || null : null
  const targetBrand = hydrated ? (searchParams.get('brand') ?? '') : ''

  const [pickedBrand, setPickedBrand] = useState<string | null>(null)
  const [pickedPaint, setPickedPaint] = useState<GuideApiPaint | null>(null)
  const [input, setInput] = useState('')
  const [options, setOptions] = useState<GuideApiPaint[]>([])
  const [optionsLoading, setOptionsLoading] = useState(false)
  const [result, setResult] = useState<{ key: string; data: PaintMatches } | null>(null)
  const [error, setError] = useState(false)

  const resultKey = `${paintId}|${targetBrand}`
  const current = result && result.key === resultKey ? result.data : null
  const sourceBrand = pickedBrand ?? current?.paint.brand.slug ?? ''
  const sourcePaint = pickedPaint ?? current?.paint ?? null

  useEffect(() => {
    if (!paintId) return
    let cancelled = false
    getPaintMatches(paintId, targetBrand || null)
      .then((data) => !cancelled && setResult({ key: `${paintId}|${targetBrand}`, data }))
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [paintId, targetBrand])

  useEffect(() => {
    if (!sourceBrand) return
    let cancelled = false
    const timer = setTimeout(() => {
      setOptionsLoading(true)
      searchPaints(sourceBrand, input === (sourcePaint && paintLabel(sourcePaint)) ? '' : input)
        .then((page) => !cancelled && setOptions(page.items))
        .catch(() => !cancelled && setOptions([]))
        .finally(() => !cancelled && setOptionsLoading(false))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [sourceBrand, input, sourcePaint])

  const setParams = (paint: number | null, brand: string) =>
    setSearchParams(
      () => {
        const next = new URLSearchParams()
        if (paint) next.set('paint', String(paint))
        if (brand) next.set('brand', brand)
        return next
      },
      { replace: true, preventScrollReset: true },
    )

  const targetBrandName = useMemo(
    () => brands.find((b) => b.slug === targetBrand)?.name ?? null,
    [brands, targetBrand],
  )

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextField
            select
            fullWidth
            label="Eğitmenin markası"
            value={sourceBrand}
            onChange={(event) => {
              setPickedBrand(event.target.value)
              setPickedPaint(null)
              setInput('')
              setOptions([])
              setParams(null, targetBrand)
            }}
          >
            {brands.map((b) => (
              <MenuItem key={b.slug} value={b.slug}>
                {b.name} — {b.line}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Autocomplete
            disabled={!sourceBrand}
            options={options}
            value={sourcePaint}
            loading={optionsLoading}
            filterOptions={(x) => x}
            getOptionLabel={paintLabel}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            inputValue={input}
            onInputChange={(_, value) => setInput(value)}
            onChange={(_, paint) => {
              setPickedPaint(paint)
              setParams(paint?.id ?? null, targetBrand)
            }}
            noOptionsText="Boya bulunamadı"
            loadingText="Aranıyor…"
            renderInput={(params) => (
              <TextField
                {...params}
                label="Eğitmenin söylediği renk"
                placeholder={sourceBrand ? 'Örn. Permanent Rose' : 'Önce markayı seçin'}
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <TextField
            select
            fullWidth
            label="Sizin markanız"
            value={targetBrand}
            onChange={(event) => setParams(paintId, event.target.value)}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">Tüm markalar</MenuItem>
            {brands.map((b) => (
              <MenuItem key={b.slug} value={b.slug}>
                {b.name} — {b.line}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>

      {paintId && (
        <Box sx={{ mt: 3 }}>
          {error ? (
            <Alert severity="error">Karşılıklar yüklenemedi. Lütfen tekrar deneyin.</Alert>
          ) : !current ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress aria-label="Yükleniyor" />
            </Box>
          ) : (
            <Stack spacing={3}>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  {current.paint.brand.name} · {current.paint.lineName}
                </Typography>
                <Typography variant="h5" component="h2" gutterBottom>
                  {current.paint.name}
                </Typography>
                {current.paint.pigments.length > 0 && <PigmentChips codes={current.paint.pigments} size="medium" />}
              </Box>
              <Results key={resultKey} data={current} targetBrandName={targetBrandName} />
            </Stack>
          )}
        </Box>
      )}
    </Paper>
  )
}

export default PaintMatcherTool
