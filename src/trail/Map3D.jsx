import Map, { Source, Layer, Marker, NavigationControl } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { tracks } from './tracks'
import { Point } from './Markers'
import { cluster } from './pins'
import { useEffect, useRef, useState } from 'react'
import { xy, viewportFor } from './geo'
import { WalkPin } from './Walk'
import { useTranslation } from 'react-i18next'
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
export default function Map3D({
  track,
  layers,
  pins,
  reports,
  pick,
  focus,
  onReport,
  fallback,
  walkPosition,
  followWalk,
  onWalkDrag,
}) {
  const { t } = useTranslation()
  const map = useRef()
  const [mounted, ready] = useState(false)
  useEffect(() => {
    if (!mounted) return
    import('./vector').then((m) => m.overlay(track.id, viewportFor(track).unproject, true)).catch(() => {})
  }, [mounted, track])
  const [camera, update] = useState({ zoom: 12, pitch: 0 })
  useEffect(() => {
    map.current?.easeTo({ pitch: layers.tilt ? 55 : 0, duration: 450 })
  }, [layers.tilt])
  useEffect(() => {
    if (focus) map.current?.easeTo({ center: xy(focus), duration: 500 })
  }, [focus, mounted])
  useEffect(() => {
    if (!mounted || !walkPosition || !followWalk) return
    const current = map.current
    current.easeTo({
      center: xy(walkPosition),
      zoom: Math.max(current.getZoom(), 15),
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350,
    })
  }, [mounted, walkPosition, followWalk])
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!map.current?.getMap().isStyleLoaded() && !map.current?.getStyle()?.layers?.length) fallback()
    }, 12000)
    return () => clearTimeout(timer)
  }, [fallback])
  useEffect(() => {
    const m = mounted && map.current?.getMap()
    if (!m) return
    const el = m.getContainer()
    const layout = () => {
      const top = el.closest('.mapPage')?.querySelector('.mapTop')?.getBoundingClientRect().bottom || 0
      const bottom =
        el.closest('.mapPage')?.querySelector('.mapFoot')?.getBoundingClientRect().top || innerHeight
      const markers = [...el.querySelectorAll('.maplibregl-marker')]
      // The pin inside is the real button. MapLibre's own role would nest one control in another.
      for (const marker of markers)
        for (const name of ['role', 'aria-label', 'tabindex']) marker.removeAttribute(name)
      const visible = markers.map((marker) => {
        const rect = marker.getBoundingClientRect()
        return rect.top > top && rect.bottom < bottom
      })
      markers.forEach((marker, i) => marker.classList.toggle('outsideMap', !visible[i]))
    }
    layout()
    m.on('move', layout)
    m.on('idle', layout)
    return () => {
      m.off('move', layout)
      m.off('idle', layout)
    }
  }, [reports, pins, mounted, walkPosition])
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
        fitBoundsOptions: { padding: { top: 132, left: 74, right: 80, bottom: 248 }, maxZoom: 15 },
        pitch: layers.tilt ? 55 : 0,
      }}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      attributionControl={{ compact: false }}
      maxPitch={75}
      onError={(e) => {
        if (/webgl|context creation/i.test(e.error?.message || '')) fallback()
      }}
      onMoveEnd={(e) => update({ ...e.viewState })}
      onDragStart={onWalkDrag}
      onResize={(e) => update({ zoom: e.target.getZoom(), pitch: e.target.getPitch() })}
      onLoad={(e) => {
        ready(true)
        update({ zoom: e.target.getZoom(), pitch: e.target.getPitch() })
      }}
      onClick={(e) => {
        if (e.originalEvent.target.closest('.point')) return
        pick?.({
          lon: e.lngLat.lng,
          lat: e.lngLat.lat,
          altitude: map.current.getMap().queryTerrainElevation(e.lngLat),
        })
      }}
      terrain={layers.tilt ? { source: 'relief', exaggeration: 1.15 } : undefined}
    >
      <NavigationControl position="top-right" visualizePitch />
      <Source id="relief" {...dem} />
      <Source id="shading" {...dem}>
        <Layer id="shade" type="hillshade" paint={{ 'hillshade-exaggeration': 0.22 }} />
      </Source>
      <Layer
        id="peak-label"
        type="symbol"
        source="openmaptiles"
        source-layer="mountain_peak"
        minzoom={10}
        layout={{
          'text-field': ['coalesce', ['get', 'name:' + document.documentElement.lang], ['get', 'name'], ''],
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
          'text-padding': 5,
        }}
        paint={{
          'text-color': color('color-text'),
          'text-halo-color': color('color-card'),
          'text-halo-width': 1.4,
        }}
      />
      <Source type="geojson" data="/paths.geojson">
        <Layer
          id="paths"
          type="line"
          paint={{ 'line-color': color('footpath'), 'line-dasharray': [2, 2], 'line-width': 1.4 }}
        />
      </Source>
      <Source
        id="all-tracks"
        type="geojson"
        data={{
          type: 'FeatureCollection',
          features: tracks.map((r) => geo({ type: 'LineString', coordinates: r.line })),
        }}
      >
        <Layer
          id="other-trails"
          type="line"
          layout={{ visibility: layers.routes ? 'visible' : 'none' }}
          paint={{ 'line-color': color('color-info'), 'line-width': 3, 'line-opacity': 0.65 }}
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
      <Source type="geojson" data={data}>
        <Layer id="heat" type="heatmap" layout={{ visibility: layers.heat ? 'visible' : 'none' }} />
      </Source>
      {walkPosition && (
        <Marker longitude={walkPosition.lon} latitude={walkPosition.lat} style={{ zIndex: 7 }}>
          <span role="img" aria-label={t('walkHere')}>
            <WalkPin
              heading={walkPosition.heading == null ? null : walkPosition.heading - (camera.bearing || 0)}
            />
          </span>
        </Marker>
      )}
      {cluster(
        [
          ...(layers.hazards ? dots : []),
          ...pins,
          ...(focus && !focus.kind ? [{ ...focus, label: '+' }] : []),
        ],
        (p) => {
          const scale = (512 * 2 ** camera.zoom) / 360
          return [p.lon * scale, (p.lat * scale * Math.cos((camera.pitch * Math.PI) / 180)) / 0.73]
        },
      ).map((p) => (
        <Marker
          key={p.index ? p.user_id : p.id || p.label}
          longitude={p.lon}
          latitude={p.lat}
          style={{
            zIndex: p.focused ? 5 : p.index ? 4 : p.kind ? 3 : 1,
          }}
        >
          <Point
            p={p}
            activate={(v) => {
              if (v.count > 1 && camera.zoom < 17)
                map.current.easeTo({ center: xy(v), zoom: camera.zoom + 2 })
              else if (v.kind) onReport(v)
              else pick?.(v)
            }}
          />
        </Marker>
      ))}
    </Map>
  )
}
