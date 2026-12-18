import Map, { Source, Layer, Marker, NavigationControl } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef } from 'react'
import { xy } from './geo'
const theme = getComputedStyle(document.documentElement)
const color = (key) => theme.getPropertyValue('--' + key).trim()
const dem = {
  type: 'raster-dem',
  tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
  encoding: 'terrarium',
  tileSize: 256,
  maxzoom: 15,
  attribution: 'AWS Terrain Tiles',
}
const geo = (geometry, properties = {}) => ({ type: 'Feature', geometry, properties })
export default function Map3D({ track, layers, pins, reports, pick, focus, onReport, fallback }) {
  const map = useRef()
  useEffect(() => {
    if (focus) map.current?.easeTo({ center: xy(focus), duration: 500 })
  }, [focus])
  const dots = reports.filter((p) => layers.coverage || !['offline', 'signal'].includes(p.kind))
  const data = {
    type: 'FeatureCollection',
    features: dots.map((p) => geo({ type: 'Point', coordinates: xy(p) }, { id: p.id, kind: p.kind })),
  }
  return (
    <Map
      ref={map}
      initialViewState={{
        bounds: [
          [Math.min(...track.line.map((p) => p[0])), Math.min(...track.line.map((p) => p[1]))],
          [Math.max(...track.line.map((p) => p[0])), Math.max(...track.line.map((p) => p[1]))],
        ],
        fitBoundsOptions: { padding: 66, maxZoom: 15 },
        pitch: 36,
      }}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      maxPitch={75}
      onError={(e) => {
        if (!map.current?.getStyle()?.layers?.length && e.error) fallback()
      }}
      onClick={async (e) => {
        const feature = e.features?.[0]
        if (!feature)
          return pick?.({
            lon: e.lngLat.lng,
            lat: e.lngLat.lat,
            altitude: map.current.getMap().queryTerrainElevation(e.lngLat),
          })
        if (feature.properties.cluster) {
          const zoom = await map.current
            .getSource('reports')
            .getClusterExpansionZoom(feature.properties.cluster_id)
          map.current.easeTo({ center: feature.geometry.coordinates, zoom })
        } else onReport?.(dots.find((p) => p.id === feature.properties.id))
      }}
      interactiveLayerIds={layers.hazards ? ['dots'] : []}
      terrain={{ source: 'relief', exaggeration: 1.15 }}
    >
      <NavigationControl position="top-right" visualizePitch />
      <Source id="relief" {...dem} />
      <Source id="shading" {...dem}>
        <Layer id="shade" type="hillshade" paint={{ 'hillshade-exaggeration': 0.38 }} />
      </Source>
      <Source type="geojson" data="/paths.geojson">
        <Layer
          id="paths"
          type="line"
          paint={{ 'line-color': color('footpath'), 'line-dasharray': [2, 2], 'line-width': 1.4 }}
        />
      </Source>
      <Source type="geojson" data={geo({ type: 'LineString', coordinates: track.line })}>
        <Layer
          id="route"
          type="line"
          layout={{ visibility: layers.routes ? 'visible' : 'none' }}
          paint={{ 'line-color': color('trail-line'), 'line-width': 5 }}
        />
      </Source>
      <Source id="reports" type="geojson" data={data} cluster clusterRadius={40} clusterMaxZoom={14}>
        <Layer
          id="dots"
          type="circle"
          layout={{ visibility: layers.hazards ? 'visible' : 'none' }}
          paint={{
            'circle-color': [
              'case',
              ['in', ['get', 'kind'], ['literal', ['signal', 'offline']]],
              color('color-info'),
              color('report-pin'),
            ],
            'circle-radius': ['case', ['has', 'point_count'], 17, 10],
            'circle-stroke-width': 3,
            'circle-stroke-color': color('snow'),
          }}
        />
        <Layer
          id="counts"
          type="symbol"
          filter={['has', 'point_count']}
          layout={{ 'text-field': '{point_count}', visibility: layers.hazards ? 'visible' : 'none' }}
          paint={{ 'text-color': color('snow') }}
        />
      </Source>
      <Source type="geojson" data={data}>
        <Layer id="heat" type="heatmap" layout={{ visibility: layers.heat ? 'visible' : 'none' }} />
      </Source>
      {[...pins, ...(focus ? [{ ...focus, label: '+' }] : [])].map((p, i) => (
        <Marker key={i} longitude={p.lon} latitude={p.lat}>
          <span className="pin">{p.label}</span>
        </Marker>
      ))}
    </Map>
  )
}
