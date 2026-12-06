import { useEffect, useRef, useState } from 'react'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import MuiLink from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useLocation, useParams, useSearchParams } from 'react-router'
import { ApiError } from '../api/client.ts'
import { cancelOrder, getOrder, startPayment, type Order } from '../api/orders.ts'
import Loading from '../components/Loading.tsx'
import OrderStatusChip from '../components/OrderStatusChip.tsx'
import { useI18n, useNavigate } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'
import { canCustomerCancel } from '../utils/orderStatus.ts'
import { variantLabel } from '../utils/variant.ts'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'notFound' }
  | { status: 'loaded'; order: Order }

function OrderDetail({ id }: { id: number }) {
  const { t, formatDate, formatPrice, formatTime, localized } = useI18n()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Ödeme sağlayıcısından dönüşte ?payment=success|failed gelir; yeni siparişte ödeme otomatik başlar.
  const [arrival] = useState(() => ({
    startPayment: (location.state as { startPayment?: boolean } | null)?.startPayment === true,
    payment: searchParams.get('payment'),
  }))
  const paymentStarted = useRef(false)
  const [paying, setPaying] = useState(arrival.startPayment)
  const [payError, setPayError] = useState<{ message: string | null } | null>(null)
  const [state, setState] = useState<State>(
    Number.isInteger(id) ? { status: 'loading' } : { status: 'notFound' },
  )
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelResult, setCancelResult] = useState<{ ok: boolean; message: string } | null>(null)

  // Mesajlar bir kez gösterilsin; sayfa yenilenince tekrar çıkmasın ya da ödeme yeniden başlamasın.
  useEffect(() => {
    if (arrival.startPayment || arrival.payment) navigate(location.pathname, { replace: true, state: null })
  }, [arrival, navigate, location.pathname])

  const redirectToPayment = (orderId: number) =>
    startPayment(orderId)
      .then(({ paymentPageUrl }) => window.location.assign(paymentPageUrl))
      .catch((err) => {
        setPayError({ message: err instanceof ApiError && err.status === 409 ? err.message : null })
        setPaying(false)
      })

  useEffect(() => {
    if (state.status !== 'loaded' || !arrival.startPayment || paymentStarted.current) return
    paymentStarted.current = true
    if (state.order.status === 'AwaitingPayment') redirectToPayment(state.order.id)
  }, [state, arrival])

  useEffect(() => {
    if (!Number.isInteger(id)) return

    getOrder(id)
      .then((order) => setState(order ? { status: 'loaded', order } : { status: 'notFound' }))
      .catch(() => setState({ status: 'error' }))
  }, [id])

  if (state.status === 'loading') return <Loading />
  if (state.status === 'error') {
    return <Alert severity="error">{t.orderDetail.loadError}</Alert>
  }
  if (state.status === 'notFound') return <Alert severity="warning">{t.orderDetail.notFound}</Alert>

  const { order } = state

  const handleCancel = async () => {
    setCancelling(true)
    try {
      setState({ status: 'loaded', order: await cancelOrder(order.id) })
      setCancelResult({ ok: true, message: t.orderDetail.cancelled })
    } catch (err) {
      setCancelResult({
        ok: false,
        message: err instanceof ApiError && err.status === 409 ? err.message : t.orderDetail.cancelFailed,
      })
    }
    setCancelling(false)
    setConfirmCancel(false)
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 720 }}>
      {arrival.payment === 'success' && order.status !== 'AwaitingPayment' && order.status !== 'Cancelled' && !cancelResult && (
        <Alert severity="success">{t.orderDetail.paid}</Alert>
      )}
      {arrival.payment === 'failed' && order.status === 'AwaitingPayment' && !payError && (
        <Alert severity="error">{t.orderDetail.paymentFailed}</Alert>
      )}
      {order.status === 'AwaitingPayment' &&
        (paying ? (
          <Alert severity="info" icon={<CircularProgress size={20} />}>
            {t.orderDetail.redirecting}
          </Alert>
        ) : (
          <Alert
            severity="warning"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setPaying(true)
                  setPayError(null)
                  redirectToPayment(order.id)
                }}
              >
                {t.orderDetail.completePayment}
              </Button>
            }
          >
            {payError
              ? (payError.message ?? t.orderDetail.paymentPageFailed)
              : t.orderDetail.awaitingPayment(order.paymentExpiresAt ? formatTime(order.paymentExpiresAt) : null)}
          </Alert>
        ))}
      {cancelResult && <Alert severity={cancelResult.ok ? 'success' : 'error'}>{cancelResult.message}</Alert>}
      <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h4" component="h1">
          {t.common.order(order.id)}
        </Typography>
        <Typography color="text.secondary">{formatDate(order.createdAt)}</Typography>
        <OrderStatusChip status={order.status} />
      </Stack>
      <Paper variant="outlined" sx={{ px: 2 }}>
        <Stack divider={<Divider />}>
          {order.items.map((item) => (
            <Stack
              key={item.variantId}
              direction="row"
              spacing={2}
              sx={{ py: 1.5, justifyContent: 'space-between' }}
            >
              <Stack sx={{ minWidth: 0 }}>
                <MuiLink
                  component={Link}
                  to={`/artworks/${item.artworkId}`}
                  underline="hover"
                  color="inherit"
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  {localized(item.title, item.titleEn)}
                </MuiLink>
                <Typography variant="body2" color="text.secondary">
                  {variantLabel(t.variantTypes, item.variantType, item.widthCm, item.heightCm)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.quantity} × {formatPrice(item.unitPrice)}
                </Typography>
              </Stack>
              <Typography sx={{ flexShrink: 0 }}>{formatPrice(item.unitPrice * item.quantity)}</Typography>
            </Stack>
          ))}
          <Stack direction="row" sx={{ py: 1.5, justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 500 }}>{t.common.total}</Typography>
            <Typography sx={{ fontWeight: 500 }}>{formatPrice(order.totalPrice)}</Typography>
          </Stack>
        </Stack>
      </Paper>
      <Stack spacing={0.5}>
        <Typography variant="subtitle2" component="h2">
          {t.common.shippingAddress}
        </Typography>
        <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{order.shippingAddress}</Typography>
        <Typography>{order.shippingCity}</Typography>
      </Stack>
      {canCustomerCancel(order.status) && !(paying && order.status === 'AwaitingPayment') && (
        <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
          <Button color="error" variant="outlined" onClick={() => setConfirmCancel(true)}>
            {t.orderDetail.cancel}
          </Button>
        </Stack>
      )}
      <Dialog open={confirmCancel} onClose={() => !cancelling && setConfirmCancel(false)}>
        <DialogTitle>{t.orderDetail.confirmTitle}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t.orderDetail.confirmText(order.id, order.status === 'Pending')}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmCancel(false)} disabled={cancelling}>
            {t.common.cancel}
          </Button>
          <Button onClick={handleCancel} color="error" variant="contained" disabled={cancelling}>
            {cancelling ? t.orderDetail.cancelling : t.orderDetail.cancel}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

function OrderDetailPage() {
  const { t } = useI18n()
  const { id } = useParams()

  return (
    <>
      <Button component={Link} to="/orders" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        {t.orders.title}
      </Button>
      <OrderDetail key={id} id={Number(id)} />
    </>
  )
}

export default OrderDetailPage
