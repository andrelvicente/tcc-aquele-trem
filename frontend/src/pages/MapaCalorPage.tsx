import { useEffect, useMemo, useState } from 'react'

import { api } from '../api/client'
import { DataTable } from '../components/DataTable'
import { GeoMap } from '../components/GeoMap'
import { useCatalog } from '../hooks/useCatalog'

type MapaPayload = Awaited<ReturnType<typeof api.mapa>>

const CULTURA_LABEL: Record<string, string> = {
  soja: 'Soja',
  milho: 'Milho',
  cana_de_acucar: 'Cana-de-açúcar',
  cafe_arabica: 'Café arábica',
  cafe_canephora: 'Café canephora',
}

function heatColor(value: number | null | undefined, breaks: number[], colors: string[]): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '#cccccc'
  }
  if (breaks.length < 2) {
    return colors[colors.length - 1] ?? '#bd0026'
  }
  for (let index = 0; index < breaks.length - 1; index += 1) {
    if (value <= breaks[index + 1]) {
      const colorIndex = Math.min(index, colors.length - 1)
      return colors[colorIndex] ?? '#bd0026'
    }
  }
  return colors[colors.length - 1] ?? '#bd0026'
}

export function MapaCalorPage() {
  const { catalog, error: catalogError, loading } = useCatalog()
  const [visao, setVisao] = useState<'predominante' | 'uma'>('predominante')
  const [culturaSlug, setCulturaSlug] = useState('')
  const [variavel, setVariavel] = useState('valor_producao')
  const [anos, setAnos] = useState<number[]>([])
  const [periodo, setPeriodo] = useState('todos')
  const [payload, setPayload] = useState<MapaPayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!catalog) {
      return
    }
    setCulturaSlug((current) => current || catalog.culturas[0]?.slug || '')
    setVariavel(visao === 'predominante' ? 'valor_producao' : 'quantidade_produzida')
  }, [catalog, visao])

  useEffect(() => {
    if (!catalog) {
      return
    }
    if (visao === 'uma' && !culturaSlug) {
      return
    }
    const params = new URLSearchParams({ visao })
    if (visao === 'uma') {
      params.set('cultura_slug', culturaSlug)
    }
    api
      .mapaAnos(params)
      .then((result) => {
        setAnos(result.anos)
        setPeriodo('todos')
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Não foi possível carregar o mapa de calor.'),
      )
  }, [catalog, visao, culturaSlug])

  useEffect(() => {
    if (!variavel) {
      return
    }
    if (visao === 'uma' && !culturaSlug) {
      return
    }
    const params = new URLSearchParams({ visao, variavel })
    if (visao === 'uma') {
      params.set('cultura_slug', culturaSlug)
    }
    if (periodo !== 'todos') {
      params.set('ano', periodo)
    }
    api
      .mapa(params)
      .then((result) => {
        setPayload(result)
        setError(null)
        if (!result.municipio_count) {
          setError('Nenhum município com dado para os filtros selecionados.')
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Não foi possível carregar o mapa de calor.'),
      )
  }, [visao, culturaSlug, variavel, periodo])

  const caption = useMemo(() => {
    if (visao === 'predominante') {
      return 'Municípios de Minas Gerais coloridos pela cultura de maior valor.'
    }
    return 'Municípios de Minas Gerais coloridos por uma medida da produção agrícola.'
  }, [visao])

  if (loading) {
    return <p>Carregando…</p>
  }
  if (catalogError) {
    return <p className="error">{catalogError}</p>
  }
  if (!catalog || !catalog.culturas.length) {
    return (
      <p className="warning">
        Nenhuma cultura encontrada. Execute os pipelines CP1–CP4 antes de usar o mapa.
      </p>
    )
  }

  const medidaLabel = catalog.producao_variables[variavel] ?? variavel

  return (
    <>
      <h2 className="page-title">Mapa de Calor</h2>
      <p className="page-caption">{caption}</p>

      <div className="filters">
        <label>
          Visão
          <select
            value={visao}
            onChange={(event) => setVisao(event.target.value as 'predominante' | 'uma')}
          >
            <option value="predominante">Cultura predominante</option>
            <option value="uma">Uma cultura</option>
          </select>
        </label>
        {visao === 'uma' ? (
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
        ) : null}
        <label>
          Medida
          <select value={variavel} onChange={(event) => setVariavel(event.target.value)}>
            {Object.entries(catalog.producao_variables).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Período
          <select value={periodo} onChange={(event) => setPeriodo(event.target.value)}>
            <option value="todos">Toda a base histórica</option>
            {anos.map((ano) => (
              <option key={ano} value={String(ano)}>
                {ano}
              </option>
            ))}
          </select>
        </label>
      </div>

      {variavel === 'rendimento_medio' && periodo === 'todos' ? (
        <p className="info">
          Rendimento do período, em kg/ha: produção total dividida pela área colhida.
        </p>
      ) : null}
      {error ? <p className="warning">{error}</p> : null}

      {payload ? (
        <>
          <div className="metrics">
            <div className="metric">
              <span>
                {visao === 'predominante'
                  ? 'Municípios com cultura predominante'
                  : 'Municípios com dado'}
              </span>
              <strong>{payload.municipio_count}</strong>
            </div>
            {payload.total_mg ? (
              <div className="metric">
                <span>Total em Minas Gerais</span>
                <strong>{payload.total_mg}</strong>
              </div>
            ) : null}
          </div>

          <GeoMap
            geojson={payload.geojson}
            style={(feature) => {
              if (visao === 'predominante') {
                const slug = feature?.properties?.cultura_slug as string | undefined
                const entry = payload.legend.find((item) => item.slug === slug)
                return {
                  fillColor: entry?.color ?? '#cccccc',
                  color: '#444444',
                  weight: 0.4,
                  fillOpacity: slug ? 0.75 : 0.35,
                }
              }
              const valor = feature?.properties?.valor as number | null | undefined
              return {
                fillColor: heatColor(valor, payload.breaks, payload.heat_colors),
                color: '#444444',
                weight: 0.4,
                fillOpacity: valor === null || valor === undefined ? 0.35 : 0.75,
              }
            }}
            tooltipFields={
              visao === 'predominante'
                ? [
                    { field: 'municipio', alias: 'Município' },
                    { field: 'cultura_exibicao', alias: 'Cultura' },
                    { field: 'valor_exibicao', alias: 'Valor' },
                  ]
                : [
                    { field: 'municipio', alias: 'Município' },
                    { field: 'valor_exibicao', alias: medidaLabel },
                  ]
            }
          />

          {visao === 'predominante' ? (
            <div className="legend">
              {payload.legend.map((item) => (
                <div className="legend-item" key={item.slug}>
                  <span className="swatch" style={{ background: item.color }} />
                  {CULTURA_LABEL[item.slug] ?? item.slug} — {item.count}
                </div>
              ))}
            </div>
          ) : null}

          <div className="panel">
            <h3>Dados do mapa</h3>
            <DataTable rows={payload.rows} />
          </div>
        </>
      ) : null}
    </>
  )
}
