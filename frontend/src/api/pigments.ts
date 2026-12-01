import { apiFetch, type PagedResult } from './client.ts'

export type MatchLevel = 'SamePigment' | 'SameComposition' | 'Partial'

export type GuideApiPaint = {
  id: number
  brand: { name: string; slug: string }
  lineName: string
  code: string
  name: string
  pigments: string[]
  otherColorants: string | null
}

export type PaintMatch = {
  paint: GuideApiPaint
  level: MatchLevel
  sharedPigments: string[]
  missingPigments: string[]
  extraPigments: string[]
}

export type PaintMatches = { paint: GuideApiPaint; canMatch: boolean; matches: PaintMatch[] }

export function searchPaints(brand: string, search: string) {
  const params = new URLSearchParams({ brand, pageSize: '30' })
  if (search.trim()) params.set('search', search.trim())
  return apiFetch<PagedResult<GuideApiPaint>>(`/api/paints?${params}`)
}

export function getPaintMatches(paintId: number, brand: string | null) {
  const params = brand ? `?brand=${encodeURIComponent(brand)}` : ''
  return apiFetch<PaintMatches>(`/api/paints/${paintId}/matches${params}`)
}
