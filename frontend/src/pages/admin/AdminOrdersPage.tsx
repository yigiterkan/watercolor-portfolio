import { Fragment, useEffect, useState } from 'react'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { getAdminOrders, updateOrderStatus, type AdminOrder } from '../../api/adminOrders.ts'
import type { PagedResult } from '../../api/client.ts'
import { ApiError } from '../../api/client.ts'
import type { OrderStatus } from '../../api/orders.ts'
import Loading from '../../components/Loading.tsx'
import OrderStatusChip from '../../components/OrderStatusChip.tsx'
import { ADMIN_ORDERS_CHANGED } from '../../components/AdminNotifications.tsx'
import { useI18n } from '../../i18n/index.ts'
import { canAdminCancel, nextOrderStatus, ORDER_STATUSES } from '../../utils/orderStatus.ts'
import { variantLabel } from '../../utils/variant.ts'

const COLUMN_COUNT = 7

type OrderRowProps = {
  order: AdminOrder
  updating: boolean
  onAdvance: (order: AdminOrder, next: OrderStatus) => void
  onCancel: (order: AdminOrder) => void
}

function OrderRow({ order, updating, onAdvance, onCancel }: OrderRowProps) {
  const { t, formatDate, formatPrice } = useI18n()
  const [open, setOpen] = useState(false)
  const next = nextOrderStatus(order.status)

  return (
    <Fragment>
      <TableRow sx={{ '& > *': { borderBottom: 'unset' } }}>
        <TableCell padding="checkbox">
          <IconButton
            size="small"
            aria-label={t.adminOrders.toggleDetails(order.id, open)}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell>#{order.id}</TableCell>
        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(order.createdAt)}</TableCell>
        <TableCell>
          <Typography variant="body2">{order.customerName}</Typography>
          <Typography variant="body2" color="text.secondary">
            {order.customerEmail}
          </Typography>
        </TableCell>
        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
          {formatPrice(order.totalPrice)}
        </TableCell>
        <TableCell>
          <OrderStatusChip status={order.status} />
        </TableCell>
        <TableCell align="right">
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            {canAdminCancel(order.status) && (
              <Button size="small" color="error" disabled={updating} onClick={() => onCancel(order)} sx={{ whiteSpace: 'nowrap' }}>
                {t.adminOrders.cancel}
              </Button>
            )}
            {next && (
              <Button
                size="small"
                variant="outlined"
                disabled={updating}
                onClick={() => onAdvance(order, next)}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {t.adminOrders.nextAction[next]}
              </Button>
            )}
          </Stack>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={COLUMN_COUNT} sx={{ py: 0 }}>
          <Collapse in={open} unmountOnExit>
            <Stack spacing={2} sx={{ py: 2, maxWidth: 560 }}>
              <Box>
                <Typography variant="subtitle2" component="h3" gutterBottom>
                  {t.adminOrders.items}
                </Typography>
                {order.items.map((item) => (
                  <Stack key={item.variantId} direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                      {item.title} — {variantLabel(t.variantTypes, item.variantType, item.widthCm, item.heightCm)} ({item.quantity} ×{' '}
                      {formatPrice(item.unitPrice)})
                    </Typography>
                    <Typography variant="body2" sx={{ flexShrink: 0 }}>
                      {formatPrice(item.unitPrice * item.quantity)}
                    </Typography>
                  </Stack>
                ))}
              </Box>
              <Box>
                <Typography variant="subtitle2" component="h3" gutterBottom>
                  {t.common.shippingAddress}
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                  {order.shippingAddress}
                </Typography>
                <Typography variant="body2">{order.shippingCity}</Typography>
              </Box>
            </Stack>
          </Collapse>
        </TableCell>
      </TableRow>
    </Fragment>
  )
}

function AdminOrdersPage() {
  const { t } = useI18n()
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [page, setPage] = useState(0) // TablePagination 0'dan, API 1'den sayar.
  const [pageSize, setPageSize] = useState(10)
  const [reloadKey, setReloadKey] = useState(0)

  const [data, setData] = useState<PagedResult<AdminOrder> | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false

    getAdminOrders({ status: status || undefined, page: page + 1, pageSize })
      .then((result) => {
        if (cancelled) return
        setData(result)
        setLoadError(false)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })

    return () => {
      cancelled = true
    }
  }, [status, page, pageSize, reloadKey])

  const [toCancel, setToCancel] = useState<AdminOrder | null>(null)

  // Yeni sipariş bildirimi gelince liste kendiliğinden yenilenir.
  useEffect(() => {
    const reload = () => setReloadKey((key) => key + 1)
    window.addEventListener(ADMIN_ORDERS_CHANGED, reload)
    return () => window.removeEventListener(ADMIN_ORDERS_CHANGED, reload)
  }, [])

  const handleAdvance = async (order: AdminOrder, next: OrderStatus) => {
    setActionError(null)
    setUpdatingId(order.id)
    try {
      await updateOrderStatus(order.id, next)
    } catch (err) {
      setActionError(
        err instanceof ApiError && err.status === 409
          ? t.adminOrders.conflict(order.id)
          : err instanceof ApiError && err.status === 502
            ? err.message
            : t.adminOrders.updateFailed(order.id),
      )
    }
    setUpdatingId(null)
    setReloadKey((key) => key + 1)
  }

  return (
    <Stack spacing={2}>
      <TextField
        select
        label={t.adminOrders.status}
        value={status}
        onChange={(event) => {
          setStatus(event.target.value as OrderStatus | '')
          setPage(0)
        }}
        size="small"
        sx={{ width: 220 }}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        <MenuItem value="">{t.common.all}</MenuItem>
        {ORDER_STATUSES.map((value) => (
          <MenuItem key={value} value={value}>
            {t.orderStatus[value]}
          </MenuItem>
        ))}
      </TextField>
      {actionError && (
        <Alert severity="error" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}
      {loadError ? (
        <Alert severity="error">{t.adminOrders.loadError}</Alert>
      ) : !data ? (
        <Loading />
      ) : data.totalCount === 0 ? (
        <Typography color="text.secondary">
          {status ? t.adminOrders.emptyForStatus : t.adminOrders.empty}
        </Typography>
      ) : (
        <Paper variant="outlined">
          <TableContainer>
            <Table size="small" aria-label={t.admin.orders}>
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox" />
                  <TableCell>{t.adminOrders.number}</TableCell>
                  <TableCell>{t.adminOrders.date}</TableCell>
                  <TableCell>{t.adminOrders.customer}</TableCell>
                  <TableCell align="right">{t.common.total}</TableCell>
                  <TableCell>{t.adminOrders.status}</TableCell>
                  <TableCell align="right">{t.common.actions}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    updating={updatingId === order.id}
                    onAdvance={handleAdvance}
                    onCancel={setToCancel}
                  />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={data.totalCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={pageSize}
            onRowsPerPageChange={(event) => {
              setPageSize(Number(event.target.value))
              setPage(0)
            }}
            rowsPerPageOptions={[10, 25, 50]}
            labelRowsPerPage={t.common.rowsPerPage}
            labelDisplayedRows={t.common.displayedRows}
          />
        </Paper>
      )}
      <Dialog open={toCancel !== null} onClose={() => setToCancel(null)}>
        <DialogTitle>{t.adminOrders.confirmTitle}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {toCancel && t.adminOrders.confirmText(toCancel.id, toCancel.status !== 'AwaitingPayment')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToCancel(null)}>{t.common.cancel}</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (toCancel) handleAdvance(toCancel, 'Cancelled')
              setToCancel(null)
            }}
          >
            {t.adminOrders.confirm}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

export default AdminOrdersPage
