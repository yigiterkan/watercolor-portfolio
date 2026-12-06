import Chip from '@mui/material/Chip'
import type { OrderStatus } from '../api/orders.ts'
import { useI18n } from '../i18n/index.ts'

const COLORS: Record<OrderStatus, 'default' | 'info' | 'warning' | 'success' | 'error'> = {
  AwaitingPayment: 'warning',
  Pending: 'default',
  Confirmed: 'info',
  Shipped: 'warning',
  Delivered: 'success',
  Cancelled: 'error',
}

function OrderStatusChip({ status }: { status: OrderStatus }) {
  const { t } = useI18n()
  return (
    <Chip
      label={t.orderStatus[status] ?? status}
      color={COLORS[status] ?? 'default'}
      variant={status === 'AwaitingPayment' ? 'outlined' : 'filled'}
      size="small"
    />
  )
}

export default OrderStatusChip
