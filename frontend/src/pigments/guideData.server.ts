import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { LANGS, localizePath } from '../i18n/paths.ts'
import {
  isExcludedFromGuide,
  isWhite,
  pigmentSlug,
  type GuideBrand,
  type GuidePaint,
  type GuidePigment,
  type GuideSource,
} from './guide.ts'

// Ön-render build sırasında çalışır ve veriyi API'ye değil doğrudan repodaki JSON dosyalarına dayandırır.
const DATA_DIR = process.env.PIGMENT_DATA_DIR ?? resolve(process.cwd(), '..', 'data', 'pigments')

type BrandFile = {
  brand: string
  slug: string
  line: string
  sourceUrl: string
  checkedAt: string
  paints: { code: string; name: string; pigments: string[]; otherColorants?: string[]; effect?: boolean }[]
}

type Guide = {
  brands: GuideBrand[]
  pigments: GuidePigment[]
  paints: GuidePaint[]
  sources: GuideSource[]
}

let cache: Guide | null = null

export function loadGuide(): Guide {
  if (cache) return cache

  const pigmentFile = JSON.parse(readFileSync(join(DATA_DIR, 'pigments.json'), 'utf8')) as {
    pigments: { code: string; nameEn: string | null }[]
  }
  const brandFiles = readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'pigments.json')
    .sort()
    .map((f) => JSON.parse(readFileSync(join(DATA_DIR, f), 'utf8')) as BrandFile)

  const paints: GuidePaint[] = brandFiles.flatMap((file) =>
    file.paints
      .filter((paint) => !isExcludedFromGuide(paint))
      .map((paint) => ({
        brandSlug: file.slug,
        brandName: file.brand,
        line: file.line,
        code: paint.code,
        name: paint.name,
        pigments: paint.pigments,
        otherColorants: paint.otherColorants ?? [],
      })),
  )

  const usage = new Map<string, number>()
  for (const paint of paints) for (const code of paint.pigments) usage.set(code, (usage.get(code) ?? 0) + 1)

  cache = {
    paints,
    brands: brandFiles
      .map((file) => ({
        slug: file.slug,
        name: file.brand,
        line: file.line,
        paintCount: paints.filter((p) => p.brandSlug === file.slug).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    pigments: pigmentFile.pigments
      .filter((p) => !isWhite(p.code) && (usage.get(p.code) ?? 0) > 0)
      .map((p) => ({ code: p.code, slug: pigmentSlug(p.code), nameEn: p.nameEn, paintCount: usage.get(p.code)! })),
    sources: brandFiles.map((f) => ({ brandName: f.brand, line: f.line, sourceUrl: f.sourceUrl, checkedAt: f.checkedAt })),
  }
  return cache
}

export function pigmentDetail(slug: string) {
  const guide = loadGuide()
  const pigment = guide.pigments.find((p) => p.slug === slug)
  if (!pigment) return null

  const containing = guide.paints.filter((p) => p.pigments.includes(pigment.code))
  const colored = (p: GuidePaint) => p.pigments.filter((c) => !isWhite(c))
  const byBrandThenName = (a: GuidePaint, b: GuidePaint) =>
    a.brandName.localeCompare(b.brandName) || a.name.localeCompare(b.name)

  const usedBrands = new Set(containing.map((p) => p.brandName))
  return {
    pigment,
    // Beyaz dışında yalnızca bu pigmenti içerenler: birbirlerinin "aynı pigment" karşılığı
    single: containing.filter((p) => colored(p).length === 1).sort(byBrandThenName),
    mixtures: containing.filter((p) => colored(p).length > 1).sort(byBrandThenName),
    sources: guide.sources.filter((s) => usedBrands.has(s.brandName)),
  }
}

export function guidePaths() {
  return ['/pigments', ...loadGuide().pigments.map((p) => `/pigments/${p.slug}`)]
}

export function prerenderPaths() {
  return guidePaths().flatMap((path) => LANGS.map((lang) => localizePath(path, lang)))
}
