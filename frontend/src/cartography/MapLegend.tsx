import { MAP_MISSING, MAP_ZERO } from './scales'

export type LegendStop = {
  color: string
  label: string
  pattern?: 'solid' | 'hatch' | 'zero'
}

type Props = {
  indicator: string
  unit: string
  period: string
  method: string
  source: string
  stops: LegendStop[]
  estimateNote?: string | null
  classificationNote?: string | null
}

/** Legenda cartográfica completa — cor não é o único canal. */
export function MapLegend({
  indicator,
  unit,
  period,
  method,
  source,
  stops,
  estimateNote,
  classificationNote,
}: Props) {
  return (
    <aside className="map-legend panel" aria-label="Legenda do mapa">
      <p className="section-label">Legenda</p>
      <h3>{indicator}</h3>
      <dl className="map-legend-meta">
        <div>
          <dt>Unidade</dt>
          <dd>{unit}</dd>
        </div>
        <div>
          <dt>Período</dt>
          <dd>{period}</dd>
        </div>
        <div>
          <dt>Classificação</dt>
          <dd>{method}</dd>
        </div>
        <div>
          <dt>Fonte</dt>
          <dd>{source}</dd>
        </div>
      </dl>

      <ul className="map-legend-stops">
        {stops.map((stop) => (
          <li key={`${stop.color}-${stop.label}`}>
            <span
              className={
                stop.pattern === 'hatch'
                  ? 'swatch swatch-hatch'
                  : stop.pattern === 'zero'
                    ? 'swatch swatch-zero'
                    : 'swatch'
              }
              style={{ background: stop.pattern === 'hatch' ? MAP_MISSING : stop.color }}
              aria-hidden
            />
            <span>{stop.label}</span>
          </li>
        ))}
        <li>
          <span className="swatch swatch-hatch" style={{ background: MAP_MISSING }} aria-hidden />
          <span>Sem dado / ausente</span>
        </li>
        <li>
          <span className="swatch swatch-zero" style={{ background: MAP_ZERO }} aria-hidden />
          <span>Zero observado</span>
        </li>
      </ul>

      {classificationNote ? <p className="source-line">{classificationNote}</p> : null}
      {estimateNote ? <p className="info">{estimateNote}</p> : null}
    </aside>
  )
}
