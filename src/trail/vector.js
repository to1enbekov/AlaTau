import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
const host = 'https://tiles.openfreemap.org'
const key = 'alatau-labels-v1'
const tileXY = ([x, y], z) => [
  Math.floor(((180 + x) * 2 ** z) / 360),
  Math.floor((1 - Math.asinh(Math.tan((y * Math.PI) / 180)) / Math.PI) * 2 ** (z - 1)),
]
let latest
async function source() {
  latest ??= fetch(host + '/planet', { signal: AbortSignal.timeout(6000) })
    .then((r) => r.json())
    .then((d) => {
      const url = d.tiles[0]
      if (!url.startsWith(host + '/planet/')) throw Error('tile origin')
      return url
    })
    .catch((e) => {
      latest = null
      throw e
    })
  return latest
}
async function tile(x, y, z, template) {
  const r = await fetch(template.replace('{x}', x).replace('{y}', y).replace('{z}', z), {
    signal: AbortSignal.timeout(7500),
  })
  if (!r.ok) throw Error('tile')
  const v = new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer())))
  const list = []
  for (const layer of ['place', 'mountain_peak', 'transportation_name', 'waterway', 'transportation']) {
    const source = v.layers[layer]
    if (!source) continue
    for (let i = 0; i < source.length; i++) {
      const feature = source.feature(i)
      const { properties: p, geometry: g } = feature.toGeoJSON(x, y, z)
      const name = p['name:ru'] || p.name
      if (g.type === 'Point' && name) list.push([layer, g.coordinates, name])
      if (g.type === 'LineString') {
        if (layer === 'transportation_name' && name)
          list.push([layer, g.coordinates[Math.floor(g.coordinates.length / 2)], name])
        else if (
          layer === 'waterway' ||
          (layer === 'transportation' && !['path', 'service', 'track'].includes(p.class))
        )
          list.push([layer, g.coordinates])
      }
    }
  }
  return list
}
export async function overlay(id, unproject, online) {
  const cache = await globalThis.caches?.open(key).catch(() => null)
  const url = '/_basemap/' + id
  const old = await cache
    ?.match(url)
    .then((r) => r?.json())
    .catch(() => null)
  if (!online || old?.saved > Date.now() - 7 * 86400000) return old?.data || []
  try {
    const template = await source()
    let z = 12,
      a,
      b
    do {
      a = tileXY(Object.values(unproject([0, 0])), z)
      b = tileXY(Object.values(unproject([1000, 900])), z)
      if ((b[0] - a[0] + 1) * (b[1] - a[1] + 1) <= 12) break
      z--
    } while (z >= 7)
    const tiles = []
    for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) tiles.push(tile(x, y, z, template))
    const data = (await Promise.all(tiles)).flat()
    if (data.length) await cache?.put(url, Response.json({ data, saved: Date.now() })).catch(() => {})
    return data
  } catch {
    return old?.data || []
  }
}
