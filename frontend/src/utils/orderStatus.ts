import type { OrderStatus } from '../api/orders.ts'

// Filtre listesi için tüm durumlar
export const ORDER_STATUSES: OrderStatus[] = ['AwaitingPayment', 'Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']

const FLOW: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered']

// Backend'deki kuralın aynısı: sipariş yalnızca sıradaki adıma ilerler (ödeme bekleyen sipariş ödemeyle); iptal kargodan önce mümkündür.
export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  const index = FLOW.indexOf(status)
  return index === -1 ? null : (FLOW[index + 1] ?? null)
}

export function canAdminCancel(status: OrderStatus) {
  return status === 'AwaitingPayment' || status === 'Pending' || status === 'Confirmed'
}

export function canCustomerCancel(status: OrderStatus) {
  return status === 'AwaitingPayment' || status === 'Pending'
}
