import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Variant } from '../api/artworks.ts'
import { useCart } from '../cart/CartContext.ts'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'

function AddToCartButton({ variant }: { variant: Variant }) {
  const { t } = useI18n()
  const { quantityOf, add } = useCart()
  const inCart = quantityOf(variant.id)

  if (variant.stock === 0) {
    return (
      <Button variant="contained" size="large" disabled>
        {t.common.soldOut}
      </Button>
    )
  }

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<AddShoppingCartIcon />}
          disabled={inCart >= variant.stock}
          onClick={() => add(variant.id)}
        >
          {t.artwork.addToCart}
        </Button>
        {inCart > 0 && (
          <Button component={Link} to="/cart" variant="outlined" size="large">
            {t.artwork.goToCart}
          </Button>
        )}
      </Stack>
      {inCart > 0 && (
        <Typography variant="body2" color="text.secondary" role="status">
          {inCart >= variant.stock ? t.artwork.inCartAll(inCart) : t.artwork.inCart(inCart)}
        </Typography>
      )}
    </Stack>
  )
}

export default AddToCartButton
