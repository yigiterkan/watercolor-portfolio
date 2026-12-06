import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Artwork } from '../api/artworks.ts'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'
import type { Messages } from '../i18n/tr.ts'
import { isSoldOut, priceSummary } from '../utils/variant.ts'
import ArtworkImage from './ArtworkImage.tsx'

function variantSummary(artwork: Artwork, t: Messages) {
  const original = artwork.variants.find((variant) => variant.type === 'Original')
  const hasPrint = artwork.variants.some((variant) => variant.type === 'Print')

  if (original && hasPrint) return t.artworkCard.originalAndPrint
  if (original) return `${t.variantTypes.Original} · ${original.widthCm} × ${original.heightCm} cm`
  if (hasPrint) return t.variantTypes.Print
  return t.artworkCard.notForSale
}

function ArtworkCard({ artwork }: { artwork: Artwork }) {
  const { t, formatPrice, localized } = useI18n()
  const title = localized(artwork.title, artwork.titleEn)
  const price = priceSummary(artwork, formatPrice)
  const soldOut = isSoldOut(artwork)
  const originalSold =
    !soldOut && artwork.variants.some((variant) => variant.type === 'Original' && variant.stock === 0)

  return (
    <Card sx={{ height: '100%', bgcolor: 'transparent' }}>
      <CardActionArea
        component={Link}
        to={`/artworks/${artwork.id}`}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <Box sx={{ position: 'relative' }}>
          <ArtworkImage artwork={artwork} />
          {(soldOut || originalSold) && (
            <Chip
              label={soldOut ? t.common.soldOut : t.artworkCard.originalSold}
              size="small"
              sx={{ position: 'absolute', top: 8, left: 8, bgcolor: 'background.paper', borderRadius: 0.5 }}
            />
          )}
        </Box>
        <Box sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', px: 1.5, py: 1, flexGrow: 1 }}>
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Typography
              component="h2"
              noWrap
              title={title}
              sx={{ fontSize: '0.85rem', fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase', minWidth: 0 }}
            >
              {title}
            </Typography>
            {price && (
              <Typography sx={{ fontSize: '0.85rem', flexShrink: 0, whiteSpace: 'nowrap' }}>{price}</Typography>
            )}
          </Stack>
          <Typography sx={{ fontSize: '0.75rem', opacity: 0.85, letterSpacing: '0.03em' }}>
            {variantSummary(artwork, t)}
          </Typography>
        </Box>
      </CardActionArea>
    </Card>
  )
}

export default ArtworkCard
