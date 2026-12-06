import { langFromPath, LANGS, localizePath, stripLang } from '../i18n/paths.ts'

// Tam adres gerektiren etiketler (canonical, site haritası) için alan adı: VITE_SITE_URL, ör. https://ornek.com
const SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')

export function seoLinks(pathname: string) {
  if (!SITE_URL) return []
  pathname = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  const page = stripLang(pathname)
  const url = (lang: 'tr' | 'en') => `${SITE_URL}${localizePath(page, lang)}`
  return [
    { tagName: 'link' as const, rel: 'canonical', href: url(langFromPath(pathname)) },
    ...LANGS.map((lang) => ({ tagName: 'link' as const, rel: 'alternate', hrefLang: lang, href: url(lang) })),
    { tagName: 'link' as const, rel: 'alternate', hrefLang: 'x-default', href: url('tr') },
  ]
}
