import { useCallback, useMemo } from 'react'
import { useLocation, useNavigate as useRouterNavigate, type NavigateOptions, type To } from 'react-router'
import { formatters } from '../utils/format.ts'
import en from './en.ts'
import { langFromPath, localizePath, stripLang, type Lang } from './paths.ts'
import tr, { type Messages } from './tr.ts'

export const MESSAGES: Record<Lang, Messages> = { tr, en }

export function useLang(): Lang {
  return langFromPath(useLocation().pathname)
}

export function useI18n() {
  const lang = useLang()
  return useMemo(
    () => ({
      lang,
      t: MESSAGES[lang],
      path: (to: string) => localizePath(to, lang),
      localized: <T extends string | null>(value: T, valueEn: string | null) => (lang === 'en' && valueEn ? valueEn : value),
      ...formatters(lang),
    }),
    [lang],
  )
}

export function localizeTo(to: To, lang: Lang): To {
  if (typeof to === 'string') return localizePath(to, lang)
  return to.pathname ? { ...to, pathname: localizePath(to.pathname, lang) } : to
}

export function useNavigate() {
  const lang = useLang()
  const navigate = useRouterNavigate()
  return useCallback(
    (to: To, options?: NavigateOptions) => navigate(localizeTo(to, lang), options),
    [navigate, lang],
  )
}

export function usePagePath() {
  return stripLang(useLocation().pathname)
}
