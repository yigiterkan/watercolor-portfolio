export type Lang = 'tr' | 'en'

export const LANGS: Lang[] = ['tr', 'en']

export function langFromPath(pathname: string): Lang {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'tr'
}

export function stripLang(pathname: string) {
  if (pathname === '/en') return '/'
  return pathname.startsWith('/en/') ? pathname.slice(3) : pathname
}

export function localizePath(path: string, lang: Lang) {
  if (lang === 'tr' || !path.startsWith('/')) return path
  const end = path.search(/[?#]/)
  const pathname = end === -1 ? path : path.slice(0, end)
  if (langFromPath(pathname) === 'en') return path
  return (pathname === '/' ? '/en' : `/en${pathname}`) + (end === -1 ? '' : path.slice(end))
}
