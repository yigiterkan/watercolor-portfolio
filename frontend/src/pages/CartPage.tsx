import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import RemoveIcon from '@mui/icons-material/Remove'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MuiLink from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useCart } from '../cart/CartContext.ts'
import { useCartLines, type CartLine } from '../cart/useCartLines.ts'
import ArtworkImage from '../components/ArtworkImage.tsx'
import Loading from '../components/Loading.tsx'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'
import { variantLabel } from '../utils/variant.ts'

function CartRow({ line }: { line: CartLine }) {
  const { t, formatPrice, localized } = useI18n()
  const { setQuantity, remove } = useCart()
  const { artwork, variant, quantity } = line
  const title = localized(artwork.title, artwork.titleEn)
  const label = variantLabel(t.variantTypes, variant.type, variant.widthCm, variant.heightCm)
  const overStock = quantity > variant.stock

  return (
    <Stack spacing={1} sx={{ py: 2 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Box sx={{ width: 80, flexShrink: 0, borderRadius: 1, overflow: 'hidden' }}>
          <ArtworkImage artwork={artwork} />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <MuiLink
            component={Link}
            to={`/artworks/${artwork.id}`}
            underline="hover"
            color="inherit"
            sx={{ fontWeight: 500, display: 'block', overflowWrap: 'anywhere' }}
          >
            {title}
          </MuiLink>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {formatPrice(variant.price)}
          </Typography>
        </Box>
        <IconButton aria-label={t.cart.remove(`${title} (${label})`)} onClick={() => remove(variant.id)}>
          <DeleteOutlineIcon />
        </IconButton>
      </Stack>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton
            size="small"
            aria-label={t.cart.decrease}
            disabled={quantity <= 1}
            onClick={() => setQuantity(variant.id, quantity - 1)}
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
          <Typography aria-label={t.cart.quantity} sx={{ minWidth: 24, textAlign: 'center' }}>
            {quantity}
          </Typography>
          <IconButton
            size="small"
            aria-label={t.cart.increase}
            disabled={quantity >= variant.stock}
            onClick={() => setQuantity(variant.id, quantity + 1)}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Stack>
        <Typography sx={{ fontWeight: 500 }}>{formatPrice(variant.price * quantity)}</Typography>
      </Stack>
      {overStock && (
        <Alert
          severity="warning"
          action={
            variant.stock > 0 && (
              <Button color="inherit" size="small" onClick={() => setQuantity(variant.id, variant.stock)}>
                {t.cart.fixQuantity}
              </Button>
            )
          }
        >
          {variant.stock === 0 ? t.cart.soldOut : t.cart.onlyInStock(variant.stock)}
        </Alert>
      )}
    </Stack>
  )
}

function CartPageContent() {
  const { t, formatPrice } = useI18n()
  const { lines, total, hasStockProblem, loading, error } = useCartLines()

  if (error) return <Alert severity="error">{t.cart.loadError}</Alert>
  if (loading) return <Loading />

  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        {t.cart.title}
      </Typography>
      {lines.length === 0 ? (
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">{t.cart.empty}</Typography>
          <Button component={Link} to="/" variant="contained">
            {t.common.browseGallery}
          </Button>
        </Stack>
      ) : (
        <Paper variant="outlined" sx={{ px: 2, maxWidth: 720 }}>
          <Stack divider={<Divider />}>
            {lines.map((line) => (
              <CartRow key={line.variant.id} line={line} />
            ))}
            <Stack direction="row" sx={{ py: 2, alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="h6" component="p">
                {t.common.total}
              </Typography>
              <Typography variant="h6" component="p">
                {formatPrice(total)}
              </Typography>
            </Stack>
          </Stack>
          <Box sx={{ pb: 2, display: 'flex', justifyContent: 'flex-end' }}>
            {hasStockProblem ? (
              <Button variant="contained" size="large" disabled>
                {t.cart.checkout}
              </Button>
            ) : (
              <Button component={Link} to="/checkout" variant="contained" size="large">
                {t.cart.checkout}
              </Button>
            )}
          </Box>
        </Paper>
      )}
    </>
  )
}

// Sepet tarayıcı depolamasından okunmadan içerik çizilmesin (boş sepet sanılıp yönlendirilmesin).
function CartPage() {
  const { ready } = useCart()
  return ready ? <CartPageContent /> : <Loading />
}

export default CartPage
