// localStorage'daki bir değeri useSyncExternalStore ile okunabilir hâle getirir.
// Ön-render HTML'i ile ilk tarayıcı render'ı aynı başlangıç değerini (serverValue) görür,
// ardından React gerçek değere geçer; böylece hydration uyuşmazlığı olmaz.
export function createLocalStore<T>(key: string, parse: (raw: string | null) => T, serverValue: T) {
  const listeners = new Set<() => void>()
  let memory: string | null = null // depolama kapalıysa sayfa açıkken burada tutulur
  let cachedRaw: string | null | undefined
  let cachedValue = serverValue

  const read = () => {
    try {
      return localStorage.getItem(key)
    } catch {
      return memory
    }
  }

  const notify = () => listeners.forEach((listener) => listener())

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) listener()
      }
      window.addEventListener('storage', onStorage)
      return () => {
        listeners.delete(listener)
        window.removeEventListener('storage', onStorage)
      }
    },
    getSnapshot(): T {
      const raw = read()
      if (raw !== cachedRaw) {
        cachedRaw = raw
        cachedValue = parse(raw)
      }
      return cachedValue
    },
    getServerSnapshot: () => serverValue,
    write(raw: string | null) {
      memory = raw
      try {
        if (raw === null) localStorage.removeItem(key)
        else localStorage.setItem(key, raw)
      } catch {
        // depolama kapalı
      }
      notify()
    },
  }
}
