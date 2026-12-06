import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { getMyOrders, type Order } from '../api/orders.ts'
import Loading from '../components/Loading.tsx'
import OrderStatusChip from '../components/OrderStatusChip.tsx'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'

function OrdersPage() {
  const { t, formatDate, formatPrice, localized } = useI18n()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    getMyOrders()
      .then(setOrders)
      .catch(() => setError(true))
  }, [])

  if (error) return <Alert severity="error">{t.orders.loadError}</Alert>
  if (!orders) return <Loading />

  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        {t.orders.title}
      </Typography>
      {orders.length === 0 ? (
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography color="text.secondary">{t.orders.empty}</Typography>
          <Button component={Link} to="/" variant="contained">
            {t.common.browseGallery}
          </Button>
        </Stack>
      ) : (
        <Stack spacing={2} sx={{ maxWidth: 720 }}>
          {orders.map((order) => (
            <Card key={order.id} variant="outlined">
              <CardActionArea component={Link} to={`/orders/${order.id}`}>
                <CardContent>
                  <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="h6" component="h2">
                      {t.common.order(order.id)}
                    </Typography>
                    <OrderStatusChip status={order.status} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(order.createdAt)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 1 }}>
                    {order.items.map((item) => localized(item.title, item.titleEn)).join(', ')}
                  </Typography>
                  <Typography sx={{ mt: 1, fontWeight: 500 }}>{formatPrice(order.totalPrice)}</Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      )}
    </>
  )
}

export default OrdersPage
