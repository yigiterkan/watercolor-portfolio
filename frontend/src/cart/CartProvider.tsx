import { useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { createLocalStore } from '../utils/localStore.ts'
import { useHydrated } from '../utils/useHydrated.ts'
import { CartContext, type CartContextValue, type CartItem } from './CartContext.ts'

// Sepet biçimi değiştiğinde anahtar da değişir; eski biçimdeki sepetler okunmaz.
const STORAGE_KEY = 'watercolor.cart.v2'

function parseCart(raw: string | null): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is CartItem =>
        Number.isInteger(item?.variantId) && Number.isInteger(item?.quantity) && item.quantity > 0,
    )
  } catch {
    return []
  }
}

const EMPTY: CartItem[] = []
const cartStore = createLocalStore<CartItem[]>(STORAGE_KEY, parseCart, EMPTY)

function updateCart(change: (current: CartItem[]) => CartItem[]) {
  cartStore.write(JSON.stringify(change(cartStore.getSnapshot())))
}

function CartProvider({ children }: { children: ReactNode }) {
  // Sepet yalnızca seçenek id'si ve adet tutar; fiyat ve stok her zaman API'den okunur.
  const items = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot)
  const ready = useHydrated()

  const value = useMemo<CartContextValue>(
    () => ({
      ready,
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      quantityOf: (variantId) => items.find((item) => item.variantId === variantId)?.quantity ?? 0,
      add: (variantId) =>
        updateCart((current) =>
          current.some((item) => item.variantId === variantId)
            ? current.map((item) =>
                item.variantId === variantId ? { ...item, quantity: item.quantity + 1 } : item,
              )
            : [...current, { variantId, quantity: 1 }],
        ),
      setQuantity: (variantId, quantity) =>
        updateCart((current) =>
          quantity <= 0
            ? current.filter((item) => item.variantId !== variantId)
            : current.map((item) => (item.variantId === variantId ? { ...item, quantity } : item)),
        ),
      remove: (variantId) => updateCart((current) => current.filter((item) => item.variantId !== variantId)),
      clear: () => updateCart(() => []),
    }),
    [ready, items],
  )

  return <CartContext value={value}>{children}</CartContext>
}

export default CartProvider
