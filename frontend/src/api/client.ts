export type Cultura = { id: number; slug: string; nome_display: string }
export type Municipio = { id: number; nome: string }

export type Catalog = {
  culturas: Cultura[]
  municipios: Municipio[]
  producao_variables: Record<string, string>
  target_variable: string
  model_labels: Record<string, string>
  algoritmos: { id: string; label: string }[]
  train_cutoff_year: number
}

export type HomePayload = {
  title: string
  subtitle: string
  pitch: string
  source_label: string
  period: string
  mg_municipios: number
  sudeste_municipios: number
  sudeste_registros: number
  culturas: number
  crop_names: string[]
  unit_of_analysis: string
  stack: { layer: string; technologies: string }[]
  architecture_notes: string[]
  reproduction_steps: string[]
  pages: { name: string; summary: string }[]
  demo_pages: string[]
  hypotheses: string[]
}

export type SeriesRow = { ano: number; valor: number | null }
export type PredicaoRow = {
  ano: number
  valor_real: number | null
  valor_previsto: number | null
}

export type ClusterTable = {
  rows: Record<string, unknown>[]
  summary: Record<string, unknown>[]
  cluster_count: number
  municipio_count: number
  silhouette: number | null
}

export type ChatStatus = {
  configured: boolean
  provider_label: string
  caption: string
}

export type ChatResponse = {
  answer: string
  sources: string[]
  intent: Record<string, unknown> | null
  facts: Record<string, unknown>[] | null
  modo: string
  sugestoes: string[]
  log_id: number | null
}

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}))
    const message =
      typeof detail === 'object' && detail && 'detail' in detail
        ? String((detail as { detail: unknown }).detail)
        : `HTTP ${response.status}`
    throw new Error(message)
  }
  return response.json() as Promise<T>
}

export const api = {
  home: () => getJson<HomePayload>('/api/home'),
  catalog: () => getJson<Catalog>('/api/catalog'),
  series: (params: URLSearchParams) =>
    getJson<{ rows: SeriesRow[] }>(`/api/series?${params}`),
  modelos: (params: URLSearchParams) =>
    getJson<{ modelos: string[] }>(`/api/predicoes/modelos?${params}`),
  predicoes: (params: URLSearchParams) =>
    getJson<{ rows: PredicaoRow[] }>(`/api/predicoes?${params}`),
  clusterRuns: (params: URLSearchParams) =>
    getJson<{ run_ids: string[] }>(`/api/clusters/runs?${params}`),
  clusterTable: (params: URLSearchParams) =>
    getJson<ClusterTable>(`/api/clusters/table?${params}`),
  clusterMap: (params: URLSearchParams) =>
    getJson<{
      geojson: GeoJSON.FeatureCollection
      legend: { color: string; label: string }[]
      municipio_count: number
      rows: Record<string, unknown>[]
    }>(`/api/clusters/map?${params}`),
  mapaAnos: (params: URLSearchParams) =>
    getJson<{ anos: number[] }>(`/api/mapa/anos?${params}`),
  mapa: (params: URLSearchParams) =>
    getJson<{
      visao: string
      geojson: GeoJSON.FeatureCollection
      legend: { slug: string; color: string; count: number }[]
      municipio_count: number
      total_mg: string | null
      breaks: number[]
      heat_colors: string[]
      rows: Record<string, unknown>[]
    }>(`/api/mapa?${params}`),
  chatStatus: () => getJson<ChatStatus>('/api/chat/status'),
  chatAsk: (body: { question: string; previous_intent: Record<string, unknown> | null }) =>
    getJson<ChatResponse>('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  chatFeedback: (body: { log_id: number; value: number }) =>
    getJson<{ status: string }>('/api/chat/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
}
