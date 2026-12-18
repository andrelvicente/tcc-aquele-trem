import { useEffect, useMemo, useState } from 'react'

import { api } from '../api/client'
import { MapLegend } from '../cartography/MapLegend'
import {
  CATEGORICAL_CROPS,
  MAP_MISSING,
  SEQUENTIAL_CERRADO,
  colorForBreaks,
  cropColor,
  formatClassLabel,
  sampleScale,
} from '../cartography/scales'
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

export function MapaCalorPage() {
  const { catalog, error: catalogError, loading } = useCatalog()
  const [visao, setVisao] = useState<'predominante' | 'uma'>('predominante')
  const [culturaSlug, setCulturaSlug] = useState('')
  const [variavel, setVariavel] = useState('valor_producao')
  const [anos, setAnos] = useState<number[]>([])
  const [periodo, setPeriodo] = useState('todos')
  const [payload, setPayload] = useState<MapaPayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedMunicipio, setSelectedMunicipio] = useState<string | null>(null)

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
        setSelectedMunicipio(null)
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
      return 'Municípios de Minas Gerais coloridos pela cultura de maior valor (mapa coroplético).'
    }
    return 'Mapa coroplético municipal pela medida selecionada — Verde Cerrado institucional.'
  }, [visao])

  const heatColors = useMemo(() => {
    const classes = Math.min(7, Math.max(5, (payload?.breaks.length ?? 6) - 1 || 5))
    return sampleScale(SEQUENTIAL_CERRADO, classes)
  }, [payload?.breaks.length])

  const sequentialStops = useMemo(() => {
    if (!payload || payload.breaks.length < 2) {
      return []
    }
    const stops = []
    for (let i = 0; i < payload.breaks.length - 1; i += 1) {
      stops.push({
        color: heatColors[Math.min(i, heatColors.length - 1)]!,
        label: formatClassLabel(payload.breaks[i]!, payload.breaks[i + 1]!),
      })
    }
    return stops
  }, [payload, heatColors])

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
  const periodLabel =
    periodo === 'todos' ? 'Toda a base histórica (PAM/IBGE)' : `Ano ${periodo}`
  const method =
    payload && payload.breaks.length > 2
      ? 'Quebras por quantis (distribuição enviesada) ou intervalo linear'
      : 'Intervalo contínuo (mín–máx)'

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

      {variavel === 'rendimento_medio' && periodo === 'todos' ? (
        <p className="info">
          Rendimento do período, em kg/ha: produção total dividida pela área colhida. Não
          representa resolução de talhão.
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

          <div className="map-layout">
            <GeoMap
              geojson={payload.geojson}
              selectedMunicipio={selectedMunicipio}
              onSelectMunicipio={setSelectedMunicipio}
              style={(feature) => {
                if (visao === 'predominante') {
                  const slug = feature?.properties?.cultura_slug as string | undefined
                  const missing = !slug
                  return {
                    fillColor: missing ? MAP_MISSING : cropColor(slug),
                    color: '#CDD6CD',
                    weight: 0.4,
                    fillOpacity: missing ? 0.4 : 0.9,
                    className: missing ? 'map-poly-missing' : undefined,
                  }
                }
                const valor = feature?.properties?.valor as number | null | undefined
                const missing = valor === null || valor === undefined
                return {
                  fillColor: colorForBreaks(valor, payload.breaks, heatColors),
                  color: '#CDD6CD',
                  weight: 0.4,
                  fillOpacity: missing ? 0.4 : 0.9,
                  className: missing ? 'map-poly-missing' : undefined,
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
              <MapLegend
                indicator="Cultura predominante"
                unit={medidaLabel}
                period={periodLabel}
                method="Maior valor por município (café total excluído)"
                source="IBGE PAM · SIDRA 5457"
                stops={Object.entries(CATEGORICAL_CROPS).map(([slug, color]) => ({
                  color,
                  label: `${CULTURA_LABEL[slug] ?? slug}${
                    payload.legend.find((item) => item.slug === slug)
                      ? ` — ${payload.legend.find((item) => item.slug === slug)!.count} mun.`
                      : ''
                  }`,
                }))}
                classificationNote="Unidade espacial: município. Sem inferência de propriedade."
              />
            ) : (
              <MapLegend
                indicator={medidaLabel}
                unit={medidaLabel}
                period={periodLabel}
                method={method}
                source="IBGE PAM · SIDRA 5457"
                stops={sequentialStops}
                classificationNote="Escala sequencial Verde Cerrado (5–7 classes). Valores observados."
              />
            )}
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
