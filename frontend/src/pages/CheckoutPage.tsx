import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { ApiError } from '../api/client.ts'
import { createOrder } from '../api/orders.ts'
import { useCart } from '../cart/CartContext.ts'
import { useCartLines } from '../cart/useCartLines.ts'
import Loading from '../components/Loading.tsx'
import { useI18n, useNavigate } from '../i18n/index.ts'
import { Link, Navigate } from '../i18n/navigation.tsx'
import { variantLabel } from '../utils/variant.ts'

function CheckoutPageContent() {
  const { t, formatPrice, localized } = useI18n()
  const { items, clear } = useCart()
  const { lines, total, hasStockProblem, loading, error: loadError } = useCartLines()
  const navigate = useNavigate()

  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [placedOrderId, setPlacedOrderId] = useState<number | null>(null)

  if (placedOrderId !== null) return <Loading />
  if (items.length === 0) return <Navigate to="/cart" replace />
  if (loadError) return <Alert severity="error">{t.cart.loadError}</Alert>
  if (loading) return <Loading />
  if (hasStockProblem) return <Navigate to="/cart" replace />

  const addressError = showErrors && !address.trim()
  const cityError = showErrors && !city.trim()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setShowErrors(true)
    setError(null)
    if (!address.trim() || !city.trim()) return

    setSubmitting(true)
    try {
      const order = await createOrder({
        items: lines.map((line) => ({ variantId: line.variant.id, quantity: line.quantity })),
        shippingAddress: address.trim(),
        shippingCity: city.trim(),
      })
      // Sipariş sayfası açılınca kullanıcı oradan ödeme sayfasına yönlendirilir.
      // Önce "sipariş verildi" durumu işlenir; böylece sepet boşalınca "sepet boşsa /cart'a git"
      // kontrolü sipariş sayfasına geçişi kesmez.
      flushSync(() => setPlacedOrderId(order.id))
      navigate(`/orders/${order.id}`, { replace: true, state: { startPayment: true } })
      clear()
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? t.checkout.conflict(err.message)
          : t.checkout.failed,
      )
      setSubmitting(false)
    }
  }

  return (
    <Stack component="form" spacing={3} onSubmit={handleSubmit} noValidate sx={{ maxWidth: 720 }}>
      <Typography variant="h4" component="h1">
        {t.checkout.title}
      </Typography>
      {error && (
        <Alert
          severity="error"
          action={
            <Button component={Link} to="/cart" color="inherit" size="small">
              {t.checkout.backToCart}
            </Button>
          }
        >
          {error}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ px: 2 }}>
        <Stack divider={<Divider />}>
          {lines.map((line) => (
            <Stack
              key={line.variant.id}
              direction="row"
              spacing={2}
              sx={{ py: 1.5, justifyContent: 'space-between' }}
            >
              <Stack sx={{ minWidth: 0 }}>
                <Typography sx={{ overflowWrap: 'anywhere' }}>
                  {localized(line.artwork.title, line.artwork.titleEn)}
                  {line.quantity > 1 && ` × ${line.quantity}`}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {variantLabel(t.variantTypes, line.variant.type, line.variant.widthCm, line.variant.heightCm)}
                </Typography>
              </Stack>
              <Typography sx={{ flexShrink: 0 }}>{formatPrice(line.variant.price * line.quantity)}</Typography>
            </Stack>
          ))}
          <Stack direction="row" sx={{ py: 1.5, justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 500 }}>{t.common.total}</Typography>
            <Typography sx={{ fontWeight: 500 }}>{formatPrice(total)}</Typography>
          </Stack>
        </Stack>
      </Paper>
      <TextField
        label={t.checkout.address}
        autoComplete="street-address"
        required
        multiline
        minRows={3}
        value={address}
        onChange={(event) => setAddress(event.target.value)}
        error={addressError}
        helperText={addressError ? t.checkout.addressRequired : undefined}
        slotProps={{ htmlInput: { maxLength: 500 } }}
      />
      <TextField
        label={t.checkout.city}
        autoComplete="address-level1"
        required
        value={city}
        onChange={(event) => setCity(event.target.value)}
        error={cityError}
        helperText={cityError ? t.checkout.cityRequired : undefined}
        slotProps={{ htmlInput: { maxLength: 100 } }}
      />
      <Typography variant="body2" color="text.secondary">
        {t.checkout.cardNote}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button component={Link} to="/cart" size="large">
          {t.checkout.backToCart}
        </Button>
        <Button type="submit" variant="contained" size="large" disabled={submitting}>
          {submitting ? t.checkout.submitting : t.checkout.submit}
        </Button>
      </Stack>
    </Stack>
  )
}

// Sepet tarayıcı depolamasından okunmadan içerik çizilmesin (boş sepet sanılıp yönlendirilmesin).
function CheckoutPage() {
  const { ready } = useCart()
  return ready ? <CheckoutPageContent /> : <Loading />
}

export default CheckoutPage
