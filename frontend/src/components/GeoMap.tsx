import L from 'leaflet'
import { useMemo } from 'react'
import { GeoJSON, MapContainer, TileLayer } from 'react-leaflet'

import { MAP_BOUNDARY, MAP_SELECTED } from '../cartography/scales'

type StyleFn = (feature?: GeoJSON.Feature) => L.PathOptions

type Props = {
  geojson: GeoJSON.FeatureCollection
  style: StyleFn
  tooltipFields: { field: string; alias: string }[]
  /** Destaca o município selecionado com contorno Verde Cerrado. */
  selectedMunicipio?: string | null
}

/** Mapa base OSM (sem API key). Polígonos coropléticos são o protagonista. */
export function GeoMap({ geojson, style, tooltipFields, selectedMunicipio }: Props) {
  const key = useMemo(
    () => `${JSON.stringify(geojson).slice(0, 64)}|${selectedMunicipio ?? ''}`,
    [geojson, selectedMunicipio],
  )

  return (
    <div className="map-frame">
      <MapContainer
        key={key}
        center={[-18.5, -44.5]}
        zoom={6}
        style={{ height: '100%', width: '100%', background: '#f5f7f4' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <GeoJSON
          data={geojson}
          style={(feature) => {
            const base = style(feature)
            const nome = String(feature?.properties?.municipio ?? '')
            const selected =
              selectedMunicipio &&
              nome.localeCompare(selectedMunicipio, 'pt-BR', { sensitivity: 'base' }) === 0
            return {
              ...base,
              color: selected ? MAP_SELECTED : (base.color ?? MAP_BOUNDARY),
              weight: selected ? 2.2 : (base.weight ?? 0.5),
              opacity: 1,
            }
          }}
          onEachFeature={(feature, layer) => {
            const props = feature.properties ?? {}
            const lines = tooltipFields.map(
              (item) => `<strong>${item.alias}:</strong> ${String(props[item.field] ?? '—')}`,
            )
            layer.bindTooltip(lines.join('<br/>'), { sticky: true, className: 'map-tooltip' })
          }}
        />
      </MapContainer>
    </div>
  )
}
