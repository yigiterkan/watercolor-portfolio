// Pigment rehberinin build sırasında da tarayıcıda da kullanılan tipleri ve yardımcıları.

export type GuideBrand = { slug: string; name: string; line: string; paintCount: number }

export type GuidePigment = { code: string; slug: string; nameEn: string | null; paintCount: number }

export type GuidePaint = {
  brandSlug: string
  brandName: string
  line: string
  code: string
  name: string
  pigments: string[]
  otherColorants: string[]
}

export type GuideSource = { brandName: string; line: string; sourceUrl: string; checkedAt: string }

export const isWhite = (code: string) => code.startsWith('PW')

// Backend'deki PaintEntry.IsExcludedFromGuide ile aynı kural: beyaz ve sim boyalar rehberde yok.
export function isExcludedFromGuide(paint: { pigments: string[]; effect?: boolean }) {
  return (
    paint.effect === true ||
    paint.pigments.includes('PW20') ||
    (paint.pigments.length > 0 && paint.pigments.every(isWhite))
  )
}

export const pigmentSlug = (code: string) => code.toLowerCase().replace(':', '-')

// Kullanıcının yazdığı "pr 254", "P.B.15:3" gibi girdileri "PR254", "PB15:3" biçimine getirir.
export function normalizePigmentCode(input: string): string | null {
  const compact = input.replace(/[\s.]/g, '')
  const match = /^([PBN])(BK|BR|[ROYGBVWM])(\d{1,3})(?::(\d))?$/i.exec(compact)
  if (!match) return null
  const [, prefix, group, number, suffix] = match
  const normalizedGroup = group.length === 2 ? group[0].toUpperCase() + group[1].toLowerCase() : group.toUpperCase()
  return `${prefix.toUpperCase()}${normalizedGroup}${Number(number)}${suffix ? `:${suffix}` : ''}`
}

const FAMILIES: [prefix: string, label: string][] = [
  ['PY', 'Sarılar'],
  ['PO', 'Turuncular'],
  ['PR', 'Kırmızılar'],
  ['PV', 'Morlar'],
  ['PB', 'Maviler'],
  ['PG', 'Yeşiller'],
  ['PBr', 'Kahverengiler'],
  ['PBk', 'Siyahlar'],
]

export function pigmentFamily(code: string): string {
  const prefix = /^[A-Z][A-Za-z]*?(?=\d)/.exec(code)?.[0] ?? ''
  return FAMILIES.find(([p]) => p === prefix)?.[1] ?? 'Diğer boyar maddeler'
}

export const FAMILY_ORDER = [...FAMILIES.map(([, label]) => label), 'Diğer boyar maddeler']

// Winsor & Newton ve QoR'da kod, renk adından üretildi (kaynakta numara yok); ekranda yalnızca gerçek numaralar gösterilir.
export function displayCode(name: string, code: string): string | null {
  const fromName = name
    .normalize('NFKD')
    .replace(/[^ -~]/g, '') // veriyi üreten betikle aynı: ASCII dışı karakterler atılır
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return code === fromName ? null : code
}
