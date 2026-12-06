import type { Lang } from '../i18n/paths.ts'

const LOCALES: Record<Lang, string> = { tr: 'tr-TR', en: 'en-US' }

function createFormatters(lang: Lang) {
  const price = new Intl.NumberFormat(LOCALES[lang], { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol' })
  const time = new Intl.DateTimeFormat(LOCALES[lang], { timeStyle: 'short' })
  const date = new Intl.DateTimeFormat(LOCALES[lang], { dateStyle: 'long', timeStyle: 'short' })
  return {
    formatPrice: (value: number) => price.format(value),
    formatDate: (iso: string) => date.format(new Date(iso)),
    formatTime: (iso: string) => time.format(new Date(iso)),
  }
}

export type Formatters = ReturnType<typeof createFormatters>

const FORMATTERS: Record<Lang, Formatters> = { tr: createFormatters('tr'), en: createFormatters('en') }

export function formatters(lang: Lang) {
  return FORMATTERS[lang]
}
