import L from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import { GeoJSON, MapContainer, TileLayer, useMap } from 'react-leaflet'

import { MAP_BOUNDARY, MAP_SELECTED } from '../cartography/scales'

type StyleFn = (feature?: GeoJSON.Feature) => L.PathOptions

type Props = {
  geojson: GeoJSON.FeatureCollection
  style: StyleFn
  tooltipFields: { field: string; alias: string }[]
  /** Destaca o município selecionado com contorno Verde Cerrado. */
  selectedMunicipio?: string | null
  /** Clique no polígono atualiza o município destacado. */
  onSelectMunicipio?: (municipio: string) => void
}

function municipioName(feature?: GeoJSON.Feature | null): string {
  return String(feature?.properties?.municipio ?? '')
}

function namesMatch(a: string, b: string): boolean {
  return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0
}

function FitBounds({ geojson }: { geojson: GeoJSON.FeatureCollection }) {
  const map = useMap()

  useEffect(() => {
    if (!geojson.features.length) {
      return
    }
    const layer = L.geoJSON(geojson as GeoJSON.GeoJsonObject)
    const bounds = layer.getBounds()
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 8 })
    }
  }, [map, geojson])

  return null
}

/** Mapa base OSM silenciado (sem API key). Polígonos coropléticos são o protagonista. */
export function GeoMap({
  geojson,
  style,
  tooltipFields,
  selectedMunicipio,
  onSelectMunicipio,
}: Props) {
  const geoJsonRef = useRef<L.GeoJSON | null>(null)
  const styleRef = useRef(style)
  const selectedRef = useRef(selectedMunicipio)
  const onSelectRef = useRef(onSelectMunicipio)

  styleRef.current = style
  selectedRef.current = selectedMunicipio
  onSelectRef.current = onSelectMunicipio

  const dataKey = useMemo(() => JSON.stringify(geojson).slice(0, 96), [geojson])

  const pathStyle = (feature?: GeoJSON.Feature): L.PathOptions => {
    const base = styleRef.current(feature)
    const nome = municipioName(feature)
    const selected =
      selectedRef.current && namesMatch(nome, selectedRef.current)
    return {
      ...base,
      color: selected ? MAP_SELECTED : (base.color ?? MAP_BOUNDARY),
      weight: selected ? 2.2 : (base.weight ?? 0.5),
      opacity: 1,
    }
  }

  useEffect(() => {
    const layer = geoJsonRef.current
    if (!layer) {
      return
    }
    layer.eachLayer((child) => {
      const path = child as L.Path & { feature?: GeoJSON.Feature }
      if (path.feature) {
        path.setStyle(pathStyle(path.feature))
      }
    })
  }, [selectedMunicipio, dataKey])

  return (
    <div className="map-frame map-frame--quiet">
      <MapContainer
        key={dataKey}
        center={[-18.5, -44.5]}
        zoom={6}
        style={{ height: '100%', width: '100%', background: '#f5f7f4' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds geojson={geojson} />
        <GeoJSON
          ref={geoJsonRef}
          data={geojson}
          style={(feature) => pathStyle(feature)}
          onEachFeature={(feature, layer) => {
            const props = feature.properties ?? {}
            const nome = municipioName(feature)
            const lines = tooltipFields.map(
              (item) => `<strong>${item.alias}:</strong> ${String(props[item.field] ?? '—')}`,
            )
            layer.bindTooltip(lines.join('<br/>'), { sticky: true, className: 'map-tooltip' })

            layer.on({
              mouseover: (event) => {
                const target = event.target as L.Path
                const current = pathStyle(feature)
                target.setStyle({
                  ...current,
                  weight: Math.max(current.weight ?? 0.5, 1.8),
                  color: MAP_SELECTED,
                  fillOpacity: Math.min(0.95, (current.fillOpacity ?? 0.82) + 0.1),
                })
                target.bringToFront()
              },
              mouseout: (event) => {
                const group = geoJsonRef.current
                const target = event.target as L.Path
                if (group) {
                  group.resetStyle(target)
                  target.setStyle(pathStyle(feature))
                }
              },
              click: () => {
                if (nome) {
                  onSelectRef.current?.(nome)
                }
              },
            })
          }}
        />
      </MapContainer>
    </div>
  )
}
