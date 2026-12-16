import { useEffect, useState } from 'react'

import { api, type ClusterTable } from '../api/client'
import { DataTable } from '../components/DataTable'
import { useCatalog } from '../hooks/useCatalog'

export function ClustersPage() {
  const { catalog, error: catalogError, loading } = useCatalog()
  const [culturaSlug, setCulturaSlug] = useState('')
  const [algoritmo, setAlgoritmo] = useState('kmeans')
  const [runIds, setRunIds] = useState<string[]>([])
  const [runId, setRunId] = useState('')
  const [table, setTable] = useState<ClusterTable | null>(null)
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
    const params = new URLSearchParams({ cultura_slug: culturaSlug, algoritmo })
    api
      .clusterRuns(params)
      .then((payload) => {
        setRunIds(payload.run_ids)
        setRunId((current) =>
          payload.run_ids.includes(current) ? current : (payload.run_ids[0] ?? ''),
        )
        if (!payload.run_ids.length) {
          setError('Nenhum resultado de clustering encontrado.')
          setTable(null)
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
    const params = new URLSearchParams({
      cultura_slug: culturaSlug,
      algoritmo,
      run_id: runId,
    })
    api
      .clusterTable(params)
      .then((payload) => {
        setTable(payload)
        if (!payload.rows.length) {
          setError('Nenhum dado de cluster para os filtros selecionados.')
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao carregar clusters'),
      )
  }, [culturaSlug, algoritmo, runId])

  if (loading) {
    return <p>Carregando…</p>
  }
  if (catalogError) {
    return <p className="error">{catalogError}</p>
  }
  if (!catalog || !catalog.culturas.length) {
    return <p className="warning">Nenhuma cultura encontrada. Execute os pipelines CP1–CP4.</p>
  }

  return (
    <>
      <h2 className="page-title">Clusters</h2>
      <p className="page-caption">
        Tabela de municípios agrupados por perfil agrícola e features de ML.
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
      </div>

      {error ? <p className="warning">{error}</p> : null}

      {table ? (
        <>
          <div className="metrics">
            <div className="metric">
              <span>Municípios</span>
              <strong>{table.municipio_count}</strong>
            </div>
            <div className="metric">
              <span>Clusters distintos</span>
              <strong>{table.cluster_count}</strong>
            </div>
            <div className="metric">
              <span>Silhouette (CP4)</span>
              <strong>
                {table.silhouette === null ? 'N/D' : table.silhouette.toFixed(3)}
              </strong>
            </div>
          </div>
          <div className="panel">
            <DataTable rows={table.rows} />
          </div>
          <div className="panel">
            <h3>Resumo por cluster</h3>
            <DataTable rows={table.summary} />
          </div>
        </>
      ) : null}
    </>
  )
}
