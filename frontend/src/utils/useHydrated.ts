import { useSyncExternalStore } from 'react'

const noop = () => () => {}

// Ön-render edilmiş bir sayfanın ilk (hydration) render'ında false, sonrasında true.
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
}
