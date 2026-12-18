import { useEffect, useMemo, useState } from 'react'

import { api } from '../api/client'
import { MapLegend } from '../cartography/MapLegend'
import { MAP_MISSING, clusterColor } from '../cartography/scales'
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
  const [selectedMunicipio, setSelectedMunicipio] = useState<string | null>(null)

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
        setSelectedMunicipio(null)
        if (!result.municipio_count) {
          setError('Nenhum município clusterizado para os filtros selecionados.')
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao carregar mapa'),
      )
  }, [culturaSlug, algoritmo, runId])

  const brandLegend = useMemo(() => {
    if (!payload) {
      return []
    }
    return payload.legend.map((item, index) => ({
      ...item,
      color: clusterColor(index),
    }))
  }, [payload])

  const palette = useMemo(
    () => new Map(brandLegend.map((item) => [item.label, item.color])),
    [brandLegend],
  )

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

  const culturaNome =
    catalog.culturas.find((item) => item.slug === culturaSlug)?.nome_display ?? culturaSlug
  const algoNome =
    catalog.algoritmos.find((item) => item.id === algoritmo)?.label ?? algoritmo

  return (
    <>
      <h2 className="page-title">Dashboard</h2>
      <p className="page-caption">
        Mapa coroplético de agrupamentos produtivos — escala categórica institucional.
      </p>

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
        {payload && payload.rows.length ? (
          <label>
            Destacar município
            <select
              value={selectedMunicipio ?? ''}
              onChange={(event) => setSelectedMunicipio(event.target.value || null)}
            >
              <option value="">Nenhum</option>
              {payload.rows.map((row) => {
                const nome = String(row.municipio ?? '')
                return (
                  <option key={nome} value={nome}>
                    {nome}
                  </option>
                )
              })}
            </select>
          </label>
        ) : null}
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
          <div className="map-layout">
            <GeoMap
              geojson={payload.geojson}
              selectedMunicipio={selectedMunicipio}
              onSelectMunicipio={setSelectedMunicipio}
              style={(feature) => {
                const clusterId = feature?.properties?.cluster_id
                const nome = feature?.properties?.cluster_nome as string | undefined
                const missing = clusterId === null || clusterId === undefined
                const color = missing ? MAP_MISSING : (palette.get(nome ?? '') ?? MAP_MISSING)
                return {
                  fillColor: color,
                  color: '#CDD6CD',
                  weight: 0.4,
                  fillOpacity: missing ? 0.4 : 0.9,
                  className: missing ? 'map-poly-missing' : undefined,
                }
              }}
              tooltipFields={[
                { field: 'municipio', alias: 'Município' },
                { field: 'cluster_nome', alias: 'Cluster' },
                { field: 'algoritmo', alias: 'Algoritmo' },
              ]}
            />
            <MapLegend
              indicator={`Agrupamento — ${culturaNome}`}
              unit="Categoria de cluster"
              period={`Execução ${runId.slice(0, 8)}…`}
              method={`${algoNome} · classes categóricas institucionais`}
              source="Resultados de clustering (PAM/IBGE)"
              stops={brandLegend.map((item) => ({ color: item.color, label: item.label }))}
              classificationNote="Cada cor é uma categoria nominal. Não implica ordem de magnitude."
            />
          </div>
          <div className="panel">
            <h3>Tabela (alternativa à cor)</h3>
            <DataTable rows={payload.rows} />
          </div>
        </>
      ) : null}
    </>
  )
}
