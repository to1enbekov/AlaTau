import { dateOnly, measure } from '../trail/format'
import { useState, useEffect } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { remote, uid, attempt, unwrap, useTrail, now } from './state'
import { packageFor, savePackage, removePackage } from './outbox'
import { byId } from './tracks'
import { viewportFor, trailDistance } from './geo'
import { cards } from './aid'
function tiles(track) {
  const xs = track.line.map((p) => p[0]),
    ys = track.line.map((p) => p[1])
  const urls = ['/topo0.webp', '/topo1.webp', '/tracks.geojson', '/paths.geojson']
  for (const z of [11, 12, 13, 14]) {
    const X = (x) => Math.floor(((x + 180) / 360) * 2 ** z),
      Y = (y) => Math.floor(((1 - Math.asinh(Math.tan((y * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z)
    for (let x = X(Math.min(...xs) - 0.003); x <= X(Math.max(...xs) + 0.003); x++)
      for (let y = Y(Math.max(...ys) + 0.003); y <= Y(Math.min(...ys) - 0.003); y++)
        urls.push('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png')
  }
  return urls
}
export default function Offline() {
  const s = useTrail(),
    track = byId(s.trackId),
    { t } = useTranslation(),
    [saved, mark] = useState(),
    [progress, update] = useState('')
  const id = uid() + ':' + track.id
  useEffect(() => {
    let active = true
    packageFor(id).then((p) => {
      if (active) mark(p)
    })
    return () => {
      active = false
    }
  }, [id])
  async function download() {
    const list = tiles(track),
      cache = await caches.open('trail-' + id)
    let bytes = 0,
      done = 0
    try {
      for (const url of list) {
        update(done + '/' + list.length + ' · ' + measure(Math.round(bytes / 1024), 'KB'))
        const response =
          (await cache.match(url)) || (await fetch(url, { signal: AbortSignal.timeout(10000) }))
        if (!response.ok) throw Error(url)
        bytes += (await response.clone().blob()).size
        await cache.put(url, response)
        done++
      }
      const { overlay } = await import('./vector')
      const labels = await overlay(track.id, viewportFor(track).unproject, true)
      bytes += new Blob([JSON.stringify(labels)]).size
      const pack = {
        id,
        track,
        bytes,
        updated: now(),
        cards,
        reports: s.reports
          .filter((p) => ['confirmed', 'new'].includes(p.status) && trailDistance(p, track.line) < 300)
          .map((p) => ({ ...p, photo: null })),
      }
      await savePackage(id, pack)
      mark(pack)
      if (remote() && s.userId)
        await unwrap(
          remote()
            .from('offline_packages')
            .upsert({ track: track.id, user_id: uid(), updated_at: now(), bytes }),
        )
    } finally {
      update('')
    }
  }
  async function clear() {
    await caches.delete('trail-' + id)
    await removePackage(id)
    mark(null)
    if (remote() && s.userId)
      await unwrap(remote().from('offline_packages').delete().eq('user_id', uid()).eq('track', track.id))
  }
  return (
    <div className="stack">
      <button className="btn tint" disabled={!!progress} onClick={() => attempt(download)}>
        <Download size={18} />
        {progress || t('download') + ' · ~' + measure(tiles(track).length * 0.045, 'MB')}
      </button>
      {saved?.id === id && (
        <button className="btn" onClick={() => attempt(clear)}>
          <Trash2 size={17} />
          {t('remove')} · {measure(saved.bytes / 1048576, 'MB', 2)} · {dateOnly(saved.updated)}
        </button>
      )}
    </div>
  )
}
