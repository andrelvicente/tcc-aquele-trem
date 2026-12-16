import { useEffect, useState } from 'react'

import { api } from '../api/client'
import { DataTable } from '../components/DataTable'
import { GeoMap } from '../components/GeoMap'
import { useCatalog } from '../hooks/useCatalog'

type MapPayload = {
  geojson: GeoJSON.FeatureCollection
  legend: { color: string; label: string }[]
  municipio_count: number
  rows: Record<string, unknown>[]
}

export function MapaClustersPage() {
  const { catalog, error: catalogError, loading } = useCatalog()
  const [culturaSlug, setCulturaSlug] = useState('')
  const [algoritmo, setAlgoritmo] = useState('kmeans')
  const [runIds, setRunIds] = useState<string[]>([])
  const [runId, setRunId] = useState('')
  const [payload, setPayload] = useState<MapPayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!catalog) {
      return
    }
    setCulturaSlug((current) => current || catalog.culturas[0]?.slug || '')
    setAlgoritmo((current) => current || catalog.algoritmos[0]?.id || 'kmeans')
  }, [catalog])

  useEffect(() => {
    if (!culturaSlug || !algoritmo) {
      return
    }
    api
      .clusterRuns(new URLSearchParams({ cultura_slug: culturaSlug, algoritmo }))
      .then((result) => {
        setRunIds(result.run_ids)
        setRunId((current) =>
          result.run_ids.includes(current) ? current : (result.run_ids[0] ?? ''),
        )
        if (!result.run_ids.length) {
          setError('Nenhum resultado de clustering encontrado para os filtros selecionados.')
          setPayload(null)
        } else {
          setError(null)
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao listar execuções'),
      )
  }, [culturaSlug, algoritmo])

  useEffect(() => {
    if (!culturaSlug || !algoritmo || !runId) {
      return
    }
    api
      .clusterMap(
        new URLSearchParams({
          cultura_slug: culturaSlug,
          algoritmo,
          run_id: runId,
        }),
      )
      .then((result) => {
        setPayload(result)
        if (!result.municipio_count) {
          setError('Nenhum município clusterizado para os filtros selecionados.')
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao carregar mapa'),
      )
  }, [culturaSlug, algoritmo, runId])

  if (loading) {
    return <p>Carregando…</p>
  }
  if (catalogError) {
    return <p className="error">{catalogError}</p>
  }
  if (!catalog || !catalog.culturas.length) {
    return (
      <p className="warning">
        Nenhuma cultura encontrada. Execute os pipelines CP1–CP4 antes de usar o dashboard.
      </p>
    )
  }

  const palette = new Map((payload?.legend ?? []).map((item) => [item.label, item.color]))

  return (
    <>
      <h2 className="page-title">Dashboard</h2>
      <p className="page-caption">Mapa de Minas Gerais colorido por cluster agrícola.</p>

      <div className="filters">
        <label>
          Cultura
          <select value={culturaSlug} onChange={(event) => setCulturaSlug(event.target.value)}>
            {catalog.culturas.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.nome_display}
              </option>
            ))}
          </select>
        </label>
        <label>
          Algoritmo
          <select value={algoritmo} onChange={(event) => setAlgoritmo(event.target.value)}>
            {catalog.algoritmos.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Execução (run_id)
          <select value={runId} onChange={(event) => setRunId(event.target.value)}>
            {runIds.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <p className="warning">{error}</p> : null}

      {payload ? (
        <>
          <div className="metrics">
            <div className="metric">
              <span>Municípios clusterizados</span>
              <strong>{payload.municipio_count}</strong>
            </div>
          </div>
          <GeoMap
            geojson={payload.geojson}
            style={(feature) => {
              const clusterId = feature?.properties?.cluster_id
              const nome = feature?.properties?.cluster_nome as string | undefined
              const color =
                clusterId === null || clusterId === undefined
                  ? '#cccccc'
                  : (palette.get(nome ?? '') ?? '#cccccc')
              return {
                fillColor: color,
                color: '#444444',
                weight: 0.6,
                fillOpacity: clusterId === null || clusterId === undefined ? 0.35 : 0.65,
              }
            }}
            tooltipFields={[
              { field: 'municipio', alias: 'Município' },
              { field: 'cluster_nome', alias: 'Cluster' },
              { field: 'algoritmo', alias: 'Algoritmo' },
            ]}
          />
          <div className="legend">
            {payload.legend.map((item) => (
              <div className="legend-item" key={item.label}>
                <span className="swatch" style={{ background: item.color }} />
                {item.label}
              </div>
            ))}
          </div>
          <div className="panel">
            <h3>Dados do mapa</h3>
            <DataTable rows={payload.rows} />
          </div>
        </>
      ) : null}
    </>
  )
}
