import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { GeoJSON, MapContainer, TileLayer } from 'react-leaflet'

type StyleFn = (feature?: GeoJSON.Feature) => L.PathOptions

type Props = {
  geojson: GeoJSON.FeatureCollection
  style: StyleFn
  tooltipFields: { field: string; alias: string }[]
}

export function GeoMap({ geojson, style, tooltipFields }: Props) {
  const key = useMemo(() => JSON.stringify(geojson).slice(0, 80), [geojson])

  useEffect(() => {
    // Leaflet default marker icons break under Vite bundling; choropleth needs no markers.
  }, [])

  return (
    <div className="map-frame">
      <MapContainer
        key={key}
        center={[-18.5, -44.5]}
        zoom={6}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <GeoJSON
          data={geojson}
          style={style}
          onEachFeature={(feature, layer) => {
            const props = feature.properties ?? {}
            const lines = tooltipFields.map(
              (item) => `<strong>${item.alias}:</strong> ${String(props[item.field] ?? '—')}`,
            )
            layer.bindTooltip(lines.join('<br/>'), { sticky: true })
          }}
        />
      </MapContainer>
    </div>
  )
}
