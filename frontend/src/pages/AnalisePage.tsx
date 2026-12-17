import { useEffect, useMemo, useState } from 'react'
import Plot from 'react-plotly.js'

import { api, type PredicaoRow, type SeriesRow } from '../api/client'
import { DataTable } from '../components/DataTable'
import { useCatalog } from '../hooks/useCatalog'

export function AnalisePage() {
  const { catalog, error: catalogError, loading } = useCatalog()
  const [municipioId, setMunicipioId] = useState<number | null>(null)
  const [culturaId, setCulturaId] = useState<number | null>(null)
  const [variavel, setVariavel] = useState('quantidade_produzida')
  const [modelo, setModelo] = useState<string>('')
  const [modelos, setModelos] = useState<string[]>([])
  const [historico, setHistorico] = useState<SeriesRow[]>([])
  const [predicoes, setPredicoes] = useState<PredicaoRow[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!catalog) {
      return
    }
    setMunicipioId((current) => current ?? catalog.municipios[0]?.id ?? null)
    setCulturaId((current) => current ?? catalog.culturas[0]?.id ?? null)
    setVariavel(catalog.target_variable)
  }, [catalog])

  useEffect(() => {
    if (municipioId === null || culturaId === null || !variavel) {
      return
    }
    const params = new URLSearchParams({
      municipio_id: String(municipioId),
      cultura_id: String(culturaId),
      variavel,
    })
    api
      .modelos(params)
      .then((payload) => {
        setModelos(payload.modelos)
        setModelo((current) =>
          payload.modelos.includes(current) ? current : (payload.modelos[0] ?? ''),
        )
        if (!payload.modelos.length) {
          setError('Nenhuma previsão disponível para a combinação selecionada.')
        } else {
          setError(null)
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao listar modelos'),
      )
  }, [municipioId, culturaId, variavel])

  useEffect(() => {
    if (municipioId === null || culturaId === null || !variavel || !modelo) {
      return
    }
    const base = {
      municipio_id: String(municipioId),
      cultura_id: String(culturaId),
      variavel,
    }
    Promise.all([
      api.series(new URLSearchParams(base)),
      api.predicoes(new URLSearchParams({ ...base, modelo })),
    ])
      .then(([seriesPayload, predPayload]) => {
        setHistorico(seriesPayload.rows)
        setPredicoes(predPayload.rows)
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Falha ao carregar série'),
      )
  }, [municipioId, culturaId, variavel, modelo])

  const figure = useMemo(() => {
    if (!catalog) {
      return null
    }
    const cutoff = catalog.train_cutoff_year
    const hist = historico.filter((row) => row.valor !== null)
    const real = predicoes.filter((row) => row.valor_real !== null)
    const previsto = predicoes.filter((row) => row.valor_previsto !== null)
    const modelLabel = catalog.model_labels[modelo] ?? modelo
    return {
      data: [
        {
          x: hist.map((row) => row.ano),
          y: hist.map((row) => row.valor),
          type: 'scatter' as const,
          mode: 'lines+markers' as const,
          name: 'Histórico (PAM)',
          line: { color: '#1f77b4', width: 2 },
        },
        {
          x: real.map((row) => row.ano),
          y: real.map((row) => row.valor_real),
          type: 'scatter' as const,
          mode: 'lines+markers' as const,
          name: 'Real (teste)',
          line: { color: '#2ca02c', width: 2, dash: 'dot' },
        },
        {
          x: previsto.map((row) => row.ano),
          y: previsto.map((row) => row.valor_previsto),
          type: 'scatter' as const,
          mode: 'lines+markers' as const,
          name: `Previsto (${modelLabel})`,
          line: { color: '#d62728', width: 2, dash: 'dash' },
        },
      ],
      layout: {
        title: { text: catalog.producao_variables[variavel] ?? variavel },
        xaxis: { title: { text: 'Ano' } },
        yaxis: { title: { text: catalog.producao_variables[variavel] ?? variavel } },
        hovermode: 'x unified' as const,
        legend: { orientation: 'h' as const, y: 1.12 },
        shapes: [
          {
            type: 'line' as const,
            x0: cutoff + 0.5,
            x1: cutoff + 0.5,
            y0: 0,
            y1: 1,
            yref: 'paper' as const,
            line: { dash: 'dash', color: '#888888' },
          },
        ],
        annotations: [
          {
            x: cutoff + 0.5,
            y: 1,
            yref: 'paper' as const,
            text: `Início do teste (${cutoff + 1})`,
            showarrow: false,
            yanchor: 'bottom' as const,
          },
        ],
        height: 520,
        margin: { t: 60 },
      },
    }
  }, [catalog, historico, predicoes, modelo, variavel])

  if (loading) {
    return <p>Carregando…</p>
  }
  if (catalogError) {
    return <p className="error">{catalogError}</p>
  }
  if (!catalog || !catalog.municipios.length || !catalog.culturas.length) {
    return (
      <p className="warning">
        Dados insuficientes. Execute os pipelines CP1–CP5 antes de usar esta tela.
      </p>
    )
  }

  const municipioNome =
    catalog.municipios.find((item) => item.id === municipioId)?.nome ?? ''
  const culturaNome =
    catalog.culturas.find((item) => item.id === culturaId)?.nome_display ?? ''

  return (
    <>
      <h2 className="page-title">Análise Municipal</h2>
      <p className="page-caption">
        Entenda como a produção evoluiu no município e compare com as estimativas dos
        modelos. Valores observados e previstos aparecem juntos no gráfico.
      </p>

      <div className="filters">
        <label>
          Município
          <select
            value={municipioId ?? ''}
            onChange={(event) => setMunicipioId(Number(event.target.value))}
          >
            {catalog.municipios.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Cultura
          <select
            value={culturaId ?? ''}
            onChange={(event) => setCulturaId(Number(event.target.value))}
          >
            {catalog.culturas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome_display}
              </option>
            ))}
          </select>
        </label>
        <label>
          Variável
          <select value={variavel} onChange={(event) => setVariavel(event.target.value)}>
            {Object.entries(catalog.producao_variables).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Modelo de predição
          <select value={modelo} onChange={(event) => setModelo(event.target.value)}>
            {modelos.map((item) => (
              <option key={item} value={item}>
                {catalog.model_labels[item] ?? item}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <p className="warning">{error}</p> : null}

      {!historico.length && !predicoes.length ? (
        <p className="warning">
          Não há dados históricos ou previsões para os filtros selecionados.
        </p>
      ) : (
        <>
          <h3>
            {municipioNome} — {culturaNome}
          </h3>
          {figure ? (
            <div className="panel">
              <Plot data={figure.data} layout={figure.layout} style={{ width: '100%' }} useResizeHandler />
            </div>
          ) : null}
          <div className="metrics">
            <div className="metric">
              <span>Anos históricos</span>
              <strong>{new Set(historico.map((row) => row.ano)).size}</strong>
            </div>
            <div className="metric">
              <span>Anos previstos</span>
              <strong>{new Set(predicoes.map((row) => row.ano)).size}</strong>
            </div>
            <div className="metric">
              <span>Treino até</span>
              <strong>{catalog.train_cutoff_year}</strong>
            </div>
          </div>
          <div className="panel">
            <h4>Histórico</h4>
            <DataTable rows={historico} />
            <h4>Previsões</h4>
            <DataTable rows={predicoes} />
          </div>
        </>
      )}
    </>
  )
}
