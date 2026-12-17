/**
 * Sistema cartográfico Aquele Trem — Cerrado editorial / Terra e Evidência.
 * O mapa é a informação, não a decoração.
 */

/** Escala sequencial institucional — Verde Cerrado (produção / território). */
export const SEQUENTIAL_CERRADO = [
  '#E8EFE5', // 100
  '#D0DFC9', // 200
  '#A9C29E', // 300
  '#7FA77C', // 400
  '#527B59', // 500
  '#356747', // 600
  '#21483B', // 700
] as const

/** Escala divergente — Terra e vegetação (crescimento / anomalia). */
export const DIVERGING_SOIL_CROP = [
  '#873E29',
  '#B75B39',
  '#D7A18C',
  '#E8EDE7',
  '#A9C29E',
  '#527B59',
  '#21483B',
] as const

/** Azul das águas — precipitação (futuro). */
export const SEQUENTIAL_RAINFALL = [
  '#E8F0F4',
  '#C5D9E3',
  '#8FB4C6',
  '#5A8BA3',
  '#416D80',
  '#2F5363',
  '#1E3A46',
] as const

/** Terra mineira — temperatura (futuro). */
export const SEQUENTIAL_TEMPERATURE = [
  '#F6EBE6',
  '#E8C7B8',
  '#D7A18C',
  '#B75B39',
  '#9A4A2E',
  '#873E29',
  '#5C2A1C',
] as const

/** Ouro do campo — mercado e preços (futuro). */
export const SEQUENTIAL_MARKET = [
  '#F7F1E4',
  '#EAD9B3',
  '#D4B56A',
  '#B8923A',
  '#946719',
  '#735110',
  '#52390B',
] as const

/** Categorias para agrupamentos (sem arco-íris). */
export const CATEGORICAL_CLUSTERS = [
  '#21483B',
  '#B75B39',
  '#527B59',
  '#416D80',
  '#946719',
  '#7FA77C',
  '#873E29',
  '#356747',
  '#A9C29E',
  '#5A8BA3',
] as const

/** Culturas na visão predominante. */
export const CATEGORICAL_CROPS: Record<string, string> = {
  soja: '#527B59',
  milho: '#946719',
  cana_de_acucar: '#B75B39',
  cafe_arabica: '#873E29',
  cafe_canephora: '#416D80',
}

export const MAP_MISSING = '#9AA69E'
export const MAP_ZERO = '#E8EDE7'
export const MAP_OUTSIDE = '#F5F7F4'
export const MAP_BOUNDARY = '#CDD6CD'
export const MAP_SELECTED = '#21483B'
export const MAP_ESTIMATE_STROKE = '#B75B39'

export type DomainScale = 'production' | 'rainfall' | 'temperature' | 'market' | 'diverging'

export function scaleForDomain(domain: DomainScale): readonly string[] {
  switch (domain) {
    case 'rainfall':
      return SEQUENTIAL_RAINFALL
    case 'temperature':
      return SEQUENTIAL_TEMPERATURE
    case 'market':
      return SEQUENTIAL_MARKET
    case 'diverging':
      return DIVERGING_SOIL_CROP
    default:
      return SEQUENTIAL_CERRADO
  }
}

/** Pick n stops from a 7-stop scale (5–7 classes). */
export function sampleScale(scale: readonly string[], classes: number): string[] {
  const n = Math.min(7, Math.max(5, classes))
  if (n >= scale.length) {
    return [...scale]
  }
  const result: string[] = []
  for (let i = 0; i < n; i += 1) {
    const index = Math.round((i * (scale.length - 1)) / (n - 1))
    result.push(scale[index]!)
  }
  return result
}

export function colorForBreaks(
  value: number | null | undefined,
  breaks: number[],
  colors: readonly string[],
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return MAP_MISSING
  }
  if (value === 0) {
    return MAP_ZERO
  }
  if (breaks.length < 2) {
    return colors[colors.length - 1] ?? SEQUENTIAL_CERRADO[6]
  }
  for (let index = 0; index < breaks.length - 1; index += 1) {
    if (value <= breaks[index + 1]!) {
      return colors[Math.min(index, colors.length - 1)] ?? MAP_MISSING
    }
  }
  return colors[colors.length - 1] ?? SEQUENTIAL_CERRADO[6]
}

export function clusterColor(index: number): string {
  return CATEGORICAL_CLUSTERS[index % CATEGORICAL_CLUSTERS.length]!
}

export function cropColor(slug: string | null | undefined): string {
  if (!slug) {
    return MAP_MISSING
  }
  return CATEGORICAL_CROPS[slug] ?? MAP_MISSING
}

export function formatClassLabel(lower: number, upper: number): string {
  const fmt = (n: number) =>
    n.toLocaleString('pt-BR', { maximumFractionDigits: n >= 100 ? 0 : 2 })
  return `${fmt(lower)} – ${fmt(upper)}`
}
