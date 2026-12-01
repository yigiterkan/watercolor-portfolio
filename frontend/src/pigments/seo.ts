// Tam adres gerektiren etiketler (canonical, site haritası) için alan adı: VITE_SITE_URL, ör. https://ornek.com
const SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')

export function canonical(path: string) {
  return SITE_URL ? [{ tagName: 'link' as const, rel: 'canonical', href: `${SITE_URL}${path}` }] : []
}
