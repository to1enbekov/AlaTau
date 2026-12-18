import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Play, Send } from 'lucide-react'
import { onTrack } from './tracks'
import { bearing } from './recorder'
import { xy } from './geo'
import { download, share } from './sharing'
import 'maplibre-gl/dist/maplibre-gl.css'

function capture(canvas, complete) {
  if (!canvas.captureStream || !window.MediaRecorder) return null
  const type = ['video/webm;codecs=vp8', 'video/mp4', 'video/webm'].find((t) =>
    MediaRecorder.isTypeSupported(t),
  )
  if (!type) return null
  const output = document.createElement('canvas')
  output.width = 720
  output.height = 720
  const ctx = output.getContext('2d'),
    stream = output.captureStream(25),
    rec = new MediaRecorder(stream, { mimeType: type }),
    parts = []
  rec.ondataavailable = (e) => {
    if (e.data.size) parts.push(e.data)
  }
  rec.onstop = () => {
    stream.getTracks().forEach((t) => t.stop())
    if (parts.length)
      complete(
        new File(parts, ['AlaTau', type.startsWith('video/mp4') ? 'mp4' : 'webm'].join('.'), {
          type: type.split(';')[0],
        }),
      )
  }
  rec.start()
  return {
    draw() {
      ctx.drawImage(canvas, 0, 0, 720, 720)
      ctx.fillStyle = 'rgba(0,0,0,.75)'
      ctx.fillRect(0, 674, 720, 46)
      ctx.fillStyle = 'white'
      ctx.font = '17px system-ui'
      ctx.fillText('AlaTau · © OpenStreetMap contributors · OpenFreeMap · AWS DEM', 16, 703)
    },
    stop() {
      if (rec.state !== 'inactive') rec.stop()
    },
  }
}
export default function Flyover({ track }) {
  const { t } = useTranslation(),
    host = useRef(),
    flight = useRef(),
    [ready, mark] = useState(false),
    [failed, fail] = useState(false),
    [running, run] = useState(false),
    [clip, save] = useState(),
    [unsupported, limit] = useState(false)
  useEffect(() => {
    let alive = true,
      map,
      raf,
      captureOut
    const timer = setTimeout(() => {
      if (alive && !flight.current) fail(true)
    }, 18000)
    async function mount() {
      const { default: gl } = await import('maplibre-gl')
      if (!alive) return
      if (!window.WebGL2RenderingContext || !navigator.onLine) throw Error('WebGL')
      const first = onTrack(track, 0)
      map = new gl.Map({
        container: host.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: xy(first),
        zoom: 12.8,
        pitch: 43,
        centerClampedToGround: false,
        bearing: bearing(first, onTrack(track, 0.07)),
        interactive: false,
        canvasContextAttributes: { preserveDrawingBuffer: true },
        attributionControl: { compact: true },
      })
      map.on('webglcontextlost', () => {
        if (alive) {
          fail(true)
          cancelAnimationFrame(raf)
          captureOut?.stop()
        }
      })
      map.on('error', (event) => {
        if (import.meta.env.DEV) console.warn(event.error.message)
      })
      map.once('load', () => {
        if (!alive) return
        map.addSource('alt', {
          type: 'raster-dem',
          encoding: 'terrarium',
          tileSize: 256,
          maxzoom: 15,
          tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
          attribution: 'AWS Terrain Tiles',
        })
        map.setTerrain({ source: 'alt', exaggeration: 1 })
        map.setCenterElevation(first.altitude)
        map.addSource('line', { type: 'geojson', data: { type: 'LineString', coordinates: track.line } })
        const color = (k) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue('--' + k)
            .trim()
        for (const [width, k] of [
          [9, 'snow'],
          [5, 'trail-line'],
        ])
          map.addLayer({
            id: k,
            type: 'line',
            source: 'line',
            paint: { 'line-color': color(k), 'line-width': width },
          })
        flight.current = () => {
          let start,
            angle = map.getBearing()
          run(true)
          save(null)
          try {
            captureOut = capture(map.getCanvas(), (file) => {
              if (alive) save(file)
            })
          } catch {
            captureOut = null
          }
          limit(!captureOut)
          const frame = (ts) => {
            start ??= ts
            const progress = Math.min((ts - start) / 14000, 1)
            const here = onTrack(track, progress),
              direction = bearing(
                onTrack(track, Math.max(0, progress - 0.035)),
                onTrack(track, Math.min(1, progress + 0.08)),
              )
            angle += (((direction - angle + 540) % 360) - 180) * 0.08
            map.jumpTo({ center: xy(here), bearing: angle, pitch: 43, zoom: 12.8, elevation: here.altitude })
            map.once('render', () => {
              if (!alive) return
              captureOut?.draw()
              if (progress < 1) raf = requestAnimationFrame(frame)
              else {
                captureOut?.stop()
                run(false)
              }
            })
            map.triggerRepaint()
          }
          raf = requestAnimationFrame(frame)
        }
        clearTimeout(timer)
        map.once('render', () => {
          if (alive) mark(true)
        })
        map.triggerRepaint()
        fail(false)
      })
    }
    mount().catch((reason) => {
      if (import.meta.env.DEV) console.warn(reason.message)
      if (alive) fail(true)
    })
    return () => {
      alive = false
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      captureOut?.stop()
      flight.current = null
      map?.remove()
    }
  }, [track])
  return (
    <div className="stack">
      <div ref={host} className="flyCanvas" hidden={failed} />
      {failed ? (
        <small>{t('flightLimit')}</small>
      ) : !ready ? (
        <small>{t('videoLoading')}</small>
      ) : (
        <button className="btn tint" disabled={running} onClick={() => flight.current()}>
          <Play size={17} />
          {t('playFlight')}
        </button>
      )}
      {unsupported && <small>{t('noVideo')}</small>}
      {clip && (
        <div className="chips">
          <button className="btn primary" onClick={() => download(clip)}>
            <Download size={17} />
            {t('saveClip')}
          </button>
          <button className="btn" onClick={() => share(clip)}>
            <Send size={17} />
            {t('openVideo')}
          </button>
        </div>
      )}
    </div>
  )
}
