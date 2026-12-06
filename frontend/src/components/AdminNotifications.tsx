import { useEffect, useState } from 'react'
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { loadSession } from '../auth/storage.ts'
import { useI18n } from '../i18n/index.ts'
import { Link } from '../i18n/navigation.tsx'

export const ADMIN_ORDERS_CHANGED = 'admin:orders-changed'

type OrderNotification = { orderId: number; customerName: string; totalPrice: number; itemCount: number }
type Message = { key: number; kind: 'created' | 'cancelled'; order: OrderNotification }

// Yalnızca admin oturumunda bağlanır; yeni ya da iptal edilen siparişte bildirim gösterir.
function AdminNotifications() {
  const { t, formatPrice } = useI18n()
  const [message, setMessage] = useState<Message | null>(null)

  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/admin', { accessTokenFactory: () => loadSession()?.token ?? '' })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build()

    const show = (kind: Message['kind'], order: OrderNotification) => {
      setMessage({ key: Date.now(), kind, order })
      window.dispatchEvent(new Event(ADMIN_ORDERS_CHANGED))
    }
    connection.on('OrderCreated', (n: OrderNotification) => show('created', n))
    connection.on('OrderCancelled', (n: OrderNotification) => show('cancelled', n))

    // Bağlantı kurulamazsa site çalışmaya devam eder; yalnızca anlık bildirim gelmez.
    connection.start().catch(() => {})
    return () => {
      connection.stop()
    }
  }, [])

  return (
    <Snackbar
      key={message?.key}
      open={message !== null}
      autoHideDuration={8000}
      onClose={(_, reason) => reason !== 'clickaway' && setMessage(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert
        severity={message?.kind === 'cancelled' ? 'warning' : 'info'}
        variant="filled"
        onClose={() => setMessage(null)}
        action={
          <Button component={Link} to="/admin/orders" color="inherit" size="small" onClick={() => setMessage(null)}>
            {t.admin.view}
          </Button>
        }
      >
        {message &&
          (message.kind === 'created'
            ? t.admin.notifyCreated(message.order.orderId, message.order.customerName, formatPrice(message.order.totalPrice))
            : t.admin.notifyCancelled(message.order.orderId))}
      </Alert>
    </Snackbar>
  )
}

export default AdminNotifications
